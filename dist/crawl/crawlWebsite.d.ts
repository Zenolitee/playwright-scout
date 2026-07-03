import type { DependencyReport } from "../dependency/detectDependencies.js";
import type { CrawlResult, QAGeneratorInput } from "./types.js";
export declare function crawlWebsite(input: QAGeneratorInput, dependencies: DependencyReport): Promise<CrawlResult>;
