import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// E2E test config — proxies to test backend on :9628
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 9627,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      "/api": "http://localhost:9628",
      "/ws": { target: "ws://localhost:9628", ws: true },
    },
  },
});
