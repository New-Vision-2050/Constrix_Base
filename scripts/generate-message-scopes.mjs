#!/usr/bin/env node
/**
 * Works out which translation namespaces each part of the app uses, so a page
 * only ships the messages it needs instead of every translation (~500KB).
 *
 * How it works:
 *  - A "scope" is a top-level route folder under app/[locale] (route groups like
 *    "(main)" are walked through), e.g. "(main)/projects" or "(auth)/login".
 *    A scope is only used when its layout.tsx renders
 *    <ScopedIntlProvider scope="..."> with its own path.
 *  - For every scope we follow all imports (static, re-exports, dynamic
 *    import()) starting from every file inside the folder, and collect every
 *    string literal whose first dot-separated part is a top-level message
 *    namespace ("Forums", "Forums.common", t("project.inbox.title"), consts like
 *    TRANSLATION_NAMESPACE = "UserProfile.x" ...). "project.inbox.title"
 *    keeps only "project.inbox"; a bare "project" or `project.${x}` keeps the
 *    whole namespace. This over-collects on purpose: an extra namespace costs
 *    a few KB, a missing one shows raw keys instead of text.
 *  - Debug: WHY=<namespace> [WHY_SCOPE=root|<scope>] prints the import chain
 *    that pulled a namespace in.
 *  - "root" is everything outside the scoped folders (root layout, (main)
 *    layout with sidebar/header, error pages, and any route folder that has no
 *    ScopedIntlProvider yet). The root layout's provider ships these.
 *
 * Output: messages/namespaces.generated.json (git-ignored, rebuilt by
 * predev/prebuild).
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const APP_LOCALE_DIR = path.join(ROOT, "app", "[locale]");
const MESSAGES_DIR = path.join(ROOT, "messages");
const OUT_FILE = path.join(MESSAGES_DIR, "namespaces.generated.json");
const SOURCE_EXT = /\.(tsx?|jsx?|mjs|cjs)$/;

// ---------------------------------------------------------------------------
// Top-level namespace names, read from messages/structure.ts
// ---------------------------------------------------------------------------
function readNamespaces() {
  const file = path.join(MESSAGES_DIR, "structure.ts");
  const sf = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true
  );
  const names = new Set();
  const visit = (node) => {
    if (
      ts.isNewExpression(node) &&
      node.expression.getText(sf) === "MessagesGroup" &&
      node.arguments?.[0] &&
      ts.isObjectLiteralExpression(node.arguments[0])
    ) {
      for (const prop of node.arguments[0].properties) {
        if (!prop.name) continue;
        if (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) {
          names.add(prop.name.text);
        }
      }
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (names.size === 0) {
    throw new Error("Could not read message namespaces from messages/structure.ts");
  }
  return names;
}

// ---------------------------------------------------------------------------
// Module resolution (tsconfig paths: @/*, @i18n/*)
// ---------------------------------------------------------------------------
const tsconfigPath = path.join(ROOT, "tsconfig.json");
const parsedConfig = ts.parseJsonConfigFileContent(
  ts.readConfigFile(tsconfigPath, ts.sys.readFile).config,
  ts.sys,
  ROOT
);
const compilerOptions = parsedConfig.options;
const resolutionCache = ts.createModuleResolutionCache(ROOT, (x) => x, compilerOptions);

function resolveImport(spec, fromFile) {
  const res = ts.resolveModuleName(
    spec,
    fromFile,
    compilerOptions,
    ts.sys,
    resolutionCache
  ).resolvedModule;
  if (!res) return null;
  const file = path.resolve(res.resolvedFileName);
  if (file.includes(`${path.sep}node_modules${path.sep}`)) return null;
  if (file.endsWith(".d.ts")) return null;
  if (!file.startsWith(ROOT)) return null;
  // The message definitions themselves are not "usages".
  if (file.startsWith(MESSAGES_DIR + path.sep)) return null;
  return file;
}

// ---------------------------------------------------------------------------
// Per-file analysis (cached): imports + namespace-looking string literals
// ---------------------------------------------------------------------------
const fileInfoCache = new Map();

function analyzeFile(file, namespaces) {
  if (fileInfoCache.has(file)) return fileInfoCache.get(file);
  const text = fs.readFileSync(file, "utf8");
  const kind = file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);

  // Entries are "ns" (the whole namespace) or "ns.key" (only that
  // second-level key of it, e.g. "project.inbox").
  const used = new Set();
  const consider = (node) => {
    const str = node.text;
    const parts = str.split(".");
    const first = parts[0];
    if (!namespaces.has(first)) return;
    if (parts.length === 1) {
      // A bare word like "stores" is also a route segment or a key inside a
      // namespace. Skip it where it clearly isn't a namespace: as an object
      // key ({ stores: ... }) or a value under a key that isn't about
      // namespaces ({ STORES: "stores" }), an item of an array literal, or the
      // key argument of a translate call (t("stores"), getText("stores", ...)).
      const parent = node.parent;
      if (parent) {
        if (ts.isPropertyAssignment(parent)) {
          if (parent.name === node) return;
          const key = parent.name.getText();
          if (!/namespace|(^|[^a-z])ns([^a-z]|$)/i.test(key)) return;
        }
        if (ts.isArrayLiteralExpression(parent)) return;
        if (
          ts.isCallExpression(parent) &&
          ts.isIdentifier(parent.expression) &&
          /^(t|t[A-Z0-9]\w*|getText)$/.test(parent.expression.text)
        ) {
          return;
        }
      }
      used.add(first);
      return;
    }
    // `project.${x}` or `project.inbox${x}`: the second key isn't known.
    if (parts[1] === "" || (ts.isTemplateHead(node) && parts.length === 2)) {
      used.add(first);
      return;
    }
    used.add(`${first}.${parts[1]}`);
  };

  const imports = new Set();
  const visit = (node) => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node)
    ) {
      consider(node);
    }
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      imports.add(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require")) &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      imports.add(node.arguments[0].text);
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      ts.isStringLiteral(node.moduleReference.expression)
    ) {
      imports.add(node.moduleReference.expression.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);

  const deps = [];
  for (const spec of imports) {
    const resolved = resolveImport(spec, file);
    if (resolved) deps.push(resolved);
  }
  const info = { used, deps };
  fileInfoCache.set(file, info);
  return info;
}

function collectNamespaces(entryFiles, namespaces, label) {
  const seen = new Set();
  const used = new Set();
  const stack = [...entryFiles];
  const parent = new Map();
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const info = analyzeFile(file, namespaces);
    info.used.forEach((n) => used.add(n));
    // Debug: WHY=<namespace> [WHY_SCOPE=root|<scope>] shows why it's included.
    if (
      process.env.WHY &&
      [...info.used].some((u) => u.split(".")[0] === process.env.WHY) &&
      (!process.env.WHY_SCOPE || process.env.WHY_SCOPE === label)
    ) {
      const chain = [];
      for (let f = file; f; f = parent.get(f)) chain.push(path.relative(ROOT, f));
      console.log(`[message-scopes] ${process.env.WHY} <- ${chain.join(" <- ")}`);
    }
    for (const dep of info.deps) {
      if (seen.has(dep)) continue;
      if (!parent.has(dep)) parent.set(dep, file);
      stack.push(dep);
    }
  }
  return simplify(used);
}

/** Drop "ns.key" entries when the whole "ns" is already included. */
function simplify(used) {
  return [...used]
    .filter((u) => !u.includes(".") || !used.has(u.split(".")[0]))
    .sort();
}

