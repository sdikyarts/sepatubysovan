import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
}));
const mocks = vi.hoisted(() => ({ connection: vi.fn(async () => {}), getSession: vi.fn() }));
vi.mock("next/server", () => ({ connection: mocks.connection }));
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: mocks.getSession } }));

import { ALL_PERMISSIONS } from "./permissions";
import { getStaffAccess, getStaffSession, requireStaff } from "./staff";

const user = { id: "u1", name: "Rina", email: "rina@test.com", image: null };

function roleFor(row: { role_id: string; name: string; is_owner: boolean; permissions: string[] } | null) {
  const db = createFakeDb();
  db.answer(() => ({ rows: row ? [row] : [] }));
  fake.current = db;
}

beforeEach(() => {
  mocks.getSession.mockResolvedValue({ data: { user } });
  roleFor({ role_id: "tim", name: "Tim", is_owner: false, permissions: ["orders.view", "made.up"] });
});

describe("getStaffAccess", () => {
  it("is null for customers", async () => {
    roleFor(null);
    expect(await getStaffAccess("u1")).toBeNull();
  });
  it("keeps only known permissions", async () => {
    expect(await getStaffAccess("u1")).toEqual({ roleId: "tim", roleName: "Tim", isOwner: false, permissions: ["orders.view"] });
  });
  it("gives an Owner every permission", async () => {
    roleFor({ role_id: "owner", name: "Owner", is_owner: true, permissions: [] });
    expect((await getStaffAccess("u1"))!.permissions).toEqual(ALL_PERMISSIONS);
  });
});

describe("getStaffSession", () => {
  it("waits for the request before reading the session", async () => {
    const session = await getStaffSession();
    expect(mocks.connection).toHaveBeenCalled();
    expect(session).toEqual({ user: { id: "u1", name: "Rina", email: "rina@test.com" }, access: expect.objectContaining({ roleId: "tim" }) });
  });
  it("is null when signed out", async () => {
    mocks.getSession.mockResolvedValue({ data: null });
    expect(await getStaffSession()).toBeNull();
  });
  it("is null for a customer", async () => {
    roleFor(null);
    expect(await getStaffSession()).toBeNull();
  });
});

describe("requireStaff", () => {
  it("401 when signed out", async () => {
    mocks.getSession.mockResolvedValue({ data: {} });
    expect(((await requireStaff()) as Response).status).toBe(401);
  });
  it("403 for a customer", async () => {
    roleFor(null);
    const res = (await requireStaff()) as Response;
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "Forbidden" });
  });
  it("403 without the permission", async () => expect(((await requireStaff("orders.cancel")) as Response).status).toBe(403));
  it("returns the staff session with the permission", async () => {
    expect(await requireStaff("orders.view")).toMatchObject({ user: { id: "u1" } });
    expect(await requireStaff()).not.toBeInstanceOf(Response);
  });
});
