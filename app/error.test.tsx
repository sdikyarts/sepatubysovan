import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import AdminError from "./admin/error";
import PageError from "./error";

it.each([["store", PageError], ["admin", AdminError]])("%s error screen explains the problem and retries", (_name, ErrorScreen) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const retry = vi.fn();
  const error = new Error("db down");
  render(<ErrorScreen error={error} retry={retry} />);
  expect(screen.getByRole("alert").textContent).toContain("Halaman gagal dimuat");
  expect(screen.queryByText(/db down/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
  expect(retry).toHaveBeenCalled();
  expect(log).toHaveBeenCalledWith(error);
});
