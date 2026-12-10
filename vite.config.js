import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  optimizeDeps: {
    exclude: ["@imgly/background-removal"],
  },
  server: {
    port: 5173,
    open: false,
  },
});
