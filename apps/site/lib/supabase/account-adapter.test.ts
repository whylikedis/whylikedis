import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  supabaseAccountAdapter,
  type AccountClient,
} from './account-adapter.ts';

const USER = { id: 'u1', email: 'dana@example.com' };
const ROW = {
  first_name: 'Dana',
  last_name: 'Levi',
  email: 'dana@example.com',
  avatar_url: 'https://img.test/d.png',
};

function fake(session: { user: typeof USER } | null, row: typeof ROW | null) {
  let listener:
    ((e: string, s: { user: typeof USER } | null) => void) | undefined;
  let unsubscribed = 0;
  const client: AccountClient = {
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange: (cb) => {
        listener = cb;
        return {
          data: { subscription: { unsubscribe: () => void unsubscribed++ } },
        };
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: row }) }),
      }),
    }),
  };
  return {
    client,
    fire: (s: { user: typeof USER } | null) => listener?.('SIGNED_IN', s),
    unsubscribed: () => unsubscribed,
  };
}
const later = (ms = 20) => new Promise((r) => setTimeout(r, ms));

test('no session reads as signed out', async () => {
  const { client } = fake(null, null);
  assert.equal(await supabaseAccountAdapter(async () => client).read(), null);
});

test('a session answers at once with the email, then the profile row improves it', async () => {
  const { client } = fake({ user: USER }, ROW);
  const adapter = supabaseAccountAdapter(async () => client);
  const seen: unknown[] = [];
  adapter.subscribe?.((a) => seen.push(a));
  assert.deepEqual(await adapter.read(), {
    id: 'u1',
    email: 'dana@example.com',
  });
  await later();
  assert.deepEqual(seen.at(-1), {
    id: 'u1',
    firstName: 'Dana',
    lastName: 'Levi',
    email: 'dana@example.com',
    imageUrl: 'https://img.test/d.png',
  });
});

test('a sign-out event reports signed out, and unsubscribing stops the listener', async () => {
  const f = fake({ user: USER }, null);
  const adapter = supabaseAccountAdapter(async () => f.client);
  const seen: unknown[] = [];
  const stop = adapter.subscribe?.((a) => seen.push(a));
  await later();
  f.fire(null);
  assert.deepEqual(seen, [null]);
  stop?.();
  assert.equal(f.unsubscribed(), 1);
});

test('a profile row that cannot be read is handed to onProfileError, and the session account stays', async () => {
  const { client } = fake({ user: USER }, null);
  const boom = new Error('profiles down');
  (client as { from: unknown }).from = () => ({
    select: () => ({
      eq: () => ({ maybeSingle: () => Promise.reject(boom) }),
    }),
  });
  const errors: unknown[] = [];
  const adapter = supabaseAccountAdapter(
    async () => client,
    (e) => errors.push(e),
  );
  assert.deepEqual(await adapter.read(), {
    id: 'u1',
    email: 'dana@example.com',
  });
  await later();
  assert.deepEqual(errors, [boom]);
});
