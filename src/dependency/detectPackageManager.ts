import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

export function detectPackageManager(cwd = process.cwd()): PackageManager {
  if (existsSync(join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(cwd, "yarn.lock"))) return "yarn";
  if (existsSync(join(cwd, "bun.lockb"))) return "bun";
  if (existsSync(join(cwd, "package-lock.json"))) return "npm";
  return "npm";
}

export function installCommand(manager: PackageManager, packages: string[]): string[] {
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

export function execCommand(manager: PackageManager, args: string[]): string[] {
  if (manager === "pnpm") return ["pnpm", "exec", ...args];
  if (manager === "yarn") return ["yarn", ...args];
  if (manager === "bun") return ["bunx", ...args];
  return ["npx", ...args];
}

export function spawnCommand(command: string, args: string[]): { command: string; args: string[] } {
  if (process.platform !== "win32") return { command, args };

  const npmCliName = command === "npm" ? "npm-cli.js" : command === "npx" ? "npx-cli.js" : undefined;
  if (npmCliName) {
    const npmCliPath = join(dirname(process.execPath), "node_modules", "npm", "bin", npmCliName);
    if (existsSync(npmCliPath)) return { command: process.execPath, args: [npmCliPath, ...args] };
  }

  if (/\.(cmd|com|exe)$/i.test(command)) return { command, args };

  const commandLine = [command, ...args].map(quoteCommandLineArgument).join(" ");
  return {
    command: process.env.ComSpec ?? "cmd.exe",
    args: ["/d", "/s", "/c", commandLine]
  };
}

function quoteCommandLineArgument(value: string): string {
  const escaped = value.replace(/%/g, "%%").replace(/"/g, "\"\"");
  return /[\s&|<>^]/.test(escaped) ? "\"" + escaped + "\"" : escaped;
}
