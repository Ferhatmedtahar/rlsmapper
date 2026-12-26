import { defineConfig } from "tsup";

/**
 * Bundles the core into the CLI so only one package is published. The worker
 * that replays migrations is its own entry next to index.js, where the core
 * looks for it.
 */
export default defineConfig({
  entry: {
    index: "src/index.ts",
    worker: "../core/src/schema/migrations/worker.ts",
  },
  format: ["esm"],
  platform: "node",
  target: "node20",
  outDir: "dist",
  clean: true,
  splitting: false,
  sourcemap: true,
  noExternal: ["@rlsmapper/core"],
  external: ["ts-morph", "@electric-sql/pglite", "@electric-sql/pglite-pgvector", "pg", "smol-toml"],
});
