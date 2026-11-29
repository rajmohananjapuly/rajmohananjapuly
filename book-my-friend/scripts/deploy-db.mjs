/**
 * Runs during the Vercel build (`npm run vercel-build`).
 * 1. Writes a Postgres copy of the Prisma schema (local dev stays on SQLite).
 * 2. Generates the client, pushes the schema to DATABASE_URL.
 * 3. Seeds demo data only if the database is empty.
 */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

// Vercel's Postgres integrations name the variable differently depending on the provider.
const pooled = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL;
const direct = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || pooled;
if (!pooled?.startsWith("postgres")) {
  console.error("No Postgres connection string found. Set DATABASE_URL (or add a Postgres store to the Vercel project).");
  process.exit(1);
}
// Schema push works best over a direct (non-pooled) connection.
process.env.DATABASE_URL = direct;

const schema = readFileSync("prisma/schema.prisma", "utf8").replace('provider = "sqlite"', 'provider = "postgresql"');
writeFileSync("prisma/schema.postgres.prisma", schema);

const run = (cmd) => {
  console.log(`$ ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
};

run("npx prisma generate --schema prisma/schema.postgres.prisma");
run("npx prisma db push --schema prisma/schema.postgres.prisma --skip-generate --accept-data-loss");

const { PrismaClient } = await import("@prisma/client");
const db = new PrismaClient({ datasourceUrl: direct });
const categories = await db.category.count();
await db.$disconnect();
if (categories === 0) {
  console.log("Empty database: seeding demo data.");
  run("npx tsx prisma/seed.ts");
} else {
  console.log(`Database already has ${categories} categories; skipping seed.`);
}
// Always attach bundled images to categories and demo companions (idempotent).
run("npx tsx prisma/sync-media.ts");
