import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: false,
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg}'],
        navigateFallbackDenylist: [/^\/~oauth/],
      },
      manifest: {
        name: 'MNR Group Complaint',
        short_name: 'MNR Complaint',
        description: 'MNR Group অভিযোগ ব্যবস্থাপনা সিস্টেম',
        start_url: '/',
        display: 'standalone',
        background_color: '#f5f7fa',
        theme_color: '#1e3a6b',
        icons: [
          { src: '/images/logo.jpg', sizes: '192x192', type: 'image/jpeg' },
          { src: '/images/logo.jpg', sizes: '512x512', type: 'image/jpeg' },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
