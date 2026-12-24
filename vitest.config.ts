import { defineConfig } from 'vitest/config';

/**
 * Unit testing configuration for Spiegel PDF Studio.
 *
 * @see {@link https://vitest.dev/config/ | Vitest}
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: false,
    clearMocks: true,
  },
});