import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim();

  if (mode === "production" && (!apiBaseUrl || /localhost|127\.0\.0\.1/i.test(apiBaseUrl))) {
    throw new Error(
      "Set VITE_API_BASE_URL to the deployed GateTix API URL before building for production.",
    );
  }

  return {
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
    },
  };
});
