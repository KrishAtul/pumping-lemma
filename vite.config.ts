import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  // GitHub Pages serves the site from /pumping-lemma/, so the built files
  // need that prefix, and so does `npm run preview` which serves those files.
  // The dev server keeps using / so localhost stays simple.
  base: command === 'build' || isPreview ? '/pumping-lemma/' : '/',
}))
