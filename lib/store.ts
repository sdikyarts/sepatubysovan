"use client";

import { useSyncExternalStore } from "react";

/**
 * Cart and wishlist stores.
 * - Guest: kept in this browser's localStorage.
 * - Signed in: kept on the customer's account in Postgres (/api/cart, /api/wishlist); the
 *   browser holds only an in-memory copy. AccountSync switches modes on sign-in/sign-out.
 */
function createStore<T>(key: string, initial: T, endpoint: string, field: string) {
  const listeners = new Set<() => void>();
  let cache: T | undefined;
  let account = false; // true while a signed-in customer's data is loaded
  let unsaved: { value: T } | null = null;
  let saving = false;

  function readLocal(): T {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  }

  function read(): T {
    if (cache === undefined) cache = account ? initial : readLocal();
    return cache;
  }

  function set(next: T) {
    cache = next;
    listeners.forEach((listener) => listener());
  }

  /** keepalive: the save still finishes when the customer leaves the page right after a change. */
  function put(value: T) {
    return fetch(endpoint, {
      method: "PUT", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [field]: value }),
    });
  }

  /** One save at a time, always the newest value, so an older save can't undo a newer change. */
  async function saveAll() {
    saving = true;
    while (unsaved) {
      const { value } = unsaved;
      unsaved = null;
      try {
        const response = await put(value);
        const data = response.ok ? await response.json() : null;
        if (data && account && !unsaved) set(data[field] as T);
      } catch {
        // Offline: the change stays on screen and goes along with the next save.
      }
    }
    saving = false;
  }

  /** Leaving the page: send a change that was still waiting for the previous save. */
  function saveBeforeLeaving() {
    if (!unsaved) return;
    const { value } = unsaved;
    unsaved = null;
    put(value).catch(() => {});
  }

  function write(next: T) {
    set(next);
    if (account) {
      // Optimistic: the UI updates now; the account copy is replaced in the background.
      unsaved = { value: next };
      if (!saving) void saveAll();
    } else {
      window.localStorage.setItem(key, JSON.stringify(next));
    }
  }

  /** Signed in: load the account copy, merge in what was saved as a guest, then clear the guest copy. */
  async function loadAccount(merge: (account: T, guest: T) => T, isEmpty: (value: T) => boolean) {
    const response = await fetch(endpoint);
    if (!response.ok) return;
    const remote = (await response.json())[field] as T;
    const guest = readLocal();
    account = true;
    window.localStorage.removeItem(key);
    if (isEmpty(guest)) set(remote);
    else write(merge(remote, guest));
  }

  /** Signed out: drop the account copy; this browser starts empty as a guest. */
  function resetToGuest() {
    if (!account) return;
    account = false;
    unsaved = null;
    set(readLocal());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function useValue() {
    return useSyncExternalStore(subscribe, read, () => initial);
  }

  if (typeof window !== "undefined") window.addEventListener("pagehide", saveBeforeLeaving);

  return { read, write, useValue, loadAccount, resetToGuest };
}

export type CartItem = { productId: string; size: string; quantity: number };

const cartStore = createStore<CartItem[]>("sbs-cart", [], "/api/cart", "items");
const wishlistStore = createStore<string[]>("sbs-wishlist", [], "/api/wishlist", "ids");

// False until the first sync is done. Before that an empty list may only mean "not loaded yet".
let synced = false;
const syncListeners = new Set<() => void>();
function markSynced() {
  synced = true;
  syncListeners.forEach((listener) => listener());
}

/** True once the cart and wishlist are known, so pages don't call them empty too early. */
export function useSavedReady() {
  return useSyncExternalStore((listener) => {
    syncListeners.add(listener);
    return () => syncListeners.delete(listener);
  }, () => synced, () => false);
}

/** Called by AccountSync when the session changes. */
export async function syncAccount(signedIn: boolean) {
  if (!signedIn) {
    cartStore.resetToGuest();
    wishlistStore.resetToGuest();
    markSynced();
    return;
  }
  try {
    await loadAccounts();
  } finally {
    markSynced(); // also when loading failed: an empty list beats loading forever
  }
}

async function loadAccounts() {
  await Promise.all([
    wishlistStore.loadAccount((account, guest) => [...new Set([...account, ...guest])], (ids) => !ids.length),
    cartStore.loadAccount((account, guest) => {
      // Same shoe + size in both: add the quantities together (capped at 99).
      const merged = account.map((item) => ({ ...item }));
      for (const item of guest) {
        const existing = merged.find((i) => i.productId === item.productId && i.size === item.size);
        if (existing) existing.quantity = Math.min(99, existing.quantity + item.quantity);
        else merged.push({ ...item });
      }
      return merged;
    }, (items) => !items.length),
  ]);
}

export function useCart() {
  const items = cartStore.useValue();
  return {
    items,
    add(productId: string, size: string, quantity = 1) {
      const current = cartStore.read();
      const existing = current.find((i) => i.productId === productId && i.size === size);
      cartStore.write(existing
        ? current.map((i) => (i === existing ? { ...i, quantity: Math.min(99, i.quantity + quantity) } : i))
        : [...current, { productId, size, quantity }]);
    },
    setQuantity(productId: string, size: string, quantity: number) {
      cartStore.write(cartStore.read()
        .map((i) => (i.productId === productId && i.size === size ? { ...i, quantity: Math.min(99, quantity) } : i))
        .filter((i) => i.quantity > 0));
    },
    remove(productId: string, size: string) {
      cartStore.write(cartStore.read().filter((i) => !(i.productId === productId && i.size === size)));
    },
    clear() {
      cartStore.write([]);
    },
  };
}

export function useWishlist() {
  const ids = wishlistStore.useValue();
  return {
    ids,
    has: (productId: string) => ids.includes(productId),
    toggle(productId: string) {
      const current = wishlistStore.read();
      wishlistStore.write(current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]);
    },
  };
}
