/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'path'

// The API lives on a different port during development. Proxying it under the same origin as the app
// (http://localhost:5173/api/v1 -> http://localhost:3000/api/v1) is what makes the HttpOnly refresh
// cookie work: it is SameSite=Strict and scoped to /api/v1/auth, so the browser only sends it back on
// same-origin requests. Without the proxy the app would be cross-origin and every /auth/refresh would 401.
const API_TARGET = process.env.VITE_PROXY_TARGET || 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api/v1': {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    css: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
