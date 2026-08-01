import type { AuthConfig } from "../crawl/types.js";
import { regexLiteral } from "../utils/selectors.js";

export function generateAuthTests(auth?: AuthConfig): string {
  if (!auth) {
    return `import { test } from "@playwright/test";

test.describe("generated auth tests", () => {
  test.skip("no auth file provided", async () => {});
});
`;
  }
  return `import { expect, test } from "@playwright/test";

test.describe("generated auth tests", () => {
  test("login form accepts provided test credentials", async ({ page }) => {
    await page.goto(${JSON.stringify(auth.loginUrl)}, { waitUntil: "domcontentloaded" });
    await page.getByLabel(${regexLiteral(auth.usernameSelectorHint ?? "email")}).or(page.getByPlaceholder(${regexLiteral(auth.usernameSelectorHint ?? "email")})).fill(${JSON.stringify(auth.username)});
    await page.getByLabel(${regexLiteral(auth.passwordSelectorHint ?? "password")}).or(page.getByPlaceholder(${regexLiteral(auth.passwordSelectorHint ?? "password")})).fill(process.env.QA_GENERATOR_PASSWORD ?? "");
    await page.getByRole("button", { name: /log ?in|sign ?in|submit/i }).click();
${auth.expectedRedirect ? `    await expect(page).toHaveURL(${regexLiteral(auth.expectedRedirect)});` : "    await expect(page.locator(\"body\")).toBeVisible();"}
  });
});
`;
}
