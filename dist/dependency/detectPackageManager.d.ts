export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";
export declare function detectPackageManager(cwd?: string): PackageManager;
export declare function installCommand(manager: PackageManager, packages: string[]): string[];
export declare function execCommand(manager: PackageManager, args: string[]): string[];
