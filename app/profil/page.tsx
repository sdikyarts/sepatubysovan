import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import shared from "../components/shared.module.css";
import { AdminLink, Greeting, ProfileSections, SignOutButton } from "./account";
import { OrdersSummary } from "./orders";
import { Breadcrumb } from "./ui";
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
            <ProfileSections />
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
