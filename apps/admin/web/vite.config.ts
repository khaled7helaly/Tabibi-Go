/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'node:path'

// The API lives on a different port during development. Proxying it under the same origin as the app
// (http://localhost:5173/api/v1 -> http://localhost:5001/api/v1) is what makes the HttpOnly refresh
// cookie work: it is SameSite=Strict and scoped to /api/v1/auth, so the browser only sends it back on
// same-origin requests. Without the proxy the app would be cross-origin and every /auth/refresh would 401.
const API_TARGET = process.env.VITE_PROXY_TARGET || 'http://localhost:5001'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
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
  build: {
    // Split the heavy, rarely-changing vendor libraries out of the entry chunk so it stays
    // below the 500 kB warning limit and the libraries can be cached independently of app code.
    // A blanket `/node_modules/` group is intentionally avoided: it would swallow the lazily
    // imported route chunks (e.g. recharts in ReportCharts) and recreate one huge bundle.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
            {
              name: 'radix-vendor',
              test: /node_modules[\\/](radix-ui|@radix-ui|@floating-ui)[\\/]/,
            },
            {
              name: 'redux-vendor',
              test: /node_modules[\\/](@reduxjs|react-redux|redux|immer|reselect)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    css: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
