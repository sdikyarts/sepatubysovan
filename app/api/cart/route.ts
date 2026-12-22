import { auth } from "@/lib/auth/server";
import { SavedInputError, getCart, setCart } from "@/lib/saved";

// GET → the signed-in customer's cart. PUT { items } → replace it.
export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ items: await getCart(session.user.id) });
}

export async function PUT(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { items } = (await request.json()) as { items?: unknown };
    return Response.json({ items: await setCart(session.user.id, items) });
  } catch (error) {
    if (error instanceof SavedInputError || error instanceof SyntaxError) {
      return Response.json({ error: error instanceof SavedInputError ? error.message : "Data tidak valid." }, { status: 400 });
    }
    throw error;
  }
}
