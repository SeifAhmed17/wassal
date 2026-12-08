import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  // The app always calls /api/v1; in development Vite hands those calls to the backend.
  server: { port: 5174, strictPort: true, proxy: { "/api": "http://localhost:5250" } },
});
