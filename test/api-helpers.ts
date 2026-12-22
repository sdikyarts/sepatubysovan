/** Shared helpers for route-handler tests. */
export const jsonRequest = (url: string, method: string, body?: unknown) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });

export const routeContext = <T extends Record<string, string>>(params: T) => ({ params: Promise.resolve(params) });

export const staffSession = { user: { id: "u-staff", name: "Rina", email: "rina@test.com" }, access: { roleId: "r", roleName: "Tim", isOwner: false, permissions: [] } };

export const denied = (status: 401 | 403) => Response.json({ error: status === 401 ? "Unauthorized" : "Forbidden" }, { status });

// test/setup.ts clears window.localStorage after each test, which doesn't exist in the node
// environment these route tests use. Give it a no-op stand-in.
if (typeof globalThis.window === "undefined") {
  Object.defineProperty(globalThis, "window", { value: { localStorage: { clear() {} } }, configurable: true });
}
