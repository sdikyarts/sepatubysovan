// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denied, staffSession } from "@/test/api-helpers";

const m = vi.hoisted(() => ({ requireStaff: vi.fn(), listAdminOrders: vi.fn(), countOrdersByStatus: vi.fn() }));
vi.mock("@/lib/staff", () => ({ requireStaff: m.requireStaff }));
vi.mock("@/lib/admin-orders", () => ({ listAdminOrders: m.listAdminOrders, countOrdersByStatus: m.countOrdersByStatus }));

import { GET } from "./route";

describe("GET /api/admin/orders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.listAdminOrders.mockResolvedValue([{ id: "SBS-1" }]);
    m.countOrdersByStatus.mockResolvedValue({ Dibayar: 1 });
  });

  it("requires orders.view", async () => {
    m.requireStaff.mockResolvedValue(denied(401));
    expect((await GET(new Request("http://localhost/api/admin/orders"))).status).toBe(401);
    expect(m.requireStaff).toHaveBeenCalledWith("orders.view");
    expect(m.listAdminOrders).not.toHaveBeenCalled();
  });

  it("passes the filters and returns orders with counts", async () => {
    m.requireStaff.mockResolvedValue(staffSession);
    const res = await GET(new Request("http://localhost/api/admin/orders?status=Dibayar&q=ani"));
    expect(await res.json()).toEqual({ orders: [{ id: "SBS-1" }], counts: { Dibayar: 1 } });
    expect(m.listAdminOrders).toHaveBeenCalledWith({ status: "Dibayar", q: "ani" });
  });

  it("leaves missing filters undefined", async () => {
    m.requireStaff.mockResolvedValue(staffSession);
    await GET(new Request("http://localhost/api/admin/orders"));
    expect(m.listAdminOrders).toHaveBeenCalledWith({ status: undefined, q: undefined });
  });
});
