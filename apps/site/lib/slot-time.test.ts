// A booking slot is written one way everywhere a visitor sees it: "10:00 AM ET". The picker tile
// said "10:00 AM" while the review step said "10:00 ET", so one slot read two ways.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { slotLabel } from './slot-time.ts';

test('slotLabel gives the period and the zone', () => {
  assert.equal(slotLabel('10:00'), '10:00 AM ET');
  assert.equal(slotLabel('13:00'), '1:00 PM ET');
  assert.equal(slotLabel('17:30'), '5:30 PM ET');
});

test('the booking flow formats every slot through slotLabel', () => {
  const src = readFileSync(
    new URL('../app/sessions/booking-flow.tsx', import.meta.url),
    'utf8',
  );
  assert.ok(src.includes('slotLabel('), 'booking-flow must use slotLabel');
  assert.ok(!/\$\{time\} ET/.test(src), 'no hand-built "<time> ET" string');
});
