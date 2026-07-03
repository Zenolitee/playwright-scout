import type { PageInventory } from "../crawl/types.js";
export declare function inferPageIntent(page: Omit<PageInventory, "inferredIntent" | "confidence">): {
    intent: string;
    confidence: number;
};
export declare function inferFormPurpose(labels: string[], action?: string): {
    purpose: string;
    confidence: number;
};
