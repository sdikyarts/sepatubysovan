// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest } from "@/test/api-helpers";

const m = vi.hoisted(() => {
  class OrderInputError extends Error {}
  return { getSession: vi.fn(), listOrders: vi.fn(), createOrder: vi.fn(), OrderInputError };
});
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: m.getSession } }));
vi.mock("@/lib/orders", () => ({ listOrders: m.listOrders, createOrder: m.createOrder, OrderInputError: m.OrderInputError }));

import { GET, POST } from "./route";

const signedIn = () => m.getSession.mockResolvedValue({ data: { user: { id: "u-ani" } } });
const post = (b: unknown) => POST(jsonRequest("/api/orders", "POST", b));

describe("/api/orders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.getSession.mockResolvedValue({ data: null });
  });

  it("GET returns 401 when signed out", async () => {
    expect((await GET()).status).toBe(401);
  });

  it("GET lists the customer's orders", async () => {
    signedIn();
    m.listOrders.mockResolvedValue([{ id: "SBS-1" }]);
    expect(await (await GET()).json()).toEqual({ orders: [{ id: "SBS-1" }] });
    expect(m.listOrders).toHaveBeenCalledWith("u-ani");
  });

  it("POST returns 401 when signed out", async () => {
    expect((await post({})).status).toBe(401);
    expect(m.createOrder).not.toHaveBeenCalled();
  });

  it("POST creates the order with 201", async () => {
    signedIn();
    m.createOrder.mockResolvedValue({ id: "SBS-2" });
    const res = await post({ items: [] });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ order: { id: "SBS-2" } });
    expect(m.createOrder).toHaveBeenCalledWith("u-ani", { items: [] });
  });

  it("POST maps OrderInputError to 400", async () => {
    signedIn();
    m.createOrder.mockRejectedValue(new m.OrderInputError("Keranjang kosong."));
    const res = await post({});
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Keranjang kosong." });
  });

  it("POST rejects malformed JSON", async () => {
    signedIn();
    const res = await post("{bad");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Data pesanan tidak valid." });
  });

  it("POST rethrows unexpected errors", async () => {
    signedIn();
    m.createOrder.mockRejectedValue(new Error("boom"));
    await expect(post({})).rejects.toThrow("boom");
  });
});
