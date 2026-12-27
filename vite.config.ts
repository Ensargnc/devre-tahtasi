import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages'te site bu klasörün altında açılıyor
  base: command === 'build' || isPreview ? '/devre-tahtasi/' : '/',
  build: { outDir: 'docs' },
  plugins: [react(), tailwindcss()],
}))
