import type { CrawlResult, QAGeneratorInput, QAMode, RunResult } from "../crawl/types.js";
import { redactSensitiveText, redactSensitiveUrl } from "../utils/redaction.js";

export type QaExecutionStatus = "not-run" | "passed" | "failed";

export type QaResultSummary = {
  schemaVersion: 1;
  generatedAt: string;
  target: string;
  mode: QAMode;
  safeMode: boolean;
  maxPages: number;
  maxDepth: number;
  crawler: CrawlResult["crawler"];
  stages: {
    crawl: "completed";
    generation: "completed";
    testExecution: QaExecutionStatus;
    reporting: "completed";
  };
  scan: {
    pages: number;
    forms: number;
    buttons: number;
    tables: number;
    dialogs: number;
    apiCalls: number;
    consoleErrors: number;
    failedRequests: number;
  };
  inferredFeatures: string[];
  skippedDestructiveActions: string[];
  generatedFiles: string[];
  run: {
    attempted: boolean;
    passed: boolean;
    exitCode?: number;
    output?: string;
  };
  failures: {
    failedRequests: string[];
    consoleErrors: string[];
  };
  repairNotes: string[];
  recommendedNextSteps: string[];
};

export function buildQaResultSummary(
  input: QAGeneratorInput,
  crawl: CrawlResult,
  generatedFiles: string[],
  run: RunResult,
  repairNotes: string[]
): QaResultSummary {
  const failedRequests = crawl.pages.flatMap((page) => page.failedRequests);
  const consoleErrors = crawl.pages.flatMap((page) => page.consoleErrors);
  const testExecution: QaExecutionStatus = !run.attempted ? "not-run" : run.passed ? "passed" : "failed";

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    target: redactSensitiveUrl(input.url),
    mode: input.mode,
    safeMode: input.safeMode,
    maxPages: input.maxPages,
    maxDepth: input.maxDepth,
    crawler: crawl.crawler,
    stages: {
      crawl: "completed",
      generation: "completed",
      testExecution,
      reporting: "completed"
    },
    scan: {
      pages: crawl.pages.length,
      forms: crawl.pages.reduce((count, page) => count + page.forms.length, 0),
      buttons: crawl.pages.reduce((count, page) => count + page.buttons.length, 0),
      tables: crawl.pages.reduce((count, page) => count + page.tables.length, 0),
      dialogs: crawl.pages.reduce((count, page) => count + page.dialogs.length, 0),
      apiCalls: crawl.pages.reduce((count, page) => count + page.apiCalls.length, 0),
      consoleErrors: consoleErrors.length,
      failedRequests: failedRequests.length
    },
    inferredFeatures: [...new Set(crawl.pages.map((page) => page.inferredIntent))],
    skippedDestructiveActions: crawl.skippedDestructiveActions.slice(0, 100).map(redactSensitiveText),
    generatedFiles: generatedFiles.map(displayArtifactPath),
    run: {
      attempted: run.attempted,
      passed: run.passed,
      ...(run.exitCode === undefined ? {} : { exitCode: run.exitCode }),
      ...(run.output ? { output: redactSensitiveText(run.output) } : {})
    },
    failures: {
      failedRequests: failedRequests.slice(0, 100).map(redactSensitiveText),
      consoleErrors: consoleErrors.slice(0, 100).map(redactSensitiveText)
    },
    repairNotes: repairNotes.map(redactSensitiveText),
    recommendedNextSteps: [
      "Review low-confidence inferred intents in qa-test-plan.md.",
      "Add a hints file for domain rules and forbidden workflows.",
      "Provide a non-production auth file for login-only workflows.",
      "Run generated tests against local or staging before broadening functionality mode."
    ]
  };
}

export function displayArtifactPath(path: string): string {
  return path.replaceAll("\\", "/").replace(/^\.\//, "");
}
