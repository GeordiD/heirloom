import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    platform: 'node',
    target: 'node24',
    deps: { alwaysBundle: ['@heirloom/api-contract'] },
  },
});
