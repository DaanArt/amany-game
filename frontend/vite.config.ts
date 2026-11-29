/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/amany-game/',
  plugins: [react()],
  server: { host: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Integration tests need a local Supabase; npm run test:integration runs them.
    exclude: ['**/node_modules/**', ...(process.env.INTEGRATION ? [] : ['**/*.integration.test.ts'])],
  },
})
