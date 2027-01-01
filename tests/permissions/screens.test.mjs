import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inside, lineOf, read, sourceFiles, topLevelItems } from "./source.mjs";

// can(a, b) needs both; can([a, b]) needs either. Listing several where either was
// meant shows the sidebar link and then refuses the page, so "both" must be on purpose.
const NEEDS_ALL = new Set([]);

it("asks for several permissions together only on purpose", () => {
  const found = [];
  for (const { path, code } of sourceFiles) {
    const add = (index, text) => {
      if (topLevelItems(text).length > 1 && !NEEDS_ALL.has(path)) {
        found.push(`${path}:${lineOf(code, index)}`);
      }
    };
    for (const match of code.matchAll(/\bcheck=\{(?=\[)/g)) {
      add(match.index, inside(code, match.index + match[0].length));
    }
    for (const match of code.matchAll(/(?<![\w.])(?:can|strictCan)(?=\()/g)) {
      add(match.index, inside(code, match.index + match[0].length));
    }
    for (const match of code.matchAll(/\bwith(?:Server)?Permissions(?:Page)?(?=\()/g)) {
      const list = topLevelItems(inside(code, match.index + match[0].length))[1];
      if (list?.startsWith("[")) add(match.index, inside(list, 0));
    }
  }
  assert.deepEqual(found, []);
});

describe("a status switch asks for the permission of its own API", () => {
  const switches = {
    "modules/stores/categories/component/the-status.tsx": "ecommerce.category.activate",
    "modules/stores/brands/component/the-status.tsx": "ecommerce.brand.activate",
    "modules/stores/products/add/components/the-status.tsx": "ecommerce.product.activate",
    "modules/stores/social-media/components/the-status.tsx": "ecommerce.socialMedia.activate",
    "modules/stores/payment-methods/components/the-status.tsx": "ecommerce.paymentMethod.activate",
    "modules/content-management-system/setting-founder/component/the-status.tsx": "CMS.founder.update",
    "modules/content-management-system/setting-news/component/the-status.tsx": "CMS.news.update",
  };

  for (const [path, permission] of Object.entries(switches)) {
    it(path, () => {
      const asked = [...read(path).matchAll(/\bcan\(PERMISSIONS\.([\w.]+)\)/g)].map((m) => m[1]);
      assert.deepEqual(asked, [permission]);
    });
  }
});

describe("a menu with an edit and a delete asks for each of them", () => {
  const menus = {
    "modules/user-profile/components/tabs/user-contract/tabs/PersonalData/components/content-manager/BankingDataSection/bank-data/index.tsx":
      "profile.bankInfo",
    "modules/hr-settings-attendance-departure/tabs/attendance-determinants/components/DeterminantSettings/tabs/maps/MapSettingsSection.tsx":
      "attendance.settings",
  };

  for (const [path, feature] of Object.entries(menus)) {
    it(path, () => {
      const asked = [...read(path).matchAll(/\bcan\(PERMISSIONS\.([\w.]+)\)/g)].map((m) => m[1]);
      assert.deepEqual(asked.sort(), [`${feature}.delete`, `${feature}.update`]);
    });
  }
});

it("listens to live updates on private channels only", () => {
  const found = sourceFiles.flatMap(({ path, code }) =>
    [...code.matchAll(/\b(?:echo|instance)\b\s*\??\s*\.channel\(/gi)].map(
      (match) => `${path}:${lineOf(code, match.index)}`,
    ),
  );
  assert.deepEqual(found, []);
});
