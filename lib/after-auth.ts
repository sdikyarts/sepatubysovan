/**
 * Opens a page after signing in or out, with a full page load. A client-side router.push could
 * reuse a page preloaded before the session changed, such as /profil redirecting to /login.
 */
export function openAfterAuth(path: "/" | "/admin") {
  window.location.assign(path);
}
