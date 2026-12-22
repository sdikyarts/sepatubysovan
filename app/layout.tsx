import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import AccountSync from "./components/AccountSync";
import { CatalogProvider } from "./components/CatalogProvider";
import { getCatalog } from "@/lib/catalog";

// display "block": text waits for Poppins instead of briefly showing a system font (e.g. Segoe UI) while it loads.
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], display: "block" });

export const metadata: Metadata = {
  title: "sepatubysovan",
  description: "Toko sepatu original dari berbagai brand untuk Men, Women, Unisex, dan Kids.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Cached Postgres catalogue (tag "products"), shared with browser-side code.
  const products = await getCatalog();
  return (
    <html lang="id" className="antialiased">
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) add attributes to <body> before React loads. */}
      <body className={poppins.className} suppressHydrationWarning>
        <CatalogProvider products={products}>
          <AccountSync />
          {children}
        </CatalogProvider>
      </body>
    </html>
  );
}
