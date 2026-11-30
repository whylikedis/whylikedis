/**
 * The line under the "Sign in" heading. It points at buttons, so it is shown only where there are
 * buttons: with accounts off the page holds one sentence saying so, and a line promising "the same
 * buttons" above it sent a reader looking for something that is not there.
 */
export const signInLead = (authEnabled: boolean) =>
  authEnabled ? 'New here? The same buttons make your account.' : undefined;
