import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { host: true, port: 5173, fs: { strict: false }, allowedHosts: true },
  preview: { host: true, port: 4173, allowedHosts: true },
})
