// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routeContext } from "@/test/api-helpers";

const m = vi.hoisted(() => ({ getSession: vi.fn(), getOrder: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: m.getSession } }));
vi.mock("@/lib/orders", () => ({ getOrder: m.getOrder }));

import { GET } from "./route";

const call = (id: string) => GET(new Request(`http://localhost/api/orders/${id}`), routeContext({ id }));

describe("GET /api/orders/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.getSession.mockResolvedValue({ data: { user: { id: "u-ani" } } });
  });

  it("returns 401 when signed out", async () => {
    m.getSession.mockResolvedValue({ data: null });
    expect((await call("SBS-1")).status).toBe(401);
    expect(m.getOrder).not.toHaveBeenCalled();
  });

  it("returns the customer's order", async () => {
    m.getOrder.mockResolvedValue({ id: "SBS-1" });
    expect(await (await call("SBS-1")).json()).toEqual({ order: { id: "SBS-1" } });
    expect(m.getOrder).toHaveBeenCalledWith("u-ani", "SBS-1");
  });

  it("returns 404 when the order is missing or someone else's", async () => {
    m.getOrder.mockResolvedValue(null);
    expect((await call("SBS-9")).status).toBe(404);
  });
});
