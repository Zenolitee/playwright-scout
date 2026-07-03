import { join } from "node:path";
import { readFile } from "node:fs/promises";
import type { AuthConfig, CrawlResult, QAGeneratorInput } from "../crawl/types.js";
import { generateTestPlan } from "../plan/generateTestPlan.js";
import { generateApiTests } from "./generateApiTests.js";
import { generateAuthTests } from "./generateAuthTests.js";
import { generateFormTests } from "./generateFormTests.js";
import { generateNavigationTests } from "./generateNavigationTests.js";
import { generateSmokeTests } from "./generateSmokeTests.js";
import { generateTableTests } from "./generateTableTests.js";
import { writeTextFile } from "../utils/filesystem.js";

export async function writeGeneratedFiles(input: QAGeneratorInput, crawl: CrawlResult, hints?: string): Promise<string[]> {
  const auth = await readAuth(input.authFile);
  const files = [
    ["smoke.generated.spec.ts", generateSmokeTests(input, crawl.pages)],
    ["navigation.generated.spec.ts", generateNavigationTests(crawl.pages)],
    ["forms.generated.spec.ts", generateFormTests(input, crawl.pages)],
    ["tables.generated.spec.ts", generateTableTests(crawl.pages)],
    ["auth.generated.spec.ts", generateAuthTests(auth)],
    ["api.generated.spec.ts", generateApiTests(input, crawl.pages)],
    ["qa-test-plan.md", generateTestPlan(input, crawl, hints)],
    ["discovered-pages.json", `${JSON.stringify(crawl.pages, null, 2)}\n`]
  ] as const;
  const written: string[] = [];
  for (const [fileName, content] of files) {
    const path = join(input.outputDir, fileName);
    await writeTextFile(path, content);
    written.push(path);
  }
  return written;
}

async function readAuth(path?: string): Promise<AuthConfig | undefined> {
  if (!path) return undefined;
  const raw = JSON.parse(await readFile(path, "utf8")) as AuthConfig;
  return { ...raw, password: "***" };
}
