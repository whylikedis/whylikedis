// The sign-in page and the auth callback send a person back to `?next=`. Both go through the kit's
// safeReturnPath with this site's fallback. This is the table site #111 shipped, kept here so the
// protection cannot regress when the kit moves: every hostile address lands on the account page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { safeReturnPath as kit } from '../../components/ui/patterns/account-menu-model.ts';

const HOME = '/account/';
const safeNext = (next: unknown) => kit(next, HOME);

const hostile: [string, unknown][] = [
  ['protocol-relative', '//evil.com'],
  ['tab between slashes', '/\t/evil.com'],
  ['newline between slashes', '/\n/evil.com'],
  ['carriage return between slashes', '/\r/evil.com'],
  ['slash then backslash', '/\\evil.com'],
  ['backslash then slash', '\\/evil.com'],
  ['two backslashes', '\\\\evil.com'],
  ['backslash later in the path', '/ok\\evil.com'],
  ['absolute url', 'https://evil.com'],
  ['javascript url', 'javascript:alert(1)'],
  ['leading space', '  /x'],
  ['trailing space', '/x '],
  ['control character', '/x\u0001y'],
  ['delete character', '/x\u007fy'],
  ['no leading slash', 'evil.com'],
  ['empty', ''],
  ['null', null],
  ['undefined', undefined],
  ['a number', 7],
  ['an object', { toString: () => '/ok' }],
  ['unicode line separator', '/ /evil.com'],
  ['longer than any address we make', '/' + 'a'.repeat(2048)],
];
for (const [name, input] of hostile) {
  test(`the return path refuses: ${name}`, () => {
    assert.equal(safeNext(input), HOME);
  });
}

for (const input of [
  '/',
  '/ok/path?x=1#y',
  '/account/',
  '/sign-in/?next=/account/',
]) {
  test(`the return path keeps ${input}`, () => {
    assert.equal(safeNext(input), input);
  });
}

// An encoded slash is still a path on this site: a browser does not decode it before resolving.
test('the return path keeps an encoded double slash as a path on this site', () => {
  assert.equal(safeNext('/%2F%2Fevil.com'), '/%2F%2Fevil.com');
  assert.equal(
    new URL('/%2F%2Fevil.com', 'http://site.invalid').host,
    'site.invalid',
  );
});

// The table above proves the function. This proves the doors use it: every place that reads
// ?next= wraps it, with the account page as the fallback.
test('every reader of ?next= goes through safeReturnPath', () => {
  for (const file of [
    '../../app/auth/callback/route.ts',
    '../../app/sign-in/sign-in-panel.tsx',
  ]) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(
      source,
      /safeReturnPath\(\s*[\w.]+\.get\('next'\),\s*'\/account\/'\s*\)/,
      file,
    );
  }
});
