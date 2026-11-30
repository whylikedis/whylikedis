import { formatSlot } from '../components/ui/patterns/time-slot-model.ts';

/** A booking slot as a visitor reads it, with period and zone: "10:00 AM ET". */
export const slotLabel = (value: string) =>
  `${formatSlot(value, { locale: 'en-US' })} ET`;
