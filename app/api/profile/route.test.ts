// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest } from "@/test/api-helpers";

const m = vi.hoisted(() => ({ getSession: vi.fn(), query: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: m.getSession } }));
vi.mock("@/lib/db", () => ({ db: { query: m.query } }));

import { GET, PUT } from "./route";

const put = (b: unknown) => PUT(jsonRequest("/api/profile", "PUT", b));

describe("/api/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.getSession.mockResolvedValue({ data: { user: { id: "u-ani" } } });
    m.query.mockResolvedValue({ rows: [] });
  });

  it("GET returns 401 when signed out", async () => {
    m.getSession.mockResolvedValue({ data: null });
    expect((await GET()).status).toBe(401);
  });

  it("GET returns the stored phone", async () => {
    m.query.mockResolvedValueOnce({ rows: [{ phone: "08123456789", address: null }] });
    expect(await (await GET()).json()).toEqual({ phone: "08123456789", address: null });
    expect(m.query).toHaveBeenCalledWith(expect.stringContaining("customer_profiles"), ["u-ani"]);
  });

  it("GET returns null without a profile", async () => {
    expect(await (await GET()).json()).toEqual({ phone: null, address: null });
  });

  it("PUT returns 401 when signed out", async () => {
    m.getSession.mockResolvedValue({ data: null });
    expect((await put({ phone: "08123456789" })).status).toBe(401);
  });

  it("PUT normalizes and saves the phone", async () => {
    const res = await put({ phone: "+62 812-3456-789" });
    expect(await res.json()).toEqual({ phone: "+628123456789" });
    expect(m.query).toHaveBeenCalledWith(expect.stringContaining("insert into customer_profiles"), ["u-ani", "+628123456789"]);
  });

  it.each([["abc"], ["123"], [undefined]])("PUT rejects %s", async (phone) => {
    const res = await put({ phone });
    expect(res.status).toBe(400);
    expect(m.query).not.toHaveBeenCalled();
  });

  it("PUT treats malformed JSON as a missing phone", async () => {
    expect((await put("{bad")).status).toBe(400);
  });

  const address = { street: "Jl. Mawar 1", province: "Jawa Tengah", city: "Semarang", district: "Tembalang", postalCode: "50275", note: "" };

  it("GET falls back to the latest order's address until one is saved", async () => {
    m.query.mockImplementation(async (sql: string) => ({ rows: sql.includes("from orders") ? [{ address }] : [{ phone: null, address: null }] }));
    expect(await (await GET()).json()).toEqual({ phone: null, address });
  });

  it("PUT trims and saves an address, leaving the phone alone", async () => {
    const res = await put({ address: { ...address, city: " Semarang ", note: undefined, extra: "x" } });
    expect(await res.json()).toEqual({ address });
    expect(m.query).toHaveBeenCalledTimes(1);
    expect(m.query).toHaveBeenCalledWith(expect.stringContaining("address = excluded.address"), ["u-ani", address]);
  });

  it.each([
    [{ ...address, street: " " }, "Lengkapi"],
    [{ ...address, postalCode: "123" }, "Kode pos"],
    [{ ...address, note: "x".repeat(201) }, "maksimal 200"],
    [null, "Lengkapi"],
    ["Jl. Mawar", "Lengkapi"],
  ])("PUT rejects address %#", async (value, message) => {
    const res = await put({ address: value });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(message);
    expect(m.query).not.toHaveBeenCalled();
  });
});
