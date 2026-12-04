
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'url'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
  ],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  publicDir: false,

  server: {
    host: true,
    port: 5173,
    strictPort: true,

    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },

    watch: { usePolling: true, interval: 1000 },
  },

  preview: {
    allowedHosts: [
      'guestregister-demo.up.railway.app',
      'reliable-clarity-production-98b9e933.up.railway.app',
    ],
  },
})
