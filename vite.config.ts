import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || "/",
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/pdfjs-dist")) return "vendor-pdfjs";
          if (id.includes("node_modules/@cantoo/pdf-lib")) return "vendor-pdflib";
          if (id.includes("node_modules/@fontsource-variable")) return "fonts";
          if (id.includes("node_modules/react-dom") || id.includes("node_modules/react")) return "vendor-react";
        },
      },
    },
  },
});
