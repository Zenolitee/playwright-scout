import { readFile } from "node:fs/promises";
import { join } from "node:path";

export type DependencyReport = {
  hasPackageJson: boolean;
  hasPlaywright: boolean;
  hasCrawlee: boolean;
  hasTypeScript: boolean;
  hasTsx: boolean;
  hasZod: boolean;
  missingRequired: string[];
  missingOptional: string[];
};

export async function detectDependencies(cwd = process.cwd()): Promise<DependencyReport> {
  const packageJsonPath = join(cwd, "package.json");
  let parsed: { dependencies?: Record<string, string>; devDependencies?: Record<string, string>; optionalDependencies?: Record<string, string> };
  try {
    parsed = JSON.parse(await readFile(packageJsonPath, "utf8"));
  } catch {
    return {
      hasPackageJson: false,
      hasPlaywright: false,
      hasCrawlee: false,
      hasTypeScript: false,
      hasTsx: false,
      hasZod: false,
      missingRequired: ["@playwright/test"],
      missingOptional: ["crawlee", "tsx", "typescript", "zod"]
    };
  }
  const deps = { ...parsed.dependencies, ...parsed.devDependencies, ...parsed.optionalDependencies };
  const has = (name: string) => Boolean(deps[name]);
  const missingOptional = ["crawlee", "tsx", "typescript", "zod"].filter((name) => !has(name));
  return {
    hasPackageJson: true,
    hasPlaywright: has("@playwright/test"),
    hasCrawlee: has("crawlee"),
    hasTypeScript: has("typescript"),
    hasTsx: has("tsx"),
    hasZod: has("zod"),
    missingRequired: has("@playwright/test") ? [] : ["@playwright/test"],
    missingOptional
  };
}
