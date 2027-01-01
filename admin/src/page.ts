import type { Day, Row, Stats } from './stats.ts';

const STATUS_NAMES: Record<string, string> = {
  200: 'OK',
  301: 'Redirect',
  302: 'Redirect',
  304: 'Not modified',
  307: 'Redirect',
  400: 'Bad request',
  403: 'Forbidden',
  404: 'Not found',
  405: 'Method not allowed',
  499: 'Visitor left early',
  500: 'Server error',
  502: 'Bad gateway',
  522: 'Timed out'
};

// Paths come straight from whoever made the request, so escape everything.
const escape = (value: string): string => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const number = (value: number): string => value.toLocaleString('en-US');
const plural = (value: number, noun: string): string => `${number(value)} ${noun}${value === 1 ? '' : 's'}`;
const sum = (days: Day[]): number => days.reduce((total, { views }) => total + views, 0);

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const shortDate = (day: string): string => dateFormat.format(new Date(day));

const tile = (label: string, value: number): string => `<div><dt>${label}</dt><dd>${number(value)}</dd></div>`;

function table(name: string, total: string, rows: Row[]): string {
  if (rows.length === 0) return '<p>Nothing yet.</p>';
  const body = rows.map((row) => `<tr><td>${escape(row.name)}</td><td>${number(row.total)}</td></tr>`);
  return `<table>
      <thead><tr><th scope="col">${name}</th><th scope="col">${total}</th></tr></thead>
      <tbody>${body.join('')}</tbody>
    </table>`;
}

function chart(days: Day[]): string {
  const max = Math.max(...days.map(({ views }) => views));
  const bars = days.map(({ day, views }, i) => {
    const label = `${shortDate(day)}${i === days.length - 1 ? ' so far' : ''}: ${plural(views, 'view')}`;
    const side = i < days.length / 2 ? 'start' : 'end';
    return `<li class="${side}" style="--h:${max ? (views / max) * 100 : 0}%"><span>${label}</span></li>`;
  });
  const rows = [...days].reverse().map(({ day, views }) => ({ name: shortDate(day), total: views }));
  return `
    <p class="scale">${number(max)}</p>
    <ol class="bars">${bars.join('')}</ol>
    <p class="ends"><span>${shortDate(days[0].day)}</span><span>Today</span></p>
    <details>
      <summary>Show as a table</summary>
      ${table('Day (UTC)', 'Views', rows)}
    </details>`;
}

const section = (title: string, body: string): string => `
  <section>
    <h2>${title}</h2>
    ${body}
  </section>`;

export function statsPage({ complete, days, requests, products, statuses, bots }: Stats): string {
  const period = complete ? `${days.length} days` : `since ${shortDate(days[0].day)}`;
  const responses = statuses.map(({ name, total }) => ({ name: `${name} ${STATUS_NAMES[name] ?? ''}`, total }));

  return layout(`
  <dl>
    ${tile('Views today', days[days.length - 1].views)}
    ${tile('Views, 7 days', sum(days.slice(-7)))}
    ${tile(`Views, ${period}`, sum(days))}
    ${tile(`All requests, ${period}`, requests)}
  </dl>
  ${section('Views per day', chart(days))}
  <div class="columns">
    ${section('Most selected products', table('Product', 'Times', products))}
    ${section('Responses', table('Status', 'Requests', responses))}
    ${section('Known bots', table('Kind', 'Requests', bots))}
  </div>

  <footer>
    A view is one time that the page loaded its list of products, which leaves
    out bots that only request the page itself. A product counts as selected when its
    image loads, so selecting it again from the browser’s cache isn’t counted.
    Generated PDFs and “Download all” aren’t counted, because neither one makes
    a request of its own to the site. Bots that Cloudflare has verified aren’t
    counted as views or selections, but others can be. Days are in UTC, and busy
    periods are estimated from a sample.
  </footer>`);
}

export const errorPage = (): string => layout('<p>Cloudflare’s analytics didn’t respond. Reload to try again.</p>');

const layout = (body: string): string => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Traffic · Ubiquiti In The Box</title>
<style>${css}</style>
</head>
<body>
<main>
  <h1>Traffic</h1>
  ${body}
</main>
</body>
</html>`;

const css = `
:root {
  color-scheme: light dark;
  --bg: light-dark(#fff, #131416);
  --text: light-dark(#1c1d1f, #ececee);
  --muted: light-dark(#5a5c61, #a5a7ad);
  --line: light-dark(#dcdde0, #33353a);
  --panel: light-dark(#f4f4f5, #1e2023);
  --bar: light-dark(#2a78d6, #3987e5);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: var(--bg); color: var(--muted); font: 1rem/1.6 system-ui, sans-serif; }
main { display: grid; gap: 2.5rem; max-width: 60rem; margin: auto; padding: clamp(1.5rem, 5vw, 3rem) 1.5rem; }
main > *, .columns > * { min-width: 0; }
h1, h2, dd, td { color: var(--text); }
h1 { font-size: 2rem; line-height: 1.15; }
h2 { font-size: 1.125rem; margin-bottom: 0.5rem; }

dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); gap: 1rem; }
dl div { padding: 1rem 1.25rem; background: var(--panel); }
dt { font-size: 0.875rem; }
dd { font-size: 1.75rem; font-weight: 600; line-height: 1.3; }

.scale, .ends, footer, summary { font-size: 0.875rem; }
.scale { border-bottom: 1px solid var(--line); }
.ends { display: flex; justify-content: space-between; }
.bars { display: flex; height: 11rem; border-bottom: 1px solid var(--muted); list-style: none; }
.bars li { position: relative; flex: 1; display: flex; align-items: end; padding: 0 1px; }
.bars li::before { content: ""; width: 100%; max-width: 1.5rem; margin: auto auto 0; height: var(--h); background: var(--bar); border-radius: 4px 4px 0 0; }
.bars li:hover { background: var(--panel); }
.bars span {
  position: absolute; z-index: 1; bottom: 100%; left: 0; padding: 0.25rem 0.6rem;
  background: var(--text); color: var(--bg); font-size: 0.875rem; white-space: nowrap;
  opacity: 0; pointer-events: none;
}
.bars .end span { left: auto; right: 0; }
.bars li:hover span { opacity: 1; }
summary { margin-top: 0.75rem; cursor: pointer; }

.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 2.5rem 2rem; }
table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; }
th { font-size: 0.875rem; font-weight: 400; text-align: left; }
th, td { padding: 0.35rem 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; vertical-align: top; }
th:last-child, td:last-child { padding-left: 1rem; text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
`;
