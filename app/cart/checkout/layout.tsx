import type { ReactNode } from "react";
import { CheckoutGate } from "./gate";

// Every checkout step needs an account, so each order reaches the shop and the customer's order history.
export default function CheckoutLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <CheckoutGate>{children}</CheckoutGate>;
}
