import type { PageInventory, QAGeneratorInput } from "../crawl/types.js";
import { regexLiteral, safeTestName } from "../utils/selectors.js";

export function generateSmokeTests(input: QAGeneratorInput, pages: PageInventory[]): string {
  return `import { expect, test } from "@playwright/test";

test.describe("generated smoke tests", () => {
${pages.map((page) => `  test(${JSON.stringify(safeTestName(`${page.path || "/"} loads and renders primary content`))}, async ({ page }) => {
    await page.goto(${JSON.stringify(page.url)});
    await expect(page).toHaveURL(/${escapeForRegex(new URL(page.url).pathname || "\\/")}/);
${page.headings[0] ? `    await expect(page.getByRole("heading", { name: ${regexLiteral(page.headings[0])} }).first()).toBeVisible();` : "    await expect(page.locator(\"body\")).toBeVisible();"}
  });`).join("\n\n")}
});
`;
}

function escapeForRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
