import { formatIdr, type Product } from "@/lib/products";

/** The crossed-out price. Nothing when the product has no higher old price. */
export function OldPrice({ product }: Readonly<{ product: Pick<Product, "price" | "oldPrice"> }>) {
  return product.oldPrice > product.price ? <del>IDR {formatIdr(product.oldPrice)}</del> : null;
}
