import type { RunResult } from "../crawl/types.js";
export declare function repairFailedTests(result: RunResult): Promise<{
    attempted: boolean;
    notes: string[];
}>;
