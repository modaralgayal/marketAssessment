import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env.js";
import { resolveDatabaseUrl } from "./lib/databaseUrl.js";

// Prisma 7 requires a driver adapter. In production, non-local databases are
// forced to TLS (see lib/databaseUrl.ts).
const adapter = new PrismaPg({
  connectionString: resolveDatabaseUrl(env.DATABASE_URL, env.NODE_ENV),
});

export const prisma = new PrismaClient({ adapter });
