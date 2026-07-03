import type { CrawlResult, QAGeneratorInput } from "./types.js";
import { crawlWithPlaywright } from "./playwrightCrawler.js";
import { analyzePage } from "../analyze/analyzePage.js";
import { isSameOrigin } from "../utils/url.js";
import type { ApiCallSummary, PageInventory } from "./types.js";

export async function crawlWithCrawlee(input: QAGeneratorInput): Promise<CrawlResult> {
  type CrawleeModule = {
    PlaywrightCrawler: new (options: Record<string, unknown>) => {
      run: (requests: string[]) => Promise<void>;
    };
  };
  let crawlee: CrawleeModule;
  try {
    crawlee = (await import("crawlee")) as unknown as CrawleeModule;
  } catch {
    return crawlWithPlaywright(input);
  }

  const origin = new URL(input.url).origin;
  const pages: PageInventory[] = [];
  const skippedDestructiveActions: string[] = [];
  const crawler = new crawlee.PlaywrightCrawler({
    maxRequestsPerCrawl: input.maxPages,
    maxRequestRetries: 1,
    requestHandlerTimeoutSecs: 45,
    launchContext: { launchOptions: { headless: true } },
    async requestHandler(context: {
      page: import("@playwright/test").Page;
      request: { url: string; userData?: { depth?: number } };
      enqueueLinks: (options: Record<string, unknown>) => Promise<void>;
    }) {
      const depth = context.request.userData?.depth ?? 0;
      if (depth > input.maxDepth || !isSameOrigin(context.page.url(), origin)) return;
      const apiCalls: ApiCallSummary[] = [];
      const consoleErrors: string[] = [];
      const failedRequests: string[] = [];
      context.page.on("console", (message) => {
        if (message.type() === "error") consoleErrors.push(message.text());
      });
      context.page.on("requestfailed", (request) => failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText ?? "failed"}`));
      context.page.on("response", (response) => {
        const request = response.request();
        const type = request.resourceType();
        const contentType = response.headers()["content-type"] ?? "";
        if (type === "fetch" || type === "xhr" || contentType.includes("application/json") || /\/api\//i.test(request.url())) {
          apiCalls.push({ method: request.method(), url: request.url(), status: response.status(), resourceType: type, requestBodyPreview: request.postData()?.slice(0, 500) });
        }
      });
      await context.page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
      const inventory = await analyzePage(context.page, context.page.url(), apiCalls, consoleErrors, failedRequests);
      pages.push(inventory);
      for (const element of [...inventory.buttons, ...inventory.links, ...inventory.tables.flatMap((table) => table.actionButtons)]) {
        if (element.isPotentiallyDestructive) skippedDestructiveActions.push(`${inventory.url}: ${element.text ?? element.name ?? element.href ?? element.tag}`);
      }
      if (depth < input.maxDepth) {
        await context.enqueueLinks({
          strategy: "same-origin",
          transformRequestFunction: (request: { userData?: Record<string, unknown> }) => {
            request.userData = { ...(request.userData ?? {}), depth: depth + 1 };
            return request;
          }
        });
      }
    }
  });
  await crawler.run([input.url]);
  return { pages, skippedDestructiveActions: [...new Set(skippedDestructiveActions)], crawler: "crawlee" };
}
