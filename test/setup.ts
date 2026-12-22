import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount rendered components and clear saved cart/wishlist between tests.
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
