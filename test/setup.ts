import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount rendered components and clear saved cart/wishlist between tests.
afterEach(() => {
  cleanup();
  if (typeof window !== "undefined") window.localStorage.clear(); // node-environment tests have no window
});
