import type { PageInventory, QAGeneratorInput } from "../crawl/types.js";
import { locatorForElement, safeTestName } from "../utils/selectors.js";

export function generateFormTests(input: QAGeneratorInput, pages: PageInventory[]): string {
  const tests = pages.flatMap((page) => page.forms.map((form, index) => {
    const fields = form.fields.slice(0, 8).map((field) => `    await expect(${locatorForElement(field)}.first()).toBeVisible();`).join("\n");
    const buttons = form.submitButtons.slice(0, 4).map((button) => {
      const assertion = `    await expect(${locatorForElement(button)}.first()).toBeVisible();`;
      if (button.isPotentiallyDestructive || (input.safeMode && !input.allowDestructiveActions)) return assertion;
      return assertion;
    }).join("\n");
    const skipped = form.submitButtons.some((button) => button.isPotentiallyDestructive);
    return `  test(${JSON.stringify(safeTestName(`${page.path || "/"} form ${index + 1} exposes ${form.inferredPurpose} controls`))}, async ({ page }) => {
    await page.goto(${JSON.stringify(page.url)});
${fields || "    await expect(page.locator(\"form\").nth(" + index + ")).toBeVisible();"}
${buttons}
${skipped ? "    test.info().annotations.push({ type: \"safe-mode\", description: \"Destructive submit controls were inspected but not executed.\" });" : ""}
  });`;
  })).join("\n\n");

  return `import { expect, test } from "@playwright/test";

test.describe("generated form tests", () => {
${tests || "  test.skip(\"no forms discovered\", async () => {});"}
});
`;
}
