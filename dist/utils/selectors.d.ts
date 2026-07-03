import type { ElementSummary } from "../crawl/types.js";
export declare function isPotentiallyDestructive(text?: string): boolean;
export declare function locatorForElement(element: ElementSummary): string;
export declare function regexLiteral(value: string): string;
export declare function safeTestName(value: string): string;
