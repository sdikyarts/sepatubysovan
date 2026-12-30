import { beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ auth: { handler: () => ({ GET: vi.fn(), PUT: vi.fn(), DELETE: vi.fn(), PATCH: vi.fn(), POST: m.post }) } }));

import { POST } from "./route";

const send = (path: string) => POST(new Request(`https://toko.test/api/auth/${path}`, { method: "POST" }), { params: Promise.resolve({ path: [path] }) });

beforeEach(() => vi.clearAllMocks());

it("drops the cached user after a name change, and keeps the answer", async () => {
  m.post.mockResolvedValue(Response.json({ status: true }));
  const response = await send("update-user");
  expect(response.headers.get("set-cookie")).toMatch(/session_data=; .*Max-Age=0/);
  expect(await response.json()).toEqual({ status: true });
});

it("leaves other answers and failed changes alone", async () => {
  m.post.mockResolvedValue(Response.json({}));
  expect((await send("sign-in/email")).headers.get("set-cookie")).toBeNull();
  m.post.mockResolvedValue(Response.json({}, { status: 400 }));
  expect((await send("update-user")).headers.get("set-cookie")).toBeNull();
});
