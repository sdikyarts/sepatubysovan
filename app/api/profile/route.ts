import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";

// The signed-in customer's extra details (phone), stored in Postgres next to Neon Auth's users.
export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { rows } = await db.query<{ phone: string }>("select phone from customer_profiles where user_id = $1", [session.user.id]);
  return Response.json({ phone: rows[0]?.phone ?? null });
}

export async function PUT(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { phone } = (await request.json().catch(() => ({}))) as { phone?: string };
  const normalized = String(phone ?? "").replace(/[\s-]/g, "");
  if (!/^\+?\d{9,15}$/.test(normalized)) return Response.json({ error: "Nomor telepon tidak valid." }, { status: 400 });
  await db.query(
    `insert into customer_profiles (user_id, phone) values ($1, $2)
     on conflict (user_id) do update set phone = excluded.phone, updated_at = now()`,
    [session.user.id, normalized],
  );
  return Response.json({ phone: normalized });
}
