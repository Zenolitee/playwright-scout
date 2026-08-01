import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import test from "node:test";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { PageInventory, QAGeneratorInput } from "../../src/crawl/types.js";
import { inferFormPurpose } from "../../src/analyze/inferIntent.js";
import { generateApiTests } from "../../src/generate/generateApiTests.js";
import { generateAuthTests } from "../../src/generate/generateAuthTests.js";
import { generateFormTests } from "../../src/generate/generateFormTests.js";
import { generateSmokeTests } from "../../src/generate/generateSmokeTests.js";
import { generateQaReport } from "../../src/report/generateQaReport.js";
import { generateQaResults } from "../../src/report/generateQaResults.js";
import { buildQaResultSummary } from "../../src/report/buildQaResult.js";
import { formatQaSummary } from "../../src/report/printQaSummary.js";
import { buildPlaywrightTestArgs } from "../../src/run/runPlaywrightTests.js";
import { containsSensitiveUrlData, redactSensitiveText, redactSensitiveUrl } from "../../src/utils/redaction.js";
import { writeGeneratedFiles } from "../../src/generate/writeGeneratedFiles.js";

const baseInput: QAGeneratorInput = {
  url: "https://example.test/login",
  mode: "frontend",
  maxPages: 1,
  maxDepth: 0,
  safeMode: true,
  allowDestructiveActions: false,
  install: false,
  run: false,
  outputDir: "tests/generated"
};

const basePage: PageInventory = {
  url: "https://example.test/login",
  path: "/login",
  title: "Example",
  headings: ["Login"],
  importantText: [],
  links: [],
  buttons: [],
  forms: [],
  tables: [],
  dialogs: [],
  apiCalls: [],
  consoleErrors: [],
  failedRequests: [],
  inferredIntent: "Authentication login page",
  confidence: 90
};

test("smoke generation escapes route slashes in URL regexes", () => {
  const source = generateSmokeTests(baseInput, [basePage]);

  assert.ok(source.includes("toHaveURL(/\\/login/i)"));
  assert.ok(!source.includes("toHaveURL(//login/)"));
});

test("auth generation escapes expected redirect slashes", () => {
  const source = generateAuthTests({
    loginUrl: "https://example.test/login",
    username: "qa@example.test",
    password: "not-written-to-output",
    expectedRedirect: "/dashboard"
  });

  assert.ok(source.includes("toHaveURL(/\\/dashboard/i)"));
  assert.ok(!source.includes("toHaveURL(//dashboard/)"));
});

test("username and password forms are inferred as login forms", () => {
  assert.deepEqual(inferFormPurpose(["Username", "Password", "Login"], "/authenticate"), {
    purpose: "login",
    confidence: 95
  });
});

test("functionality mode generates non-submitting form interactions", () => {
  const page: PageInventory = {
    ...basePage,
    path: "/profile",
    forms: [{
      inferredPurpose: "generic submission",
      confidence: 45,
      method: "post",
      fields: [{ tag: "input", label: "Email", type: "email", isDisabled: false }],
      submitButtons: [{ tag: "button", text: "Save", isPotentiallyDestructive: false }],
      validationMessages: []
    }]
  };
  const source = generateFormTests({ ...baseInput, mode: "functionality" }, [page]);

  assert.ok(source.includes('.fill("qa-scout@example.com")'));
  assert.ok(source.includes('toHaveValue("qa-scout@example.com")'));
  assert.ok(!source.includes('.click();\n    await expect(page.locator("body"))'));
});

test("API generation is limited to backend-capable modes and skips sensitive URLs", () => {
  const page: PageInventory = {
    ...basePage,
    apiCalls: [
      { method: "GET", url: "https://example.test/api/items?token=secret" },
      { method: "GET", url: "https://example.test/api/items?limit=10" }
    ]
  };
  const frontendSource = generateApiTests(baseInput, [page]);
  const backendSource = generateApiTests({ ...baseInput, mode: "backend" }, [page]);

  assert.ok(frontendSource.includes("backend mode was not selected"));
  assert.ok(backendSource.includes("skipped: sensitive URL data"));
  assert.ok(backendSource.includes("limit=10"));
  assert.ok(!backendSource.includes("token=secret"));
});

