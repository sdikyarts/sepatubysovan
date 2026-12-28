import { expect, it } from "vitest";
import { returnPath } from "./after-auth";

const origin = "https://toko.test";

it("returns to pages on this site", () => {
  expect(returnPath("/profil?tab=1#a", origin)).toBe("/profil?tab=1#a");
  expect(returnPath("https://toko.test/admin", origin)).toBe("/admin");
});

it.each([null, "", "https://jahat.test/x", "//jahat.test", `/${String.fromCharCode(92)}jahat.test`, "javascript:alert(1)", "http://["])("ignores %s", (value) => {
  expect(returnPath(value, origin)).toBeNull();
});
