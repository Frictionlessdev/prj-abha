import { defineConfig } from "drizzle-kit";

/**
 * drizzle-kit config for @abha/db (T0.2).
 *
 * DATABASE_URL is read lazily via a getter on `dbCredentials`, so importing
 * this module never touches the environment and never throws. `pnpm verify`
 * (lint, typecheck, test) must run without a live DB or a set DATABASE_URL.
 *
 * The getter also does not throw when the variable is missing: drizzle-kit
 * validates the whole config object (and so reads `url`) even for
 * `drizzle-kit generate`, which only diffs the schema and needs no database.
 * Commands that really connect (migrate/push/studio) will fail with
 * drizzle-kit's own connection error if DATABASE_URL is unset.
 */
export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./migrations",
  dialect: "postgresql",
  tsconfig: "./tsconfig.json",
  dbCredentials: {
    get url(): string {
      return process.env.DATABASE_URL ?? "";
    },
  },
});
