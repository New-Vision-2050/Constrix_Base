// Every permission a screen asks for must exist in the backend. A key that
// doesn't exist hides its button from everyone, with no error anywhere.
//
// backend-permission-keys.json is a copy of the backend's list. To refresh it, in the
// backend: php artisan permissions:audit --keys > <this folder>/backend-permission-keys.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { PERMISSIONS } from "../../lib/permissions/permission-names/index.ts";
import { lineOf, sourceFiles } from "./source.mjs";

const backend = new Set(
  JSON.parse(
    readFileSync(new URL("./backend-permission-keys.json", import.meta.url), "utf8")
  )
);

// Asked for by a screen but not in the backend. Each has nothing behind it today.
const NOT_IN_BACKEND = {
  CLIENT_CREATE: "old clients screen, replaced by the DYNAMIC.* sections",
  CLIENT_EXPORT: "old clients screen",
  CLIENT_UPDATE: "old clients screen",
  CLIENT_VIEW: "old clients screen",
  ORGANIZATION_DEPARTMENT_ACTIVATE: "the switch has no API yet",
  ORGANIZATION_MANAGEMENT_ACTIVATE: "the switch has no API yet",
  PROJECT_TERM_CREATE: "the screen shows sample data",
  PROJECT_TERM_DELETE: "the screen shows sample data",
  PROJECT_TERM_UPDATE: "the screen shows sample data",
  ROLE_EXPORT: "roles have no export API",
};

const used = new Map();
const groups = new Map();
for (const { path, code } of sourceFiles) {
  for (const match of code.matchAll(/\bPERMISSIONS((?:\s*\??\.\s*\w+)+)/g)) {
    const names = match[1].split(/\s*\??\.\s*/).filter(Boolean);
    const value = names.reduce((node, name) => node?.[name], PERMISSIONS);
    const place = `${path}:${lineOf(code, match.index)}`;
    if (typeof value === "string") {
      if (!used.has(value)) used.set(value, place);
    } else {
      groups.set(names.join("."), { value, place });
    }
  }
}

it("finds the checks in the source", () => {
  assert.ok(used.size > 200, `only ${used.size} keys found`);
  assert.ok(groups.size > 5, `only ${groups.size} groups found`);
});

it("asks only for permissions that the backend has", () => {
  const unknown = [...used]
    .filter(([key]) => !backend.has(key) && !(key in NOT_IN_BACKEND))
    .map(([key, place]) => `${key} (${place})`);
  assert.deepEqual(unknown, []);
});

it("keeps no exception that is no longer needed", () => {
  const stale = Object.keys(NOT_IN_BACKEND).filter(
    (key) => backend.has(key) || !used.has(key)
  );
  assert.deepEqual(stale, []);
});

it("uses only groups that exist and have a permission in the backend", () => {
  const keysOf = (node) =>
    typeof node === "string" ? [node] : Object.values(node ?? {}).flatMap(keysOf);
  const empty = [...groups]
    .filter(([, { value }]) => !keysOf(value).some((key) => backend.has(key)))
    .map(([name, { place }]) => `${name} (${place})`);
  assert.deepEqual(empty, []);
});
