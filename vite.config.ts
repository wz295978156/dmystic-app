import { defineConfig } from "vite";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  publicDir: "public",
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        onboarding: resolve(root, "onboarding.html"),
        admin: resolve(root, "admin.html"),
      },
    },
  },
});