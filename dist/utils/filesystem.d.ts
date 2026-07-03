export declare function ensureDir(path: string): Promise<void>;
export declare function writeTextFile(path: string, content: string): Promise<void>;
export declare function readOptionalTextFile(path?: string): Promise<string | undefined>;
