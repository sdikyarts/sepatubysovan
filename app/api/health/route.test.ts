// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/api-helpers";

const m = vi.hoisted(() => ({ query: vi.fn(), send: vi.fn(), connection: vi.fn() }));
vi.mock("next/server", () => ({ connection: m.connection }));
vi.mock("@/lib/db", () => ({ db: { query: m.query } }));
vi.mock("@/lib/storage", () => ({ s3: { send: m.send }, UPLOADS_BUCKET: "bucket" }));

import { GET } from "./route";

describe("GET /api/health", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NEON_BRANCH", "dev");
    vi.stubEnv("NEON_AUTH_BASE_URL", "https://auth.test");
    m.query.mockResolvedValue({ rows: [] });
    m.send.mockResolvedValue({});
    fetchMock.mockResolvedValue(new Response("ok"));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("reports 200 when every service is up", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ branch: "dev", postgres: "ok", auth: "ok", storage: "ok" });
    expect(m.connection).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith("https://auth.test/ok");
    expect(m.send.mock.calls[0][0].input).toEqual({ Bucket: "bucket" });
  });

  it("reports 503 with each failure", async () => {
    vi.stubEnv("NEON_BRANCH", undefined);
    m.query.mockRejectedValue(new Error("no db"));
    fetchMock.mockResolvedValue(new Response("x", { status: 502 }));
    m.send.mockRejectedValue("denied");
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ branch: "unknown", postgres: "error: no db", auth: "error: HTTP 502", storage: "error: denied" });
  });
});
