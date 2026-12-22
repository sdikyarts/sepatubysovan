import { describe, expect, it } from "vitest";
import { containsPattern } from "./db";
import { isEmail } from "./email";
import { formText } from "./form";

describe("isEmail", () => {
  it.each(["a@b.co", "nama.belakang@sepatubysovan.com", "x+tag@mail.co.id"])("accepts %s", (email) => {
    expect(isEmail(email)).toBe(true);
  });

  it.each(["", "@b.co", "a@b", "a@b.", "a@.co", "a b@c.co", "a@@b.co", "a@b@c.co"])("rejects %j", (email) => {
    expect(isEmail(email)).toBe(false);
  });

  it("stays fast on long input", () => {
    const start = performance.now();
    isEmail("a".repeat(50_000) + "@");
    expect(performance.now() - start).toBeLessThan(50);
  });
});

describe("formText", () => {
  it("returns text fields and ignores missing ones and files", () => {
    const data = new FormData();
    data.set("email", "a@b.co");
    data.set("photo", new File(["x"], "x.png"));
    expect(formText(data, "email")).toBe("a@b.co");
    expect(formText(data, "missing")).toBe("");
    expect(formText(data, "photo")).toBe("");
  });
});

describe("containsPattern", () => {
  it("wraps the text in % and escapes LIKE wildcards", () => {
    expect(containsPattern("hoka")).toBe("%hoka%");
    expect(containsPattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});
