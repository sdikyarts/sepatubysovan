export type Gender = "Men" | "Women" | "Unisex" | "Kids";

export const genders: Gender[] = ["Men", "Women", "Unisex", "Kids"];

export type Product = {
  id: string;
  brand: string;
  brandSlug: string;
  gender: Exclude<Gender, "Kids">;
  name: string;
  /** Main photo (same as images[0]). */
  image: string;
  /** Gallery in display order; images[0] is the main photo. */
  images: string[];
  price: number;
  oldPrice: number;
  /** EU sizes offered; `soldOut` ones render disabled. */
  sizes: string[];
  soldOut?: string[];
  /** Spec rows for "Detail Barang". Wrap words in _underscores_ to italicise them. */
  details?: [label: string, value: string][];
  /** Hidden products stay readable (order history) but leave the storefront. */
  visible: boolean;
};

// The catalogue itself lives in Postgres (products table): lib/catalog.ts on the server,
// useCatalog() from app/components/CatalogProvider.tsx in the browser.


/** Formats like the design: "1.789.000,00". */
export function formatIdr(value: number) {
  return value.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function productHref(product: Product) {
  return `/produk/${product.brandSlug}/${product.gender.toLowerCase()}/${product.id}`;
}

export function findProduct(list: Product[], brandSlug: string, gender: string, id: string) {
  return list.find((p) => p.brandSlug === brandSlug && p.gender.toLowerCase() === gender && p.id === id);
}

export function searchProducts(query: string, list: Product[]) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    const text = `${p.brand} ${p.gender} ${p.name}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}
