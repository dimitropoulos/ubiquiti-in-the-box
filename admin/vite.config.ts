import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [cloudflare()],
  clearScreen: false,
  server: {
    // next to the site's 5173, so both can run at once
    port: 5174,
    strictPort: true
  }
});
