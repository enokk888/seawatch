import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  optimizeDeps: { include: ["react-dom"] },
  publicDir: resolve(
    process.cwd(),
    process.env.SYNTHETIC ? "data/test" : "data/public",
  ),
  server: { fs: { allow: [process.cwd()] } },
});
