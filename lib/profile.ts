import "server-only";
import { db } from "@/lib/db";
import type { Address } from "@/lib/orders";

// Customer details that Neon Auth's user record doesn't hold.

export class ProfileInputError extends Error {}

export type Profile = { phone: string | null; address: Address | null };

/** `address` is the saved one; until the customer saves one, it's the address of their latest order. */
export async function getProfile(userId: string): Promise<Profile> {
  const [saved, ordered] = await Promise.all([
    db.query<Profile>("select phone, address from customer_profiles where user_id = $1", [userId]),
    db.query<{ address: Address }>("select address from orders where user_id = $1 and address is not null order by created_at desc limit 1", [userId]),
  ]);
  return { phone: saved.rows[0]?.phone ?? null, address: saved.rows[0]?.address ?? ordered.rows[0]?.address ?? null };
}

const textOf = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export async function savePhone(userId: string, input: unknown) {
  const phone = textOf(input).replace(/[\s-]/g, "");
  if (!/^\+?\d{9,15}$/.test(phone)) throw new ProfileInputError("Nomor telepon tidak valid.");
  await db.query(
    `insert into customer_profiles (user_id, phone) values ($1, $2)
     on conflict (user_id) do update set phone = excluded.phone, updated_at = now()`,
    [userId, phone],
  );
  return phone;
}

export async function saveAddress(userId: string, input: unknown): Promise<Address> {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const address: Address = {
    street: textOf(raw.street), province: textOf(raw.province), city: textOf(raw.city),
    district: textOf(raw.district), postalCode: textOf(raw.postalCode), note: textOf(raw.note),
  };
  const { note, ...required } = address;
  if (Object.values(required).some((value) => !value)) throw new ProfileInputError("Lengkapi semua isian alamat. Hanya catatan untuk kurir yang boleh kosong.");
  if (!/^\d{5}$/.test(address.postalCode)) throw new ProfileInputError("Kode pos harus 5 angka.");
  if (note.length > 200 || Object.values(required).some((value) => value.length > 200)) throw new ProfileInputError("Setiap isian alamat maksimal 200 karakter.");
  await db.query(
    `insert into customer_profiles (user_id, address) values ($1, $2)
     on conflict (user_id) do update set address = excluded.address, updated_at = now()`,
    [userId, address],
  );
  return address;
}
