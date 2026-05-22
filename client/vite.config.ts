import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 9527,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      "/api": "http://localhost:9528",
      "/ws": { target: "ws://localhost:9528", ws: true },
    },
  },
});
