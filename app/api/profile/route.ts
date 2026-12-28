import { auth } from "@/lib/auth/server";
import { getProfile, ProfileInputError, saveAddress, savePhone } from "@/lib/profile";

// The signed-in customer's phone and address. Name and email belong to Neon Auth.
export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await getProfile(session.user.id));
}

// PUT { phone } or { address } → the saved value.
export async function PUT(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { phone?: unknown; address?: unknown } | null;
  try {
    if (body?.address !== undefined) return Response.json({ address: await saveAddress(session.user.id, body.address) });
    return Response.json({ phone: await savePhone(session.user.id, body?.phone) });
  } catch (error) {
    if (error instanceof ProfileInputError) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