// ---------------------------------------------------------------------------
// Route scopes
// ---------------------------------------------------------------------------
function listSourceFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listSourceFiles(full));
    else if (SOURCE_EXT.test(entry.name)) out.push(full);
  }
  return out;
}

const isRouteGroup = (name) => /^\(.*\)$/.test(name);
const toScope = (dir) => path.relative(APP_LOCALE_DIR, dir).split(path.sep).join("/");

/** Top-level route folders, walking through route groups. */
function findScopeDirs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (isRouteGroup(entry.name)) out.push(...findScopeDirs(full));
    else out.push(full);
  }
  return out;
}

function hasScopedProvider(dir) {
  const scope = toScope(dir);
  for (const name of ["layout.tsx", "layout.ts", "layout.jsx", "layout.js"]) {
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    const m = text.match(/<ScopedIntlProvider\s+scope=["']([^"']+)["']/);
    if (!m) return false;
    if (m[1] !== scope) {
      throw new Error(
        `${path.relative(ROOT, file)}: ScopedIntlProvider scope="${m[1]}" should be scope="${scope}"`
      );
    }
    return true;
  }
  return false;
}

function main() {
  const started = Date.now();
  const namespaces = readNamespaces();
  const scopeDirs = findScopeDirs(APP_LOCALE_DIR);

  const scopes = {};
  const unscoped = [];
  for (const dir of scopeDirs) {
    if (!hasScopedProvider(dir)) {
      unscoped.push(dir);
      continue;
    }
    scopes[toScope(dir)] = collectNamespaces(listSourceFiles(dir), namespaces, toScope(dir));
  }

  // Root = every app file that is not inside a scoped folder (layouts, error
  // pages, (main) layout + providers, unscoped route folders) + app/ outside
  // [locale].
  const scopedDirs = scopeDirs.filter((d) => !unscoped.includes(d));
  const rootEntries = listSourceFiles(path.join(ROOT, "app")).filter(
    (f) => !scopedDirs.some((d) => f.startsWith(d + path.sep))
  );
  const root = collectNamespaces(rootEntries, namespaces, "root");

  const output = {
    "//": "Generated by scripts/generate-message-scopes.mjs. Do not edit.",
    root,
    scopes: Object.fromEntries(Object.entries(scopes).sort(([a], [b]) => a.localeCompare(b))),
  };
  const json = JSON.stringify(output, null, 2) + "\n";
  const previous = fs.existsSync(OUT_FILE) ? fs.readFileSync(OUT_FILE, "utf8") : null;
  if (previous !== json) fs.writeFileSync(OUT_FILE, json);

  const ms = Date.now() - started;
  console.log(
    `[message-scopes] ${Object.keys(scopes).length} scoped route folders, root uses ${root.length} entries of ${namespaces.size} namespaces (${ms}ms)`
  );
  if (unscoped.length) {
    console.log(
      `[message-scopes] not scoped (their messages ship on every page): ${unscoped
        .map(toScope)
        .join(", ")}`
    );
  }
}

main();
