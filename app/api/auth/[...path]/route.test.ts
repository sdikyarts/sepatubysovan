// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import "@/test/api-helpers";

const handlers = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn(), PUT: vi.fn(), DELETE: vi.fn(), PATCH: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ auth: { handler: () => handlers } }));

import * as route from "./route";

describe("/api/auth/[...path]", () => {
  it("re-exports every method handler from Neon Auth", () => {
    expect(route.GET).toBe(handlers.GET);
    expect(route.POST).toBe(handlers.POST);
    expect(route.PUT).toBe(handlers.PUT);
    expect(route.DELETE).toBe(handlers.DELETE);
    expect(route.PATCH).toBe(handlers.PATCH);
  });
});
