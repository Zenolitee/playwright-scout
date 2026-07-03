import type { Page } from "@playwright/test";
import type { ApiCallSummary, PageInventory } from "../crawl/types.js";
import { pathFromUrl } from "../utils/url.js";
import { extractElements } from "./extractElements.js";
import { inferPageIntent } from "./inferIntent.js";

export async function analyzePage(page: Page, url: string, apiCalls: ApiCallSummary[], consoleErrors: string[], failedRequests: string[]): Promise<PageInventory> {
  const elements = await extractElements(page);
  const base = {
    url,
    path: pathFromUrl(url),
    ...elements,
    apiCalls,
    consoleErrors,
    failedRequests
  };
  const inferred = inferPageIntent(base);
  return {
    ...base,
    inferredIntent: inferred.intent,
    confidence: inferred.confidence
  };
}
