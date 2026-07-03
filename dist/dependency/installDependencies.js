import { spawn } from "node:child_process";
import { installCommand } from "./detectPackageManager.js";
export async function installDependencies(manager, packages) {
    if (packages.length === 0)
        return;
    const [command, ...args] = installCommand(manager, packages);
    await new Promise((resolve, reject) => {
        const child = spawn(command, args, { stdio: "inherit", shell: true });
        child.on("exit", (code) => {
            if (code === 0)
                resolve();
            else
                reject(new Error(`${command} ${args.join(" ")} failed with exit code ${code}`));
        });
        child.on("error", reject);
    });
}
