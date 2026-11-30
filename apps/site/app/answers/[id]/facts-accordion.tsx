'use client';

import * as React from 'react';
import { Accordion } from '@/components/ui/accordion';

type Open = NonNullable<React.ComponentProps<typeof Accordion>['value']>;

/**
 * The facts of an answer. A fact's address, #fact-<n>, opens that fact, on a fresh visit, a
 * refresh, or a click on a link to it; the browser scrolls to it as for any anchor.
 */
export function FactsAccordion(
  props: Omit<
    React.ComponentProps<typeof Accordion>,
    'value' | 'onValueChange'
  >,
) {
  const [open, setOpen] = React.useState<Open>([]);
  React.useEffect(() => {
    const show = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!/^fact-\d+$/.test(id)) return;
      setOpen((o) => (o.includes(id) ? o : [...o, id]));
      document.getElementById(id)?.scrollIntoView();
    };
    show();
    window.addEventListener('hashchange', show);
    return () => window.removeEventListener('hashchange', show);
  }, []);
  return <Accordion multiple {...props} value={open} onValueChange={setOpen} />;
}
