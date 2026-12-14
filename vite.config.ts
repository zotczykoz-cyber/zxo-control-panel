import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The window loads dist/index.html from disk, so paths must be relative. tray.html is the panel under the menu bar icon.
export default defineConfig({ base: "./", plugins: [react()], build: { outDir: "dist", emptyOutDir: true, rollupOptions: { input: { index: "index.html", tray: "tray.html" } } } });
