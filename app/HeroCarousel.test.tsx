import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HeroCarousel from "./HeroCarousel";

let reduced = false;
let listener: (() => void) | undefined;
beforeEach(() => {
  reduced = false;
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation(() => ({
    get matches() { return reduced; },
    addEventListener: (_: string, cb: () => void) => { listener = cb; },
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => vi.useRealTimers());

const title = () => screen.getByRole("heading", { level: 1 }).textContent;

describe("HeroCarousel", () => {
  it("autoplays through the slides and wraps around", () => {
    render(<HeroCarousel />);
    expect(title()).toBe("Koleksi Terbaru");
    for (const next of ["Koleksi Men", "Koleksi Women", "Koleksi Unisex", "Koleksi Kids", "Koleksi Terbaru"]) {
      act(() => { vi.advanceTimersByTime(3000); });
      expect(title()).toBe(next);
    }
    expect(screen.getByRole("link", { name: "Belanja Sekarang" }).getAttribute("href")).toBe("/produk");
  });

  it("dots select a slide", () => {
    render(<HeroCarousel />);
    fireEvent.click(screen.getByRole("button", { name: "Koleksi Women" }));
    expect(title()).toBe("Koleksi Women");
    expect(screen.getByRole("button", { name: "Koleksi Women" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("link", { name: "Belanja Sekarang" }).getAttribute("href")).toBe("/produk/women");
  });

  it("pause button stops and resumes autoplay", () => {
    render(<HeroCarousel />);
    fireEvent.click(screen.getByRole("button", { name: "Jeda" }));
    act(() => { vi.advanceTimersByTime(20000); });
    expect(title()).toBe("Koleksi Terbaru");
    fireEvent.click(screen.getByRole("button", { name: "Putar" }));
    act(() => { vi.advanceTimersByTime(3000); });
    expect(title()).toBe("Koleksi Men");
  });

  it("holds while pointer or focus is inside", () => {
    render(<HeroCarousel />);
    const hero = screen.getByRole("region", { name: "Koleksi sepatubysovan" });
    fireEvent.pointerEnter(hero);
    act(() => { vi.advanceTimersByTime(7000); });
    expect(title()).toBe("Koleksi Terbaru");
    fireEvent.pointerLeave(hero);
    const dot = screen.getByRole("button", { name: "Koleksi Men" });
    fireEvent.focus(dot);
    act(() => { vi.advanceTimersByTime(7000); });
    expect(title()).toBe("Koleksi Terbaru");
    fireEvent.blur(dot, { relatedTarget: screen.getByRole("button", { name: "Koleksi Women" }) });
    act(() => { vi.advanceTimersByTime(7000); });
    expect(title()).toBe("Koleksi Terbaru");
    fireEvent.blur(dot, { relatedTarget: null });
    act(() => { vi.advanceTimersByTime(3000); });
    expect(title()).toBe("Koleksi Men");
  });

  it("reduced motion disables autoplay and hides the pause button", () => {
    reduced = true;
    render(<HeroCarousel />);
    expect(screen.queryByRole("button", { name: "Jeda" })).toBeNull();
    act(() => { vi.advanceTimersByTime(20000); });
    expect(title()).toBe("Koleksi Terbaru");
    reduced = false;
    act(() => listener?.());
    expect(screen.getByRole("button", { name: "Jeda" })).toBeTruthy();
  });
});
