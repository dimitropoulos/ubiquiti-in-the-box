import { errorPage, statsPage } from './page.ts';
import { loadStats, type Analytics } from './stats.ts';

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex'
};

const TEXT_HEADERS = { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8' };

export default {
  async fetch(request: Request, env: { ANALYTICS: Analytics }, ctx: { access?: unknown }): Promise<Response> {
    // Cloudflare Access does the sign-in. If it's ever switched off, this stays
    // closed instead of becoming public.
    if (!ctx.access) {
      return new Response("Sign-in is required, and Cloudflare Access isn't protecting this page.\n", {
        status: 403,
        headers: TEXT_HEADERS
      });
    }

    if (new URL(request.url).pathname !== '/') {
      return new Response('Not found\n', { status: 404, headers: TEXT_HEADERS });
    }

    try {
      return new Response(statsPage(await loadStats(env.ANALYTICS)), { headers: HEADERS });
    } catch (error) {
      console.error(error);
      return new Response(errorPage(), { status: 502, headers: HEADERS });
    }
  }
};
