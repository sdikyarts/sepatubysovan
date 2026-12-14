"use client";

import Image from "next/image";
import Link from "next/link";
import { Poppins } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["600", "700"] });

const chevron = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M9.29 6.71c-.39.39-.39 1.02 0 1.41L13.17 12l-3.88 3.88c-.39.39-.39 1.02 0 1.41s1.02.39 1.41 0l4.59-4.59c.39-.39.39-1.02 0-1.41L10.7 6.7c-.38-.38-1.02-.38-1.41.01z" stroke="currentColor" strokeWidth="0.5" strokeLinejoin="round" />
  </svg>
);

const genders = ["Men", "Women", "Unisex", "Kids"] as const;
type Gender = (typeof genders)[number];

const slides = [
  { title: "Newest Collections", gender: null, image: "/home/hero.png", alt: "Black and yellow New Balance running shoes", theme: styles.newestHero },
  { title: "Men's Collections", gender: "Men", image: "/home/hoka-cielo-x1.png", alt: "Blue HOKA running shoes", theme: styles.mensHero },
  { title: "Women’s Collections", gender: "Women", image: "/home/puma-playstation.png", alt: "Puma sneakers beside a PlayStation shoe box", theme: styles.womensHero },
  { title: "Unisex Collections", gender: "Unisex", image: "/home/skechers-256009.png", alt: "Gray Skechers shoes with yellow accents", theme: styles.unisexHero },
] as const;

const mobileNav = [
  { icon: "home", label: "Home", width: 19.8, height: 21.656 },
  { icon: "favorites", label: "Favorites", width: 23.76, height: 21.6 },
  { icon: "bag", label: "Shopping bag", width: 19.44, height: 22.68 },
  { icon: "account", label: "Account", width: 21.6, height: 21.6 },
] as const;

const products = [
  {
    brand: "New Balance", brandSlug: "new-balance", gender: "Men", category: "running",
    image: "/home/new-balance-mrcx3fd.png",
    id: "mrcx3fd", name: "New Balance MRCX3FD", price: "1.789.000,00", oldPrice: "3.399.000,00",
  },
  {
    brand: "HOKA", brandSlug: "hoka", gender: "Men", category: "running",
    image: "/home/hoka-cielo-x1.png",
    id: "u-cielo-x1-2-0", name: "U Cielo X1 2.0", price: "1.555.000,00", oldPrice: "4.799.000,00",
  },
  {
    brand: "Puma", brandSlug: "puma", gender: "Women", category: "sneakers",
    image: "/home/puma-playstation.png", imageCrop: styles.pumaCrop,
    id: "puma-x-playstation", name: "Puma x PlayStation®", price: "595.000,00", oldPrice: "1.599.000,00",
  },
  {
    brand: "Adidas", brandSlug: "adidas", gender: "Men", category: "running",
    image: "/home/adidas-adizero-evo-sl.png",
    id: "adizero-evo-sl-m", name: "Adidas Adizero EVO SL M", price: "1.595.000,00", oldPrice: "2.500.000,00",
  },
  {
    brand: "Skechers", brandSlug: "skechers", gender: "Unisex", category: "sneakers",
    image: "/home/skechers-256009.png",
    id: "256009-bbk", name: <>Skechers 256009/<wbr />BBK</>, price: "795.000,00", oldPrice: "1.899.000,00",
  },
];

