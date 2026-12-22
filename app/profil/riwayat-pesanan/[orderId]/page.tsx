import { Suspense } from "react";
import Footer from "../../../components/Footer";
import Navbar from "../../../components/Navbar";
import PageLoading from "../../../components/PageLoading";
import shared from "../../../components/shared.module.css";
import { OrderDetail } from "../../orders";
import { Breadcrumb } from "../../ui";
import styles from "../../../account.module.css";

// params are read inside <Suspense> so every order link shares one instant navigation shell.
export default function OrderDetailPage({ params }: PageProps<"/profil/riwayat-pesanan/[orderId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <OrderDetailPageContent params={params} />
    </Suspense>
  );
}

async function OrderDetailPageContent({ params }: Readonly<{ params: PageProps<"/profil/riwayat-pesanan/[orderId]">["params"] }>) {
  const { orderId } = await params;
  return (
    <div className={shared.page}>
      <Navbar />
      <main className={styles.content}>
        <Breadcrumb trail={[
          { label: "Home", href: "/" },
          { label: "Profil", href: "/profil" },
          { label: "Riwayat Pesanan", href: "/profil/riwayat-pesanan" },
          { label: orderId },
        ]} />
        <OrderDetail orderId={orderId} />
      </main>
      <Footer />
    </div>
  );
}
