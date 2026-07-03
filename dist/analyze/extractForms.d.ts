import type { ElementSummary, FormSummary } from "../crawl/types.js";
export declare function buildFormSummary(raw: {
    action?: string;
    method?: string;
    fields: ElementSummary[];
    submitButtons: ElementSummary[];
    validationMessages: string[];
}): FormSummary;
