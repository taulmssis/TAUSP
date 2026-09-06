import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// hesenbeyy: HOST ADDRESSINI DEYISMEK UCUN CONFIG 

export default defineConfig({
  plugins: [react()],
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