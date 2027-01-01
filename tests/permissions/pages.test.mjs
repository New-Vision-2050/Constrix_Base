// Every page and every table says who may open it, so a new one can't be left open
// by mistake.
import assert from "node:assert/strict";
import { it } from "node:test";
import { lineOf, sourceFiles } from "./source.mjs";

const pages = sourceFiles.filter(({ path }) => /^app\/.*page\.tsx$/.test(path));
const PAGE_GUARD = /\bwith(?:Server)?Permissions(?:Page)?\(/;

// Pages without a guard, each with its reason. `group` folders are left out of the key.
const OPEN_PAGES = {
  "": "sends the visitor to the dashboard or to sign in",
  "[...rest]": "not found page",
  "privacy-policy": "public",
  login: "before signing in",
  "delete-email": "public form",
  "shared-file/[slug]": "opened by people outside, with the share link and its password",
  dashboard: "everyone's landing page",
  "change-password": "the user's own password",
  "view-my-permissions": "the user's own permissions",
  "client-profile": "the user's own profile",
  health: "says that the site is up",
  "attendance-presence": "the user's own attendance",
  "attendance-presence/assigned-task/[id]": "a task given to the user, read only",
  "content-management-system": "sends the visitor to its first screen",
  "create-client": "the section inside asks for its own DYNAMIC.* permission",
  "create-client/[slug]": "the section inside asks for its own DYNAMIC.* permission",
  "client-relations/[slug]": "the section inside asks for its own DYNAMIC.* permission",
  "companies/[slug]": "the section inside asks for its own DYNAMIC.* permission",
  "human-resources/[slug]": "the section inside asks for its own DYNAMIC.* permission",
  "library-docs/[slug]": "the section inside asks for its own DYNAMIC.* permission",
  "settings/[slug]": "the section inside asks for its own DYNAMIC.* permission",
  "users/[slug]": "the section inside asks for its own DYNAMIC.* permission",
  "projects/[id]/notifications": "sends the user to the project page",
  "test-server-page": "developers only, closed in production by its layout",
  "test-pages/image-crop": "developers only, closed in production by its layout",
  "test-pages/table-layout": "developers only, closed in production by its layout",
};

const routeOf = (path) =>
  path
    .replace(/^app\//, "")
    .replace(/\/?page\.tsx$/, "")
    .split("/")
    .filter((part) => part !== "[locale]" && !/^\(.*\)$/.test(part))
    .join("/");

it("finds the pages", () => {
  assert.ok(pages.length > 60, `only ${pages.length} pages found`);
});

it("guards every page that isn't open on purpose", () => {
  const open = pages
    .filter(({ path, code }) => !PAGE_GUARD.test(code) && !(routeOf(path) in OPEN_PAGES))
    .map(({ path }) => path);
  assert.deepEqual(open, []);
});

it("keeps no open page that has gone or has a guard now", () => {
  const unguarded = new Set(
    pages.filter(({ code }) => !PAGE_GUARD.test(code)).map(({ path }) => routeOf(path))
  );
  const stale = Object.keys(OPEN_PAGES).filter((route) => !unguarded.has(route));
  assert.deepEqual(stale, []);
});

it("says for every table who may export it", () => {
  // The table shows its export button to everyone when nothing is said.
  const silent = [];
  for (const { path, code } of sourceFiles) {
    if (!/\btableId\b/.test(code) || /^modules\/table\/|_mock/.test(path)) continue;
    for (const match of code.matchAll(/\btableId\s*[:,]/g)) {
      if (!/\bcolumns\b/.test(code) || !/\burl\s*[:,]/.test(code)) continue;
      if (!/\benableExport\b/.test(code)) silent.push(`${path}:${lineOf(code, match.index)}`);
    }
  }
  assert.deepEqual(silent, []);
});

it("has no export button that does nothing", () => {
  const empty = [];
  for (const { path, code } of sourceFiles) {
    for (const match of code.matchAll(/\bonExport\s*[:=]\s*\{?\s*(?:async\s*)?\([^)]*\)\s*=>\s*\{\s*\}/g)) {
      empty.push(`${path}:${lineOf(code, match.index)}`);
    }
  }
  assert.deepEqual(empty, []);
});
