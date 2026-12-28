import type { Metadata } from "next";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import shared from "../components/shared.module.css";
import { Breadcrumb } from "../profil/ui";
import account from "../account.module.css";
import styles from "../bantuan/bantuan.module.css";

export const metadata: Metadata = { title: "Syarat & Ketentuan · sepatubysovan" };

export default function TermsPage() {
  return (
    <div className={shared.page}>
      <Navbar />
      <main className={account.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "Syarat & Ketentuan" }]} />
        <div className={account.heading}>
          <h1>Syarat &amp; Ketentuan</h1>
          <p>Berlaku untuk situs demo sepatubysovan</p>
        </div>
        <div className={`${styles.content} ${styles.single}`}>
          <section aria-labelledby="demo">
            <h2 id="demo">Ini situs demo</h2>
            <p>Pesanan di situs ini tidak diproses, tidak dikirim, dan tidak ditagih. Metode pembayaran hanya tampilan, jadi tidak ada uang yang ditarik.</p>
            <p>Harga, stok, promo, serta aturan pengiriman dan pengembalian di sini adalah contoh dan bisa berbeda dari toko.</p>
          </section>
          <section aria-labelledby="kontak">
            <h2 id="kontak">Kontak toko</h2>
            <p>WhatsApp, media sosial, dan alamat di bagian bawah halaman adalah milik toko Sepatu by Sovan. Hubungi mereka untuk belanja sungguhan, bukan untuk pesanan dari situs demo ini.</p>
          </section>
          <section aria-labelledby="data">
            <h2 id="data">Data Anda</h2>
            <p>Jika Anda membuat akun, situs ini menyimpan nama, email, nomor telepon, alamat, wishlist, isi cart, dan pesanan Anda. Staf situs bisa melihat data akun dan pesanan di area admin.</p>
            <p>Karena ini demo, sebaiknya jangan memakai alamat asli atau password yang Anda pakai di tempat lain.</p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
