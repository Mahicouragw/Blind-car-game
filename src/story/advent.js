/**
 * December Stories: one Christmas story every day, December 1st to 25th.
 *
 * Pure date + title logic with no imports, so tests inject any date. The
 * calendar resets every year like a real advent calendar: days open one per
 * day through December, and January to November everything waits honestly for
 * the next December 1st. A day also needs written content (ADVENT_ENTRIES) to
 * open; the date arriving before the story does shows as 'arriving'.
 */

export const ADVENT_DAYS = 25;

export const ADVENT_TITLES = {
  1: 'The Lights Go Up',
  2: 'The Cake Tin',
  3: 'Six Into the Lights',
  4: 'Stars Over the Harbour',
  5: 'The Longest Queue',
  6: 'The Quiet Sunday',
  7: 'The Spare Bulb',
  8: 'Rain in December',
  9: 'The New Calendar',
  10: 'The Painted Banner',
  11: 'The Borrowed Ladder',
  12: 'The Short Straw',
  13: 'The Carol Van',
  14: 'The Half-Day',
  15: 'The Pay Packet',
  16: 'The Cracked Mug',
  17: 'The Night Bus Home',
  18: 'The Paper Star',
  19: 'The Last Shift',
  20: 'The Bonus',
  21: 'The Shortest Day',
  22: 'The Wrapped Box',
  23: 'The Rehearsal',
  24: 'Christmas Eve Morning',
  25: 'Christmas Night',
};

/**
 * Entry node per written day. Only days with finished content are listed;
 * day 2 onwards land one morning at a time through December.
 */
export const ADVENT_ENTRIES = {
  advent01: 'advent01_start',
  advent02: 'advent02_start',
  advent03: 'advent03_start',
  advent04: 'advent04_start',
  advent05: 'advent05_start',
  advent06: 'advent06_start',
  advent07: 'advent07_start',
  advent08: 'advent08_start',
  advent09: 'advent09_start',
  advent10: 'advent10_start',
  advent11: 'advent11_start',
  advent12: 'advent12_start',
};

export const adventId = (day) => `advent${String(day).padStart(2, '0')}`;

/**
 * True once December `day` has arrived (local time). Resets every January.
 * Day 1 is the exception: it stays open all year as the free preview, so the
 * trailer's promise and the calendar never meet a locked door.
 */
export function adventDateOpen(day, today = new Date()) {
  if (day === 1) return true;
  return today.getMonth() === 11 && today.getDate() >= day;
}

/** 'open' | 'arriving' (date here, story still being wrapped) | 'locked'. */
export function adventDayStatus(day, today = new Date()) {
  if (!adventDateOpen(day, today)) return 'locked';
  return ADVENT_ENTRIES[adventId(day)] ? 'open' : 'arriving';
}

/** Screen label for an advent chapter id, or null for normal chapters. */
export function adventLabel(chapter) {
  const m = /^advent(\d+)$/.exec(String(chapter ?? ''));
  if (!m) return null;
  const day = Number(m[1]);
  const title = ADVENT_TITLES[day];
  if (!title) return null;
  const ordinal = day === 1 ? '1st' : day === 2 ? '2nd' : day === 3 ? '3rd' : `${day}th`;
  return `December ${ordinal}. ${title}`;
}
