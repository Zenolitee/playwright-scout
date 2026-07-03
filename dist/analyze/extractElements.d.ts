import type { Page } from "@playwright/test";
import type { ElementSummary, FormSummary, TableSummary } from "../crawl/types.js";
export declare function extractElements(page: Page): Promise<{
    title: string;
    headings: string[];
    importantText: string[];
    links: ElementSummary[];
    buttons: ElementSummary[];
    forms: FormSummary[];
    tables: TableSummary[];
    dialogs: ElementSummary[];
}>;
