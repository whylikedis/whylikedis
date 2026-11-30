import assert from 'node:assert/strict';
import { test } from 'node:test';
import { signInLead } from './sign-in-lead.ts';

test('with accounts on, the sign-in page says new readers use the same buttons', () => {
  assert.equal(
    signInLead(true),
    'New here? The same buttons make your account.',
  );
});

test('with accounts off, there are no buttons, so the page promises none', () => {
  assert.equal(signInLead(false), undefined);
});
