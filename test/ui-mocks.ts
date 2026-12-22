import { vi } from "vitest";

/** jsdom has no matchMedia; report `matches` for every query. */
export function stubMatchMedia(matches = false) {
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

/** ResizeObserver that never fires (jsdom lacks one). */
export function stubResizeObserver() {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
}
