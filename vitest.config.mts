import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

// Unit tests (Vitest + React Testing Library), following the Next.js Vitest guide.
// Async Server Components and database-backed routes need a running app, so they're left to
// end-to-end tests; coverage reports what the unit tests actually reach.
export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    // `server-only` throws outside the Next.js server on purpose; tests import those modules directly.
    alias: { "server-only": fileURLToPath(new URL("./test/server-only.ts", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next"],
    coverage: {
      provider: "v8",
      include: ["app/**/*.{ts,tsx}", "lib/**/*.ts"],
      // Route entry files (pages, layouts, loading and not-found screens) are async Server
      // Components or thin wrappers; Next.js recommends end-to-end tests for them. Keep in
      // sync with sonar.coverage.exclusions in sonar-project.properties.
      exclude: ["**/*.test.{ts,tsx}", "**/*.d.ts", "app/**/page.tsx", "app/**/layout.tsx", "app/**/loading.tsx", "app/**/not-found.tsx"],
      // lcov feeds SonarCloud; text prints the table in the terminal.
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "coverage",
    },
  },
});
