import { Suspense } from "react";
import { getAdminProduct } from "@/lib/admin-products";
import { can } from "@/lib/permissions";
import { getStaffSession } from "@/lib/staff";
import { ProductEditor } from "./editor";
import styles from "../../admin.module.css";

// params are read inside <Suspense> so every product link shares one instant navigation shell.
export default function AdminProductPage({ params }: PageProps<"/admin/produk/[id]">) {
  return (
    <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat produk...</p>}>
      <AdminProduct params={params} />
    </Suspense>
  );
}

async function AdminProduct({ params }: Readonly<{ params: PageProps<"/admin/produk/[id]">["params"] }>) {
  const [{ id }, staff] = await Promise.all([params, getStaffSession()]);
  if (!staff || !can(staff.access, "products.view")) return <p className={styles.state}>Role Anda tidak bisa melihat produk.</p>;
  const product = await getAdminProduct(id);
  if (!product) return <p className={styles.state}>Produk {id} tidak ditemukan.</p>;
  return (
    <ProductEditor
      product={product}
      can={{
        edit: can(staff.access, "products.edit"),
        stock: can(staff.access, "products.stock"),
        photos: can(staff.access, "products.photos"),
        visibility: can(staff.access, "products.visibility"),
      }}
    />
  );
}
