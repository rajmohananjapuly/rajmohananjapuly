/**
 * Runs during the Vercel build (`npm run vercel-build`).
 * 1. Writes a Postgres copy of the Prisma schema (local dev stays on SQLite).
 * 2. Generates the client, pushes the schema to DATABASE_URL.
 * 3. Seeds demo data only if the database is empty.
 */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

if (!process.env.DATABASE_URL?.startsWith("postgres")) {
  console.error("DATABASE_URL must be a Postgres connection string for deployment.");
  process.exit(1);
}

const schema = readFileSync("prisma/schema.prisma", "utf8").replace('provider = "sqlite"', 'provider = "postgresql"');
writeFileSync("prisma/schema.postgres.prisma", schema);

const run = (cmd) => {
  console.log(`$ ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
};

run("npx prisma generate --schema prisma/schema.postgres.prisma");
run("npx prisma db push --schema prisma/schema.postgres.prisma --skip-generate --accept-data-loss");

const { PrismaClient } = await import("@prisma/client");
const db = new PrismaClient();
const categories = await db.category.count();
await db.$disconnect();
if (categories === 0) {
  console.log("Empty database: seeding demo data.");
  run("npx tsx prisma/seed.ts");
} else {
  console.log(`Database already has ${categories} categories; skipping seed.`);
}
