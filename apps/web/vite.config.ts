import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// Split large third-party libraries into long-lived vendor chunks. The marketing
// site and the admin/dashboard code then load only what they use, and the
// vendor chunks stay cached across deploys when app code changes.
const VENDOR_GROUPS: Array<[string, RegExp]> = [
  ["vendor-firebase", /node_modules[\\/](firebase|@firebase)[\\/]/],
  ["vendor-react", /node_modules[\\/](react|react-dom|scheduler)[\\/]/],
  ["vendor-router", /node_modules[\\/](react-router|react-router-dom|@remix-run)[\\/]/],
  ["vendor-query", /node_modules[\\/]@tanstack[\\/]/],
  ["vendor-forms", /node_modules[\\/](react-hook-form|@hookform|zod)[\\/]/],
];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          for (const [name, pattern] of VENDOR_GROUPS) {
            if (pattern.test(id)) return name;
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
