import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Makes Pulse installable ("Añadir a pantalla de inicio") and caches the
    // app shell so it opens instantly. Data from Supabase is never cached:
    // groups and sessions are always fresh.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Pulse',
        short_name: 'Pulse',
        description: 'Encuentra un grupo para correr cerca de ti y únete con un toque.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f6f5f0',
        theme_color: '#f6f5f0',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html', // deep links like /grupo/123 open the app offline too
        globPatterns: ['**/*.{js,css,html,png,woff2}'], // includes the bundled fonts
      },
    }),
  ],
})
