import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "../apps/web/src"),
      "@exams/db/schema": path.resolve(__dirname, "../packages/db/dist/schema.js"),
      "@exams/db/seed": path.resolve(__dirname, "../packages/db/dist/seed.js"),
      "@exams/db/search": path.resolve(__dirname, "../packages/db/dist/search.js"),
      "@exams/db": path.resolve(__dirname, "../packages/db/dist/index.js"),
    },
  },
  test: {
    include: ["unit/**/*.test.ts"],
    environment: "node",
  },
});
