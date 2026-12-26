import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL("./", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      // `server-only` throws outside a React Server environment.
      // Tests run in plain Node, so point it at an empty module.
      {
        find: /^server-only$/,
        replacement: fileURLToPath(
          new URL("./tests/stubs/server-only.ts", import.meta.url),
        ),
      },
      // Match the `@/*` alias from tsconfig.json.
      { find: /^@\//, replacement: root },
    ],
  },
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
  },
});
