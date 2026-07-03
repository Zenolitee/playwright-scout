import { z } from "zod";
export declare const qaInputSchema: z.ZodObject<{
    url: z.ZodString;
    mode: z.ZodEnum<["frontend", "functionality", "backend", "full"]>;
    maxPages: z.ZodNumber;
    maxDepth: z.ZodNumber;
    safeMode: z.ZodBoolean;
    allowDestructiveActions: z.ZodBoolean;
    install: z.ZodBoolean;
    run: z.ZodBoolean;
    outputDir: z.ZodString;
    authFile: z.ZodOptional<z.ZodString>;
    hintsFile: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    url: string;
    mode: "frontend" | "functionality" | "backend" | "full";
    maxPages: number;
    maxDepth: number;
    safeMode: boolean;
    allowDestructiveActions: boolean;
    install: boolean;
    run: boolean;
    outputDir: string;
    authFile?: string | undefined;
    hintsFile?: string | undefined;
}, {
    url: string;
    mode: "frontend" | "functionality" | "backend" | "full";
    maxPages: number;
    maxDepth: number;
    safeMode: boolean;
    allowDestructiveActions: boolean;
    install: boolean;
    run: boolean;
    outputDir: string;
    authFile?: string | undefined;
    hintsFile?: string | undefined;
}>;
