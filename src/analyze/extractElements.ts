import type { Page } from "@playwright/test";
import type { ElementSummary, FormSummary, TableSummary } from "../crawl/types.js";
import { isPotentiallyDestructive } from "../utils/selectors.js";
import { buildFormSummary } from "./extractForms.js";
import { normalizeTable } from "./extractTables.js";

export async function extractElements(page: Page): Promise<{
  title: string;
  headings: string[];
  importantText: string[];
  links: ElementSummary[];
  buttons: ElementSummary[];
  forms: FormSummary[];
  tables: TableSummary[];
  dialogs: ElementSummary[];
}> {
  // tsx can inject a helper into serialized evaluate callbacks during local development.
  // Define it in the page context so source-mode crawls behave like the compiled CLI.
  await page.evaluate("globalThis.__name = function (value) { return value; };");
  try {
    const raw = await page.evaluate(() => {
      const helpers = {
        visible: (element: Element) => {
          const style = window.getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.visibility !== "hidden" && style.display !== "none" && rect.width > 0 && rect.height > 0;
        },
        textOf: (element: Element) => (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 180),
        labelFor: (element: Element) => {
          const id = element.getAttribute("id");
          if (id) {
            const label = document.querySelector("label[for=\"" + CSS.escape(id) + "\"]");
            if (label?.textContent) return label.textContent.replace(/\s+/g, " ").trim();
          }
          return element.closest("label")?.textContent?.replace(/\s+/g, " ").trim();
        },
        summarize: (element: Element) => ({
          tag: element.tagName.toLowerCase(),
          role: element.getAttribute("role") || undefined,
          text: helpers.textOf(element) || undefined,
          name: element.getAttribute("name") || undefined,
          id: element.getAttribute("id") || undefined,
          testId: element.getAttribute("data-testid") || element.getAttribute("data-test-id") || undefined,
          href: element instanceof HTMLAnchorElement ? element.href : undefined,
          type: element.getAttribute("type") || undefined,
          ariaLabel: element.getAttribute("aria-label") || undefined,
          placeholder: element.getAttribute("placeholder") || undefined,
          label: helpers.labelFor(element) || undefined,
          selector: element.getAttribute("id") ? "#" + CSS.escape(element.getAttribute("id")!) : undefined,
          isVisible: helpers.visible(element),
          isDisabled: element instanceof HTMLButtonElement || element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement ? element.disabled : undefined
        })
      };

      const headings = [...document.querySelectorAll("h1,h2,h3")].filter(helpers.visible).map(helpers.textOf).filter(Boolean).slice(0, 20);
      const importantText = [...document.querySelectorAll("main p, main li, [role='alert'], .error, .success, .description")]
        .filter(helpers.visible)
        .map(helpers.textOf)
        .filter((text) => text.length > 0)
        .slice(0, 30);
      const links = [...document.querySelectorAll("a[href]")].filter(helpers.visible).map(helpers.summarize).slice(0, 100);
      const buttons = [...document.querySelectorAll("button, input[type='button'], input[type='submit'], [role='button']")].filter(helpers.visible).map(helpers.summarize).slice(0, 100);
      const dialogs = [...document.querySelectorAll("dialog, [role='dialog'], [aria-modal='true']")].filter(helpers.visible).map(helpers.summarize).slice(0, 20);
      const forms = [...document.querySelectorAll("form")].filter(helpers.visible).map((form) => {
        const fields = [...form.querySelectorAll("input, select, textarea")].filter(helpers.visible).map(helpers.summarize);
        const submitButtons = [...form.querySelectorAll("button, input[type='submit'], [role='button']")].filter(helpers.visible).map(helpers.summarize);
        const validationMessages = [...form.querySelectorAll("[role='alert'], .error, .invalid-feedback, [aria-live]")]
          .filter(helpers.visible)
          .map(helpers.textOf)
          .filter(Boolean);
        return {
          action: form.getAttribute("action") || undefined,
          method: form.getAttribute("method") || "get",
          fields,
          submitButtons,
          validationMessages
        };
      });
      const tables = [...document.querySelectorAll("table")].filter(helpers.visible).map((table) => {
        const headers = [...table.querySelectorAll("th")].map(helpers.textOf).filter(Boolean);
        const actionButtons = [...table.querySelectorAll("button, a[role='button'], input[type='button'], input[type='submit']")].filter(helpers.visible).map(helpers.summarize);
        const nearbyText = helpers.textOf(table.parentElement ?? table).toLowerCase();
        return {
          caption: table.querySelector("caption")?.textContent?.replace(/\s+/g, " ").trim() || undefined,
          headers,
          rowCount: table.querySelectorAll("tbody tr").length || table.querySelectorAll("tr").length,
          hasSearch: nearbyText.includes("search") || nearbyText.includes("filter"),
          hasPagination: /\b(next|previous|page)\b/.test(nearbyText),
          hasSortControls: table.querySelectorAll("[aria-sort], button").length > 0,
          actionButtons
        };
      });
      return { title: document.title, headings, importantText, links, buttons, forms, tables, dialogs };
    });

    return {
      ...raw,
      buttons: raw.buttons.map(markDestructive),
      links: raw.links.map(markDestructive),
      dialogs: raw.dialogs.map(markDestructive),
      forms: raw.forms.map(buildFormSummary),
      tables: raw.tables.map((table) => normalizeTable({ ...table, actionButtons: table.actionButtons.map(markDestructive) }))
    };
  } finally {
    await page.evaluate("delete globalThis.__name;").catch(() => undefined);
  }
}

function markDestructive(element: ElementSummary): ElementSummary {
  return {
    ...element,
    isPotentiallyDestructive: isPotentiallyDestructive((element.text ?? "") + " " + (element.name ?? "") + " " + (element.ariaLabel ?? ""))
  };
}
