"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import shared from "./components/shared.module.css";
import styles from "./home.module.css";

// Hero slides: same layout as the original "Koleksi Terbaru" hero; only colour and photo change.
// Colours: the Figma hero backgrounds (19:994, 54:1010, 54:1084, 54:1158). Unisex uses #6e5f5f,
// a deeper shade of the Figma grey #948181, because the yellow title on #948181 is 2.81:1
// (fails even large-text AA); on #6e5f5f it is 4.64:1.
const SLIDES = [
  { id: "terbaru", title: "Koleksi Terbaru", href: "/produk", color: "#1e1e20", image: "/home/hero/adidas-adiracer-amg.webp", alt: "Sepatu Adidas Adiracer Mercedes-AMG hitam dan hijau toska" },
  { id: "men", title: "Koleksi Men", href: "/produk/men", color: "#204478", image: "/home/hero/adidas-evo-sl-woven.webp", alt: "Sepatu lari Adidas Adizero EVO SL biru dan putih" },
  { id: "women", title: "Koleksi Women", href: "/produk/women", color: "#ab2975", image: "/home/hero/hoka-mach-x2.webp", alt: "Sepatu lari HOKA Mach X2 biru muda" },
  { id: "unisex", title: "Koleksi Unisex", href: "/produk/unisex", color: "#6e5f5f", image: "/home/hero/ua-echo-x-mansory-teal.webp", alt: "Sepatu Under Armour x Mansory hijau toska dan hitam" },
  { id: "kids", title: "Koleksi Kids", href: "/produk/kids", color: "#b8441a", image: "/home/hero/converse-malden-street.webp", alt: "Sepatu anak Converse cokelat bata" },
] as const;

const INTERVAL = 3000; // each slide, including its 600ms fade in

export default function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false); // the visitor pressed "Jeda"
  const [holding, setHolding] = useState(false); // pointer or keyboard focus is in the hero
  const [reducedMotion, setReducedMotion] = useState(false);
  const slide = SLIDES[index];

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const autoplay = !paused && !holding && !reducedMotion;
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [autoplay, index]);

  return (
    <section
      className={styles.hero}
      data-navbar-hero
      aria-roledescription="carousel"
      aria-label="Koleksi sepatubysovan"
      onPointerEnter={() => setHolding(true)}
      onPointerLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHolding(false);
      }}
    >
      {/* Each slide is a finished picture (colour, photo, gradients), so changing slides only fades layers. */}
      {SLIDES.map((s, i) => (
        <div key={s.id} className={styles.heroSlide} data-active={i === index} aria-hidden={i !== index} style={{ "--hero-bg": s.color } as CSSProperties}>
          <div className={styles.heroImage}>
            <div className={`${shared.crop} ${styles.heroPhoto}`}>
              <Image src={s.image} alt={i === index ? s.alt : ""} fill sizes="(max-width: 767px) 440px, 828px" preload={i === 0} />
            </div>
          </div>
          <div className={styles.heroGradient} />
        </div>
      ))}
      <div className={styles.heroText} aria-live={autoplay ? "off" : "polite"}>
        <h1>
          <span key={slide.id} className={styles.heroTitle}>{slide.title}</span>
        </h1>
        <Link href={slide.href} className={styles.heroButton}>Belanja Sekarang</Link>
      </div>
      <div className={styles.heroControls}>
        <fieldset className={styles.heroDots} aria-label="Pilih koleksi">
          {SLIDES.map((s, i) => (
            <button key={s.id} type="button" aria-label={s.title} aria-pressed={i === index} onClick={() => setIndex(i)} />
          ))}
        </fieldset>
        {!reducedMotion && (
          <button type="button" className={styles.heroPause} onClick={() => setPaused((p) => !p)}>
            {paused ? "Putar" : "Jeda"}
          </button>
        )}
      </div>
    </section>
  );
}
