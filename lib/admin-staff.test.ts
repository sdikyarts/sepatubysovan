import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";
import { ALL_PERMISSIONS, type StaffAccess } from "./permissions";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
  containsPattern: (t: string) => `%${t}%`,
}));

import { addStaff, changeRole, createRole, deleteRole, listRoles, listStaff, removeStaff, StaffInputError, updateRole } from "./admin-staff";

const owner = { id: "u-owner", access: { roleId: "owner", roleName: "Owner", isOwner: true, permissions: [] } as StaffAccess };
const manager = { id: "u-mgr", access: { roleId: "admin-toko", roleName: "Admin Toko", isOwner: false, permissions: ["staff.manage"] } as StaffAccess };

const ROLES: Record<string, { id: string; is_owner: boolean }> = {
  owner: { id: "owner", is_owner: true },
  "tim-pesanan": { id: "tim-pesanan", is_owner: false },
};

/** A shop with the roles above, `owners` Owners, and the given staff (userId → is owner). */
function shop({ owners = 1, staff = {} as Record<string, boolean>, accounts = {} as Record<string, string> } = {}) {
  const db = createFakeDb();
  db.answer((sql, params) => {
    if (sql.startsWith("select id, is_owner from roles")) return { rows: ROLES[params[0] as string] ? [ROLES[params[0] as string]] : [] };
    if (sql.includes("count(*)::int as n from staff_members s join roles")) return { rows: [{ n: owners }] };
    if (sql.includes("select r.is_owner from staff_members")) return { rows: params[0] as string in staff ? [{ is_owner: staff[params[0] as string] }] : [] };
    if (sql.includes('from neon_auth."user" where lower(email)')) return { rows: accounts[params[0] as string] ? [{ id: accounts[params[0] as string] }] : [] };
    if (sql.startsWith("select role_id from staff_members")) return { rows: params[0] as string in staff ? [{ role_id: "x" }] : [] };
    return undefined;
  });
  fake.current = db;
  return db;
}

const rejects = (promise: Promise<unknown>, message: RegExp) => expect(promise).rejects.toThrow(message);

describe("addStaff", () => {
  beforeEach(() => void shop({ accounts: { "b@test.com": "u-b" }, staff: { "u-a": false } }));

  it("rejects a malformed email", () => rejects(addStaff(owner, "not-an-email", "tim-pesanan"), /email yang valid/));
  it("rejects an unknown role", () => rejects(addStaff(owner, "b@test.com", "nope"), /Pilih role/));
  it("lets only an Owner hand out Owner", () => rejects(addStaff(manager, "b@test.com", "owner"), /Hanya Owner/));
  it("needs an existing account", () => rejects(addStaff(owner, "new@test.com", "tim-pesanan"), /Belum ada akun/));

  it("refuses someone who is already staff", async () => {
    shop({ accounts: { "a@test.com": "u-a" }, staff: { "u-a": false } });
    await rejects(addStaff(owner, "a@test.com", "tim-pesanan"), /sudah staf/);
  });

  it("adds the account with the chosen role, normalising the email", async () => {
    const db = shop({ accounts: { "b@test.com": "u-b" } });
    await addStaff(manager, "  B@Test.com ", "tim-pesanan");
    expect(db.calls.at(-1)).toEqual({ sql: expect.stringContaining("insert into staff_members"), params: ["u-b", "tim-pesanan", "u-mgr"] });
  });
});

describe("changeRole", () => {
  it("keeps at least one Owner", async () => {
    shop({ owners: 1, staff: { "u-owner": true } });
    await rejects(changeRole(owner, "u-owner", "tim-pesanan"), /minimal satu Owner/);
  });

  it("lets a non-Owner neither promote to nor demote from Owner", async () => {
    shop({ owners: 2, staff: { "u-a": false, "u-o2": true } });
    await rejects(changeRole(manager, "u-a", "owner"), /Hanya Owner/);
    await rejects(changeRole(manager, "u-o2", "tim-pesanan"), /Hanya Owner/);
  });

  it("demotes an Owner when another Owner remains", async () => {
    const db = shop({ owners: 2, staff: { "u-o2": true } });
    await changeRole(owner, "u-o2", "tim-pesanan");
    expect(db.statements().at(-1)).toContain("update staff_members set role_id");
  });

  it("reports unknown staff and roles", async () => {
    shop();
    await rejects(changeRole(owner, "ghost", "tim-pesanan"), /Staf tidak ditemukan/);
    await rejects(changeRole(owner, "ghost", "nope"), /Pilih role/);
  });
});

describe("removeStaff", () => {
  it("never removes the last Owner", async () => {
    shop({ owners: 1, staff: { "u-owner": true } });
    await rejects(removeStaff(owner, "u-owner"), /minimal satu Owner/);
  });

  it("lets only an Owner remove another Owner", async () => {
    shop({ owners: 2, staff: { "u-o2": true } });
    await rejects(removeStaff(manager, "u-o2"), /Hanya Owner/);
  });

  it("removes regular staff", async () => {
    const db = shop({ staff: { "u-a": false } });
    await removeStaff(manager, "u-a");
    expect(db.statements().at(-1)).toBe("delete from staff_members where user_id = $1");
  });
});

