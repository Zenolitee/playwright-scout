import type { DependencyReport } from "../dependency/detectDependencies.js";
import type { CrawlResult, QAGeneratorInput } from "./types.js";
import { crawlWithCrawlee } from "./crawleeCrawler.js";
import { crawlWithPlaywright } from "./playwrightCrawler.js";

export async function crawlWebsite(input: QAGeneratorInput, dependencies: DependencyReport): Promise<CrawlResult> {
  if (dependencies.hasCrawlee) return crawlWithCrawlee(input);
  return crawlWithPlaywright(input);
}
