import type { PageInventory, QAGeneratorInput } from "../crawl/types.js";
import { safeTestName } from "../utils/selectors.js";
import { containsSensitiveUrlData } from "../utils/redaction.js";

export function generateApiTests(input: QAGeneratorInput, pages: PageInventory[]): string {
  if (input.mode !== "backend" && input.mode !== "full") {
    return `import { test } from "@playwright/test";

test.describe("generated api tests", () => {
  test.skip("backend mode was not selected", async () => {});
});
`;
  }
  const calls = pages.flatMap((page) => page.apiCalls.map((call) => ({ page, call })));
  const tests = calls.filter(({ call }) => !containsSensitiveUrlData(call.url) && (call.method === "GET" || (!input.safeMode && input.allowDestructiveActions))).slice(0, 50).map(({ call }) => `  test(${JSON.stringify(safeTestName(`${call.method} ${new URL(call.url).pathname} responds successfully`))}, async ({ request }) => {
    const response = await request.fetch(${JSON.stringify(call.url)}, { method: ${JSON.stringify(call.method)} });
    expect(response.status()).toBeLessThan(500);
  });`).join("\n\n");
  const skipped = calls.filter(({ call }) => containsSensitiveUrlData(call.url) || (call.method !== "GET" && (input.safeMode || !input.allowDestructiveActions))).map(({ call }) => {
    const reason = containsSensitiveUrlData(call.url) ? "sensitive URL data" : "safe mode";
    return `  test.skip(${JSON.stringify(safeTestName(`${call.method} ${new URL(call.url).pathname} skipped: ${reason}`))}, async () => {});`;
  }).join("\n");

  return `import { expect, test } from "@playwright/test";

test.describe("generated api tests", () => {
${tests || "  test.skip(\"no executable api calls discovered\", async () => {});"}
${skipped ? `\n${skipped}` : ""}
});
`;
}
