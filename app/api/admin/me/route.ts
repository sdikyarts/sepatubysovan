import { requireStaff } from "@/lib/staff";

// The signed-in staff member's role and permissions (403 for customers, 401 signed out).
export async function GET() {
  const staff = await requireStaff();
  if (staff instanceof Response) return staff;
  return Response.json({ user: staff.user, access: staff.access });
}
