import { join, resolve } from "node:path";
import type { QAGeneratorInput } from "../crawl/types.js";
import type { QaResultSummary } from "./buildQaResult.js";

export function formatQaSummary(input: QAGeneratorInput, summary: QaResultSummary): string {
  const outputDir = resolve(input.outputDir);
  const testFiles = summary.generatedFiles.filter((file) => file.startsWith("tests/") && file.endsWith(".spec.ts"));
  const resultFiles = summary.generatedFiles.filter((file) => file === "qa-report.md" || file === "qa-results.json");
  const supportingFiles = summary.generatedFiles.length - testFiles.length - resultFiles.length;
  const executionStatus = formatExecutionStatus(summary);
  const overallStatus = summary.stages.testExecution === "failed"
    ? "FAILED"
    : summary.stages.testExecution === "passed"
      ? "PASSED"
      : "GENERATED (tests not run)";
  const featureSummary = summary.inferredFeatures.length > 0
    ? summary.inferredFeatures.slice(0, 6).join(", ") + (summary.inferredFeatures.length > 6 ? ` (+${summary.inferredFeatures.length - 6} more)` : "")
    : "none inferred";
  const runArtifactStatus = summary.run.attempted
    ? ""
    : "not created (pass --run to execute generated tests)";
  const generatedFiles = summary.generatedFiles.length > 0
    ? summary.generatedFiles.map((file) => `  - ${resolve(outputDir, file)}`).join("\n")
    : "  - none";

  return `
QA Scout completed
==================
Target: ${summary.target}
Mode: ${summary.mode} | Safe mode: ${summary.safeMode ? "enabled" : "disabled"} | Crawler: ${summary.crawler}
Limits: ${summary.maxPages} pages / depth ${summary.maxDepth}
Status: ${overallStatus}

Scan breakdown
  Pages scanned: ${summary.scan.pages}
  Forms found: ${summary.scan.forms}
  Buttons found: ${summary.scan.buttons}
  Tables found: ${summary.scan.tables}
  Dialogs/modals found: ${summary.scan.dialogs}
  API/network calls captured: ${summary.scan.apiCalls}
  Console errors captured: ${summary.scan.consoleErrors}
  Failed requests captured: ${summary.scan.failedRequests}
  Unsafe actions skipped: ${summary.skippedDestructiveActions.length}
  Inferred features: ${featureSummary}

Generated tests and execution
  Playwright spec files: ${testFiles.length}
  Supporting generated files: ${supportingFiles}
  Report/result files: ${resultFiles.length}
  Test execution: ${executionStatus}
  Exit code: ${summary.run.exitCode === undefined ? "not applicable" : summary.run.exitCode}
  Failure diagnostics: ${summary.failures.failedRequests.length} failed request(s), ${summary.failures.consoleErrors.length} console error(s)
  Repair notes: ${summary.repairNotes.length}

Result locations
  Output directory: ${outputDir}
  QA report: ${join(outputDir, "qa-report.md")}
  JSON results: ${join(outputDir, "qa-results.json")}
  QA test plan: ${join(outputDir, "qa-test-plan.md")}
  Crawl inventory: ${join(outputDir, "crawl", "discovered-pages.json")}
  Generated tests: ${join(outputDir, "tests")}
  Playwright HTML report: ${runArtifactStatus || join(outputDir, "artifacts", "playwright-report", "index.html")}
  Screenshots, traces, and test results: ${runArtifactStatus || join(outputDir, "artifacts", "test-results")}

Output files (${summary.generatedFiles.length})
${generatedFiles}

Next step: open ${join(outputDir, "qa-report.md")} for the complete human-readable report.
`;
}

export function printQaSummary(input: QAGeneratorInput, summary: QaResultSummary): void {
  console.log(formatQaSummary(input, summary));
}

function formatExecutionStatus(summary: QaResultSummary): string {
  if (summary.stages.testExecution === "not-run") return "NOT RUN (generation only; pass --run to execute)";
  return summary.stages.testExecution.toUpperCase();
}
