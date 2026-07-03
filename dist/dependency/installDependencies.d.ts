import { type PackageManager } from "./detectPackageManager.js";
export declare function installDependencies(manager: PackageManager, packages: string[]): Promise<void>;
