import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 1024 },
  server: { port: 4020, strictPort: true },
  preview: { port: 4020, strictPort: true },
});
