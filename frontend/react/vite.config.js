import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// hesenbeyy: HOST ADDRESSINI DEYISMEK UCUN CONFIG

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // registration.html and support.html are their own entry points (the
      // sidebar opens them in a new tab), not routes in the SPA. Without
      // listing them here Vite only builds index.html, so both links 404 in
      // a production build even though they work under `npm run dev`.
      input: {
        main: resolve(__dirname, 'index.html'),
        registration: resolve(__dirname, 'registration.html'),
        support: resolve(__dirname, 'support.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': {
            target: 'http://localhost:5056', // 127.0.0.1
        changeOrigin: true,
      },
    },
  },
})

// hesenbeyy: ozunuze uygun qoyun, localhost ile isleyende