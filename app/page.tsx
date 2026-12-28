"use client";

import ProductRow from "./components/ProductRow";
import Link from "next/link";
import { useState } from "react";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ProductCard from "./components/ProductCard";
import shared from "./components/shared.module.css";
import { searchProducts } from "@/lib/products";
import { useCatalog } from "./components/CatalogProvider";
import HeroCarousel from "./HeroCarousel";
import styles from "./home.module.css";

/** Cards per row; the rest is behind "Lebih Banyak Produk". */
const ROW_LIMIT = 12;

const sections = [
  { id: "koleksi-terbaru", title: "Koleksi Terbaru", gender: null, href: "/produk", theme: styles.themeNewest },
  { id: "men", title: "Men", gender: "Men", href: "/produk/men", theme: styles.themeMen },
  { id: "women", title: "Women", gender: "Women", href: "/produk/women", theme: styles.themeWomen },
  { id: "unisex", title: "Unisex", gender: "Unisex", href: "/produk/unisex", theme: styles.themeUnisex },
  { id: "kids", title: "Kids", gender: "Kids", href: "/produk/kids", theme: styles.themeKids },
] as const;

export default function Home() {
  const [query, setQuery] = useState("");
  const catalog = useCatalog();
  const matches = searchProducts(query, catalog.visible);

  return (
    <div className={shared.page}>
      <Navbar variant="dark" query={query} onQueryChange={setQuery} />

      <main>
        <HeroCarousel />

        {sections.map((section) => {
          const items = matches.filter((product) => !section.gender || product.gender === section.gender).slice(0, ROW_LIMIT);
          if (!items.length && section.gender) return null;
          return (
            <section key={section.id} id={section.id} className={`${styles.section} ${section.theme}`} aria-labelledby={`${section.id}-heading`}>
              <div className={styles.sectionHeader}>
                <h2 id={`${section.id}-heading`}>{section.title}</h2>
                <Link href={section.href} className={styles.sectionButton}>Lebih Banyak Produk</Link>
              </div>
              {items.length ? (
                <ProductRow>
                  {items.map((product) => <ProductCard key={product.id} product={product} />)}
                </ProductRow>
              ) : (
                <output>Tidak ada produk yang cocok dengan “{query.trim()}”.</output>
              )}
            </section>
          );
        })}
      </main>

      <Footer />
    </div>
  );
}