describe("roles", () => {
  it("validates name, description and permissions", async () => {
    shop();
    await rejects(createRole({ name: " ", permissions: ["orders.view"] }), /Nama role wajib/);
    await rejects(createRole({ name: "x".repeat(41), permissions: ["orders.view"] }), /Nama role wajib/);
    await rejects(createRole({ name: "Gudang", description: "x".repeat(161), permissions: ["orders.view"] }), /Deskripsi/);
    await rejects(createRole({ name: "Gudang", permissions: [] }), /minimal satu izin/);
    await rejects(createRole({ name: "Gudang", permissions: ["launch.rockets"] }), /Izin tidak dikenal/);
  });

  it("picks the first free id and saves the role", async () => {
    const db = shop();
    db.answer((sql, params) =>
      sql.startsWith("select id, is_owner from roles") && ["tim-pesanan", "tim-pesanan-2"].includes(params[0] as string)
        ? { rows: [{ id: params[0], is_owner: false }] }
        : undefined);
    await expect(createRole({ name: "Tim Pesanan", permissions: ["orders.view", "orders.view"] })).resolves.toBe("tim-pesanan-3");
    expect(db.calls.at(-1)?.params).toEqual(["tim-pesanan-3", "Tim Pesanan", "", ["orders.view"]]);
  });

  it("refuses a duplicate role name", async () => {
    const db = shop();
    db.answer((sql) => (sql.includes("lower(name) = lower($1)") ? { rows: [{}] } : undefined));
    await rejects(createRole({ name: "Gudang", permissions: ["orders.view"] }), /Sudah ada role/);
  });

  it("protects the Owner role from edits and deletion", async () => {
    shop();
    await rejects(updateRole("owner", { name: "Bos", permissions: ["orders.view"] }), /tidak bisa diubah/);
    await rejects(deleteRole("owner"), /tidak bisa dihapus/);
  });

  it("won't delete a role that staff still use", async () => {
    const db = shop();
    db.answer((sql, params) => {
      if (sql.startsWith("select id, is_owner from roles")) return { rows: [{ id: params[0], is_owner: false }] };
      if (sql.includes("where role_id = $1")) return { rows: [{ n: 2 }] };
      return undefined;
    });
    await rejects(deleteRole("tim-pesanan"), /masih dipakai 2 staf/);
  });

  it("raises StaffInputError so the UI can show the message", async () => {
    shop();
    await expect(deleteRole("nope")).rejects.toBeInstanceOf(StaffInputError);
  });
});

describe("saving roles", () => {
  const withRole = (extra: (sql: string) => { rows: unknown[] } | undefined) => {
    const db = shop();
    db.answer((sql, params) => (sql.startsWith("select id, is_owner from roles") ? { rows: params[0] === "gudang" ? [{ id: "gudang", is_owner: false }] : [] } : extra(sql)));
    return db;
  };
  const input = { name: " Gudang ", description: "Stok", permissions: ["products.stock"] };

  it("updates the name, description and permissions", async () => {
    const db = withRole(() => undefined);
    await updateRole("gudang", input);
    expect(db.calls.at(-1)).toEqual({ sql: expect.stringContaining("update roles set name"), params: ["gudang", "Gudang", "Stok", ["products.stock"]] });
  });

  it("refuses a name another role uses, or a role that is gone", async () => {
    const db = withRole((sql) => (sql.includes("id <> $2") ? { rows: [{}] } : undefined));
    await rejects(updateRole("gudang", input), /Sudah ada role/);
    await rejects(updateRole("hilang", input), /Role tidak ditemukan/);
    expect(db.statements().some((s) => s.startsWith("update"))).toBe(false);
  });

  it("deletes a role nobody uses", async () => {
    const db = withRole((sql) => (sql.includes("where role_id = $1") ? { rows: [{ n: 0 }] } : undefined));
    await deleteRole("gudang");
    expect(db.calls.at(-1)).toEqual({ sql: "delete from roles where id = $1", params: ["gudang"] });
  });
});

it("reports removing someone who isn't staff", async () => {
  shop();
  await rejects(removeStaff(owner, "ghost"), /Staf tidak ditemukan/);
});

describe("lists", () => {
  it("shows who added each staff member, and names deleted accounts", async () => {
    const at = new Date("2026-12-01T00:00:00Z");
    const row = { user_id: "u-a", name: "Ani", email: "a@test.com", role_id: "owner", role_name: "Owner", is_owner: true, added_by: "Rina", created_at: at };
    shop().answer(() => ({ rows: [row, { ...row, user_id: "u-x", name: null, email: null, added_by: null }] }));
    const [ani, gone] = await listStaff();
    expect(ani).toEqual({ userId: "u-a", name: "Ani", email: "a@test.com", roleId: "owner", roleName: "Owner", isOwner: true, addedBy: "Rina", createdAt: at.toISOString() });
    expect(gone).toMatchObject({ name: "(akun dihapus)", email: "-", addedBy: null });
  });

  it("gives the Owner role every permission and drops ones that no longer exist", async () => {
    const row = { id: "owner", name: "Owner", description: "", permissions: [], is_owner: true, member_count: 1 };
    shop().answer(() => ({ rows: [row, { ...row, id: "gudang", is_owner: false, permissions: ["products.stock", "launch.rockets"] }] }));
    const [ownerRole, gudang] = await listRoles();
    expect(ownerRole.permissions).toEqual(ALL_PERMISSIONS);
    expect(gudang.permissions).toEqual(["products.stock"]);
  });
});
