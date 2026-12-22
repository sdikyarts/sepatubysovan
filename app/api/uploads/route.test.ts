// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest } from "@/test/api-helpers";

const m = vi.hoisted(() => ({ getSession: vi.fn(), presignUpload: vi.fn(), presignDownload: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: m.getSession } }));
vi.mock("@/lib/storage", () => ({ presignUpload: m.presignUpload, presignDownload: m.presignDownload }));

import { GET, POST } from "./route";

const get = (key?: string) => GET(new Request(`http://localhost/api/uploads${key === undefined ? "" : `?key=${encodeURIComponent(key)}`}`));

describe("/api/uploads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.getSession.mockResolvedValue({ data: { user: { id: "u-ani" } } });
    m.presignUpload.mockResolvedValue("https://up");
    m.presignDownload.mockResolvedValue("https://down");
  });

  it("POST returns 401 when signed out", async () => {
    m.getSession.mockResolvedValue({ data: null });
    expect((await POST(jsonRequest("/api/uploads", "POST", { contentType: "image/png" }))).status).toBe(401);
  });

  it("POST presigns an upload under the user's folder", async () => {
    const res = await POST(jsonRequest("/api/uploads", "POST", { contentType: "image/webp" }));
    const body = await res.json();
    expect(body.uploadUrl).toBe("https://up");
    expect(body.key).toMatch(/^users\/u-ani\/[0-9a-f-]{36}\.webp$/);
    expect(m.presignUpload).toHaveBeenCalledWith(body.key, "image/webp");
  });

  it.each([[{ contentType: "image/gif" }], [{}], ["{bad"]])("POST rejects %j", async (b) => {
    const res = await POST(jsonRequest("/api/uploads", "POST", b));
    expect(res.status).toBe(400);
    expect(m.presignUpload).not.toHaveBeenCalled();
  });

  it("GET returns 401 when signed out", async () => {
    m.getSession.mockResolvedValue({ data: null });
    expect((await get("users/u-ani/a.png")).status).toBe(401);
  });

  it("GET presigns the user's own file", async () => {
    expect(await (await get("users/u-ani/a.png")).json()).toEqual({ downloadUrl: "https://down" });
    expect(m.presignDownload).toHaveBeenCalledWith("users/u-ani/a.png");
  });

  it.each([["users/u-other/a.png"], [undefined]])("GET forbids key %s", async (key) => {
    expect((await get(key)).status).toBe(403);
    expect(m.presignDownload).not.toHaveBeenCalled();
  });
});
