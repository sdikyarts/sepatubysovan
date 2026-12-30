import type { Metadata } from "next";
import Link from "next/link";
import { formatIdr } from "@/lib/products";
import { shippingOptions } from "@/lib/shipping";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import shared from "../components/shared.module.css";
import { Breadcrumb } from "../profil/ui";
import account from "../account.module.css";
import styles from "./bantuan.module.css";

export const metadata: Metadata = { title: "Bantuan · sepatubysovan" };

const topics = [
  { id: "cara-belanja", label: "Cara Belanja" },
  { id: "pengiriman", label: "Pengiriman" },
  { id: "pengembalian", label: "Pengembalian & Penukaran" },
  { id: "faq", label: "FAQ" },
];

// Only what the shop and its checkout really do. Prices and times come from the checkout's own list.
export default function HelpPage() {
  return (
    <div className={shared.page}>
      <Navbar />
      <main className={account.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "Bantuan" }]} />
        <div className={account.heading}>
          <h1>Bantuan</h1>
          <p>Cara memesan, menerima, dan mengembalikan sepatu dari sepatubysovan</p>
        </div>
        <div className={styles.layout}>
          <nav className={styles.topics} aria-label="Topik bantuan">
            {topics.map((topic) => <a key={topic.id} href={`#${topic.id}`}>{topic.label}</a>)}
          </nav>
          <div className={styles.content}>
            <section id="cara-belanja" aria-labelledby="judul-cara-belanja">
              <h2 id="judul-cara-belanja">Cara Belanja</h2>
              <ol>
                <li>Pilih sepatu di <Link href="/produk">halaman produk</Link>, pilih ukuran (EU) dan jumlah, lalu tekan Tambah ke Cart.</li>
                <li>Buka <Link href="/cart">Cart</Link>, periksa isinya, lalu tekan Checkout.</li>
                <li>Isi nama, email, dan nomor telepon atau WhatsApp Anda.</li>
                <li>Pilih tipe pengiriman dan isi alamat. Untuk Pick-Up, alamat tidak perlu diisi.</li>
                <li>Masukkan kode promo jika punya, pilih metode pembayaran, lalu tekan Bayar Pesanan.</li>
              </ol>
              <p><Link href="/login">Login</Link> sebelum checkout supaya pesanan tersimpan di akun Anda dan statusnya bisa dilihat di Riwayat Pesanan.</p>
              <p className={styles.notice}>Ini situs demo: pesanan tidak diproses dan tidak ada uang yang ditarik. Kontak di bawah halaman adalah milik toko aslinya, jadi jangan hubungi mereka soal pesanan dari situs ini. <Link href="/syarat">Baca Syarat &amp; Ketentuan</Link></p>
            </section>

            <section id="pengiriman" aria-labelledby="judul-pengiriman">
              <h2 id="judul-pengiriman">Pengiriman</h2>
              <p>Kami mengirim dari Semarang ke seluruh Indonesia.</p>
              <table>
                <thead><tr><th scope="col">Tipe</th><th scope="col">Waktu</th><th scope="col">Biaya</th></tr></thead>
                <tbody>
                  {Object.values(shippingOptions).map((option) => (
                    <tr key={option.label}>
                      <th scope="row">{option.label}</th>
                      <td>{option.eta}</td>
                      <td>{option.cost ? `IDR ${formatIdr(option.cost)}` : "Gratis"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>Setelah pesanan dikirim, nama kurir dan nomor resi muncul di detail pesanan pada <Link href="/profil/riwayat-pesanan">Riwayat Pesanan</Link>. Untuk Pick-Up, tunggu sampai statusnya Siap Diambil sebelum datang ke toko.</p>
            </section>

            <section id="pengembalian" aria-labelledby="judul-pengembalian">
              <h2 id="judul-pengembalian">Pengembalian &amp; Penukaran</h2>
              <p>Anda bisa mengembalikan atau menukar sepatu dalam waktu 7 hari, selama belum pernah dipakai dan masih disertai label.</p>
              <p>Siapkan nomor pesanan Anda. Nomornya berawalan SBS dan ada di Riwayat Pesanan.</p>
              <h3>Membatalkan pesanan</h3>
              <p>Pesanan bisa dibatalkan selama statusnya masih Dibayar atau Dikemas.</p>
            </section>

            <section id="faq" aria-labelledby="judul-faq">
              <h2 id="judul-faq">FAQ</h2>
              <h3>Apakah harus punya akun untuk memesan?</h3>
              <p>Ya. Pesanan tersimpan di akun Anda, jadi statusnya bisa dilihat di Riwayat Pesanan. Isi cart tetap ada setelah Anda login atau daftar.</p>
              <h3>Kenapa ukuran saya tidak bisa dipilih?</h3>
              <p>Ukuran yang redup sedang habis.</p>
              <h3>Kenapa kode promo saya ditolak?</h3>
              <p>Pesan di bawah kolom kode menyebutkan alasannya, misalnya belanja belum mencapai minimal, kuotanya habis, atau kodenya sudah pernah Anda pakai. Satu pesanan hanya bisa memakai satu kode, dan potongannya tidak berlaku untuk ongkos kirim.</p>
              <h3>Bagaimana mengubah alamat atau nomor telepon?</h3>
              <p>Buka <Link href="/profil">Profil</Link>, lalu tekan Edit. Perubahan itu tidak mengubah pesanan yang sudah dibuat.</p>
              <h3>Lupa password?</h3>
              <p>Minta tautan untuk membuat password baru di halaman <Link href="/lupa-password">Lupa Password</Link>.</p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
