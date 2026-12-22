"use client";

import { createAuthClient } from "@neon/auth/next";

// Talks to the same-origin proxy at /api/auth (app/api/auth/[...path]/route.ts).
export const authClient = createAuthClient();
