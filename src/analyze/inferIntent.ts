import type { PageInventory } from "../crawl/types.js";
import { clampConfidence } from "./confidence.js";

export function inferPageIntent(page: Omit<PageInventory, "inferredIntent" | "confidence">): { intent: string; confidence: number } {
  const text = [
    page.path,
    page.title,
    ...page.headings,
    ...page.importantText,
    ...page.buttons.map((button) => button.text ?? button.name ?? ""),
    ...page.forms.flatMap((form) => form.fields.map((field) => `${field.label ?? ""} ${field.placeholder ?? ""} ${field.name ?? ""}`)),
    ...page.tables.flatMap((table) => table.headers),
    ...page.apiCalls.map((call) => call.url)
  ].join(" ").toLowerCase();

  const score = (patterns: RegExp[]) => patterns.reduce((total, pattern) => total + (pattern.test(text) ? 1 : 0), 0);
  const candidates: Array<[string, number]> = [
    ["Authentication login page", score([/\/(login|signin|auth)\b/, /\bemail\b/, /\bpassword\b/, /\bsign ?in|log ?in\b/]) * 24],
    ["Registration page", score([/\/(register|signup|sign-up)\b/, /\bcreate account\b|\bsign ?up\b|\bregister\b/, /\bpassword\b/]) * 28],
    ["Forgot password page", score([/forgot|reset password/, /\bemail\b/, /password/]) * 30],
    ["Dashboard", score([/dashboard/, /overview|metrics|analytics|summary/]) * 35],
    ["Create form", score([/\/(new|create|add)\b/, /\bsave\b|\bcreate\b|\bsubmit\b/, /\bname\b|\btitle\b/]) * 28],
    ["Edit form", score([/\/(edit|update)\b/, /\bsave\b|\bupdate\b/, /\bname\b|\btitle\b/]) * 30],
    ["Admin CRUD management page", score([/admin|manage|management/, /users|roles|permissions/, /edit|delete|remove/, /table/]) * 25],
    ["Search page", score([/search/, /filter/, /results/]) * 30],
    ["Settings page", score([/settings|preferences/, /profile|account|security|notification/]) * 35],
    ["Profile page", score([/profile|account/, /email|avatar|name/]) * 35],
    ["Checkout/payment page", score([/checkout|payment|billing|invoice/, /card|pay|purchase/]) * 35],
    ["List/index page", score([/table|list|items|results/, /filter|search|sort|pagination|next/]) * 25],
    ["Detail page", score([/\/[^/]+\/[^/]+$/, /details|description|status/]) * 25]
  ];

  const [intent, rawConfidence] = candidates.sort((a, b) => b[1] - a[1])[0] ?? ["Unknown page", 0];
  if (rawConfidence < 35) {
    if (page.forms.length > 0) return { intent: "Generic submission form", confidence: 45 };
    if (page.tables.length > 0) return { intent: "List/index page", confidence: 55 };
    return { intent: "Generic content page", confidence: 35 };
  }
  return { intent, confidence: clampConfidence(rawConfidence) };
}

export function inferFormPurpose(labels: string[], action?: string): { purpose: string; confidence: number } {
  const text = `${action ?? ""} ${labels.join(" ")}`.toLowerCase();
  if (/(email|username)/.test(text) && /password/.test(text) && /login|signin|sign in|authenticate/.test(text)) return { purpose: "login", confidence: 95 };
  if (/email/.test(text) && /password/.test(text) && /register|signup|sign up|create account/.test(text)) return { purpose: "registration", confidence: 88 };
  if (/search|query|keyword/.test(text)) return { purpose: "search", confidence: 78 };
  if (/new|create|add/.test(text) || /name|title/.test(text)) return { purpose: "create or edit entity", confidence: 62 };
  return { purpose: "generic submission", confidence: 45 };
}
