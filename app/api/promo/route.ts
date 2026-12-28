import { auth } from "@/lib/auth/server";
import { checkPromo, PromoError } from "@/lib/promos";

// POST { code, subtotal } → the code's rule, so the checkout can show the discount. Guests may
// check codes too. Placing the order checks the code again with the server's own prices.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const subtotal = Number(body?.subtotal);
  if (typeof body?.code !== "string" || !Number.isFinite(subtotal)) return Response.json({ error: "Data promo tidak valid." }, { status: 400 });
  const { data: session } = await auth.getSession();
  try {
    return Response.json({ promo: await checkPromo({ code: body.code, subtotal, userId: session?.user?.id ?? null }) });
  } catch (error) {
    if (error instanceof PromoError) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
