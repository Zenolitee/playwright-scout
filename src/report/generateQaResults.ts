import type { CrawlResult, QAGeneratorInput, RunResult } from "../crawl/types.js";
import { buildQaResultSummary } from "./buildQaResult.js";

export function generateQaResults(
  input: QAGeneratorInput,
  crawl: CrawlResult,
  generatedFiles: string[],
  run: RunResult,
  repairNotes: string[]
): string {
  return `${JSON.stringify(buildQaResultSummary(input, crawl, generatedFiles, run, repairNotes), null, 2)}\n`;
}
