import type { DependencyReport } from "../dependency/detectDependencies.js";
import type { CrawlResult, QAGeneratorInput } from "./types.js";
import { crawlWithCrawlee } from "./crawleeCrawler.js";
import { crawlWithPlaywright } from "./playwrightCrawler.js";

export async function crawlWebsite(input: QAGeneratorInput, dependencies: DependencyReport): Promise<CrawlResult> {
  // Playwright owns storage-state loading. Falling back here avoids silently
  // crawling an authenticated target as an anonymous user through Crawlee.
  if (dependencies.hasCrawlee && !input.storageStateFile) return crawlWithCrawlee(input);
  return crawlWithPlaywright(input);
}
