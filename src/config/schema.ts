import { z } from "zod";

export const qaInputSchema = z.object({
  url: z.string().url(),
  mode: z.enum(["frontend", "functionality", "backend", "full"]),
  maxPages: z.number().int().positive(),
  maxDepth: z.number().int().nonnegative(),
  safeMode: z.boolean(),
  allowDestructiveActions: z.boolean(),
  install: z.boolean(),
  run: z.boolean(),
  outputDir: z.string().min(1),
  authFile: z.string().optional(),
  storageStateFile: z.string().optional(),
  hintsFile: z.string().optional()
});
