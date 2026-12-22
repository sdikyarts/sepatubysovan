import { expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEON_AUTH_BASE_URL = "https://auth.test";
  process.env.NEON_AUTH_COOKIE_SECRET = "secret";
});
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: (config: unknown) => ({ config }) }));

import { auth } from "./server";

it("configures Neon Auth from the environment", () => {
  expect(auth).toEqual({ config: { baseUrl: "https://auth.test", cookies: { secret: "secret" } } });
});
