import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    fileParallelism: false, // tous les fichiers de test partagent la même base de test
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});