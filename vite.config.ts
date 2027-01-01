import pkg from './package.json' with { type: 'json' }
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(pkg.version) },
  plugins: [vue()],
  build: { assetsInlineLimit: 200000, chunkSizeWarningLimit: 1000, target: 'es2022', modulePreload: false },
  test: { include: ['tests/**/*.test.{ts,mjs}'], setupFiles: ['tests/setup.ts'] },
})
