// Nothing here sends anything: no reporter is set, so a report stays on the device and, in
// development, one console line. These checks pin that failures are *reported* where they used to
// vanish, and that the two error screens and the global handlers are wired.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  attachGlobalHandlers,
  buildReport,
  createCoreLog,
  DEFAULT_LIMITS,
} from './error-report-log-model.ts';

const read = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the global handlers report an uncaught error and an unhandled rejection', () => {
  const log = createCoreLog({
    max: 25,
    coalesceMs: 0,
    makeId: () => 'id',
    now: () => 1,
    build: (error, where, fatal, meta) =>
      buildReport(error, where, fatal, meta, DEFAULT_LIMITS),
  });
  const listeners = new Map<string, (event: unknown) => void>();
  attachGlobalHandlers(
    {
      addEventListener: (type: string, fn: unknown) =>
        void listeners.set(type, fn as (event: unknown) => void),
      removeEventListener: () => undefined,
    },
    log,
  );
  listeners.get('error')?.({ error: new Error('boom') });
  listeners.get('unhandledrejection')?.({ reason: new Error('late') });
  assert.deepEqual(
    log.recent().map((r) => [r.where, r.message]),
    [
      ['uncaught', 'boom'],
      ['unhandled rejection', 'late'],
    ],
  );
});

test('the app installs the global handlers once, in a client component', () => {
  const source = read('app/intent-bridge.tsx');
  assert.match(source, /^'use client'/);
  assert.match(source, /installGlobalHandlers\(\)/);
});

// The first load carries only the small core. The model (formatting, redaction, persistence) and the
// fallback are for the two error screens; a page that imported them would cost every page's bytes.
test('nothing on a first load imports the heavier error-report modules', () => {
  const heavy = /error-report-model|patterns\/error-fallback/;
  for (const file of [
    'app/intent-bridge.tsx',
    'app/account/account-view.tsx',
    'components/account-button.tsx',
    'lib/analytics.ts',
    'lib/player.ts',
  ]) {
    assert.doesNotMatch(read(file), heavy, file);
  }
  // The two error screens reach the fallback through a lazy import, so it is not in any first load.
  for (const file of ['app/error.tsx', 'app/global-error.tsx']) {
    assert.match(read(file), /from '\.\/lazy-error-fallback'/, file);
    assert.doesNotMatch(read(file), heavy, file);
  }
  const lazy = read('app/lazy-error-fallback.tsx');
  assert.match(lazy, /import\('\.\/error-screen'\)/);
  assert.doesNotMatch(
    lazy,
    /^import [^t].*(patterns\/error-fallback|error-screen)/m,
  );
  // The styled screen and what only it needs live in the lazy chunk.
  const screen = read('app/error-screen.tsx');
  assert.match(screen, /from '@\/components\/ui\/patterns\/error-fallback'/);
  assert.match(screen, /import '\.\/typefaces'/);
  assert.match(screen, /THEME_SCRIPT/);
});

// The last-resort screen is a bare shell: the typefaces' setup and the 8 kB theme script would be in
// every page's first load otherwise (measured in budget.json), for a screen almost nobody sees.
test('the last-resort error screen is a bare shell', () => {
  const root = read('app/global-error.tsx');
  assert.doesNotMatch(root, /^import .*(typefaces|theme-script)/m);
  assert.match(root, /<html[^>]*lang="en"/);
  assert.match(root, /<body/);
});

test('a route that throws shows the error screen, and so does the root layout', () => {
  const route = read('app/error.tsx');
  assert.match(route, /<ErrorFallback[^>]*where="route"/s);
  assert.match(route, /onBack=/);
  const root = read('app/global-error.tsx');
  assert.match(root, /<html/);
  assert.match(root, /<ErrorFallback[^>]*where="app"/s);
  assert.match(root, /import '\.\/globals\.css'/);
});

// The failures that used to be swallowed. A storage or analytics catch that is meant to be silent
// ("storage may be blocked") is not in this list on purpose.
const REPORTED: [string, string][] = [
  ['lib/player.ts', 'player: load'],
  ['lib/player.ts', 'player: save'],
  ['lib/analytics.ts', 'analytics: send'],
  ['components/account-button.tsx', 'account: profile'],
  ['app/account/account-view.tsx', 'account: connect'],
  ['app/account/account-view.tsx', 'account: disconnect'],
];
for (const [file, where] of REPORTED) {
  test(`${file} reports '${where}'`, () => {
    assert.match(read(file), new RegExp(`reportError\\([^)]*'${where}'`, 's'));
  });
}

test('no promise in the player or analytics is dropped with an empty catch', () => {
  for (const file of ['lib/player.ts', 'lib/analytics.ts']) {
    assert.doesNotMatch(read(file), /\.catch\(\(\) => \{\}\)/, file);
  }
});
