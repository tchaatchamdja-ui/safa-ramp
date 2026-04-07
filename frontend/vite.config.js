import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Le build est lu par Express depuis ../frontend/dist
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 3000,
    // En développement, les appels /api sont proxifiés vers Express
    proxy: {
      '/api': {
        target: 'http://localhost:5070',
        changeOrigin: true,
      }
    }
  }
})

