import { spawn } from "node:child_process";
import { detectPackageManager, execCommand } from "../dependency/detectPackageManager.js";
export async function runPlaywrightTests(input) {
    if (!input.run)
        return { attempted: false, passed: false };
    const manager = detectPackageManager();
    const [command, ...args] = execCommand(manager, ["playwright", "test", input.outputDir]);
    let output = "";
    const exitCode = await new Promise((resolve) => {
        const child = spawn(command, args, { shell: true });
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
