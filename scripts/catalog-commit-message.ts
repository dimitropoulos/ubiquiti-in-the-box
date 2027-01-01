import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as YAML from 'js-yaml';

// Prints the commit message for a catalog update, from what changed in
// product-cache.yaml since the last commit:
//
//   new: up-alarmhub                            products were added
//   update: ua-g3-flex-b, ua-g3-flex-w (title)  only existing products changed
//   chore: update product catalog               anything else
//
// To see the message for a commit in the past, pass it as an argument:
//   node scripts/catalog-commit-message.ts 2ab8d91

const CACHE_FILE = 'product-cache.yaml';
const GENERIC_SUBJECT = 'chore: update product catalog';
const MAX_SUBJECT_LENGTH = 72;

const FIELD_LABELS: Record<string, string> = {
  productName: 'name',
  productTitle: 'title',
  productDescription: 'description',
  productId: 'id',
  image: 'image',
  noInTheBoxImage: 'image',
  urls: 'urls'
};

type Catalog = Record<string, Record<string, unknown>>;

function parseCatalog(yaml: string): Catalog {
  return (YAML.load(yaml) ?? {}) as Catalog;
}

function catalogAt(revision: string): Catalog {
  return parseCatalog(
    execFileSync('git', ['show', `${revision}:${CACHE_FILE}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  );
}

function changedFields(before: Record<string, unknown>, after: Record<string, unknown>): string[] {
  const fields = Object.keys(FIELD_LABELS).filter(
    (field) => JSON.stringify(before[field]) !== JSON.stringify(after[field])
  );
  return [...new Set(fields.map((field) => FIELD_LABELS[field]))];
}

// Names as many products as fit, and always at least one.
function subject(prefix: string, models: string[], suffix = ''): string {
  for (let shown = models.length; shown > 1; shown -= 1) {
    const rest = models.length - shown;
    const line = `${prefix}: ${models.slice(0, shown).join(', ')}${rest > 0 ? ` and ${rest} more` : ''}${suffix}`;
    if (line.length <= MAX_SUBJECT_LENGTH) return line;
  }
  return `${prefix}: ${models[0]}${models.length > 1 ? ` and ${models.length - 1} more` : ''}${suffix}`;
}

function commitMessage(before: Catalog, after: Catalog): string {
  const added = Object.keys(after).filter((model) => !(model in before));
  const removed = Object.keys(before).filter((model) => !(model in after));
  const changed = Object.keys(after)
    .filter((model) => model in before)
    .map((model) => ({ model, fields: changedFields(before[model], after[model]) }))
    .filter(({ fields }) => fields.length > 0);

  let title = GENERIC_SUBJECT;
  if (added.length > 0) {
    title = subject(
      'new',
      added.map((model) => model.toLowerCase())
    );
  } else if (changed.length > 0 && removed.length === 0) {
    const fields = [...new Set(changed.flatMap((change) => change.fields))];
    title = subject(
      'update',
      changed.map(({ model }) => model.toLowerCase()),
      ` (${fields.join(', ')})`
    );
  }

  const details = [
    ...added.map((model) => `- added ${model}: ${String(after[model].productTitle)}`),
    ...changed.map(({ model, fields }) => `- changed ${model}: ${fields.join(', ')}`),
    ...removed.map((model) => `- removed ${model}`)
  ];
  return details.length > 0 ? `${title}\n\n${details.join('\n')}` : title;
}

const revision = process.argv[2];
console.log(
  revision
    ? commitMessage(catalogAt(`${revision}^`), catalogAt(revision))
    : commitMessage(catalogAt('HEAD'), parseCatalog(fs.readFileSync(CACHE_FILE, 'utf8')))
);
