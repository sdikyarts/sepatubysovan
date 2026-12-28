import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Signed out unless a test mocks the auth client itself; the navbar on every page asks for the session.
vi.mock("@/lib/auth/client", () => ({ authClient: { useSession: () => ({ data: null, isPending: false }) } }));

// Unmount rendered components and clear saved cart/wishlist between tests.
afterEach(() => {
  cleanup();
  if (typeof window !== "undefined") window.localStorage.clear(); // node-environment tests have no window
});
