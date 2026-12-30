import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '#shared': resolve(__dirname, 'shared'),
      '~': resolve(__dirname),
      '@': resolve(__dirname)
    }
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts']
  }
})
