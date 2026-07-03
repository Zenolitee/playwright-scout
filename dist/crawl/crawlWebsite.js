import { crawlWithCrawlee } from "./crawleeCrawler.js";
import { crawlWithPlaywright } from "./playwrightCrawler.js";
export async function crawlWebsite(input, dependencies) {
    if (dependencies.hasCrawlee)
        return crawlWithCrawlee(input);
    return crawlWithPlaywright(input);
}
