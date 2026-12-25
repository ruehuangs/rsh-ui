import { defineConfig } from 'vitest/config'
import Vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [Vue()],
  test: {
    clearMocks: true,
    environment: 'happy-dom',
    include: ['packages/**/__tests__/**/*.test.ts'],
    coverage: {
      reporter: ['text', 'json-summary', 'json'],
      exclude: ['play/**', 'docs/**', 'packages/components/*/style/**'],
    },
  },
})
