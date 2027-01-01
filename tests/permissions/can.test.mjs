import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createCan, createPermissionCheckers } from "../../lib/permissions/can.ts";

const have = (...keys) => keys.map((key) => ({ key }));

describe("createCan", () => {
  const can = createCan(have("A", "B"));

  it("passes a permission the user has and refuses one they don't", () => {
    assert.equal(can("A"), true);
    assert.equal(can("C"), false);
  });

  it("needs all of several arguments", () => {
    assert.equal(can("A", "B"), true);
    assert.equal(can("A", "C"), false);
  });

  it("needs any one of an array", () => {
    assert.equal(can(["C", "B"]), true);
    assert.equal(can(["C", "D"]), false);
    assert.equal(can([]), false);
  });

  it("combines the two", () => {
    assert.equal(can("A", ["C", "B"]), true);
    assert.equal(can("C", ["A", "B"]), false);
  });

  it("matches the whole key only", () => {
    assert.equal(createCan(have("USER_PROFILE_DATA_VIEW"))("USER"), false);
    assert.equal(createCan(have("USER"))("USER_VIEW"), false);
  });

  it("lets whoever may change a thing see it", () => {
    for (const action of ["UPDATE", "DELETE", "EXPORT", "ACTIVATE"]) {
      assert.equal(createCan(have(`BRANCH_${action}`))("BRANCH_LIST"), true);
      assert.equal(createCan(have(`BRANCH_${action}`))("BRANCH_VIEW"), true);
    }
    assert.equal(createCan(have("BRANCH_VIEW"))("BRANCH_LIST"), true);
  });

  it("does not turn adding or seeing into more", () => {
    assert.equal(createCan(have("BRANCH_CREATE"))("BRANCH_LIST"), false);
    assert.equal(createCan(have("BRANCH_LIST"))("BRANCH_VIEW"), false);
    assert.equal(createCan(have("BRANCH_LIST", "BRANCH_VIEW"))("BRANCH_UPDATE"), false);
    assert.equal(createCan(have("BRANCH_UPDATE"))("BRANCH_DELETE"), false);
    assert.equal(createCan(have("BRANCH_UPDATE"))("BRANCH_TYPE_LIST"), false);
  });

  it("hands the list to a custom check", () => {
    assert.equal(can((list) => list.length === 2), true);
  });

  it("refuses when the list is missing", () => {
    assert.equal(createCan(undefined)("A"), false);
    assert.equal(createCan(null)("A"), false);
  });
});

describe("createPermissionCheckers", () => {
  const cases = [
    // isSuperAdmin, isCentralCompany, can passes without the permission
    [false, false, false],
    [false, true, false],
    [true, false, false],
    [true, true, true],
  ];

  for (const [isSuperAdmin, isCentralCompany, passes] of cases) {
    it(`super admin: ${isSuperAdmin}, central company: ${isCentralCompany}`, () => {
      const { can, strictCan } = createPermissionCheckers({
        permissions: have("A"),
        isSuperAdmin,
        isCentralCompany,
      });
      assert.equal(can("A"), true);
      assert.equal(can("MISSING"), passes);
      assert.equal(strictCan("A"), true);
      assert.equal(strictCan("MISSING"), false);
    });
  }

  it("refuses everything when the permissions could not be loaded", () => {
    const { can, strictCan } = createPermissionCheckers({ permissions: null });
    assert.equal(can("A"), false);
    assert.equal(strictCan("A"), false);
  });
});
