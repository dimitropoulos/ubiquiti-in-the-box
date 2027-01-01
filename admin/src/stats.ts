const HOST = 'ubiquiti-in-the-box.dimitropoulos.dev';
const DAYS = 30; // The free plan keeps 32 days.
const DAY_MS = 24 * 60 * 60 * 1000;

export type Analytics = {
  query(options: { query: string }): Promise<{ data: Array<{ name: unknown; total: unknown }> }>;
};

export type Row = { name: string; total: number };
export type Day = { day: string; views: number };

export type Stats = {
  complete: boolean;
  days: Day[];
  requests: number;
  products: Row[];
  statuses: Row[];
  bots: Row[];
};

const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export async function loadStats(analytics: Analytics, now = Date.now()): Promise<Stats> {
  const days = Array.from({ length: DAYS }, (_, i) => isoDay(now - (DAYS - 1 - i) * DAY_MS));

  const count = async (column: string, where: string, tail: string): Promise<Row[]> => {
    const { data } = await analytics.query({
      query: `
        SELECT ${column} AS name, COUNT(*) AS total
        FROM events.httpRequests
        WHERE timestamp >= '${days[0]}T00:00:00Z'
          AND clientRequestHttpHost = '${HOST}'
          ${where}
        GROUP BY name
        ORDER BY ${tail}`
    });
    return data.map((row) => ({ name: String(row.name), total: Number(row.total) }));
  };

  const served = "AND edgeResponseStatus IN (200, 304) AND verifiedBotCategory = ''";
  // Only a browser that runs the page asks for this file. Most requests for the
  // page itself are from bots that don't say what they are.
  const view = `${served} AND clientRequestPath = '/products.json'`;
  const [requests, views, images, statuses, bots] = await Promise.all([
    count('toStartOfDay(timestamp)', '', 'name LIMIT 40'),
    count('toStartOfDay(timestamp)', view, 'name LIMIT 40'),
    // The site only loads the image of a product when somebody selects it.
    count('clientRequestPath', `${served} AND clientRequestPath LIKE '/images/%'`, 'total DESC LIMIT 15'),
    count('edgeResponseStatus', '', 'total DESC LIMIT 8'),
    count('verifiedBotCategory', "AND verifiedBotCategory != ''", 'total DESC LIMIT 8')
  ]);

  const byDay = new Map(views.map(({ name, total }) => [name.slice(0, 10), total]));

  // Cloudflare may hold less than the full period, and a missing day isn't a
  // day without visitors. So start at the first day that has any traffic.
  const first = requests[0]?.name.slice(0, 10) ?? days[days.length - 1];
  const known = days.filter((day) => day >= first);

  return {
    complete: known.length === DAYS,
    days: known.map((day) => ({ day, views: byDay.get(day) ?? 0 })),
    requests: requests.reduce((sum, { total }) => sum + total, 0),
    products: images.map(({ name, total }) => ({ name: name.replace(/^\/images\/|\.png$/g, ''), total })),
    statuses,
    bots
  };
}
