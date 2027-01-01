import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  accountId: 'af21ef0cbf79c01685918561c8b96e69', // dimitropoulos
  worker: {
    name: 'ubiquiti-in-the-box-admin',
    compatibilityDate: '2026-12-29',
    entrypoint: './src/index.ts',
    // Cloudflare Access protects this domain and nothing else, so the Worker
    // can't have any other address.
    domains: ['admin.ubiquiti-in-the-box.dimitropoulos.dev'],
    workersDev: false,
    previewUrls: false,
    env: {
      ANALYTICS: bindings.analyticsSql()
    }
  }
});
