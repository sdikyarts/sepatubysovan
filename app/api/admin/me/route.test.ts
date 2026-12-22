// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denied, staffSession } from "@/test/api-helpers";

const m = vi.hoisted(() => ({ requireStaff: vi.fn() }));
vi.mock("@/lib/staff", () => ({ requireStaff: m.requireStaff }));

import { GET } from "./route";

describe("GET /api/admin/me", () => {
  beforeEach(() => m.requireStaff.mockReset());

  it("passes the 401/403 response through", async () => {
    m.requireStaff.mockResolvedValue(denied(403));
    expect((await GET()).status).toBe(403);
    expect(m.requireStaff).toHaveBeenCalledWith();
  });

  it("returns the staff user and access", async () => {
    m.requireStaff.mockResolvedValue(staffSession);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: staffSession.user, access: staffSession.access });
  });
});
