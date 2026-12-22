// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest } from "@/test/api-helpers";

const m = vi.hoisted(() => {
  class SavedInputError extends Error {}
  return { getSession: vi.fn(), get: vi.fn(), set: vi.fn(), SavedInputError };
});
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: m.getSession } }));
vi.mock("@/lib/saved", () => ({ getCart: m.get, setCart: m.set, SavedInputError: m.SavedInputError }));

import { GET, PUT } from "./route";

const value = [{ id: "p1", size: "40", qty: 1 }];
const signedIn = () => m.getSession.mockResolvedValue({ data: { user: { id: "u-ani" } } });
const put = (b: unknown) => PUT(jsonRequest("/api/cart", "PUT", b));

describe("/api/cart", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.getSession.mockResolvedValue({ data: null });
  });

  it("GET returns 401 when signed out", async () => {
    expect((await GET()).status).toBe(401);
    expect(m.get).not.toHaveBeenCalled();
  });

  it("GET returns the saved items", async () => {
    signedIn();
    m.get.mockResolvedValue(value);
    expect(await (await GET()).json()).toEqual({ items: value });
    expect(m.get).toHaveBeenCalledWith("u-ani");
  });

  it("PUT returns 401 when signed out", async () => {
    expect((await put({ items: value })).status).toBe(401);
    expect(m.set).not.toHaveBeenCalled();
  });

  it("PUT replaces the items", async () => {
    signedIn();
    m.set.mockResolvedValue(value);
    expect(await (await put({ items: value })).json()).toEqual({ items: value });
    expect(m.set).toHaveBeenCalledWith("u-ani", value);
  });

  it("PUT maps SavedInputError to 400", async () => {
    signedIn();
    m.set.mockRejectedValue(new m.SavedInputError("Terlalu banyak."));
    const res = await put({ items: value });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Terlalu banyak." });
  });

  it("PUT rejects malformed JSON", async () => {
    signedIn();
    const res = await put("{bad");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Data tidak valid." });
  });

  it("PUT rethrows unexpected errors", async () => {
    signedIn();
    m.set.mockRejectedValue(new Error("boom"));
    await expect(put({ items: value })).rejects.toThrow("boom");
  });
});
