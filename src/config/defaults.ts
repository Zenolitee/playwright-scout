import type { QAGeneratorInput } from "../crawl/types.js";

export const defaultInput: Omit<QAGeneratorInput, "url"> = {
  mode: "frontend",
  maxPages: 30,
  maxDepth: 3,
  safeMode: true,
  allowDestructiveActions: false,
  install: false,
  run: false,
  outputDir: "tests/generated"
};
