import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Store = typeof import("./checkout-store");
let store: Store;

beforeEach(async () => {
  window.sessionStorage.clear();
  vi.resetModules();
  store = await import("./checkout-store");
});

describe("checkout store", () => {
  it("starts empty and saves updates to session storage", () => {
    const { result } = renderHook(() => store.useCheckout());
    expect(result.current).toEqual({});
    act(() => store.updateCheckout({ shipping: "express" }));
    act(() => store.updateCheckout({ payment: "bca" }));
    expect(result.current).toEqual({ shipping: "express", payment: "bca" });
    expect(JSON.parse(window.sessionStorage.getItem("sbs-checkout")!)).toEqual({ shipping: "express", payment: "bca" });
  });

  it("restores what was saved earlier in the session", () => {
    window.sessionStorage.setItem("sbs-checkout", JSON.stringify({ shipping: "pickup" }));
    const { result } = renderHook(() => store.useCheckout());
    expect(result.current).toEqual({ shipping: "pickup" });
  });

  it("treats corrupt saved data as empty", () => {
    window.sessionStorage.setItem("sbs-checkout", "{oops");
    const { result } = renderHook(() => store.useCheckout());
    expect(result.current).toEqual({});
  });

  it("reports hydrated in the browser but not on the server", () => {
    expect(renderHook(() => store.useHydrated()).result.current).toBe(true);
    function Probe() {
      return createElement("span", null, String(store.useHydrated()) + JSON.stringify(store.useCheckout()));
    }
    expect(renderToString(createElement(Probe))).toContain("false{}");
  });

  it("lists every payment method once, with express as the only paid shipping", () => {
    expect(store.paymentMethods.map((m) => m.id)).toEqual(["gopay", "shopeepay", "ovo", "dana", "qris", "bca", "mandiri", "bni", "bri", "mastercard", "visa"]);
    expect(Object.entries(store.shippingOptions).filter(([, o]) => o.cost > 0).map(([id]) => id)).toEqual(["express"]);
  });
});
