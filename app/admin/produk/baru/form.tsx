"use client";

import { useRouter } from "next/navigation";
import type { ProductDetailsInput } from "@/lib/admin-products";
import { createProductAction } from "../actions";
import { DetailForm } from "../detail-form";

export function NewProductForm({ initial, copiedFrom }: Readonly<{ initial: ProductDetailsInput; copiedFrom?: string }>) {
  const router = useRouter();
  return (
    <DetailForm
      initial={initial}
      submitLabel="Simpan dan lanjut ke foto"
      onSubmit={async (input) => {
        const result = await createProductAction(input, copiedFrom);
        if (!result.ok) return result.error;
        router.push(`/admin/produk/${result.data}`);
        return null;
      }}
    />
  );
}
