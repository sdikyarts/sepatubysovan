import Link from "next/link";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import shared from "../components/shared.module.css";
import { AdminLink, ContactDetails, Greeting, SignOutButton } from "./account";
import { Breadcrumb } from "./ui";
import { LatestAddress, OrdersSummary } from "./orders";
import styles from "../account.module.css";

export default function ProfilePage() {
  return (
    <div className={shared.page}>
      <Navbar />
      <main className={styles.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "Profil" }]} />
        <div className={styles.columns}>
          <div className={styles.main}>
            <div className={styles.heading}>
              <h1>Profil Saya</h1>
              <Greeting />
            </div>
            <section className={styles.block}>
              <div className={styles.blockHeader}>
                <h2>Detail Kontak</h2>
                <Link href="/register" className={styles.link}>Edit</Link>
              </div>
              <ContactDetails />
            </section>
            <section className={styles.block}>
              <div className={styles.blockHeader}>
                <h2>Alamat Pengiriman</h2>
                <Link href="/cart/checkout/pengiriman" className={styles.link}>Edit</Link>
              </div>
              <LatestAddress />
            </section>
            <AdminLink />
            <SignOutButton />
          </div>

          <aside className={styles.aside}>
            <h2>Riwayat Pesanan</h2>
            <OrdersSummary />
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