test("run mode targets the generated directory as a Playwright test directory", () => {
  const args = buildPlaywrightTestArgs("trial-output-login");

  assert.deepEqual(args.slice(0, 3), ["playwright", "test", "--config"]);
  assert.equal(args[3].endsWith("playwright.generated.config.ts"), true);
});

test("generated output uses a report-first artifact layout", async () => {
  const outputDir = await mkdtemp(join(tmpdir(), "playwright-scout-"));
  try {
    const files = await writeGeneratedFiles(
      { ...baseInput, outputDir },
      { pages: [], skippedDestructiveActions: [], crawler: "playwright" }
    );
    assert.deepEqual(files, [
      "tests/playwright.generated.config.ts",
      "tests/smoke.generated.spec.ts",
      "tests/navigation.generated.spec.ts",
      "tests/forms.generated.spec.ts",
      "tests/tables.generated.spec.ts",
      "tests/auth.generated.spec.ts",
      "tests/api.generated.spec.ts",
      "qa-test-plan.md",
      "crawl/discovered-pages.json"
    ]);
    assert.match(await readFile(join(outputDir, "tests", "playwright.generated.config.ts"), "utf8"), /QA_SCOUT_STORAGE_STATE/);
    const results = JSON.parse(generateQaResults(
      { ...baseInput, outputDir },
      { pages: [], skippedDestructiveActions: [], crawler: "playwright" },
      [...files, "qa-report.md", "qa-results.json"],
      { attempted: false, passed: false },
      []
    )) as { stages: { testExecution: string }; generatedFiles: string[] };
    assert.equal(results.stages.testExecution, "not-run");
    assert.equal(results.generatedFiles[0], "tests/playwright.generated.config.ts");
  } finally {
    await rm(outputDir, { recursive: true, force: true });
  }
});

test("redaction removes secrets from URLs and text", () => {
  assert.equal(containsSensitiveUrlData("https://example.test/api?token=secret"), true);
  assert.match(redactSensitiveUrl("https://example.test/api?token=secret"), /token=%5BREDACTED%5D/);
  assert.equal(redactSensitiveText('password=secret Authorization: Bearer abc123'), "password=[REDACTED] Authorization: Bearer [REDACTED]");
});

test("QA reports include redacted test-runner output", () => {
  const report = generateQaReport(
    baseInput,
    { pages: [], skippedDestructiveActions: [], crawler: "playwright" },
    [],
    { attempted: true, passed: false, exitCode: 1, output: "password=secret\nSyntaxError: generated test" },
    []
  );

  assert.ok(report.includes("SyntaxError: generated test"));
  assert.ok(!report.includes("password=secret"));
  assert.ok(report.includes("password=[REDACTED]"));
  assert.ok(report.includes("What This Run Did"));
  assert.ok(report.includes("qa-results.json"));
});

test("terminal summary includes the scan breakdown and absolute result locations", () => {
  const outputDir = join(tmpdir(), "playwright-scout-summary");
  const input = { ...baseInput, mode: "full" as const, outputDir };
  const summary = buildQaResultSummary(
    input,
    {
      pages: [{
        ...basePage,
        buttons: [{ tag: "button", text: "Open details" }],
        dialogs: [{ tag: "dialog", text: "Details" }]
      }],
      skippedDestructiveActions: ["Delete account"],
      crawler: "playwright"
    },
    ["tests/smoke.generated.spec.ts", "qa-test-plan.md"],
    { attempted: false, passed: false },
    []
  );
  const terminal = formatQaSummary(input, summary);

  assert.ok(terminal.includes("Dialogs/modals found: 1"));
  assert.ok(terminal.includes("Unsafe actions skipped: 1"));
  assert.ok(terminal.includes(`Output directory: ${resolve(outputDir)}`));
  assert.ok(terminal.includes(`QA report: ${resolve(outputDir, "qa-report.md")}`));
  assert.ok(terminal.includes("Test execution: NOT RUN (generation only; pass --run to execute)"));
});
