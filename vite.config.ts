import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  // Multi-page build: one HTML entry per served URL.
  //   index.html     → /            (Setup Persona screen)
  //   component.html → /component   (isolated component sandbox)
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        component: resolve(import.meta.dirname, 'component.html'),
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: ['legacy-js-api', 'import'],
      },
    },
  },
})
