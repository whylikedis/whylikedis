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
// Links and deep links (docs/link-map.md). Every internal link lands on a built page, and its
// #anchor on an id of that page. Every page is linked from another page, unless a visitor arrives
// from somewhere else (ENTRY_ONLY) or the link is drawn in the browser (CLIENT_LINKED: then the
// source that draws it must still hold the href). Every section heading carries an id, so a
// section can be shared by its address; on an answer page, every fact too.
const ENTRY_ONLY = {
  '/play/': 'live rooms are not linked from the navigation yet (#64)',
  '/daily/s/': 'where a shared daily result lands, from the link someone sent',
  '/e2e-crash/': 'a test-only page in the e2e build',
};
const CLIENT_LINKED = {
  '/sign-in/': 'components/account-button.tsx',
  '/account/': 'components/account-button.tsx',
  '/daily/practice/': 'app/daily/daily-question.tsx',
};
const plain = join('server', 'app') + sep;
const pages = new Map(
  built
    .filter(
      (f) => f.startsWith(plain) && !f.slice(plain.length).startsWith('_'),
    )
    .map((f) => {
      const rel = f
        .slice(plain.length)
        .replace(/\.html$/, '')
        .split(sep)
        .join('/');
      return [rel === 'index' ? '/' : `/${rel}/`, read(join('.next', f))];
    }),
);
if (pages.size === 0) {
  // Vercel's builder writes pages under hashed names; CI and the pre-push hook build plainly.
  console.log('link check: skipped, no plain build under .next/server/app');
} else {
  const ids = (h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const idsOf = new Map([...pages].map(([u, h]) => [u, new Set(ids(h))]));
  const linkedFrom = new Map();
  const problems = [];
  for (const [u, h] of pages) {
    const dup = ids(h).filter((id, i, all) => all.indexOf(id) !== i);
    if (dup.length) problems.push(`${u}: duplicate ids ${dup.join(', ')}`);
    for (const [, raw] of h.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
      const href = raw.replaceAll('&amp;', '&');
      if (
        /^[a-z]+:/i.test(href) &&
        !href.startsWith('https://www.whylikedis.fyi/')
      )
        continue;
      const to = new URL(href, `https://www.whylikedis.fyi${u}`);
      if (!pages.has(to.pathname)) {
        problems.push(`${u}: links to ${href}, which is no page`);
        continue;
      }
      const id = decodeURIComponent(to.hash.slice(1));
      if (id && !idsOf.get(to.pathname).has(id))
        problems.push(
          `${u}: links to ${href}, and ${to.pathname} has no id "${id}"`,
        );
      if (to.pathname !== u) linkedFrom.set(to.pathname, u);
    }
    const main = h.slice(h.indexOf('id="main"'), h.indexOf('<footer'));
    // A SectionHeader takes its id on its wrapper, around the eyebrow and the <h2>.
    for (const m of main.matchAll(/<h2\b([^>]*)>(.*?)<\/h2>/g)) {
      const wrapper = /section-header-title/.test(m[1])
        ? main
            .slice(0, m.index)
            .match(/<div data-slot="section-header"[^>]*>/g)
            ?.at(-1)
        : undefined;
      if (!/\sid="/.test(m[1]) && !/\sid="/.test(wrapper ?? ''))
        problems.push(
          `${u}: <h2> "${m[2].replace(/<[^>]+>/g, '').slice(0, 50)}" has no id`,
        );
    }
  }
  // Each fact of an answer has its own address, /answers/<id>/#fact-<n>, which opens it.
  for (const c of verified) {
    const have = idsOf.get(`/answers/${c.id}/`) ?? new Set();
    c.facts.forEach((_, i) => {
      if (!have.has(`fact-${i + 1}`))
        problems.push(`/answers/${c.id}/: no id "fact-${i + 1}"`);
    });
  }
  for (const u of pages.keys()) {
    if (
      linkedFrom.has(u) ||
      Object.keys(ENTRY_ONLY).some((p) => u.startsWith(p))
    )
      continue;
    const src = CLIENT_LINKED[u];
    if (src && [`'${u}'`, `"${u}"`].some((q) => read(src).includes(q)))
      continue;
    problems.push(`${u}: no page links here (an orphan)`);
  }
  assert.deepEqual(problems, [], `link check:\n${problems.join('\n')}`);
  console.log(
    `link check: ${pages.size} pages, every link and anchor lands, no orphan`,
  );
}
console.log(
  `site check: ${verified.length} verified cards in full and on their own pages, ${cards.length - verified.length} drafts by claim only`,
);
