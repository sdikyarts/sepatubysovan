"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Product } from "@/lib/products";

// The product catalogue for browser-side code (cart, wishlist, search, filters, order history).
// Filled once by the root layout from the cached Postgres catalogue (lib/catalog.ts).
const CatalogContext = createContext<Product[]>([]);

export function CatalogProvider({ products, children }: Readonly<{ products: Product[]; children: ReactNode }>) {
  return <CatalogContext.Provider value={products}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const all = useContext(CatalogContext);
  return useMemo(() => {
    const byId = new Map(all.map((p) => [p.id, p]));
    return {
      /** Every product, hidden ones included (for order history and existing carts). */
      all,
      /** What the storefront shows. */
      visible: all.filter((p) => p.visible),
      find: (id: string) => byId.get(id),
    };
  }, [all]);
}
