import { auth } from "@/lib/auth/server";
import { OrderInputError, createOrder, listOrders } from "@/lib/orders";

// GET → the signed-in customer's orders (empty for a new account).
export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ orders: await listOrders(session.user.id) });
}

// POST → place an order from the checkout. Prices are recalculated on the server.
export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const order = await createOrder(session.user.id, await request.json());
    return Response.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof OrderInputError) return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof SyntaxError) return Response.json({ error: "Data pesanan tidak valid." }, { status: 400 });
    throw error;
  }
}
