import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  root: 'client',
  plugins: [react(), tailwind()],
  build: { outDir: '../dist', emptyOutDir: true },
  server: { fs: { allow: ['.', '../server', '../node_modules'] }, proxy: { '/api': 'http://localhost:3000', '/uploads': 'http://localhost:3000' } },
})
