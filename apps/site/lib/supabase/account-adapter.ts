import type { Account } from '@/components/ui/patterns/account-menu-model';
import type { AccountAdapter } from '@/components/ui/patterns/use-account';

// The slice of the Supabase browser client the account control reads. Narrow on purpose: a test
// hands in a fake with these four members.
type User = { id: string; email?: string | null };
export type AccountClient = {
  auth: {
    getSession(): Promise<{ data: { session: { user: User } | null } }>;
    onAuthStateChange(
      callback: (event: string, session: { user: User } | null) => void,
    ): { data: { subscription: { unsubscribe(): void } } };
  };
  from(table: 'profiles'): {
    select(columns: string): {
      eq(
        column: 'id',
        value: string,
      ): {
        maybeSingle(): PromiseLike<{
          data: {
            first_name: string | null;
            last_name: string | null;
            email: string | null;
            avatar_url: string | null;
          } | null;
        }>;
      };
    };
  };
};

const PROFILE_COLUMNS = 'id, first_name, last_name, email, avatar_url';

/**
 * Supabase as the account control's adapter. The session answers first, with what the session
 * knows (an email), so the bar settles at once; the profile row (name, photo) arrives after and
 * replaces it. Pages stay static: nothing is read until the browser asks.
 */
export function supabaseAccountAdapter(
  client: () => Promise<AccountClient>,
  // A profile row that could not be read leaves the session's own account in place.
  onProfileError: (error: unknown) => void = () => undefined,
): AccountAdapter {
  let publish: ((account: Account | null) => void) | undefined;

  const basic = (user: User): Account => ({ id: user.id, email: user.email });

  // Returns the session's account now and sends the better one when the profile row is read. The
  // profile read waits a tick: a call into the client from inside onAuthStateChange can deadlock.
  const settle = (c: AccountClient, user: User): Account => {
    setTimeout(() => {
      Promise.resolve(
        c
          .from('profiles')
          .select(PROFILE_COLUMNS)
          .eq('id', user.id)
          .maybeSingle(),
      ).then(({ data }) => {
        if (data)
          publish?.({
            id: user.id,
            firstName: data.first_name,
            lastName: data.last_name,
            email: data.email ?? user.email,
            imageUrl: data.avatar_url,
          });
      }, onProfileError);
    }, 0);
    return basic(user);
  };

  return {
    async read() {
      const c = await client();
      const { data } = await c.auth.getSession();
      return data.session ? settle(c, data.session.user) : null;
    },
    subscribe(onChange) {
      publish = onChange;
      let live = true;
      let stop: (() => void) | undefined;
      client().then((c) => {
        if (!live) return;
        const { data } = c.auth.onAuthStateChange((_event, session) =>
          onChange(session ? settle(c, session.user) : null),
        );
        stop = () => data.subscription.unsubscribe();
      });
      return () => {
        live = false;
        publish = undefined;
        stop?.();
      };
    },
  };
}
