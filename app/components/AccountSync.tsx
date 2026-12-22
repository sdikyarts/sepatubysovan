"use client";

import { useEffect } from "react";
import { authClient } from "@/lib/auth/client";
import { syncAccount } from "@/lib/store";

// Switches the cart and wishlist between this browser (guest) and the signed-in account.
export default function AccountSync() {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id;
  useEffect(() => {
    if (!isPending) void syncAccount(Boolean(userId));
  }, [userId, isPending]);
  return null;
}
