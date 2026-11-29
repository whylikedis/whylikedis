// The one check on the built site: the hosted fact page shows every verified card in full and no
// draft card at all beyond its claim, only verified cards get an answer page, and the site asks
// search engines to stay away. Run after `next build`.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const read = (p) => readFileSync(join(here, p), 'utf8');
const { cards } = JSON.parse(read('data/site.json'));

// Where `next build` writes a prerendered page depends on the builder: a plain build writes
// .next/server/app/facts.html, and Vercel's build adapter writes
// .next/server/route-cache/APP_PAGE/<hash>/$/facts.html.
// Find each page by name rather than by one fixed path, and fail with what was found.
const built = readdirSync(join(here, '.next'), { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.html') && !f.startsWith(`cache${sep}`));
const page = (name) => {
  const hit = built.find(
    (f) =>
      f.endsWith(`app${sep}${name}.html`) ||
      f.endsWith(`app${sep}${name}${sep}index.html`) ||
      f.endsWith(`${sep}$${sep}${name}.html`), // Vercel: server/route-cache/APP_PAGE/<hash>/$/
  );
  assert.ok(
    hit,
    `no built ${name} page under .next; html files found: ${built.join(', ') || 'none'}`,
  );
  return read(join('.next', hit));
};
const html = page('facts');

// A card shown in full carries its id in a <code> tag; a draft is listed by its claim only.
const shown = (c) => html.includes(`<code>${c.id}</code>`);
const verified = cards.filter((c) => c.status === 'verified');
assert.ok(
  verified.length > 0,
  'no verified card: the check would prove nothing',
);
for (const c of cards) {
  assert.equal(
    shown(c),
    c.status === 'verified',
    `${c.id} (${c.status}) is ${shown(c) ? '' : 'not '}shown in full`,
  );
}
// Each verified card has its own answer page, and no draft has one, wherever the builder writes it.
for (const c of cards) {
  const has = built.some(
    (f) => f.endsWith(`${c.id}.html`) || f.endsWith(`${c.id}${sep}index.html`),
  );
  assert.equal(
    has,
    c.status === 'verified',
    `${c.id} (${c.status}) ${has ? 'has' : 'has no'} answer page`,
  );
}
assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
assert.match(page('index'), /Where we stand/);
// The test-only crash page is a route in the e2e build (E2E_FIXTURES=1) and in no other build.
const routes = Object.keys(
  JSON.parse(read('.next/server/app-paths-manifest.json')),
);
assert.equal(
  routes.some((r) => r.startsWith('/e2e-crash')),
  process.env.E2E_FIXTURES === '1',
  `the e2e-crash route ${process.env.E2E_FIXTURES === '1' ? 'is missing from the e2e build' : 'is in a build that is not the e2e build'}; routes: ${routes.join(', ')}`,
);
console.log(
  `site check: ${verified.length} verified cards in full and on their own pages, ${cards.length - verified.length} drafts by claim only`,
);
