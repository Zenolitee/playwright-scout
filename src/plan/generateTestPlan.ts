import type { CrawlResult, QAGeneratorInput } from "../crawl/types.js";
import { redactSensitiveText } from "../utils/redaction.js";

export function generateTestPlan(input: QAGeneratorInput, crawl: CrawlResult, hints?: string): string {
  const forms = crawl.pages.reduce((count, page) => count + page.forms.length, 0);
  const tables = crawl.pages.reduce((count, page) => count + page.tables.length, 0);
  const buttons = crawl.pages.reduce((count, page) => count + page.buttons.length, 0);
  const intents = crawl.pages.map((page) => `- ${page.path || "/"}: ${page.inferredIntent} (${page.confidence}%)`).join("\n");
  const skipped = crawl.skippedDestructiveActions.length > 0 ? crawl.skippedDestructiveActions.map((item) => `- ${item}`).join("\n") : "- None detected";
  return `# QA Test Plan

Target URL: ${redactSensitiveText(input.url)}
Mode: ${input.mode}
Crawler: ${crawl.crawler}
Safe mode: ${input.safeMode ? "enabled" : "disabled"}
Max pages/depth: ${input.maxPages}/${input.maxDepth}

## Scan Summary

- Pages discovered: ${crawl.pages.length}
- Forms detected: ${forms}
- Buttons detected: ${buttons}
- Tables detected: ${tables}

## Pages And Inferred Intent

${intents || "- No pages discovered"}

## Tests To Generate

- Smoke rendering tests for discovered pages
- Same-origin navigation checks
- Form visibility and safe validation tests
- Table rendering and feature tests
${input.mode === "functionality" || input.mode === "full" ? "- Safe form interactions and GET search workflows" : "- Functionality workflows are not enabled in this mode"}
${input.mode === "backend" || input.mode === "full" ? "- API/network request checks for captured GET calls" : "- Backend/API checks are not enabled in this mode"}
${input.authFile ? "- Auth-oriented login tests from provided auth file" : ""}

## Skipped Destructive Tests

${redactSensitiveText(skipped)}

## Confidence Notes

Intent inference is deterministic and based on route paths, headings, labels, buttons, table headers, API names, and visible text. Lower confidence pages should be reviewed and improved with hints.

## User Hints Needed

${hints ? "Hints file was provided and should be reviewed for domain-specific assertions." : "- Business rules, seed data, and non-destructive test credentials can improve generated tests."}
`;
}
