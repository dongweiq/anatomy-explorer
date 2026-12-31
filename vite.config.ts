import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: [
            "three",
            "three/addons/loaders/GLTFLoader.js",
            "three/addons/controls/OrbitControls.js",
            "three/addons/libs/meshopt_decoder.module.js",
          ],
        },
      },
    },
  },
});
