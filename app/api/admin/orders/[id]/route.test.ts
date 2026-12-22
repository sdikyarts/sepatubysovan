// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denied, routeContext, staffSession } from "@/test/api-helpers";

const m = vi.hoisted(() => ({ requireStaff: vi.fn(), getAdminOrder: vi.fn() }));
vi.mock("@/lib/staff", () => ({ requireStaff: m.requireStaff }));
vi.mock("@/lib/admin-orders", () => ({ getAdminOrder: m.getAdminOrder }));

import { GET } from "./route";

const req = new Request("http://localhost/api/admin/orders/SBS-1");

describe("GET /api/admin/orders/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires orders.view", async () => {
    m.requireStaff.mockResolvedValue(denied(403));
    expect((await GET(req, routeContext({ id: "SBS-1" }))).status).toBe(403);
    expect(m.requireStaff).toHaveBeenCalledWith("orders.view");
  });

  it("returns the order", async () => {
    m.requireStaff.mockResolvedValue(staffSession);
    m.getAdminOrder.mockResolvedValue({ id: "SBS-1" });
    const res = await GET(req, routeContext({ id: "SBS-1" }));
    expect(await res.json()).toEqual({ order: { id: "SBS-1" } });
    expect(m.getAdminOrder).toHaveBeenCalledWith("SBS-1");
  });

  it("returns 404 for an unknown order", async () => {
    m.requireStaff.mockResolvedValue(staffSession);
    m.getAdminOrder.mockResolvedValue(null);
    const res = await GET(req, routeContext({ id: "nope" }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Pesanan tidak ditemukan." });
  });
});
