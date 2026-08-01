import { spawn } from "node:child_process";
import { resolve } from "node:path";
import type { QAGeneratorInput, RunResult } from "../crawl/types.js";
import { detectPackageManager, execCommand, spawnCommand } from "../dependency/detectPackageManager.js";

export function buildPlaywrightTestArgs(outputDir: string): string[] {
  return ["playwright", "test", "--config", resolve(outputDir, "tests", "playwright.generated.config.ts"), "--workers", "1"];
}

export async function runPlaywrightTests(input: QAGeneratorInput): Promise<RunResult> {
  if (!input.run) return { attempted: false, passed: false };
  const manager = detectPackageManager();
  const [command, ...args] = execCommand(manager, buildPlaywrightTestArgs(input.outputDir));
  const spawnSpec = spawnCommand(command, args);
  const environment = { ...process.env };
  if (input.storageStateFile) environment.QA_SCOUT_STORAGE_STATE = resolve(input.storageStateFile);
  let output = "";
  const exitCode = await new Promise<number>((resolve) => {
    const child = spawn(spawnSpec.command, spawnSpec.args, { env: environment, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (chunk) => {
      output += String(chunk);
      process.stdout.write(chunk);
    });
    child.stderr.on("data", (chunk) => {
      output += String(chunk);
      process.stderr.write(chunk);
    });
    child.on("exit", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(1));
  });
  return { attempted: true, passed: exitCode === 0, exitCode, output: output.slice(-6000) };
}
