"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import type { Profile } from "@/lib/profile";

/**
 * The signed-in customer with their phone and address.
 * status: "guest" = signed out, "failed" = signed in but the details didn't load (see `retry`).
 */
export function useProfile() {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ request: string; profile: Profile | null } | null>(null);
  const request = `${userId}#${attempt}`;

  useEffect(() => {
    if (!userId) return;
    let stale = false;
    void fetch("/api/profile")
      .then((r) => (r.ok ? (r.json() as Promise<Profile>) : null))
      .catch(() => null)
      .then((profile) => {
        if (!stale) setResult({ request, profile });
      });
    return () => {
      stale = true;
    };
  }, [userId, request]);

  const loaded = result?.request === request ? result : null;
  const status = profileStatus(isPending, Boolean(userId), loaded);
  return {
    user: session?.user,
    profile: loaded?.profile ?? null,
    status,
    retry: () => setAttempt((n) => n + 1),
    /** Shows a value that was just saved, without loading everything again. */
    patch: (change: Partial<Profile>) => setResult((r) => (r?.profile ? { ...r, profile: { ...r.profile, ...change } } : r)),
  };
}

function profileStatus(isPending: boolean, signedIn: boolean, loaded: { profile: Profile | null } | null) {
  if (isPending) return "loading";
  if (!signedIn) return "guest";
  if (!loaded) return "loading";
  return loaded.profile ? "ready" : "failed";
}
