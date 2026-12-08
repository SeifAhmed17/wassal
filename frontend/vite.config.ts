import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");

  return {
    plugins: [react(), tailwindcss()],
    resolve: { tsconfigPaths: true },
    // Use the live Swagger API by default. Set VITE_API_PROXY_TARGET for a local backend.
    server: {
      port: 5174,
      strictPort: true,
      proxy: {
        "/api": {
          target: env["VITE_API_PROXY_TARGET"] || "https://wassal.tryasp.net",
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});
