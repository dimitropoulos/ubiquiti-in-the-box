import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [cloudflare()],
  clearScreen: false,
  server: {
    port: 5174,
    strictPort: true
  }
});
