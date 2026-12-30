"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { genders } from "@/lib/products";
import { useCart, useWishlist } from "@/lib/store";
import styles from "./shared.module.css";

const navButtons = [
  { label: "Wishlist", href: "/wishlist", icon: "/home/icon-wishlist.svg", width: 19.8, height: 18 },
  { label: "Cart", href: "/cart", icon: "/home/icon-cart.svg", width: 16.2, height: 18.9 },
];
const profileIcon = { icon: "/home/icon-profile.svg", width: 18, height: 18 };
const profileButton = { label: "Profil", href: "/profil", ...profileIcon };
const loginButton = { label: "Login", href: "/login", ...profileIcon };

/**
 * "dark" sits over a dark hero (Figma Position=OnDark); "light" is used on plain pages (Position=OnLight).
 * Pass `query`/`onQueryChange` to also filter in place while typing. Enter always opens /produk?q=,
 * because a page that filters in place may only show part of the results.
 */
export default function Navbar({
  variant = "light",
  query,
  onQueryChange,
}: Readonly<{
  variant?: "dark" | "light";
  query?: string;
  onQueryChange?: (value: string) => void;
}>) {
  const router = useRouter();
  const [localQuery, setLocalQuery] = useState("");
  const value = query ?? localQuery;
  const wishlist = useWishlist();
  const cart = useCart();
  // Pill counts: wishlisted products, and total pairs in the cart (quantities summed).
  const counts: Record<string, number> = {
    Wishlist: wishlist.ids.length,
    Cart: cart.items.reduce((sum, item) => sum + item.quantity, 0),
  };
  // Profil when signed in, Login when not. Until the session is known the button holds its
  // place invisibly, so signed-in customers never see "Login" flash past.
  const { data: session, isPending } = authClient.useSession();
  const accountButton = session?.user ? profileButton : loginButton;
  const headerRef = useRef<HTMLElement>(null);
  // The dark (white) navbar is only for while it sits over the hero; past it, use the grey "light" look.
  const [overHero, setOverHero] = useState(variant === "dark");

  useEffect(() => {
    if (variant !== "dark") return;
    const hero = document.querySelector("[data-navbar-hero]");
    if (!hero) return;
    const update = () => {
      const header = headerRef.current;
      if (header) setOverHero(hero.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [variant]);

  const light = !overHero;

  // Mobile only (CSS hides these controls on wider screens): a menu panel with the
  // categories and Wishlist, and a search row. Escape or following a link closes them.
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen && !searchOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, searchOpen]);
  const closePanels = () => {
    setMenuOpen(false);
    setSearchOpen(false);
  };

  return (
    <>
    <div className={styles.topBand} data-tone={light ? "light" : "dark"} aria-hidden="true" />
    <header ref={headerRef} className={`${styles.navbar} ${variant === "dark" ? styles.navbarDark : ""} ${light ? styles.navbarLight : ""}`}
      data-menu-open={menuOpen} data-search-open={searchOpen}>
      <div className={styles.mainNav}>
        <div className={styles.mobileToggles}>
          <button type="button" className={styles.iconToggle} aria-label="Menu" aria-expanded={menuOpen} aria-controls="mobile-menu"
            onClick={() => { setMenuOpen((open) => !open); setSearchOpen(false); }}>
            <span className={styles.menuIcon} aria-hidden="true" />
          </button>
          <button type="button" className={styles.iconToggle} aria-label="Cari sepatu" aria-expanded={searchOpen} aria-controls="navbar-search"
            onClick={() => { setSearchOpen((open) => !open); setMenuOpen(false); }}>
            <span className={styles.navIcon} aria-hidden="true" style={{ width: 18, height: 18, maskImage: "url(/home/icon-search.svg)" }} />
          </button>
        </div>
        <form id="navbar-search" className={styles.search} role="search" onSubmit={(event) => {
          event.preventDefault();
          setSearchOpen(false);
          if (value.trim() || !onQueryChange) router.push(`/produk?q=${encodeURIComponent(value.trim())}`);
        }}>
          <Image src="/home/icon-search.svg" width={18} height={18} alt="" />
          <input
            type="search"
            aria-label="Cari sepatu"
            placeholder="Cari sepatu..."
            value={value}
            onChange={(event) => (onQueryChange ?? setLocalQuery)(event.target.value)}
          />
        </form>
        <Link href="/" className={styles.logo} aria-label="sepatubysovan beranda">
          <Image src={light ? "/home/logo-light.svg" : "/home/logo.svg"} width={150} height={70} alt="" preload />
        </Link>
        <div className={styles.navButtons}>
          {[...navButtons, accountButton].map(({ label, href, icon, width, height }) => (
            <Link key={label} href={href} data-nav={label.toLowerCase()} data-checking={(isPending && href === accountButton.href) || undefined} aria-label={counts[label] ? `${label}, ${counts[label]} item` : label} onClick={closePanels}>
              {/* Icon drawn as a mask filled with currentColor, so it recolours with the label on hover. */}
              <span className={styles.navIcon} aria-hidden="true" style={{ width, height, maskImage: `url(${icon})` }} />
              <span className={styles.navLabel}>{label}</span>
              {counts[label] > 0 && (
                <span className={styles.countPill} data-kind={label.toLowerCase()} aria-hidden="true">
                  {counts[label] > 99 ? "99+" : counts[label]}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>
      <nav id="mobile-menu" className={styles.categoryNav} aria-label="Kategori">
        {genders.map((gender) => (
          <Link key={gender} href={`/produk/${gender.toLowerCase()}`} data-gender={gender.toLowerCase()} onClick={closePanels}>{gender}</Link>
        ))}
      </nav>
    </header>
    </>
  );
}
