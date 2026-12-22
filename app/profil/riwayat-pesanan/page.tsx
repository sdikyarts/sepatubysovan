import Footer from "../../components/Footer";
import Navbar from "../../components/Navbar";
import shared from "../../components/shared.module.css";
import { OrderHistory } from "../orders";
import { Breadcrumb } from "../ui";
import styles from "../../account.module.css";

export default function OrderHistoryPage() {
  return (
    <div className={shared.page}>
      <Navbar />
      <main className={styles.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "Profil", href: "/profil" }, { label: "Riwayat Pesanan" }]} />
        <OrderHistory />
      </main>
      <Footer />
    </div>
  );
}
