import type { CrawlResult, QAGeneratorInput, RunResult } from "../crawl/types.js";
export declare function generateQaReport(input: QAGeneratorInput, crawl: CrawlResult, generatedFiles: string[], run: RunResult, repairNotes: string[]): string;
