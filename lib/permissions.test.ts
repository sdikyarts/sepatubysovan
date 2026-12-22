import { describe, expect, it } from "vitest";
import { ALL_PERMISSIONS, PERMISSION_GROUPS, can, type StaffAccess } from "./permissions";

const role = (permissions: StaffAccess["permissions"], isOwner = false): StaffAccess => ({
  roleId: "test", roleName: "Test", isOwner, permissions,
});

describe("can", () => {
  it("denies everything without staff access", () => {
    expect(can(null, "orders.view")).toBe(false);
  });

  it("allows only the role's own permissions", () => {
    const access = role(["orders.view"]);
    expect(can(access, "orders.view")).toBe(true);
    expect(can(access, "orders.cancel")).toBe(false);
  });

  it("gives the Owner every permission", () => {
    const owner = role([], true);
    expect(ALL_PERMISSIONS.every((p) => can(owner, p))).toBe(true);
  });
});

describe("permission groups", () => {
  it("list every permission exactly once", () => {
    const grouped = PERMISSION_GROUPS.flatMap((g) => g.permissions);
    expect([...grouped].sort()).toEqual([...ALL_PERMISSIONS].sort());
  });
});
