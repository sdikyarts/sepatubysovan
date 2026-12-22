"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import ProductCard from "../components/ProductCard";
import shared from "../components/shared.module.css";
import { formatIdr, searchProducts, type Gender } from "@/lib/products";
import { useCatalog } from "../components/CatalogProvider";
import Breadcrumb from "./Breadcrumb";
import styles from "./produk.module.css";

const PRICE_MIN = 100_000;
const PRICE_MAX = 9_999_000;
const SIZE_MIN = 10;
const SIZE_MAX = 50;

function FilterGroup({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  const [open, setOpen] = useState(true);
  // Tablet and mobile (Figma 68:7071 / 68:7539): filter groups start collapsed above the results.
  useEffect(() => {
    if (window.matchMedia("(max-width: 1023px)").matches) setOpen(false);
  }, []);
  return (
    <div className={styles.filterGroup}>
      <button type="button" className={styles.filterToggle} aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <Image src="/produk/chevron.svg" width={10.574} height={18} alt="" className={styles.chevron} />
      </button>
      <div className={styles.panel} data-open={open} inert={!open}>
        <div className={styles.panelInner}>{children}</div>
      </div>
    </div>
  );
}

function Checkbox({ label, checked, onChange }: Readonly<{ label: string; checked: boolean; onChange: () => void }>) {
  return (
    <label className={styles.checkbox}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <Image src={checked ? "/produk/checkbox-checked.svg" : "/produk/checkbox.svg"} width={18} height={18} alt="" />
      {label}
    </label>
  );
}

function RangeSlider({ min, max, step, value, onChange, label, format }: Readonly<{
  min: number; max: number; step: number; value: [number, number];
  onChange: (value: [number, number]) => void; label: string; format: (n: number) => string;
}>) {
  return (
    <div className={styles.range}>
      <div className={styles.rangeTrack}>
        <input type="range" aria-label={`${label} minimum`} min={min} max={max} step={step} value={value[0]}
          onChange={(e) => onChange([Math.min(Number(e.target.value), value[1]), value[1]])} />
        <input type="range" aria-label={`${label} maksimum`} min={min} max={max} step={step} value={value[1]}
          onChange={(e) => onChange([value[0], Math.max(Number(e.target.value), value[0])])} />
      </div>
      <div className={styles.rangeLabels}>
        <span>{format(value[0])}</span>
        <span>{format(value[1])}</span>
      </div>
    </div>
  );
}

function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export default function ProductListing({ title, query = "", gender, crumbs }: Readonly<{
  title: string;
  query?: string;
  gender?: Gender;
  crumbs: { label: string; href?: string }[];
}>) {
  const [selectedGenders, setSelectedGenders] = useState<string[]>(gender && gender !== "Kids" ? [gender] : []);
  const [ages, setAges] = useState<string[]>(gender === "Kids" ? ["Kids"] : []);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [price, setPrice] = useState<[number, number]>([PRICE_MIN, PRICE_MAX]);
  const [size, setSize] = useState<[number, number]>([SIZE_MIN, SIZE_MAX]);
  const catalog = useCatalog();
  const brands = [...new Set(catalog.visible.map((p) => p.brand))].sort((a, b) => a.localeCompare(b));

  // The catalogue has no kids' shoes yet, so filtering to "Kids" alone yields no results.
  const results = searchProducts(query, catalog.visible).filter((p) =>
    (!selectedGenders.length || selectedGenders.includes(p.gender))
    && (!ages.length || ages.includes("Dewasa"))
    && (!selectedBrands.length || selectedBrands.includes(p.brand))
    && p.price >= price[0] && p.price <= price[1]
    && p.sizes.some((s) => Number(s) >= size[0] && Number(s) <= size[1]));

  return (
    <div className={shared.page}>
      <Navbar variant="light" />
      <main className={styles.main}>
        <Breadcrumb items={crumbs} />
        <div className={styles.listing}>
          <aside className={styles.filters} aria-label="Filter produk">
            <h2 className={styles.filterTitle}>Filter</h2>
            <FilterGroup title="Gender">
              <div className={styles.options}>
                {(["Men", "Women", "Unisex"] as const).map((g) => (
                  <Checkbox key={g} label={g} checked={selectedGenders.includes(g)} onChange={() => setSelectedGenders(toggle(selectedGenders, g))} />
                ))}
              </div>
            </FilterGroup>
            <FilterGroup title="Usia">
              <div className={styles.options}>
                {["Dewasa", "Kids"].map((a) => (
                  <Checkbox key={a} label={a} checked={ages.includes(a)} onChange={() => setAges(toggle(ages, a))} />
                ))}
              </div>
            </FilterGroup>
            <FilterGroup title="Brand">
              <div className={styles.options}>
                {brands.map((b) => (
                  <Checkbox key={b} label={b} checked={selectedBrands.includes(b)} onChange={() => setSelectedBrands(toggle(selectedBrands, b))} />
                ))}
              </div>
            </FilterGroup>
            <FilterGroup title="Rentang Harga">
              <RangeSlider label="Harga" min={PRICE_MIN} max={PRICE_MAX} step={1_000} value={price} onChange={setPrice} format={(n) => `IDR ${formatIdr(n)}`} />
            </FilterGroup>
            <FilterGroup title="Rentang Ukuran">
              <RangeSlider label="Ukuran" min={SIZE_MIN} max={SIZE_MAX} step={1} value={size} onChange={setSize} format={String} />
            </FilterGroup>
          </aside>

          <section className={styles.results} aria-labelledby="listing-heading">
            <h1 id="listing-heading" className={styles.resultsTitle}>
              {title} <span>({results.length} Hasil)</span>
            </h1>
            {results.length ? (
              <ul className={styles.grid}>
                {results.map((p) => <ProductCard key={p.id} product={p} />)}
              </ul>
            ) : (
              <output className={styles.empty}>Belum ada produk yang cocok. Coba ubah filter atau kata kunci pencarian.</output>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
