import { auth } from "@/lib/auth/server";

const handler = auth.handler();
export const { GET, PUT, DELETE, PATCH } = handler;

// Neon Auth keeps the signed-in user in this cookie for a few minutes and doesn't renew it when
// the name changes. Dropping it makes the next request load the new name.
const DROP_CACHED_USER = "__Secure-neon-auth.local.session_data=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax";

export async function POST(...args: Parameters<typeof handler.POST>) {
  const response = await handler.POST(...args);
  if (!response.ok || !new URL(args[0].url).pathname.endsWith("/update-user")) return response;
  const headers = new Headers(response.headers);
  headers.append("Set-Cookie", DROP_CACHED_USER);
  return new Response(response.body, { status: response.status, headers });
}
