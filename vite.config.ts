import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react(), tailwindcss(), tsconfigPaths()],
  // Axios.ts reads this CRA-style variable; this folder has no API server, so requests stay on the dev server.
  define: { "process.env.REACT_APP_AXIOS_API": "undefined" },
});
