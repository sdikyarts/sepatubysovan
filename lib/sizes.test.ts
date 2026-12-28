import { expect, it } from "vitest";
import { bySize, SIZE_PATTERN, sizeNumber } from "./sizes";

it("orders whole, half and third sizes", () => {
  expect(["43 1/3", "42.5", "44", "41-42", "42 2/3", "42"].sort(bySize)).toEqual(["41-42", "42", "42.5", "42 2/3", "43 1/3", "44"]);
  expect(sizeNumber("42 2/3")).toBeCloseTo(42.667, 2);
});

it("accepts only real EU sizes", () => {
  expect(["36", "42.5", "42 2/3", "39 1/3", "41-42"].every((s) => SIZE_PATTERN.test(s))).toBe(true);
  expect(["4", "42.3", "42 3/3", "42 1/2", "L"].some((s) => SIZE_PATTERN.test(s))).toBe(false);
});
