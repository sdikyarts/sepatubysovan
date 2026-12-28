import Image from "next/image";
import Link from "next/link";
import styles from "./shared.module.css";

const columns = [
  {
    title: "Belanja",
    items: [
      { label: "Men", href: "/produk/men" },
      { label: "Women", href: "/produk/women" },
      { label: "Unisex", href: "/produk/unisex" },
      { label: "Kids", href: "/produk/kids" },
      { label: "Koleksi Terbaru", href: "/produk" },
    ],
  },
  {
    title: "Bantuan",
    items: [
      { label: "Cara Belanja", href: "/bantuan#cara-belanja" },
      { label: "Pengiriman", href: "/bantuan#pengiriman" },
      { label: "Pengembalian & Penukaran", href: "/bantuan#pengembalian" },
      { label: "FAQ", href: "/bantuan#faq" },
    ],
  },
  {
    title: "Akun",
    items: [
      { label: "Masuk", href: "/login" },
      { label: "Daftar", href: "/register" },
      { label: "Wishlist", href: "/wishlist" },
      { label: "Riwayat Pesanan", href: "/profil/riwayat-pesanan" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div className={styles.brand}>
          <div className={styles.logoBadge}>
            <Image src="/home/logo-footer.svg" width={128} height={59.81} alt="sepatubysovan" />
          </div>
          <p>Toko sepatu original dari berbagai brand untuk Men, Women, Unisex, dan Kids. Kirim ke seluruh Indonesia dari Semarang.</p>
        </div>
        {columns.map((column) => (
          <div key={column.title} className={styles.footerColumn}>
            <h2>{column.title}</h2>
            <ul>
              {column.items.map((item) => (
                <li key={item.label}><Link href={item.href}>{item.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div className={`${styles.footerColumn} ${styles.contact}`}>
          <h2>Hubungi Kami</h2>
          <ul>
            <li>WhatsApp: +62 812-0000-0000</li>
            <li>Email: halo@sepatubysovan.com</li>
            <li>Instagram: @sepatubysovan</li>
            <li>Jl. Contoh No. 123, Semarang, Jawa Tengah 50000</li>
          </ul>
        </div>
      </div>
      <hr />
      <p className={styles.copyright}>©&nbsp; 2026 sepatubysovan. All rights reserved.</p>
    </footer>
  );
}
