import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const fixturePort = Number(process.env.FIXTURE_PORT ?? 4173);
const fixtureUrl = `http://127.0.0.1:${fixturePort}/`;
const outputDir = resolve(repositoryRoot, "tests", "fixture-output");
const serverPath = resolve(repositoryRoot, "tests", "fixture-app", "server.mjs");
const cliPath = resolve(repositoryRoot, "src", "cli.ts");

async function waitForHttp(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // The server may still be starting.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
  }
  throw new Error(`Fixture server did not become ready: ${url}`);
}

function runProcess(command, args, options) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, options);
    let output = "";
    child.stdout?.on("data", (chunk) => {
      output += String(chunk);
      process.stdout.write(chunk);
    });
    child.stderr?.on("data", (chunk) => {
      output += String(chunk);
      process.stderr.write(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => resolvePromise({ code: code ?? 1, output }));
  });
}

await rm(outputDir, { recursive: true, force: true });
const server = spawn(process.execPath, [serverPath], {
  cwd: repositoryRoot,
  env: { ...process.env, HOST: "127.0.0.1", PORT: String(fixturePort) },
  stdio: ["ignore", "pipe", "pipe"]
});

try {
  await waitForHttp(`http://127.0.0.1:${fixturePort}/health`);
  const result = await runProcess(process.execPath, [
    "--import=tsx",
    cliPath,
    "generate",
    "--url",
    fixtureUrl,
    "--mode",
    "full",
    "--max-pages",
    "4",
    "--max-depth",
    "1",
    "--run",
    "--output-dir",
    outputDir
  ], { cwd: repositoryRoot, env: process.env, stdio: ["ignore", "pipe", "pipe"] });

  assert.equal(result.code, 0, `Fixture generation failed.\n${result.output}`);
  const summary = JSON.parse(await readFile(join(outputDir, "qa-results.json"), "utf8"));
  assert.equal(summary.stages.crawl, "completed");
  assert.equal(summary.stages.generation, "completed");
  assert.equal(summary.stages.testExecution, "passed");
  assert.ok(summary.scan.pages >= 3, `Expected at least 3 pages, got ${summary.scan.pages}`);
  assert.ok(summary.scan.forms >= 2, `Expected at least 2 forms, got ${summary.scan.forms}`);
  assert.ok(summary.scan.tables >= 1, `Expected a table, got ${summary.scan.tables}`);
  assert.ok(summary.scan.dialogs >= 1, `Expected a dialog, got ${summary.scan.dialogs}`);
  assert.ok(summary.scan.apiCalls >= 1, `Expected captured API calls, got ${summary.scan.apiCalls}`);
  assert.ok(summary.generatedFiles.includes("qa-report.md"));
  assert.ok(summary.generatedFiles.includes("qa-results.json"));
  assert.match(result.output, /QA Scout completed/);
  assert.match(result.output, /Scan breakdown/);
  assert.match(result.output, /Result locations/);
  assert.match(result.output, /Next step: open .*qa-report\.md/);
  console.log(`Fixture E2E passed: ${summary.scan.pages} pages scanned and generated tests executed.`);
} finally {
  if (server.exitCode === null) {
    server.kill();
    await Promise.race([
      once(server, "close"),
      new Promise((resolvePromise) => setTimeout(resolvePromise, 2_000))
    ]);
  }
}
