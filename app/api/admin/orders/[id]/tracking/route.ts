import { OrderActionError, updateTracking } from "@/lib/admin-orders";
import { requireStaff } from "@/lib/staff";

// PUT { courier, trackingNumber } → correct the tracking details of a shipped order.
export async function PUT(request: Request, { params }: RouteContext<"/api/admin/orders/[id]/tracking">) {
  const staff = await requireStaff("orders.view");
  if (staff instanceof Response) return staff;
  try {
    const body = await request.json();
    const order = await updateTracking({ ...staff.user, access: staff.access }, (await params).id, body);
    return Response.json({ order });
  } catch (error) {
    if (error instanceof OrderActionError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return Response.json({ error: "Data tidak valid." }, { status: 400 });
    throw error;
  }
}
