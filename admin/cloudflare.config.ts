import { bindings, defineConfig } from 'cf/config';

// The Cloudflare Access application in front of the page. It's not a secret.
const AUDIENCE = 'ebcf3a39d873ed3d945a2c6747a1b50664f3d403d07f81a1531c173df4a43daf';

export default defineConfig({
  accountId: 'af21ef0cbf79c01685918561c8b96e69', // dimitropoulos
  worker: {
    name: 'ubiquiti-in-the-box-admin',
    compatibilityDate: '2026-12-29',
    entrypoint: './src/index.ts',
    // Cloudflare Access protects this domain and the previews, and nothing else.
    // So the Worker can't have any other address.
    domains: [
      'admin.ubiquiti-in-the-box.dimitropoulos.dev',
      // the previews, for example 12.pr.admin.ubiquiti-in-the-box.dimitropoulos.dev for pull request 12
      {
        hostname: 'pr.admin.ubiquiti-in-the-box.dimitropoulos.dev',
        production: false,
        previews: true
      }
    ],
    workersDev: false,
    previewUrls: false,
    env: {
      // There's no local copy of the traffic, so `cf dev` shows the real one.
      ANALYTICS: bindings.analyticsSql({ dev: { remote: true } })
    },
    // Who you are in `cf dev`
    access: {
      dev: {
        aud: AUDIENCE,
        identity: { email: 'you@example.com' }
      }
    }
  }
});
