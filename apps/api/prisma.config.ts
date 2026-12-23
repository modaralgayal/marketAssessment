import "dotenv/config";
import { defineConfig } from "prisma/config";
import { resolveDatabaseUrl } from "./src/lib/databaseUrl";

// Prisma 7: the datasource URL lives here, not in schema.prisma. The CLI
// (migrate deploy in the Render preDeploy step) gets the same TLS rule as the app.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Empty when unset so `prisma generate` still works in CI, which has no DATABASE_URL.
    url: process.env.DATABASE_URL
      ? resolveDatabaseUrl(process.env.DATABASE_URL, process.env.NODE_ENV ?? "development")
      : "",
  },
});
