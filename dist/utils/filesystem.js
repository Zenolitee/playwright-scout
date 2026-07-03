import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
export async function ensureDir(path) {
    await mkdir(path, { recursive: true });
}
export async function writeTextFile(path, content) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, "utf8");
}
export async function readOptionalTextFile(path) {
    if (!path)
        return undefined;
    try {
        return await readFile(path, "utf8");
    }
    catch {
        return undefined;
    }
}
