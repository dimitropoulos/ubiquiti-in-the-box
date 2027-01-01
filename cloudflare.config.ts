import { defineConfig } from 'cf/config';

export default defineConfig({
  accountId: 'af21ef0cbf79c01685918561c8b96e69', // dimitropoulos
  worker: {
    name: 'ubiquiti-in-the-box',
    compatibilityDate: '2026-12-29',
    domains: [
      'ubiquiti-in-the-box.dimitropoulos.dev',
      // the previews, for example 12.pr.ubiquiti-in-the-box.dimitropoulos.dev for pull request 12
      {
        hostname: 'pr.ubiquiti-in-the-box.dimitropoulos.dev',
        production: false,
        previews: true
      }
    ],
    workersDev: false,
    previewUrls: false
  }
});
