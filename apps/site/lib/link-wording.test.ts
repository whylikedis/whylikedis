// A link in an email is opened, not "pressed": "press" reads as a button or a keyboard key, and
// on a phone or with a screen reader the instruction is unclear. Sign-in and account copy say "open".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

for (const file of [
  '../app/sign-in/sign-in-panel.tsx',
  '../app/account/account-view.tsx',
]) {
  test(`${file} tells readers to open the emailed link, not press it`, () => {
    const src = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\bpress the link\b/i);
    assert.match(src, /open the link/i);
  });
}
