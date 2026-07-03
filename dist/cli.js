#!/usr/bin/env node
import { join } from "node:path";
import { defaultInput } from "./config/defaults.js";
import { qaInputSchema } from "./config/schema.js";
import { crawlWebsite } from "./crawl/crawlWebsite.js";
import { detectDependencies } from "./dependency/detectDependencies.js";
import { detectPackageManager } from "./dependency/detectPackageManager.js";
import { installDependencies } from "./dependency/installDependencies.js";
import { writeGeneratedFiles } from "./generate/writeGeneratedFiles.js";
import { generateQaReport } from "./report/generateQaReport.js";
import { repairFailedTests } from "./run/repairFailedTests.js";
import { runPlaywrightTests } from "./run/runPlaywrightTests.js";
import { readOptionalTextFile, writeTextFile } from "./utils/filesystem.js";
import { isProductionUrl } from "./utils/url.js";
async function main() {
    const args = parseArgs(process.argv.slice(2));
    if (args.command !== "generate" || !args.url) {
        printUsage();
        process.exit(args.command === "help" ? 0 : 1);
    }
    const input = qaInputSchema.parse({
        ...defaultInput,
        ...args,
        safeMode: args.safeMode ?? defaultInput.safeMode,
        allowDestructiveActions: args.allowDestructiveActions ?? defaultInput.allowDestructiveActions,
        install: args.install ?? defaultInput.install,
        run: args.run ?? defaultInput.run
    });
    if (isProductionUrl(input.url) && (!input.safeMode || input.allowDestructiveActions)) {
        console.warn("Production-like URL detected. Forcing read-only safe behavior.");
        input.safeMode = true;
        input.allowDestructiveActions = false;
    }
    const dependencies = await detectDependencies();
    if (dependencies.missingRequired.length > 0) {
        if (!input.install) {
            console.error(`Missing required dependency: ${dependencies.missingRequired.join(", ")}. Re-run with --install or install it manually.`);
            process.exit(1);
        }
        await installDependencies(detectPackageManager(), dependencies.missingRequired);
    }
    if (input.install) {
        const optionalToInstall = dependencies.missingOptional.filter((name) => ["crawlee", "tsx", "typescript", "zod"].includes(name));
        if (optionalToInstall.length > 0)
            await installDependencies(detectPackageManager(), optionalToInstall);
    }
    else if (!dependencies.hasCrawlee) {
        console.warn("Optional dependency crawlee is missing. Continuing with the Playwright-only crawler.");
    }
    const hints = await readOptionalTextFile(input.hintsFile);
    const crawl = await crawlWebsite(input, await detectDependencies());
    const generatedFiles = await writeGeneratedFiles(input, crawl, hints);
    const runResult = await runPlaywrightTests(input);
    const repair = await repairFailedTests(runResult);
    const report = generateQaReport(input, crawl, [...generatedFiles, join(input.outputDir, "qa-report.md")], runResult, repair.notes);
    await writeTextFile(join(input.outputDir, "qa-report.md"), report);
    console.log(`Generated ${generatedFiles.length + 1} files in ${input.outputDir}`);
    console.log(`Pages scanned: ${crawl.pages.length}`);
    console.log(`Crawler: ${crawl.crawler}`);
}
function parseArgs(argv) {
    const parsed = { command: argv[0] };
    for (let index = 1; index < argv.length; index += 1) {
        const arg = argv[index];
        const next = argv[index + 1];
        if (arg === "--url")
            parsed.url = takeValue(arg, next, () => index++);
        else if (arg === "--mode")
            parsed.mode = takeValue(arg, next, () => index++);
        else if (arg === "--max-pages")
            parsed.maxPages = Number(takeValue(arg, next, () => index++));
        else if (arg === "--max-depth")
            parsed.maxDepth = Number(takeValue(arg, next, () => index++));
        else if (arg === "--output-dir")
            parsed.outputDir = takeValue(arg, next, () => index++);
        else if (arg === "--auth-file")
            parsed.authFile = takeValue(arg, next, () => index++);
        else if (arg === "--hints-file")
            parsed.hintsFile = takeValue(arg, next, () => index++);
        else if (arg === "--safe-mode")
            parsed.safeMode = true;
        else if (arg === "--allow-destructive-actions")
            parsed.allowDestructiveActions = true;
        else if (arg === "--install")
            parsed.install = true;
        else if (arg === "--run")
            parsed.run = true;
    }
    return parsed;
}
function takeValue(flag, value, advance) {
    if (!value || value.startsWith("--"))
        throw new Error(`${flag} requires a value`);
    advance();
    return value;
}
function printUsage() {
    console.log(`Usage:
  npx playwright-scout generate --url http://localhost:3000

Options:
  --url <url>
  --mode frontend|functionality|backend|full
  --max-pages <number>
  --max-depth <number>
  --safe-mode
  --allow-destructive-actions
  --install
  --run
  --output-dir <dir>
  --auth-file <path>
  --hints-file <path>`);
}
main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
});
