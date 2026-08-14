import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// HOST ADDRESSINI DEYISMEK UCUN CONFIG 

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5056',
        changeOrigin: true,
      },
    },
  },
})

// ozunuze uygun qoyun, localhost ile isleyende