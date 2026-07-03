import type { Page } from "@playwright/test";
import type { ApiCallSummary, PageInventory } from "../crawl/types.js";
export declare function analyzePage(page: Page, url: string, apiCalls: ApiCallSummary[], consoleErrors: string[], failedRequests: string[]): Promise<PageInventory>;
