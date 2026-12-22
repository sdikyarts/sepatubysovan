import { OrderActionError, changeOrderStatus } from "@/lib/admin-orders";
import { requireStaff } from "@/lib/staff";

// POST { from, to, courier?, trackingNumber?, note? } → move the order one step (or cancel it).
export async function POST(request: Request, { params }: RouteContext<"/api/admin/orders/[id]/status">) {
  const staff = await requireStaff("orders.view");
  if (staff instanceof Response) return staff;
  try {
    const body = await request.json();
    const order = await changeOrderStatus({ ...staff.user, access: staff.access }, (await params).id, body);
    return Response.json({ order });
  } catch (error) {
    if (error instanceof OrderActionError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return Response.json({ error: "Data tidak valid." }, { status: 400 });
    throw error;
  }
}
