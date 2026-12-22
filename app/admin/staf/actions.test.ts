// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denied, staffSession } from "@/test/api-helpers";

const m = vi.hoisted(() => {
  class StaffInputError extends Error {}
  return {
    requireStaff: vi.fn(), StaffInputError,
    addStaff: vi.fn(), changeRole: vi.fn(), removeStaff: vi.fn(), createRole: vi.fn(), updateRole: vi.fn(), deleteRole: vi.fn(),
  };
});
vi.mock("@/lib/staff", () => ({ requireStaff: m.requireStaff }));
vi.mock("@/lib/admin-staff", () => ({
  StaffInputError: m.StaffInputError, addStaff: m.addStaff, changeRole: m.changeRole, removeStaff: m.removeStaff,
  createRole: m.createRole, updateRole: m.updateRole, deleteRole: m.deleteRole,
}));

import * as actions from "./actions";

const actor = { id: staffSession.user.id, access: staffSession.access };
const role = { name: "Gudang", description: "", permissions: ["products.stock"] };

describe("staff actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.requireStaff.mockResolvedValue(staffSession);
    for (const fn of [m.addStaff, m.changeRole, m.removeStaff, m.updateRole, m.deleteRole]) fn.mockResolvedValue(undefined);
  });

  it("asks for a new sign-in when the session is gone", async () => {
    m.requireStaff.mockResolvedValue(denied(401));
    expect(await actions.addStaffAction("a@test.com", "r")).toEqual({ ok: false, error: "Sesi berakhir. Masuk lagi." });
    expect(m.requireStaff).toHaveBeenCalledWith("staff.manage");
    expect(m.addStaff).not.toHaveBeenCalled();
  });

  it("refuses without staff.manage", async () => {
    m.requireStaff.mockResolvedValue(denied(403));
    expect(await actions.deleteRoleAction("r")).toEqual({ ok: false, error: "Role Anda tidak punya izin untuk ini." });
  });

  it("passes the actor to staff changes", async () => {
    expect(await actions.addStaffAction("a@test.com", "r1")).toEqual({ ok: true, data: null });
    expect(m.addStaff).toHaveBeenCalledWith(actor, "a@test.com", "r1");
    await actions.changeRoleAction("u2", "r2");
    expect(m.changeRole).toHaveBeenCalledWith(actor, "u2", "r2");
    await actions.removeStaffAction("u3");
    expect(m.removeStaff).toHaveBeenCalledWith(actor, "u3");
  });

  it("manages roles", async () => {
    m.createRole.mockResolvedValue({ id: "r9" });
    expect(await actions.createRoleAction(role)).toEqual({ ok: true, data: { id: "r9" } });
    expect(m.createRole).toHaveBeenCalledWith(role);
    expect(await actions.updateRoleAction("r9", role)).toEqual({ ok: true, data: null });
    expect(m.updateRole).toHaveBeenCalledWith("r9", role);
    expect(await actions.deleteRoleAction("r9")).toEqual({ ok: true, data: null });
    expect(m.deleteRole).toHaveBeenCalledWith("r9");
  });

  it("returns StaffInputError messages", async () => {
    m.removeStaff.mockRejectedValue(new m.StaffInputError("Owner tidak bisa dihapus."));
    expect(await actions.removeStaffAction("u1")).toEqual({ ok: false, error: "Owner tidak bisa dihapus." });
  });

  it("hides unexpected errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    m.changeRole.mockRejectedValue(new Error("db down"));
    expect(await actions.changeRoleAction("u1", "r")).toEqual({ ok: false, error: "Perubahan gagal disimpan. Coba lagi." });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
