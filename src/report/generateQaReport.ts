import type { CrawlResult, QAGeneratorInput, RunResult } from "../crawl/types.js";
import { buildQaResultSummary, displayArtifactPath } from "./buildQaResult.js";

export function generateQaReport(input: QAGeneratorInput, crawl: CrawlResult, generatedFiles: string[], run: RunResult, repairNotes: string[]): string {
  const summary = buildQaResultSummary(input, crawl, generatedFiles, run, repairNotes);
  const runOutput = summary.run.output?.replace(/```/g, "\\`\\`\\`") ?? "";
  const executionStatus = summary.stages.testExecution === "not-run"
    ? "not run (pass `--run` to execute the generated tests)"
    : summary.stages.testExecution;

  return `# QA Scout Report

> Start here: this report explains what the skill inspected, what it generated, and whether the generated Playwright tests were executed.

## Run Summary

- Target URL: ${summary.target}
- Generated at: ${summary.generatedAt}
- Mode: ${summary.mode}
- Safe mode: ${summary.safeMode ? "enabled" : "disabled"}
- Crawl limit: ${summary.maxPages} pages / depth ${summary.maxDepth}
- Crawler: ${summary.crawler}
- Pages scanned: ${summary.scan.pages}
- Generated test execution: ${executionStatus}
- Primary report: [qa-report.md](qa-report.md)
- Machine-readable results: [qa-results.json](qa-results.json)

## What This Run Did

1. Crawled same-origin pages and inspected visible links, buttons, forms, tables, dialogs, and captured network signals.
2. Inferred likely page purposes and wrote deterministic Playwright tests plus a QA plan.
3. ${summary.stages.testExecution === "not-run" ? "Stopped after generation because `--run` was not provided." : "Ran the generated Playwright tests and captured their result."}
4. Wrote this report and \`qa-results.json\`; failures, console issues, and skipped unsafe actions are summarized below.

## Scan Results

- Forms found: ${summary.scan.forms}
- Buttons found: ${summary.scan.buttons}
- Tables found: ${summary.scan.tables}
- Dialogs/modals found: ${summary.scan.dialogs}
- API/network calls captured: ${summary.scan.apiCalls}
- Console errors captured: ${summary.scan.consoleErrors}
- Failed requests captured: ${summary.scan.failedRequests}

## Inferred Features

${summary.inferredFeatures.map((item) => `- ${item}`).join("\n") || "- None inferred"}

## Output Map

- Tests: [tests/](tests/)
- Crawl inventory: [crawl/discovered-pages.json](crawl/discovered-pages.json)
- QA plan: [qa-test-plan.md](qa-test-plan.md)
- Test artifacts: \`artifacts/\` (created when generated tests run)

### Files Written

${summary.generatedFiles.map((file) => `- [${displayArtifactPath(file)}](${displayArtifactPath(file)})`).join("\n")}

## Skipped And Avoided Actions

${summary.skippedDestructiveActions.length > 0 ? summary.skippedDestructiveActions.map((item) => `- ${item}`).join("\n") : "- No destructive controls detected"}

## Run Results

${run.attempted ? `- Attempted: yes\n- Passed: ${run.passed ? "yes" : "no"}\n- Exit code: ${run.exitCode}` : "- Tests were generated but not run. Pass `--run` to execute them."}

## Failures And Likely Causes

${summary.failures.failedRequests.slice(0, 20).map((item) => `- Failed request: ${item}`).join("\n") || "- No failed network requests captured during crawl."}
${summary.failures.consoleErrors.slice(0, 20).map((item) => `- Console error: ${item}`).join("\n")}

## Test Runner Output

${runOutput ? `\`\`\`text\n${runOutput}\n\`\`\`` : "- No test runner output captured."}

## Repair Notes

${summary.repairNotes.length > 0 ? summary.repairNotes.map((note) => `- ${note}`).join("\n") : "- No repair attempted."}

## Recommended Next Steps

${summary.recommendedNextSteps.map((step) => `- ${step}`).join("\n")}
`;
}
