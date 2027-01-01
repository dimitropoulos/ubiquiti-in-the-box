import type { Product } from './types';

type Entry = {
  product: Product;
  // Name and model, as words and without any separators.
  title: string;
  compact: string;
  model: string;
  // Description and store category, which count for less.
  details: string;
};

export type Match = { product: Product; inDetails: boolean };

// Keeps "+" and "." because of names like PoE++ and 2.5G.
const words = (text: string): string => ` ${text.toLowerCase().replace(/[^a-z0-9+.]+/g, ' ').trim()}`;
const compact = (text: string): string => text.toLowerCase().replace(/[^a-z0-9+.]+/g, '');

export function queryTerms(query: string): string[] {
  return words(query).split(' ').filter(Boolean);
}

// For example "switching enterprise", from the link to the store.
const storeCategory = (product: Product): string =>
  (product.url.match(/\/category\/([^/]+)/)?.[1] ?? '').replace(/^accessories-/, '');

export function buildIndex(products: Product[]): Entry[] {
  return products.map((product) => ({
    product,
    title: words(`${product.name} ${product.model}`),
    compact: compact(product.model),
    model: words(product.model),
    details: `${words(`${product.description} ${storeCategory(product)}`)} `
  }));
}

function scoreTerm(entry: Entry, term: string): number {
  if (entry.title.includes(` ${term}`)) return 4;
  if (term.length >= 3 && entry.title.includes(term)) return 3;
  // "uswflex" finds USW-Flex.
  if (term.length >= 4 && entry.compact.includes(term)) return 3;
  // One or two letters are the start of too many words.
  if (entry.details.includes(term.length >= 3 ? ` ${term}` : ` ${term} `)) return 1;
  // "cameras" finds "camera".
  if (term.length > 3 && term.endsWith('s')) return scoreTerm(entry, term.slice(0, -1));
  return 0;
}

// Every term has to match somewhere. The best matches come first, and equally
// good ones keep the order of the index.
export function search(index: Entry[], query: string): Match[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return index.map(({ product }) => ({ product, inDetails: false }));

  const whole = compact(query);
  const found: Array<Match & { score: number }> = [];
  for (const entry of index) {
    const scores = terms.map((term) => scoreTerm(entry, term));
    if (scores.includes(0)) continue;
    let score = scores.reduce((sum, value) => sum + value, 0) / terms.length;
    if (entry.compact === whole) score += 20;
    else if (entry.compact.startsWith(whole)) score += 10;
    found.push({ product: entry.product, inDetails: scores.includes(1), score });
  }
  return found.sort((a, b) => b.score - a.score);
}

// Splits a text into parts, where every second one is a match.
export function splitMatches(text: string, terms: string[]): string[] {
  if (terms.length === 0) return [text];
  const patterns = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((term) => {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return term.length >= 3 ? escaped : `(?<![a-z0-9])${escaped}`;
    });
  return text.split(new RegExp(`(${patterns.join('|')})`, 'gi'));
}
