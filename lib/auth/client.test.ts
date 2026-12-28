import { expect, it, vi } from "vitest";
vi.unmock("@/lib/auth/client"); // test/setup.ts replaces it everywhere else

vi.mock("@neon/auth/next", () => ({ createAuthClient: (...args: unknown[]) => ({ args }) }));

import { authClient } from "./client";

it("creates the browser auth client with defaults (same-origin /api/auth proxy)", () => {
  expect(authClient).toEqual({ args: [] });
});
