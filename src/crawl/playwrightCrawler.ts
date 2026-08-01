import { chromium, type Request, type Response } from "@playwright/test";
import { analyzePage } from "../analyze/analyzePage.js";
import type { ApiCallSummary, CrawlResult, QAGeneratorInput } from "./types.js";
import { isSameOrigin, normalizeUrl } from "../utils/url.js";

type QueueItem = { url: string; depth: number };

export async function crawlWithPlaywright(input: QAGeneratorInput): Promise<CrawlResult> {
  const browser = await chromium.launch();
  const origin = new URL(input.url).origin;
  const queue: QueueItem[] = [{ url: normalizeUrl(input.url), depth: 0 }];
  const visited = new Set<string>();
  const pages = [];
  const skippedDestructiveActions: string[] = [];

  try {
    while (queue.length > 0 && pages.length < input.maxPages) {
      const item = queue.shift()!;
      const currentUrl = normalizeUrl(item.url);
      if (visited.has(currentUrl) || item.depth > input.maxDepth || !isSameOrigin(currentUrl, origin)) continue;
      visited.add(currentUrl);

      const context = await browser.newContext(input.storageStateFile ? { storageState: input.storageStateFile } : undefined);
      const page = await context.newPage();
      const apiCalls: ApiCallSummary[] = [];
      const consoleErrors: string[] = [];
      const failedRequests: string[] = [];

      page.on("console", (message) => {
        if (message.type() === "error") consoleErrors.push(message.text());
      });
      page.on("requestfailed", (request) => failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText ?? "failed"}`));
      page.on("response", async (response) => {
        const request = response.request();
        if (isApiLike(request, response)) apiCalls.push(await summarizeApiCall(request, response));
      });

      try {
        await page.goto(currentUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
        await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
        const inventory = await analyzePage(page, page.url(), apiCalls, consoleErrors, failedRequests);
        pages.push(inventory);
        for (const element of [...inventory.buttons, ...inventory.links, ...inventory.tables.flatMap((table) => table.actionButtons)]) {
          if (element.isPotentiallyDestructive) skippedDestructiveActions.push(`${inventory.url}: ${element.text ?? element.name ?? element.href ?? element.tag}`);
        }
        const links = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => (anchor as HTMLAnchorElement).href));
        for (const link of links) {
          const normalized = normalizeUrl(link);
          if (isSameOrigin(normalized, origin) && !visited.has(normalized) && queue.length + pages.length < input.maxPages * 3) {
            queue.push({ url: normalized, depth: item.depth + 1 });
          }
        }
      } catch (error) {
        console.warn(`Failed to crawl ${currentUrl}: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  return { pages, skippedDestructiveActions: [...new Set(skippedDestructiveActions)], crawler: "playwright" };
}

function isApiLike(request: Request, response: Response): boolean {
  const url = request.url();
  const resourceType = request.resourceType();
  const contentType = response.headers()["content-type"] ?? "";
  return resourceType === "fetch" || resourceType === "xhr" || contentType.includes("application/json") || /\/api\//i.test(url);
}

async function summarizeApiCall(request: Request, response: Response): Promise<ApiCallSummary> {
  let responseBodyPreview: string | undefined;
  try {
    const contentType = response.headers()["content-type"] ?? "";
    if (contentType.includes("application/json") || contentType.includes("text/")) {
      responseBodyPreview = (await response.text()).slice(0, 500);
    }
  } catch {
    responseBodyPreview = undefined;
  }
  return {
    method: request.method(),
    url: request.url(),
    status: response.status(),
    resourceType: request.resourceType(),
    requestBodyPreview: request.postData()?.slice(0, 500),
    responseBodyPreview
  };
}
