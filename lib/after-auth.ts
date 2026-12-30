import { useSyncExternalStore } from "react";

type Destination = "/" | "/admin" | "/cart/checkout/detail";

/**
 * Opens a page after signing in or out, with a full page load. A client-side router.push could
 * reuse a page preloaded before the session changed, such as /profil redirecting to /login.
 */
export function openAfterAuth(path: Destination) {
  window.location.assign(path);
}

/** True on /login and /register when the visitor came from checkout (?lanjut=checkout). */
export function cameFromCheckout() {
  return new URLSearchParams(window.location.search).get("lanjut") === "checkout";
}

const neverChanges = () => () => {};

/** "?lanjut=checkout" while the visitor is on the way to checkout, so links between Login and Daftar keep it. */
export function useCheckoutQuery() {
  return useSyncExternalStore(neverChanges, cameFromCheckout, () => false) ? "?lanjut=checkout" : "";
}
