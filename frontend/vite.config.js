import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',   // aceita conexões da rede local
    proxy: {
      '/api': 'http://localhost:3001'
    }
  }
})
