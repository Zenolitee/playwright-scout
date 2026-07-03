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
export declare function detectDependencies(cwd?: string): Promise<DependencyReport>;
