import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const sharedSrc = fileURLToPath(new URL('../shared/src', import.meta.url));

export default defineConfig({
  // node:sqlite is a Node 22 built-in that this Vite version does not know;
  // let Node load it natively at runtime.
  ssr: {
    external: ['node:sqlite'],
  },
  resolve: {
    alias: {
      '@shared': sharedSrc,
    },
  },
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.ts'],
    pool: 'forks',
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
