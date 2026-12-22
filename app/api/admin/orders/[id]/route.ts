import { getAdminOrder } from "@/lib/admin-orders";
import { requireStaff } from "@/lib/staff";

export async function GET(_request: Request, { params }: RouteContext<"/api/admin/orders/[id]">) {
  const staff = await requireStaff("orders.view");
  if (staff instanceof Response) return staff;
  const order = await getAdminOrder((await params).id);
  return order ? Response.json({ order }) : Response.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
}
