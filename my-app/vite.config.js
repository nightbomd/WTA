
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  plugins: [react()],

  // Firebase serves from the domain root; GitHub Pages serves this project
  // from the /WTA/ repository path.
  base: mode === "github" ? "/WTA/" : "/",

  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, "/api"),
      },
    },
  },
}));
