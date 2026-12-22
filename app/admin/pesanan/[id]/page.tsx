import { Suspense } from "react";
import { OrderDetail } from "./detail";
import styles from "../../admin.module.css";

// params are read inside <Suspense> so every order link shares one instant navigation shell.
export default function AdminOrderPage({ params }: PageProps<"/admin/pesanan/[id]">) {
  return (
    <Suspense fallback={<p className={styles.state}>Memuat pesanan...</p>}>
      <AdminOrderContent params={params} />
    </Suspense>
  );
}

async function AdminOrderContent({ params }: Readonly<{ params: PageProps<"/admin/pesanan/[id]">["params"] }>) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
