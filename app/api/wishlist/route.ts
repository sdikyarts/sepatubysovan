import { auth } from "@/lib/auth/server";
import { SavedInputError, getWishlist, setWishlist } from "@/lib/saved";

// GET → the signed-in customer's wishlist (product ids). PUT [ids] → replace it.
export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ ids: await getWishlist(session.user.id) });
}

export async function PUT(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { ids } = (await request.json()) as { ids?: unknown };
    return Response.json({ ids: await setWishlist(session.user.id, ids) });
  } catch (error) {
    if (error instanceof SavedInputError || error instanceof SyntaxError) {
      return Response.json({ error: error instanceof SavedInputError ? error.message : "Data tidak valid." }, { status: 400 });
    }
    throw error;
  }
}
