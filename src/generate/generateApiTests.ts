import type { PageInventory, QAGeneratorInput } from "../crawl/types.js";
import { safeTestName } from "../utils/selectors.js";

export function generateApiTests(input: QAGeneratorInput, pages: PageInventory[]): string {
  const calls = pages.flatMap((page) => page.apiCalls.map((call) => ({ page, call })));
  const tests = calls.filter(({ call }) => call.method === "GET" || (!input.safeMode && input.allowDestructiveActions)).slice(0, 50).map(({ call }) => `  test(${JSON.stringify(safeTestName(`${call.method} ${new URL(call.url).pathname} responds successfully`))}, async ({ request }) => {
    const response = await request.fetch(${JSON.stringify(call.url)}, { method: ${JSON.stringify(call.method)} });
    expect(response.status()).toBeLessThan(500);
  });`).join("\n\n");
  const skipped = calls.filter(({ call }) => call.method !== "GET" && (input.safeMode || !input.allowDestructiveActions)).map(({ call }) => `  test.skip(${JSON.stringify(safeTestName(`${call.method} ${new URL(call.url).pathname} skipped in safe mode`))}, async () => {});`).join("\n");

  return `import { expect, test } from "@playwright/test";

test.describe("generated api tests", () => {
${tests || "  test.skip(\"no executable api calls discovered\", async () => {});"}
${skipped ? `\n${skipped}` : ""}
});
`;
}
