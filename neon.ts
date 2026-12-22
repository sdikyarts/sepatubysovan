import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  auth: true,
  buckets: {
    // "private" is the default; use "public_read" for anonymous reads
    uploads: { access: "private" },
    // Product photos: shoppers load them, so anonymous reads; writes need credentials.
    "product-photos": { access: "public_read" },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    // Long-lived environments, one per git branch: production ← main (default branch),
    // staging ← staging, dev ← dev. These must never expire.
    if (branch.name === "staging" || branch.name === "dev") {
      return {};
    }
    if (!branch.exists) {
      // Other new branches (feature/CI experiments): auto-expire
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
