import type { Product } from "@/lib/products";

/** A catalogue product with every field filled; override what a test cares about. */
export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "mrcx3fd",
    brand: "New Balance",
    brandSlug: "new-balance",
    gender: "Men",
    name: "MRCX3FD",
    image: "/home/mrcx3fd.png",
    images: ["/home/mrcx3fd.png"],
    price: 1789000,
    oldPrice: 3399000,
    sizes: ["41", "42", "43"],
    soldOut: [],
    visible: true,
    ...overrides,
  };
}
