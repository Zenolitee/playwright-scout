import { existsSync } from "node:fs";
import { join } from "node:path";
export function detectPackageManager(cwd = process.cwd()) {
    if (existsSync(join(cwd, "pnpm-lock.yaml")))
        return "pnpm";
    if (existsSync(join(cwd, "yarn.lock")))
        return "yarn";
    if (existsSync(join(cwd, "bun.lockb")))
        return "bun";
    if (existsSync(join(cwd, "package-lock.json")))
        return "npm";
    return "npm";
}
export function installCommand(manager, packages) {
    switch (manager) {
        case "pnpm":
            return ["pnpm", "add", "-D", ...packages];
        case "yarn":
            return ["yarn", "add", "-D", ...packages];
        case "bun":
            return ["bun", "add", "-d", ...packages];
        case "npm":
        default:
            return ["npm", "install", "-D", ...packages];
    }
}
export function execCommand(manager, args) {
    if (manager === "pnpm")
        return ["pnpm", "exec", ...args];
    if (manager === "yarn")
        return ["yarn", ...args];
    if (manager === "bun")
        return ["bunx", ...args];
    return ["npx", ...args];
}
