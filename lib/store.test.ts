import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The stores keep module-level state, so each test loads a fresh copy.
async function loadStore() {
  vi.resetModules();
  return import("./store");
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("guest cart", () => {
  it("adds, merges the same shoe and size, and caps at 99", async () => {
    const { useCart } = await loadStore();
    const { result } = renderHook(() => useCart());
    act(() => result.current.add("mrcx3fd", "42"));
    act(() => result.current.add("mrcx3fd", "42", 2));
    act(() => result.current.add("mrcx3fd", "43"));
    expect(result.current.items).toEqual([
      { productId: "mrcx3fd", size: "42", quantity: 3 },
      { productId: "mrcx3fd", size: "43", quantity: 1 },
    ]);
    act(() => result.current.add("mrcx3fd", "42", 500));
    expect(result.current.items[0].quantity).toBe(99);
  });

  it("changes quantity, drops lines at zero, removes and clears", async () => {
    const { useCart } = await loadStore();
    const { result } = renderHook(() => useCart());
    act(() => result.current.add("a", "41"));
    act(() => result.current.add("b", "42"));
    act(() => result.current.setQuantity("a", "41", 4));
    expect(result.current.items[0].quantity).toBe(4);
    act(() => result.current.setQuantity("a", "41", 0));
    expect(result.current.items.map((i) => i.productId)).toEqual(["b"]);
    act(() => result.current.remove("b", "42"));
    expect(result.current.items).toEqual([]);
    act(() => result.current.add("c", "40"));
    act(() => result.current.clear());
    expect(result.current.items).toEqual([]);
  });

  it("saves to this browser and survives a reload", async () => {
    const first = await loadStore();
    const { result } = renderHook(() => first.useCart());
    act(() => result.current.add("a", "41"));
    expect(JSON.parse(window.localStorage.getItem("sbs-cart") ?? "[]")).toHaveLength(1);

    const reloaded = await loadStore();
    const { result: after } = renderHook(() => reloaded.useCart());
    expect(after.current.items).toEqual([{ productId: "a", size: "41", quantity: 1 }]);
  });

  it("starts empty when the saved data is broken", async () => {
    window.localStorage.setItem("sbs-cart", "{not json");
    const { useCart } = await loadStore();
    const { result } = renderHook(() => useCart());
    expect(result.current.items).toEqual([]);
  });
});

describe("guest wishlist", () => {
  it("toggles a product on and off", async () => {
    const { useWishlist } = await loadStore();
    const { result } = renderHook(() => useWishlist());
    act(() => result.current.toggle("a"));
    expect(result.current.has("a")).toBe(true);
    act(() => result.current.toggle("a"));
    expect(result.current.ids).toEqual([]);
  });
});

describe("signing in and out", () => {
  const respond = (body: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);

  it("merges the guest cart and wishlist into the account, then clears the guest copy", async () => {
    window.localStorage.setItem("sbs-cart", JSON.stringify([{ productId: "a", size: "41", quantity: 2 }, { productId: "b", size: "42", quantity: 1 }]));
    window.localStorage.setItem("sbs-wishlist", JSON.stringify(["x", "y"]));
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((url, init) => {
      if (init?.method === "PUT") return respond(JSON.parse(String(init.body)));
      if (url === "/api/cart") return respond({ items: [{ productId: "a", size: "41", quantity: 98 }] });
      return respond({ ids: ["y", "z"] });
    });
    const store = await loadStore();
    await act(() => store.syncAccount(true));

    const { result: cart } = renderHook(() => store.useCart());
    const { result: wishlist } = renderHook(() => store.useWishlist());
    expect(cart.current.items).toEqual([
      { productId: "a", size: "41", quantity: 99 }, // 98 + 2, capped
      { productId: "b", size: "42", quantity: 1 },
    ]);
    expect(wishlist.current.ids).toEqual(["y", "z", "x"]);
    expect(window.localStorage.getItem("sbs-cart")).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("/api/cart", expect.objectContaining({ method: "PUT" }));
  });

  it("uses the account copy as is when the guest had nothing", async () => {
    vi.mocked(fetch).mockImplementation((url) =>
      url === "/api/cart" ? respond({ items: [{ productId: "a", size: "41", quantity: 1 }] }) : respond({ ids: [] }));
    const store = await loadStore();
    await act(() => store.syncAccount(true));
    const { result } = renderHook(() => store.useCart());
    expect(result.current.items).toHaveLength(1);
    expect(vi.mocked(fetch)).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: "PUT" }));
  });

  it("keeps the guest data when the account can't be loaded", async () => {
    window.localStorage.setItem("sbs-wishlist", JSON.stringify(["x"]));
    vi.mocked(fetch).mockImplementation(() => respond({}, false));
    const store = await loadStore();
    await act(() => store.syncAccount(true));
    const { result } = renderHook(() => store.useWishlist());
    expect(result.current.ids).toEqual(["x"]);
  });

  it("drops the account copy on sign-out", async () => {
    vi.mocked(fetch).mockImplementation((url) =>
      url === "/api/cart" ? respond({ items: [{ productId: "a", size: "41", quantity: 1 }] }) : respond({ ids: ["z"] }));
    const store = await loadStore();
    await act(() => store.syncAccount(true));
    await act(() => store.syncAccount(false));
    const { result } = renderHook(() => store.useCart());
    expect(result.current.items).toEqual([]);
  });
});

describe("useSavedReady", () => {
  it("turns true after the first sync, even when loading the account fails", async () => {
    const { syncAccount, useSavedReady } = await loadStore();
    const { result } = renderHook(() => useSavedReady());
    expect(result.current).toBe(false);
    vi.mocked(fetch).mockRejectedValue(new Error("offline"));
    await act(async () => {
      await syncAccount(true).catch(() => {});
    });
    expect(result.current).toBe(true);
  });
});
