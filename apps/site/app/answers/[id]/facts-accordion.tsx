'use client';

import * as React from 'react';
import { Accordion } from '@/components/ui/accordion';

type Props = Omit<
  React.ComponentProps<typeof Accordion>,
  'value' | 'onValueChange'
>;
type Open = NonNullable<React.ComponentProps<typeof Accordion>['value']>;

/**
 * The answer's facts, with the one the address names open: /answers/<id>/#fact-2 opens fact 2,
 * also after a refresh.
 */
// ponytail: read on load only; listen to hashchange once a link on the page points at a fact.
export function FactsAccordion(props: Props) {
  const [open, setOpen] = React.useState<Open>([]);
  React.useEffect(() => {
    const id = location.hash.slice(1);
    if (!/^fact-\d+$/.test(id)) return;
    setOpen([id]);
    document.getElementById(id)?.scrollIntoView();
  }, []);
  return <Accordion multiple {...props} value={open} onValueChange={setOpen} />;
}
