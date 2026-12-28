/**
 * Leaves the login or register page with a full page load. A client-side router.push could reuse
 * a page preloaded while signed out, such as /profil redirecting back to /login.
 */
export function leaveAuthPage(path: string) {
  window.location.assign(path);
}

/** The page to return to after login. Only pages on this site count; anything else gives null. */
export function returnPath(redirectTo: string | null, origin: string) {
  if (!redirectTo) return null;
  try {
    const url = new URL(redirectTo, origin);
    return url.origin === origin ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}
