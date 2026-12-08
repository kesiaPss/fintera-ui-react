import path from "path";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { API_CACHE_NAME, IMAGE_CACHE_NAME } from "./src/lib/apiCache.js";

// Add PWA configuration
const pwaConfig = {
  registerType: "autoUpdate",
  includeAssets: [],
  workbox: {
    // woff2 fonts and favicon.ico must be precached for offline first loads;
    // nginx caches them for a year but the browser still misses on a cold,
    // offline start without the service worker copy.
    globPatterns: ["**/*.{js,css,html,png,jpg,jpeg,gif,svg,webp,woff2,ico}"],
    navigateFallback: "/index.html",
    navigateFallbackAllowlist: [/^(?!\/__).*/],
    runtimeCaching: [
      {
        // Branding accepts WebP/JPEG and uploads land as .webp; without these
        // formats uploaded images bypass the runtime cache entirely.
        urlPattern: /\.(png|jpe?g|gif|svg|webp|avif|ico)$/i,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: IMAGE_CACHE_NAME,
          // Bound the Cache Storage footprint; without this the image cache
          // grows forever across visits.
          expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
        },
      },
      // Binary downloads must not occupy the small JSON api-cache budget or
      // risk serving a stale file. Kept ahead of the api-cache rule because
      // Workbox uses the first matching route.
      {
        urlPattern:
          /\/api\/v1\/(?:reports\/[^?]*_(?:export|pdf)|payments\/\d+\/download_receipt|historical_sales\/[^/]+\/evidence|identity_documents\/)|[?&]download=1/,
        handler: "NetworkOnly",
      },
      // Cache GET API responses briefly to reduce Railway egress on repeat visits
      {
        urlPattern: /^https?:\/\/[^/]+\/api\/v1\//,
        handler: "NetworkFirst",
        options: {
          networkTimeoutSeconds: 8,
          cacheName: API_CACHE_NAME,
          expiration: { maxEntries: 64, maxAgeSeconds: 60 },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
    ],
  },
  manifest: {
    id: "/",
    // Static by nature: the admin-configured app_name is applied at runtime,
    // so the install labels stay brand-neutral.
    name: "Gestión de proyectos, contratos y pagos",
    short_name: "Gestión",
    description: "Gestión de proyectos, contratos, pagos y comisiones inmobiliarias.",
    lang: "es",
    dir: "ltr",
    scope: "/",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F7F9",
    theme_color: "#15803D",
    categories: ["business", "finance", "productivity"],
    icons: [
      {
        src: "pwa-64x64.png",
        sizes: "64x64",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "pwa-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "pwa-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "maskable-icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  },
};

// https://vitejs.dev/config/
const socialOgImage = {
  // Social crawlers need an absolute og:image URL; the SPA origin is not
  // known at build time, so the image is referenced through the API origin.
  // The branding-logo endpoint 302-redirects to the tenant's uploaded logo
  // (configured in admin) or to the default logo when none is set.
  // VITE_API_URL already includes the /api/v1 prefix.
  name: "social-og-image",
  transformIndexHtml(html) {
    const api = String(process.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
    const image = api ? `${api}/branding-logo` : "/logo.png";
    return html.replace("__OG_IMAGE_URL__", image);
  },
};

export default defineConfig({
  base: "/",
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@config": path.resolve(import.meta.dirname, "./config.js"),
      "@auth": path.resolve(import.meta.dirname, "./auth.js"),
    },
  },
  plugins: [react(), tailwindcss(), socialOgImage, VitePWA(pwaConfig)],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
    // Performance/benchmark suites can exceed the 5s default under CI load.
    testTimeout: 20000,
    hookTimeout: 20000,
  },
  server: {
    watch: {
      usePolling: true,
    },
  },
  optimizeDeps: {
    include: ['jwt-decode']
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes("node_modules")) {
            // Core React and any package that uses React – must share same chunk to avoid "createContext of undefined"
            if (id.includes("react-dom") || id.includes("react-router-dom") || id.includes("react/")) return "vendor";
            if (id.includes("@rollbar/react")) return "vendor";
            // Heavy UI / chart libs – split so no single chunk blows the limit
            if (id.includes("chart.js") || id.includes("react-chartjs-2")) return "charts";
            // Keep @fortawesome in vendor – splitting it causes "Cannot access 'Te' before initialization"
            if (id.includes("@fortawesome")) return "vendor";
            if (id.includes("framer-motion")) return "motion";
            if (id.includes("quill")) return "quill";
            // Medium libs (no React dependency)
            if (id.includes("date-fns")) return "date-fns";
            if (id.includes("@rollbar") || id.includes("rollbar")) return "rollbar";
            if (id.includes("aos")) return "aos";
            if (id.includes("driver.js")) return "driver";
            if (id.includes("dompurify")) return "dompurify";
            // Do NOT catch-all the rest into "vendor-misc" – that chunk can load before
            // React is available and breaks packages that use createContext (e.g. React libs).
            // Let Rollup put remaining node_modules in default chunks so React stays a singleton.
          }
        },
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      }
    },
    chunkSizeWarningLimit: 600,
  }
});
