import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('./src/main.js', import.meta.url)),
      name: 'VueNestable',
      fileName: (format) => (format === 'umd' ? 'index.umd.cjs' : `index.${format}.js`),
      formats: ['es', 'umd']
    },
    rolldownOptions: {
      // Vue comes from the app; immutability-helper is small and bundled, so the UMD build works on its own.
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue'
        },
        exports: 'named'
      }
    }
  },
  test: {
    environment: 'jsdom'
  }
})
