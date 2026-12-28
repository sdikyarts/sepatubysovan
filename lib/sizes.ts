/** EU sizes as printed on the box: 36, 42.5, Adidas and HOKA thirds ("42 2/3"), or a double size ("41-42"). */
export const SIZE_PATTERN = /^\d{2}(\.5| [12]\/3|-\d{2})?$/;

/** "42 2/3" → 42.67, for sorting and for the size filter. A double size counts as its smaller one. */
export function sizeNumber(size: string) {
  const [whole, third] = size.split("-")[0].split(" ");
  return Number(whole) + (third ? Number(third[0]) / 3 : 0);
}

export const bySize = (a: string, b: string) => sizeNumber(a) - sizeNumber(b) || a.localeCompare(b);
