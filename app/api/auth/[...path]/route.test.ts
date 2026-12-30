// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/api-helpers";

const handlers = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn(), PUT: vi.fn(), DELETE: vi.fn(), PATCH: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ auth: { handler: () => handlers } }));

import * as route from "./route";

const post = (path: string) =>
  route.POST(new Request(`https://toko.test/api/auth/${path}`, { method: "POST" }), { params: Promise.resolve({ path: path.split("/") }) });

beforeEach(() => vi.clearAllMocks());

describe("/api/auth/[...path]", () => {
  it("re-exports the method handlers from Neon Auth", () => {
    expect(route.GET).toBe(handlers.GET);
    expect(route.PUT).toBe(handlers.PUT);
    expect(route.DELETE).toBe(handlers.DELETE);
    expect(route.PATCH).toBe(handlers.PATCH);
  });

  it("drops the cached user after a name change, and keeps the answer", async () => {
    handlers.POST.mockResolvedValue(Response.json({ status: true }));
    const response = await post("update-user");
    expect(response.headers.get("set-cookie")).toMatch(/session_data=; .*Max-Age=0/);
    expect(await response.json()).toEqual({ status: true });
  });

  it("passes other answers and failed changes through untouched", async () => {
    const signedIn = Response.json({});
    handlers.POST.mockResolvedValue(signedIn);
    expect(await post("sign-in/email")).toBe(signedIn);
    const refused = Response.json({}, { status: 400 });
    handlers.POST.mockResolvedValue(refused);
    expect(await post("update-user")).toBe(refused);
  });
});
