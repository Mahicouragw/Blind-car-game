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
  advent13: 'advent13_start',
  advent14: 'advent14_start',
  advent15: 'advent15_start',
  advent16: 'advent16_start',
  advent17: 'advent17_start',
  advent18: 'advent18_start',
  advent19: 'advent19_start',
  advent20: 'advent20_start',
  advent21: 'advent21_start',
  advent22: 'advent22_start',
  advent23: 'advent23_start',
  advent24: 'advent24_start',
  advent25: 'advent25_start',
};

export const adventId = (day) => `advent${String(day).padStart(2, '0')}`;

/** A short spoken welcome for the final story day; null on every other date. */
export function christmasDayGreeting(today = new Date()) {
  if (today.getMonth() !== 11 || today.getDate() !== 25) return null;
  return 'Merry Christmas. Today is the final day of our December story journey. Let’s share one last warm moment together.';
}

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
  const ordinal = day === 1 || day === 21 ? `${day}st` : day === 2 || day === 22 ? `${day}nd` : day === 3 || day === 23 ? `${day}rd` : `${day}th`;
  return `December ${ordinal}. ${title}`;
}

/**
 * Chapter art for the December stories: small illustrations shown above the
 * scene text, swapping as the story moves, each with a full description so the
 * game's screen-reader players get the picture too. Nodes opt in with
 * `art: '<key>'`; chapters without art simply show none.
 */
export const ADVENT_ART = {
  'carol-van': {
    src: 'assets/images/advent13-carol-van.png',
    alt: 'A fairy-lit carol van at dusk on an Indian street: singers with lanterns and songbooks gather around the glowing van while a guitarist plays.',
  },
  'carol-singalong': {
    src: 'assets/images/advent13-singalong.png',
    alt: 'The fairy-lit carol van rolling down a decorated street at night, singers waving from its windows under strings of Christmas lights.',
  },
  'halfday-workshop': {
    src: 'assets/images/advent14-halfday-workshop.png',
    alt: 'In the sunlit workshop, Joseph, Leela and Mithin work together around a small red bakery delivery cart with its bonnet open. Tools are laid out, a clock nears noon, and marigold garlands and Christmas lights decorate the room.',
  },
  'halfday-lunch': {
    src: 'assets/images/advent14-halfday-lunch.png',
    alt: 'Joseph, Leela and Mithin share lunch in the workshop with Mrs. D’Souza, an older woman in a sari, beside her repaired red delivery cart and lunch tins. The clock is past noon and the group is smiling under Christmas decorations.',
  },
  'paypacket-hall': {
    src: 'assets/images/advent15-paypacket-hall.png',
    alt: 'Inside a tall, timber-raftered riverside Grand Hall, Joseph, Leela and Mithin stand at a wooden desk with a grey-haired clerk and a stack of sealed pay packets. The river and evening lamps show through the high windows; marigolds and Christmas lights hang overhead.',
  },
  'paypacket-river': {
    src: 'assets/images/advent15-paypacket-river.png',
    alt: 'At dusk on the river path outside the decorated Grand Hall, Leela hands a sealed pay envelope to Nila, a young apprentice in a teal kurta. Joseph and Mithin wait nearby as lamps glow across the water.',
  },
  'nightbus': {
    src: 'assets/images/advent17-nightbus.png',
    alt: 'At night in Anandapur, a cream-and-blue city bus waits under a streetlamp. Joseph, Mithin, Leela and Nila help Mrs. D’Souza with her shopping bag at the warmly lit bus doorway; wet pavement reflects amber and teal light.',
  },
  'paper-star': {
    src: 'assets/images/advent18-paperstar.png',
    alt: 'In a sunlit, Christmas-decorated workshop, Mrs. D’Souza holds a handmade paper star with one torn point while Joseph, Leela and Mithin listen and help. A paper repair strip and spare sheet rest on the workbench; Nila folds paper nearby.',
  },
  'last-shift': {
    src: 'assets/images/advent19-last-shift.png',
    alt: 'In a warm workshop at dusk, Joseph, Leela and Mithin gather around Nila, a young apprentice in a teal kurta, as she checks a repair list beside a small red bakery pickup with its bonnet open. Mrs. D’Souza waits by the doorway; the paper star hangs above her under the Christmas lights.',
  },
  bonus: {
    src: 'assets/images/advent20-bonus.png',
    alt: 'In Mrs. D’Souza’s warmly lit bakery, Joseph, Leela, Mithin and Nila gather around a table with a cloth, an open metal tin, a folded note, a bright clamp-on work lamp and a tray of buns. Mrs. D’Souza smiles from the doorway beneath the handmade paper star.',
  },
  'shortest-day': {
    src: 'assets/images/advent21-shortest-day.png',
    alt: 'At early winter dusk in a neighborhood hall, Leela, Nila, Joseph, Mithin and Mrs. D’Souza arrange safe battery lanterns along a clear aisle and around a half-circle of chairs for a small choir rehearsal. Neighbors arrive with folded song sheets; the handmade paper star glows above the doorway.',
  },
  'wrapped-box': {
    src: 'assets/images/advent22-wrapped-box.png',
    alt: 'In the decorated workshop, Nila and Joseph sit beside a neatly wrapped red gift box. Three smooth wooden rhythm blocks made from workshop offcuts rest on the bench beside it, with the red bakery cart softly visible in the background.',
  },
  rehearsal: {
    src: 'assets/images/advent23-rehearsal.png',
    alt: 'A small group rehearses a carol in a circle of chairs in the neighborhood hall. Nila holds three wooden rhythm blocks; Leela and Joseph listen, and Arun keeps time from a chair beside a clear aisle. Song sheets rest on a low table.',
  },
  'christmas-eve-table': {
    src: 'assets/images/advent24-christmas-eve.png',
    alt: 'On Christmas Eve morning, Joseph, Leela, Nila, Mithin and Arun prepare a small breakfast table in a warmly lit Indian neighborhood hall. Three wooden rhythm blocks and carol sheets sit nearby. The chairs leave a wide, clear aisle and an open path to the door.',
  },
  'christmas-night-circle': {
    src: 'assets/images/advent25-christmas-night.png',
    alt: 'On Christmas night, a small group welcomes a tired bus worker through the open doorway of a warmly lit Indian neighborhood hall. A handmade paper star glows above a clear aisle; wooden rhythm blocks and a little brass bell rest on a table as the neighbors gather for one last gentle carol.',
  },
};

export function adventArt(key) {
  return ADVENT_ART[key] ?? null;
}
