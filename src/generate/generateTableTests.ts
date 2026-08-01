import type { PageInventory } from "../crawl/types.js";
import { locatorForElement, regexLiteral, safeTestName } from "../utils/selectors.js";

export function generateTableTests(pages: PageInventory[]): string {
  const tests = pages.flatMap((page) => page.tables.map((table, index) => {
    const headerAssertions = table.headers.slice(0, 8).map((header) => `    await expect(page.getByRole("columnheader", { name: ${regexLiteral(header)} }).first()).toBeVisible();`).join("\n");
    const actionAssertions = table.actionButtons.filter((button) => !button.isPotentiallyDestructive).slice(0, 5).map((button) => `    await expect(${locatorForElement(button)}.first()).toBeVisible();`).join("\n");
    return `  test(${JSON.stringify(safeTestName(`${page.path || "/"} table ${index + 1} renders expected structure`))}, async ({ page }) => {
    await page.goto(${JSON.stringify(page.url)}, { waitUntil: "domcontentloaded" });
    await expect(page.locator("table").nth(${index})).toBeVisible();
${headerAssertions}
${actionAssertions}
  });`;
  })).join("\n\n");
  return `import { expect, test } from "@playwright/test";

test.describe("generated table tests", () => {
${tests || "  test.skip(\"no tables discovered\", async () => {});"}
});
`;
}
