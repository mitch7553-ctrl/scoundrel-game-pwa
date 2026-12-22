import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      injectRegister: false,
      manifest: {
        name: 'Scoundrel — A Solo Dungeon Crawl',
        short_name: 'Scoundrel',
        description: 'A solo dungeon card game you can play offline.',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#101016',
        theme_color: '#101016',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        clientsClaim: true,
        // The plugin adds manifest icons and the manifest automatically.
        globPatterns: ['index.html', 'assets/*.{css,js,png,jpg,woff2}'],
        globIgnores: ['assets/deck.jpg'],
        // Public card files have stable names and need content revisions.
        dontCacheBustURLsMatching: /^assets\/index-[\w-]+\.(js|css)$/,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  server: { host: '127.0.0.1', port: 5188, strictPort: true },
  preview: { host: '127.0.0.1', port: 4188, strictPort: true },
})
