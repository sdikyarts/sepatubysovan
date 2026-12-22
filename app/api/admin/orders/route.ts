import { countOrdersByStatus, listAdminOrders } from "@/lib/admin-orders";
import { requireStaff } from "@/lib/staff";

// GET ?status=&q= → orders for the admin list (newest first, up to 100) and counts per status.
export async function GET(request: Request) {
  const staff = await requireStaff("orders.view");
  if (staff instanceof Response) return staff;
  const params = new URL(request.url).searchParams;
  const [orders, counts] = await Promise.all([
    listAdminOrders({ status: params.get("status") ?? undefined, q: params.get("q") ?? undefined }),
    countOrdersByStatus(),
  ]);
  return Response.json({ orders, counts });
}
