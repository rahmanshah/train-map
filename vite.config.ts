import { defineConfig } from "vite";

// Dev-server proxy: the browser calls /api/... on localhost, Vite forwards it to
// Digitraffic. This sidesteps any CORS question and lets us send the
// Digitraffic-User header from the server side instead of the browser.
export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: "https://rata.digitraffic.fi",
        changeOrigin: true,
        headers: { "Digitraffic-User": "shah-hackathon-train-map" },
      },
    },
  },
});
