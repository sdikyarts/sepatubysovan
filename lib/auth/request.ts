export type AuthFailure = { code?: string; status?: number };

/**
 * Runs an authClient request and returns what went wrong, or null when it worked. The client
 * throws on failure: `error` on what it throws is the auth service's own { code, status }.
 * A dropped connection has neither, so callers fall through to their general message.
 */
export async function authFailure(request: Promise<unknown>): Promise<AuthFailure | null> {
  try {
    const result = await request;
    return (result as { error?: AuthFailure | null } | null)?.error ?? null;
  } catch (error) {
    const body = (error as { error?: AuthFailure } | null)?.error;
    return { code: body?.code, status: body?.status };
  }
}
