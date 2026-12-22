// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denied, jsonRequest, routeContext, staffSession } from "@/test/api-helpers";

const m = vi.hoisted(() => {
  class OrderActionError extends Error {
    constructor(message: string, readonly status = 400) {
      super(message);
    }
  }
  return { requireStaff: vi.fn(), fn: vi.fn(), OrderActionError };
});
vi.mock("@/lib/staff", () => ({ requireStaff: m.requireStaff }));
vi.mock("@/lib/admin-orders", () => ({ updateTracking: m.fn, OrderActionError: m.OrderActionError }));

import { PUT } from "./route";

const body = { courier: "JNE", trackingNumber: "123" };
const call = (b: unknown = body) => PUT(jsonRequest("/api/admin/orders/SBS-1/tracking", "PUT", b), routeContext({ id: "SBS-1" }));

describe("PUT /api/admin/orders/[id]/tracking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.requireStaff.mockResolvedValue(staffSession);
  });

  it("requires a staff session", async () => {
    m.requireStaff.mockResolvedValue(denied(401));
    expect((await call()).status).toBe(401);
    expect(m.requireStaff).toHaveBeenCalledWith("orders.view");
    expect(m.fn).not.toHaveBeenCalled();
  });

  it("calls updateTracking with the actor, id and body", async () => {
    m.fn.mockResolvedValue({ id: "SBS-1" });
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ order: { id: "SBS-1" } });
    expect(m.fn).toHaveBeenCalledWith({ ...staffSession.user, access: staffSession.access }, "SBS-1", body);
  });

  it("maps OrderActionError to its status", async () => {
    m.fn.mockRejectedValue(new m.OrderActionError("Tidak boleh.", 409));
    const res = await call();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "Tidak boleh." });
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await call("{not json");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Data tidak valid." });
  });

  it("rethrows unexpected errors", async () => {
    m.fn.mockRejectedValue(new Error("db down"));
    await expect(call()).rejects.toThrow("db down");
  });
});
