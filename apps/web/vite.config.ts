import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Cache the optional renderer separately from changing scene code.
          if (id.includes("/node_modules/three/")) return "canyon-three";
          if (id.includes("/lucide-react/")) return "icons";
        },
      },
    },
  },
  optimizeDeps: { include: ["react-dom"] },
  publicDir: resolve(
    process.cwd(),
    process.env.SYNTHETIC ? "data/test" : "data/public",
  ),
  server: { fs: { allow: [process.cwd()] } },
});
