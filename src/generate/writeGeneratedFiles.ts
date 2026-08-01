import { join } from "node:path";
import { readFile } from "node:fs/promises";
import type { AuthConfig, CrawlResult, ElementSummary, QAGeneratorInput, PageInventory } from "../crawl/types.js";
import { generateTestPlan } from "../plan/generateTestPlan.js";
import { generateApiTests } from "./generateApiTests.js";
import { generateAuthTests } from "./generateAuthTests.js";
import { generateFormTests } from "./generateFormTests.js";
import { generateNavigationTests } from "./generateNavigationTests.js";
import { generateSmokeTests } from "./generateSmokeTests.js";
import { generateTableTests } from "./generateTableTests.js";
import { writeTextFile } from "../utils/filesystem.js";
import { redactSensitiveText, redactSensitiveUrl } from "../utils/redaction.js";

export async function writeGeneratedFiles(input: QAGeneratorInput, crawl: CrawlResult, hints?: string): Promise<string[]> {
  const auth = await readAuth(input.authFile);
  const files = [
    ["tests/playwright.generated.config.ts", generatePlaywrightConfig()],
    ["tests/smoke.generated.spec.ts", generateSmokeTests(input, crawl.pages)],
    ["tests/navigation.generated.spec.ts", generateNavigationTests(crawl.pages)],
    ["tests/forms.generated.spec.ts", generateFormTests(input, crawl.pages)],
    ["tests/tables.generated.spec.ts", generateTableTests(crawl.pages)],
    ["tests/auth.generated.spec.ts", generateAuthTests(auth)],
    ["tests/api.generated.spec.ts", generateApiTests(input, crawl.pages)],
    ["qa-test-plan.md", generateTestPlan(input, crawl, hints)],
    ["crawl/discovered-pages.json", `${JSON.stringify(crawl.pages.map(sanitizePageForOutput), null, 2)}\n`]
  ] as const;
  const written: string[] = [];
  for (const [relativePath, content] of files) {
    const path = join(input.outputDir, relativePath);
    await writeTextFile(path, content);
    written.push(relativePath);
  }
  return written;
}

function generatePlaywrightConfig(): string {
  return `import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  outputDir: "../artifacts/test-results",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "../artifacts/playwright-report", open: "never" }]
  ],
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...(process.env.QA_SCOUT_STORAGE_STATE ? { storageState: process.env.QA_SCOUT_STORAGE_STATE } : {})
  }
});
`;
}

function sanitizePageForOutput(page: PageInventory): PageInventory {
  return {
    ...page,
    url: redactSensitiveUrl(page.url),
    path: redactSensitiveText(page.path),
    links: page.links.map(sanitizeElement),
    buttons: page.buttons.map(sanitizeElement),
    forms: page.forms.map((form) => ({
      ...form,
      action: form.action ? redactSensitiveUrl(form.action) : form.action,
      fields: form.fields.map(sanitizeElement),
      submitButtons: form.submitButtons.map(sanitizeElement),
      validationMessages: form.validationMessages.map(redactSensitiveText)
    })),
    tables: page.tables.map((table) => ({ ...table, actionButtons: table.actionButtons.map(sanitizeElement) })),
    dialogs: page.dialogs.map(sanitizeElement),
    apiCalls: page.apiCalls.map((call) => ({
      ...call,
      url: redactSensitiveUrl(call.url),
      requestBodyPreview: call.requestBodyPreview ? redactSensitiveText(call.requestBodyPreview) : call.requestBodyPreview,
      responseBodyPreview: call.responseBodyPreview ? redactSensitiveText(call.responseBodyPreview) : call.responseBodyPreview
    })),
    consoleErrors: page.consoleErrors.map(redactSensitiveText),
    failedRequests: page.failedRequests.map(redactSensitiveText)
  };
}

function sanitizeElement(element: ElementSummary): ElementSummary {
  return { ...element, href: element.href ? redactSensitiveUrl(element.href) : element.href };
}

async function readAuth(path?: string): Promise<AuthConfig | undefined> {
  if (!path) return undefined;
  const raw = JSON.parse(await readFile(path, "utf8")) as AuthConfig;
  return { ...raw, password: "***" };
}
