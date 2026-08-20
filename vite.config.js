import { defineConfig } from 'vite'
import { resolve } from 'node:path'

const target = process.env.TARGET || 'chrome'

export default defineConfig({
  root: 'src',
  publicDir: resolve(import.meta.dirname, 'public'),
  base: './',
  build: {
    outDir: resolve(import.meta.dirname, `dist/${target}`),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(import.meta.dirname, 'src/popup.html'),
        options: resolve(import.meta.dirname, 'src/options.html'),
        background: resolve(import.meta.dirname, 'src/background.js'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  test: {
    environment: 'node',
    include: ['../test/**/*.test.js'],
  },
})
