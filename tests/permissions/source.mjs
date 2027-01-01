// Small readers over the source files, shared by the permission tests.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const SOURCE_DIRS = ["app", "components", "hooks", "modules", "services", "utils"];
const SKIP = new Set(["node_modules", ".next", ".git"]);

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.tsx?$/.test(entry.name)) yield path;
  }
}

/** Blanks comments but keeps line numbers. Leaves "https://" inside strings alone. */
const withoutComments = (code) =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

export const read = (path) => readFileSync(join(ROOT, path), "utf8");

export const sourceFiles = SOURCE_DIRS.flatMap((dir) => [
  ...walk(join(ROOT, dir)),
]).map((path) => ({
  path: relative(ROOT, path),
  code: withoutComments(readFileSync(path, "utf8")),
}));

export const lineOf = (code, index) => code.slice(0, index).split("\n").length;

/** The text inside the bracket that opens at `start`. */
export function inside(code, start) {
  const close = { "(": ")", "[": "]", "{": "}" }[code[start]];
  let depth = 0;
  for (let i = start; i < code.length; i++) {
    if (code[i] === code[start]) depth++;
    else if (code[i] === close && --depth === 0) return code.slice(start + 1, i);
  }
  return "";
}

/** Splits "a, [b, c], d(e, f)" into its top-level items. */
export function topLevelItems(text) {
  const items = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if ("([{".includes(char)) depth++;
    if (")]}".includes(char)) depth--;
    if (char === "," && depth === 0) {
      items.push(current);
      current = "";
    } else current += char;
  }
  items.push(current);
  return items.map((item) => item.trim()).filter(Boolean);
}
