import type { CrawlResult, QAGeneratorInput } from "../crawl/types.js";
export declare function writeGeneratedFiles(input: QAGeneratorInput, crawl: CrawlResult, hints?: string): Promise<string[]>;
