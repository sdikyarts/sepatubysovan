import { auth } from "@/lib/auth/server";
import { getOrder } from "@/lib/orders";

// GET → one of the signed-in customer's orders; someone else's order is "not found".
export async function GET(_request: Request, { params }: RouteContext<"/api/orders/[id]">) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const order = await getOrder(session.user.id, (await params).id);
  return order ? Response.json({ order }) : Response.json({ error: "Not found" }, { status: 404 });
}
