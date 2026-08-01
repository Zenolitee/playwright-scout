import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const skillPath = resolve(repositoryRoot, "SKILL.md");
const source = await readFile(skillPath, "utf8");
const lines = source.split(/\r?\n/);

if (lines[0] !== "---") throw new Error("SKILL.md must start with YAML frontmatter.");
const endIndex = lines.indexOf("---", 1);
if (endIndex < 0) throw new Error("SKILL.md frontmatter is not closed.");

const fields = new Map();
for (const line of lines.slice(1, endIndex)) {
  if (!line.trim()) continue;
  const match = line.match(/^([a-z][a-z0-9-]*):\s*(.*)$/);
  if (!match) throw new Error(`Invalid frontmatter line: ${line}`);
  fields.set(match[1], match[2].trim());
}

const allowedFields = new Set(["name", "description"]);
for (const field of fields.keys()) {
  if (!allowedFields.has(field)) throw new Error(`Unsupported SKILL.md frontmatter field: ${field}`);
}
if (fields.get("name") !== "playwright-scout") throw new Error("SKILL.md name must be playwright-scout.");
if (!fields.get("description")) throw new Error("SKILL.md description is required.");

console.log(`Skill metadata is valid: ${skillPath}`);
