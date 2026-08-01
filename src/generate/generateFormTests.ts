import type { PageInventory, QAGeneratorInput } from "../crawl/types.js";
import { locatorForElement, safeTestName } from "../utils/selectors.js";

export function generateFormTests(input: QAGeneratorInput, pages: PageInventory[]): string {
  const tests = pages.flatMap((page) => page.forms.map((form, index) => {
    const fields = form.fields.slice(0, 8).map((field) => `    await expect(${locatorForElement(field)}.first()).toBeVisible();`).join("\n");
    const fillableFields = input.mode === "functionality" || input.mode === "full"
      ? form.fields.filter(isFillableField).slice(0, 4)
      : [];
    const safeInteractions = fillableFields.map((field, fieldIndex) => {
      const locator = locatorForElement(field);
      const value = sampleValueForField(field, fieldIndex);
      return `    await ${locator}.first().fill(${JSON.stringify(value)});\n    await expect(${locator}.first()).toHaveValue(${JSON.stringify(value)});`;
    }).join("\n");
    const buttons = form.submitButtons.slice(0, 4).map((button) => {
      const assertion = `    await expect(${locatorForElement(button)}.first()).toBeVisible();`;
      return assertion;
    }).join("\n");
    const skipped = form.submitButtons.some((button) => button.isPotentiallyDestructive);
    const searchSubmit = isSafeSearchForm(input, page, form)
      ? `    await ${locatorForElement(form.submitButtons.find((button) => !button.isPotentiallyDestructive)!)}.first().click();\n    await expect(page.locator("body")).toBeVisible();`
      : "";
    return `  test(${JSON.stringify(safeTestName(`${page.path || "/"} form ${index + 1} exposes ${form.inferredPurpose} controls`))}, async ({ page }) => {
    await page.goto(${JSON.stringify(page.url)}, { waitUntil: "domcontentloaded" });
${fields || "    await expect(page.locator(\"form\").nth(" + index + ")).toBeVisible();"}
${safeInteractions}
${buttons}
${searchSubmit}
${skipped ? "    test.info().annotations.push({ type: \"safe-mode\", description: \"Destructive submit controls were inspected but not executed.\" });" : ""}
  });`;
  })).join("\n\n");

  return `import { expect, test } from "@playwright/test";

test.describe("generated form tests", () => {
${tests || "  test.skip(\"no forms discovered\", async () => {});"}
});
`;
}

function isFillableField(field: PageInventory["forms"][number]["fields"][number]): boolean {
  const type = (field.type ?? "").toLowerCase();
  return ["input", "textarea"].includes(field.tag) && !field.isDisabled && !["button", "checkbox", "file", "hidden", "radio", "reset", "submit"].includes(type);
}

function sampleValueForField(field: PageInventory["forms"][number]["fields"][number], index: number): string {
  const descriptor = `${field.label ?? ""} ${field.name ?? ""} ${field.placeholder ?? ""} ${field.type ?? ""}`.toLowerCase();
  if (field.type === "email" || descriptor.includes("email")) return "qa-scout@example.com";
  if (field.type === "url" || descriptor.includes("url")) return "https://example.com";
  if (field.type === "number") return String(index + 1);
  return field.type === "password" ? "qa-scout-password" : "qa-scout-value";
}

function isSafeSearchForm(input: QAGeneratorInput, page: PageInventory, form: PageInventory["forms"][number]): boolean {
  let sameOriginAction = true;
  if (form.action) {
    try {
      sameOriginAction = new URL(form.action, page.url).origin === new URL(page.url).origin;
    } catch {
      sameOriginAction = false;
    }
  }
  return (input.mode === "functionality" || input.mode === "full")
    && form.inferredPurpose === "search"
    && (form.method ?? "get").toLowerCase() === "get"
    && sameOriginAction
    && form.submitButtons.some((button) => !button.isPotentiallyDestructive);
}
