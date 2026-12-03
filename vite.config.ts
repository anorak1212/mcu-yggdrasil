import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// En GitHub Pages el sitio vive bajo /mcu-yggdrasil/. En local se sirve en la raíz.
const base = process.env.GITHUB_ACTIONS ? "/mcu-yggdrasil/" : "/";

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
});
