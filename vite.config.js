import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const rootDir = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(rootDir, 'index.html'),
        admin: resolve(rootDir, 'admin.html'),
        rider: resolve(rootDir, 'rider.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:5175',
      '/uploads': 'http://127.0.0.1:5175',
    },
  },
})
