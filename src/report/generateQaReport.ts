import type { CrawlResult, QAGeneratorInput, RunResult } from "../crawl/types.js";

export function generateQaReport(input: QAGeneratorInput, crawl: CrawlResult, generatedFiles: string[], run: RunResult, repairNotes: string[]): string {
  const forms = crawl.pages.reduce((count, page) => count + page.forms.length, 0);
  const buttons = crawl.pages.reduce((count, page) => count + page.buttons.length, 0);
  const tables = crawl.pages.reduce((count, page) => count + page.tables.length, 0);
  const apiCalls = crawl.pages.reduce((count, page) => count + page.apiCalls.length, 0);
  const failedRequests = crawl.pages.flatMap((page) => page.failedRequests);
  const consoleErrors = crawl.pages.flatMap((page) => page.consoleErrors);
  const features = [...new Set(crawl.pages.map((page) => page.inferredIntent))].map((item) => `- ${item}`).join("\n");

  return `# QA Report

Target URL: ${input.url}
Generated at: ${new Date().toISOString()}
Mode: ${input.mode}
Safe mode: ${input.safeMode ? "enabled" : "disabled"}
Max pages/depth: ${input.maxPages}/${input.maxDepth}
Crawler: ${crawl.crawler}

## Scan Results

- Pages scanned: ${crawl.pages.length}
- Forms found: ${forms}
- Buttons found: ${buttons}
- Tables found: ${tables}
- API/network calls captured: ${apiCalls}
- Console errors captured: ${consoleErrors.length}
- Failed requests captured: ${failedRequests.length}

## Inferred Features

${features || "- None inferred"}

## Generated Files

${generatedFiles.map((file) => `- ${file}`).join("\n")}

## Skipped And Avoided Actions

${crawl.skippedDestructiveActions.length > 0 ? crawl.skippedDestructiveActions.map((item) => `- ${item}`).join("\n") : "- No destructive controls detected"}

## Run Results

${run.attempted ? `- Attempted: yes\n- Passed: ${run.passed ? "yes" : "no"}\n- Exit code: ${run.exitCode}` : "- Tests were generated but not run. Pass --run to execute them."}

## Failures And Likely Causes

${failedRequests.slice(0, 20).map((item) => `- Failed request: ${item}`).join("\n") || "- No failed network requests captured during crawl."}
${consoleErrors.slice(0, 20).map((item) => `- Console error: ${item}`).join("\n")}

## Repair Notes

${repairNotes.length > 0 ? repairNotes.map((note) => `- ${note}`).join("\n") : "- No repair attempted."}

## Recommended Next Steps

- Review low-confidence inferred intents in qa-test-plan.md.
- Add a hints file for domain rules and forbidden workflows.
- Provide a non-production auth file for login-only workflows.
- Run generated tests against local or staging before broadening functionality mode.
`;
}
