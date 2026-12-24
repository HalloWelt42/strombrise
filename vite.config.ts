import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  // Adresse auf GitHub Pages
  base: "/strombrise/",
  plugins: [svelte()],
  build: { target: "es2022" },
  worker: { format: "es" },
});