export default function Home() {
  const [gender, setGender] = useState<Gender | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const collection = useRef<HTMLElement>(null);
  const productRow = useRef<HTMLUListElement>(null);
  const slide = slides[slideIndex];
  const searchTerm = query.trim().toLowerCase();
  const searchWords = searchTerm.split(/\s+/);
  const visibleProducts = products.filter((product) => {
    const name = typeof product.name === "string" ? product.name : "";
    const searchable = `${product.brand} ${product.gender} ${name} ${product.id}`.toLowerCase();
    return (!gender || product.gender === gender) && searchWords.every((word) => searchable.includes(word));
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setSlideIndex((slideIndex + 1) % slides.length), 8_000);
    return () => window.clearTimeout(timer);
  }, [slideIndex]);

  function changeSlide(direction: number) {
    setSlideIndex((index) => (index + direction + slides.length) % slides.length);
  }

  function filterProducts(nextGender: Gender) {
    const selection = gender === nextGender ? null : nextGender;
    setGender(selection);
    setQuery("");
    setSlideIndex(Math.max(0, slides.findIndex((item) => item.gender === selection)));
    productRow.current?.scrollTo({ left: 0 });
    collection.current?.scrollIntoView({ block: "start" });
  }

  function showMoreProducts() {
    if (gender || searchTerm) {
      setGender(null);
      setQuery("");
      return;
    }

    setShowAll((expanded) => !expanded);
    const row = productRow.current;
    if (!row) return;
    const atEnd = row.scrollLeft >= row.scrollWidth - row.clientWidth - 1;
    row.scrollTo({ left: atEnd ? 0 : row.scrollWidth });
  }

  return (
    <div className={`${styles.home} ${poppins.className}`}>
      <header className={styles.header}>
        <nav className={styles.navigation} aria-label="Shop by gender">
          {genders.map((option) => (
            <button
              key={option}
              type="button"
              className={option === "Kids" ? styles.kidsNav : slides.find((item) => item.gender === option)?.theme}
              aria-pressed={gender === option}
              onClick={() => filterProducts(option)}
            >
              {option}
            </button>
          ))}
        </nav>
        <Link href="/" className={styles.wordmark} aria-label="sepatubysovan home">
          <span>sepatu</span><span>by</span><span>sovan</span>
        </Link>
        <div className={styles.desktopIcons} aria-hidden="true">
          {["search", "favorites", "bag", "account"].map((icon) => (
            <span key={icon} style={{ maskImage: `url(/home/${icon}.svg)` }} />
          ))}
        </div>
        <button
          className={styles.searchButton}
          type="button"
          aria-label={searchOpen ? "Close search" : "Search products"}
          aria-expanded={searchOpen}
          onClick={() => {
            setSearchOpen(!searchOpen);
            if (searchOpen) setQuery("");
          }}
        >
          <Image src="/home/search.svg" width={21.6} height={21.6} alt="" />
        </button>
        {searchOpen && (
          <form className={styles.searchForm} onSubmit={(event) => {
            event.preventDefault();
            setSearchOpen(false);
            collection.current?.scrollIntoView({ block: "start" });
          }}>
            <input
              autoFocus
              type="search"
              aria-label="Search by brand or product"
              placeholder="Search products"
              value={query}
              onChange={(event) => {
                setGender(null);
                setQuery(event.target.value);
              }}
            />
          </form>
        )}
      </header>

      <main>
        <section
          className={`${styles.hero} ${slide.theme}`}
          aria-label="Featured collections"
          aria-roledescription="carousel"
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            changeSlide(event.key === "ArrowLeft" ? -1 : 1);
          }}
          onTouchStart={(event) => {
            const touch = event.touches[0];
            touchStart.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchCancel={() => { touchStart.current = null; }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start) return;
            const touch = event.changedTouches[0];
            const distance = touch.clientX - start.x;
            if (Math.abs(distance) > 45 && Math.abs(distance) > Math.abs(touch.clientY - start.y)) {
              changeSlide(distance < 0 ? 1 : -1);
            }
          }}
        >
          <div className={styles.heroContent}>
            <h1>
              {slides.map((item, index) => (
                <span key={item.title} className={styles.slideText} data-active={index === slideIndex} aria-hidden={index !== slideIndex}>
                  {item.title}
                </span>
              ))}
            </h1>
            <a href="#collections" className={styles.shopButton} onClick={() => {
              setGender(slide.gender);
              setQuery("");
              productRow.current?.scrollTo({ left: 0 });
            }}>Shop Now</a>
            <p className={styles.slideCount}>
              <span>{slideIndex + 1}</span>
              <span>/</span>
              <span>{slides.length}</span>
            </p>
          </div>
          <div className={styles.heroImage}>
            {slides.map((item, index) => (
              <div key={item.image} className={`${styles.heroFrame} ${item.theme}`} data-active={index === slideIndex} aria-hidden={index !== slideIndex}>
                <div className={styles.heroCrop}>
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 767px) calc((100vw - 56px) * 0.99), (min-width: 1177px) 431px, 37vw"
                    loading="eager"
                    fetchPriority={index === 0 ? "high" : "low"}
                  />
                </div>
              </div>
            ))}
          </div>
          <button type="button" className={styles.previousSlide} aria-label="Previous collection" onClick={() => changeSlide(-1)}>{chevron}</button>
          <button type="button" className={styles.nextSlide} aria-label="Next collection" onClick={() => changeSlide(1)}>{chevron}</button>
        </section>

        <section ref={collection} id="collections" className={styles.collection} aria-labelledby="collection-heading">
          <div className={styles.collectionHeader}>
            <h2 id="collection-heading">Newest Collections</h2>
            <button type="button" className={styles.moreButton} onClick={showMoreProducts}>
              More Products
            </button>
          </div>

          {visibleProducts.length ? (
            <ul ref={productRow} className={styles.productRow} data-expanded={showAll || Boolean(gender) || Boolean(searchTerm)} aria-label="Newest products">
              {visibleProducts.map((product) => (
                <li key={product.id} className={styles.product}>
                  <Link href={`/${product.brandSlug}/${product.gender.toLowerCase()}/${product.category}/${product.id}`}>
                    <div className={styles.productImage}>
                      <div className={product.imageCrop ?? styles.productCrop}>
                        <Image src={product.image} alt="" fill sizes="(max-width: 384px) calc((100vw - 64px) * 0.537), 172px" />
                      </div>
                    </div>
                    <div className={styles.productDetails}>
                      <div className={styles.productName}>
                        <p>{product.brand} / {product.gender}</p>
                        <h3>{product.name}</h3>
                      </div>
                      <div className={styles.productPrices}>
                        <p>IDR {product.price}</p>
                        <del>IDR {product.oldPrice}</del>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status">No products in this collection yet.</p>
          )}
        </section>
      </main>

      <footer className={styles.footer}>
        <p>©&nbsp; 2026 sepatubysovan. All rights reserved.</p>
      </footer>
      <nav className={styles.mobileNav} aria-label="Store navigation">
        {mobileNav.map(({ icon, label, width, height }) => {
          const graphic = <Image src={`/home/${icon}.svg`} width={width} height={height} alt="" />;
          return icon === "home" ? (
            <Link key={icon} href="/" aria-label={label} aria-current="page" onClick={() => {
              setSlideIndex(0);
              setGender(null);
              setQuery("");
              setSearchOpen(false);
              setShowAll(false);
              window.scrollTo({ top: 0 });
            }}>{graphic}</Link>
          ) : (
            <button key={icon} type="button" aria-label={label} disabled>{graphic}</button>
          );
        })}
      </nav>
    </div>
  );
}
