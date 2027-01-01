// Lets `node --test` load the app's own TypeScript: resolves the "@/" alias and
// extensionless imports. Node strips the types itself, so no test package is needed.
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CANDIDATES = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];
const isFile = (path) => existsSync(path) && statSync(path).isFile();

registerHooks({
  resolve(specifier, context, nextResolve) {
    let base = null;
    if (specifier.startsWith("@/")) {
      base = resolve(ROOT, specifier.slice(2));
    } else if (
      specifier.startsWith(".") &&
      context.parentURL?.startsWith("file:") &&
      !context.parentURL.includes("/node_modules/")
    ) {
      base = resolve(dirname(fileURLToPath(context.parentURL)), specifier);
    }

    const file = base && CANDIDATES.map((end) => base + end).find(isFile);
    return file
      ? nextResolve(pathToFileURL(file).href, context)
      : nextResolve(specifier, context);
  },
});
