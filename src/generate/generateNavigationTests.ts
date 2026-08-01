import type { PageInventory } from "../crawl/types.js";
import { locatorForElement, safeTestName } from "../utils/selectors.js";

export function generateNavigationTests(pages: PageInventory[]): string {
  const routeTests = pages.map((target) => `  test(${JSON.stringify(safeTestName(`${target.path || "/"} has no failed document load`))}, async ({ page }) => {
    const failed: string[] = [];
    page.on("requestfailed", request => failed.push(request.url()));
    await page.goto(${JSON.stringify(target.url)}, { waitUntil: "domcontentloaded" });
    expect(failed.filter(url => url === ${JSON.stringify(target.url)})).toEqual([]);
  });`).join("\n\n");

  const linkTests = pages.flatMap((pageInventory) => pageInventory.links.slice(0, 8).map((link) => ({ pageInventory, link }))).map(({ pageInventory, link }) => `  test(${JSON.stringify(safeTestName(`${pageInventory.path || "/"} shows link ${link.text ?? link.href ?? "link"}`))}, async ({ page }) => {
    await page.goto(${JSON.stringify(pageInventory.url)}, { waitUntil: "domcontentloaded" });
    await expect(${locatorForElement(link)}.first()).toBeVisible();
  });`).join("\n\n");

  return `import { expect, test } from "@playwright/test";

test.describe("generated navigation tests", () => {
${routeTests}

${linkTests}
});
`;
}
