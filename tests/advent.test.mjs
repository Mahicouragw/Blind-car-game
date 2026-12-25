import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADVENT_TITLES,
  adventDateOpen,
  adventDayStatus,
  adventId,
  adventLabel,
  adventArt,
  christmasDayGreeting,
} from '../src/story/advent.js';
import { STORY_NODES, CHAPTER_ENTRIES } from '../src/story/storyData.js';
import { createStoryEngine } from '../src/story/storyEngine.js';
import { storyVoiceKey } from '../src/story/voiceCast.js';
import { AUDIO_MANIFEST, REMOTE_SOUND_KEYS, SFX_ALIASES } from '../src/core/audio.js';
import { trackForChapter } from '../src/core/musicDirector.js';

const day = (month, date) => new Date(2026, month, date, 12);

test('advent days open one per day through December, then reset yearly', () => {
  assert.equal(adventDateOpen(1, day(10, 30)), true, 'day 1 is the all-year preview');
  assert.equal(adventDateOpen(2, day(10, 30)), false, 'November 30th: day 2 still locked');
  assert.equal(adventDateOpen(2, day(11, 1)), false, 'day 2 still locked on the 1st');
  assert.equal(adventDateOpen(25, day(11, 25)), true, 'Christmas Day opens day 25');
  assert.equal(adventDateOpen(2, new Date(2027, 0, 5, 12)), false, 'January waits for next December');
  assert.equal(adventDateOpen(1, new Date(2027, 0, 5, 12)), true, 'the day 1 preview never locks');
});

test('day status combines the date with written content', () => {
  assert.equal(adventDayStatus(1, day(10, 30)), 'open', 'the preview plays before December');
  assert.equal(adventDayStatus(1, day(11, 1)), 'open');
  assert.equal(adventDayStatus(2, day(11, 25)), 'open', 'day 2 is written and its date has arrived');
  assert.equal(adventDayStatus(3, day(11, 25)), 'open', 'day 3 is written and its date has arrived');
  assert.equal(adventDayStatus(4, day(11, 25)), 'open', 'day 4 is written and its date has arrived');
  assert.equal(adventDayStatus(5, day(11, 25)), 'open', 'day 5 is written and its date has arrived');
  assert.equal(adventDayStatus(6, day(11, 25)), 'open', 'day 6 is written and its date has arrived');
  assert.equal(adventDayStatus(7, day(11, 25)), 'open', 'day 7 is written and its date has arrived');
  assert.equal(adventDayStatus(8, day(11, 25)), 'open', 'day 8 is written and its date has arrived');
  assert.equal(adventDayStatus(9, day(11, 25)), 'open', 'day 9 is written and its date has arrived');
  assert.equal(adventDayStatus(10, day(11, 25)), 'open', 'day 10 is written and its date has arrived');
  assert.equal(adventDayStatus(11, day(11, 25)), 'open', 'day 11 is written and its date has arrived');
  assert.equal(adventDayStatus(12, day(11, 25)), 'open', 'day 12 is written and its date has arrived');
  assert.equal(adventDayStatus(13, day(11, 25)), 'open', 'day 13 is written and its date has arrived');
  assert.equal(adventDayStatus(14, day(11, 25)), 'open', 'day 14 is written and its date has arrived');
  assert.equal(adventDayStatus(15, day(11, 25)), 'open', 'day 15 is written and its date has arrived');
  assert.equal(adventDayStatus(16, day(11, 25)), 'open', 'day sixteen has finished content');
  assert.equal(adventDayStatus(17, day(11, 25)), 'open', 'day seventeen has finished content');
  assert.equal(adventDayStatus(18, day(11, 25)), 'open', 'day eighteen has finished content');
  assert.equal(adventDayStatus(19, day(11, 25)), 'open', 'day nineteen has finished content');
  assert.equal(adventDayStatus(20, day(11, 25)), 'open', 'day twenty has finished content');
  assert.equal(adventDayStatus(21, day(11, 25)), 'open', 'day twenty-one has finished content');
  assert.equal(adventDayStatus(22, day(11, 25)), 'open', 'day twenty-two has finished content');
  assert.equal(adventDayStatus(23, day(11, 25)), 'open', 'day twenty-three has finished content');
  assert.equal(adventDayStatus(24, day(11, 24)), 'open', 'day twenty-four has finished content');
  assert.equal(adventDayStatus(24, day(11, 23)), 'locked', 'day twenty-four stays locked until its date');
  assert.equal(adventDayStatus(25, day(11, 25)), 'open', 'Christmas Day opens its finished finale');
});

test('the Christmas Day boot greeting is seasonal and only spoken on December 25', () => {
  assert.equal(christmasDayGreeting(day(10, 25)), null);
  assert.equal(christmasDayGreeting(day(11, 24)), null);
  assert.match(christmasDayGreeting(day(11, 25)), /final day of our December story journey/i);
  assert.match(christmasDayGreeting(day(11, 25)), /Merry Christmas/i);
});

test('all twenty-five days have unique titles', () => {
  assert.equal(Object.keys(ADVENT_TITLES).length, 25);
  const titles = Object.values(ADVENT_TITLES);
  assert.equal(new Set(titles).size, 25);
  for (const t of titles) assert.ok(t.length > 3);
  assert.equal(adventId(1), 'advent01');
});

test('day one walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent01, 'advent01_start');
  assert.equal(adventLabel('advent01'), 'December 1st. The Lights Go Up');
  assert.equal(adventLabel(7), null, 'normal chapters are untouched');
  assert.equal(trackForChapter('advent01'), 'music-advent-morning', 'day one plays its own music-box morning');
  const engine = createStoryEngine({});
  let node = engine.goto('advent01_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day one ends');
  assert.equal(node.id, 'advent01_end');
  for (const id of [...seen, 'advent01_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day one has a cinematic cue sheet and no spoken-word effects under dialogue', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent01_start'), ['door-open', 'trailer-bells']);
  assert.deepEqual(cuesOf('advent01_gate'), ['bell-heavy', 'cinematic-triumph']);
  assert.deepEqual(cuesOf('advent01_car'), ['metal-click', 'trailer-bells']);
  assert.deepEqual(cuesOf('advent01_end'), ['cinematic-triumph', 'trailer-bells']);
  // Spoken recordings ("Correct!", "Mission complete") would talk over the
  // cast; day one keeps dialogue for the characters only.
  const SPOKEN = new Set(['correct', 'wrong', 'congratulations', 'you_win', 'you_lose', 'game_over', 'mission_completed', 'level_up', 'power_up', 'ready', 'set', 'go']);
  for (const id of Object.keys(STORY_NODES).filter((k) => k.startsWith('advent'))) {
    for (const cue of cuesOf(id)) assert.ok(!SPOKEN.has(cue), `${id} plays spoken sfx ${cue} under dialogue`);
  }
});

test('day one resolves through the engine entry like any chapter', () => {
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent01'), 'advent01_start');
  assert.equal(engine.chapterEntry(7), CHAPTER_ENTRIES[7], 'numbered chapters are untouched');
  assert.equal(engine.chapterEntry('advent99'), null, 'unwritten days still resolve to nothing');
});

test('day two walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent02, 'advent02_start');
  assert.equal(adventLabel('advent02'), 'December 2nd. The Cake Tin');
  assert.equal(trackForChapter('advent02'), 'music-advent-evening', 'day two plays its cozy evening bed');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent02'), 'advent02_start');
  let node = engine.goto('advent02_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(1) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day two ends');
  assert.equal(node.id, 'advent02_end');
  for (const id of [...seen, 'advent02_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day two cue sheet: rain-night arrival, tin lid, napkins, caught red-handed', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent02_start'), ['door-open', 'cinematic-down']);
  assert.deepEqual(cuesOf('advent02_leela'), ['metal-click']);
  assert.deepEqual(cuesOf('advent02_choice'), ['cloth']);
  assert.deepEqual(cuesOf('advent02_share'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent02_corner'), ['transition-whoosh', 'metal-click']);
  assert.deepEqual(cuesOf('advent02_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day three walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent03, 'advent03_start');
  assert.equal(adventLabel('advent03'), 'December 3rd. Six Into the Lights');
  assert.equal(trackForChapter('advent03'), 'music-advent-play', 'day three plays its bouncy match-day bed');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent03'), 'advent03_start');
  let node = engine.goto('advent03_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day three ends');
  assert.equal(node.id, 'advent03_end');
  assert.equal(engine.state.flags.adventMatch, 'six', 'the swung-for six is remembered');
  for (const id of [...seen, 'advent03_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day three cue sheet: tennis ball, warning bell, last-ball ticks, the six', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent03_start'), ['transition-whoosh']);
  assert.deepEqual(cuesOf('advent03_joseph'), ['bell-heavy']);
  assert.deepEqual(cuesOf('advent03_choice'), ['cinematic-ticks']);
  assert.deepEqual(cuesOf('advent03_six'), ['transition-whoosh', 'cinematic-impact', 'trailer-bells']);
  assert.deepEqual(cuesOf('advent03_runs'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent03_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day four walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent04, 'advent04_start');
  assert.equal(adventLabel('advent04'), 'December 4th. Stars Over the Harbour');
  assert.equal(trackForChapter('advent04'), 'music-advent-night', 'day four plays its starlit night bed');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent04'), 'advent04_start');
  let node = engine.goto('advent04_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(1) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day four ends');
  assert.equal(node.id, 'advent04_end');
  assert.equal(engine.state.flags.adventNight, 'wish', 'the silent wish is remembered');
  for (const id of [...seen, 'advent04_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day four cue sheet: power cut, torch click, lapping water, star wish', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent04_start'), ['cinematic-down', 'trailer-bells']);
  assert.deepEqual(cuesOf('advent04_joseph'), ['transition-whoosh']);
  assert.deepEqual(cuesOf('advent04_mithin'), ['metal-click']);
  assert.deepEqual(cuesOf('advent04_choice'), ['water-splash']);
  assert.deepEqual(cuesOf('advent04_star'), ['trailer-bells']);
  assert.deepEqual(cuesOf('advent04_wish'), ['bell-heavy']);
  assert.deepEqual(cuesOf('advent04_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day five walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent05, 'advent05_start');
  assert.equal(adventLabel('advent05'), 'December 5th. The Longest Queue');
  assert.equal(trackForChapter('advent05'), 'music-advent-street', 'day five plays its lilting street sway');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent05'), 'advent05_start');
  let node = engine.goto('advent05_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day five ends');
  assert.equal(node.id, 'advent05_end');
  assert.equal(engine.state.flags.adventQueue, 'hold', 'holding the queue like a hero is remembered');
  for (const id of [...seen, 'advent05_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day five cue sheet: cake money, curb flop, hero swell, tea glasses', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent05_start'), ['coins']);
  assert.deepEqual(cuesOf('advent05_choice'), ['bag-drop']);
  assert.deepEqual(cuesOf('advent05_hold'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent05_tea'), ['glass-light']);
  assert.deepEqual(cuesOf('advent05_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day six walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent06, 'advent06_start');
  assert.equal(adventLabel('advent06'), 'December 6th. The Quiet Sunday');
  assert.equal(trackForChapter('advent06'), 'music-advent-sunday', 'day six plays its slow Sunday hymn');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent06'), 'advent06_start');
  let node = engine.goto('advent06_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day six ends');
  assert.equal(node.id, 'advent06_end');
  assert.equal(engine.state.flags.adventSunday, 'nap', 'the championship nap is remembered');
  for (const id of [...seen, 'advent06_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day six cue sheet: church bell, spanner fidget, chair creak, soft cloth', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent06_start'), ['bell-heavy']);
  assert.deepEqual(cuesOf('advent06_mithin'), ['metal-click']);
  assert.deepEqual(cuesOf('advent06_choice'), ['creak']);
  assert.deepEqual(cuesOf('advent06_nap'), [], 'the nap is silence on purpose');
  assert.deepEqual(cuesOf('advent06_polish'), ['cloth']);
  assert.deepEqual(cuesOf('advent06_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day seven walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent07, 'advent07_start');
  assert.equal(adventLabel('advent07'), 'December 7th. The Spare Bulb');
  assert.equal(trackForChapter('advent07'), 'music-advent-search', 'day seven plays its rummaging search tune');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent07'), 'advent07_start');
  let node = engine.goto('advent07_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day seven ends');
  assert.equal(node.id, 'advent07_end');
  assert.equal(engine.state.flags.adventBulb, 'find', 'digging to the bottom is remembered');
  for (const id of [...seen, 'advent07_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day seven cue sheet: light bells, drawer rummage, triumph, twinkle', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent07_start'), ['trailer-bells']);
  assert.deepEqual(cuesOf('advent07_mithin'), ['metal-click']);
  assert.deepEqual(cuesOf('advent07_choice'), ['bag-drop']);
  assert.deepEqual(cuesOf('advent07_find'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent07_wink'), ['glass-light']);
  assert.deepEqual(cuesOf('advent07_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day eight walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent08, 'advent08_start');
  assert.equal(adventLabel('advent08'), 'December 8th. Rain in December');
  assert.equal(trackForChapter('advent08'), 'music-advent-rain', 'day eight plays its rain-patter bed');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent08'), 'advent08_start');
  let node = engine.goto('advent08_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day eight ends');
  assert.equal(node.id, 'advent08_end');
  assert.equal(engine.state.flags.adventRain, 'bucket', 'the lucky bucket is remembered');
  for (const id of [...seen, 'advent08_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day eight cue sheet: rain loop, cover cloth, nose drip, bucket ping', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent08_start'), ['rain']);
  assert.deepEqual(cuesOf('advent08_mithin'), ['cloth']);
  assert.deepEqual(cuesOf('advent08_choice'), ['glass-light']);
  assert.deepEqual(cuesOf('advent08_bucket'), ['metal-latch']);
  assert.deepEqual(cuesOf('advent08_patch'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent08_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day nine walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent09, 'advent09_start');
  assert.equal(adventLabel('advent09'), 'December 9th. The New Calendar');
  assert.equal(trackForChapter('advent09'), 'music-advent-pages', 'day nine plays its fresh-page waltz');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent09'), 'advent09_start');
  let node = engine.goto('advent09_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day nine ends');
  assert.equal(node.id, 'advent09_end');
  assert.equal(engine.state.flags.adventCalendar, 'races', 'the red race circles are remembered');
  for (const id of [...seen, 'advent09_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day nine cue sheet: fresh pages, marker caps, flat page, red triumph', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent09_start'), ['paper-open']);
  assert.deepEqual(cuesOf('advent09_leela'), ['click']);
  assert.deepEqual(cuesOf('advent09_joseph'), [], 'the map-of-time line lands clean');
  assert.deepEqual(cuesOf('advent09_choice'), ['paper-place']);
  assert.deepEqual(cuesOf('advent09_races'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent09_rest'), ['glass-light']);
  assert.deepEqual(cuesOf('advent09_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day ten walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent10, 'advent10_start');
  assert.equal(adventLabel('advent10'), 'December 10th. The Painted Banner');
  assert.equal(trackForChapter('advent10'), 'music-advent-parade', 'day ten plays its jaunty parade');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent10'), 'advent10_start');
  let node = engine.goto('advent10_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day ten ends');
  assert.equal(node.id, 'advent10_end');
  assert.equal(engine.state.flags.adventBanner, 'mix', 'the sunset-orange art is remembered');
  for (const id of [...seen, 'advent10_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day ten cue sheet: street cheer, paint pots, brush, empty pot, trade', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent10_start'), ['crowd-cheer']);
  assert.deepEqual(cuesOf('advent10_leela'), ['glass-light']);
  assert.deepEqual(cuesOf('advent10_mithin'), ['cloth']);
  assert.deepEqual(cuesOf('advent10_choice'), ['bag-drop']);
  assert.deepEqual(cuesOf('advent10_mix'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent10_borrow'), ['coins']);
  assert.deepEqual(cuesOf('advent10_end'), ['crowd-cheer', 'trailer-bells']);
});

test('day eleven walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent11, 'advent11_start');
  assert.equal(adventLabel('advent11'), 'December 11th. The Borrowed Ladder');
  assert.equal(trackForChapter('advent11'), 'music-advent-climb', 'day eleven plays its rung-by-rung climb');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent11'), 'advent11_start');
  let node = engine.goto('advent11_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day eleven ends');
  assert.equal(node.id, 'advent11_end');
  assert.equal(engine.state.flags.adventLadder, 'stories', 'sitting through the stories is remembered');
  for (const id of [...seen, 'advent11_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day eleven cue sheet: rope creak, despair flop, tea glasses, spanner toss', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent11_start'), ['creak']);
  assert.deepEqual(cuesOf('advent11_joseph'), [], 'the Cariappa warning lands clean');
  assert.deepEqual(cuesOf('advent11_mithin'), ['bag-drop']);
  assert.deepEqual(cuesOf('advent11_choice'), ['creak']);
  assert.deepEqual(cuesOf('advent11_stories'), ['glass-light']);
  assert.deepEqual(cuesOf('advent11_stack'), ['metal-click']);
  assert.deepEqual(cuesOf('advent11_end'), ['crowd-cheer', 'trailer-bells']);
});

test('day twelve walks from entry to end with voices, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent12, 'advent12_start');
  assert.equal(adventLabel('advent12'), 'December 12th. The Short Straw');
  assert.equal(trackForChapter('advent12'), 'music-advent-lots', 'day twelve plays its held-breath lottery');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent12'), 'advent12_start');
  let node = engine.goto('advent12_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day twelve ends');
  assert.equal(node.id, 'advent12_end');
  assert.equal(engine.state.flags.adventStraw, 'climb', 'climbing like a hero is remembered');
  for (const id of [...seen, 'advent12_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
  }
});

test('day twelve cue sheet: chimney creak, straw rustle, flop, held breath, deal', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent12_start'), ['creak']);
  assert.deepEqual(cuesOf('advent12_joseph'), ['cloth']);
  assert.deepEqual(cuesOf('advent12_mithin'), ['bag-drop']);
  assert.deepEqual(cuesOf('advent12_choice'), [], 'the short straw moment is held breath');
  assert.deepEqual(cuesOf('advent12_climb'), ['cinematic-triumph']);
  assert.deepEqual(cuesOf('advent12_swap'), ['coins']);
  assert.deepEqual(cuesOf('advent12_end'), ['cinematic-triumph', 'trailer-bells']);
});

test('day thirteen walks from entry to end with voices, effects, art and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent13, 'advent13_start');
  assert.equal(adventLabel('advent13'), 'December 13th. The Carol Van');
  assert.equal(trackForChapter('advent13'), 'music-advent-carol', 'day thirteen plays its rolling carol');
  const engine = createStoryEngine({});
  assert.equal(engine.chapterEntry('advent13'), 'advent13_start');
  let node = engine.goto('advent13_start');
  const seen = [];
  let guard = 0;
  while (node && node.kind !== 'chapter_end' && guard++ < 20) {
    seen.push(node.id);
    assert.ok(node.kind === 'scene', `${node.id} is story, not a ${node.kind} gate`);
    node = node.choices?.length ? engine.choose(0) : engine.advance();
  }
  assert.ok(node && node.kind === 'chapter_end', 'day thirteen ends');
  assert.equal(node.id, 'advent13_end');
  assert.equal(engine.state.flags.adventCarol, 'push', 'the push-start is remembered');
  for (const id of [...seen, 'advent13_end']) {
    assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
    const n = STORY_NODES[id];
    const cues = n.sfx == null ? [] : (Array.isArray(n.sfx) ? n.sfx : [n.sfx]);
    for (const c of cues) assert.ok(AUDIO_MANIFEST[c] || SFX_ALIASES[c], `${id} sfx ${c} resolves`);
    assert.ok(n.art, `${id} shows chapter art`);
    assert.ok(adventArt(n.art), `${id} art ${n.art} resolves`);
  }
});

test('day thirteen cue sheet: horn and bells, battery click, triumph, singalong', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent13_start'), ['car-horn', 'trailer-bells']);
  assert.deepEqual(cuesOf('advent13_joseph'), ['metal-click']);
  assert.deepEqual(cuesOf('advent13_leela'), ['glass-light']);
  assert.deepEqual(cuesOf('advent13_choice'), [], 'dusk falls in a hush');
  assert.deepEqual(cuesOf('advent13_push'), ['cinematic-triumph', 'car-horn']);
  assert.deepEqual(cuesOf('advent13_carol'), ['trailer-bells', 'crowd-cheer']);
  assert.deepEqual(cuesOf('advent13_end'), ['cinematic-triumph', 'trailer-bells', 'car-horn']);
});

test('day fourteen plays both half-day choices with recorded voices, art, effects and music', () => {
  assert.equal(CHAPTER_ENTRIES.advent14, 'advent14_start');
  assert.equal(adventLabel('advent14'), 'December 14th. The Half-Day');
  assert.equal(trackForChapter('advent14'), 'music-advent-halfday');
  for (const [choice, flag] of [[0, 'repair'], [1, 'teach']]) {
    const engine = createStoryEngine({});
    assert.equal(engine.chapterEntry('advent14'), 'advent14_start');
    let node = engine.goto('advent14_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene', `${node.id} stays playable`);
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent14_end');
    assert.equal(engine.state.flags.adventHalfDay, flag);
    for (const id of [...seen, 'advent14_end']) {
      assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
      const scene = STORY_NODES[id];
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible chapter art`);
    }
  }
});

test('day fourteen sound cue sheet uses only real workshop, paper and vehicle recordings', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent14_start'), ['door-open', 'car-horn']);
  assert.deepEqual(cuesOf('advent14_joseph'), ['metal-click']);
  assert.deepEqual(cuesOf('advent14_leela'), ['metal-latch']);
  assert.deepEqual(cuesOf('advent14_choice'), ['paper-open']);
  assert.deepEqual(cuesOf('advent14_repair'), ['metal-click', 'car-horn']);
  assert.deepEqual(cuesOf('advent14_teach'), ['paper-place', 'cloth']);
  assert.deepEqual(cuesOf('advent14_end'), ['door-close', 'crowd-cheer']);
});

test('day fifteen opens in the riverside Grand Hall with the voiced ambience and score', () => {
  assert.equal(CHAPTER_ENTRIES.advent15, 'advent15_start');
  assert.equal(adventLabel('advent15'), 'December 15th. The Pay Packet');
  assert.equal(trackForChapter('advent15'), 'music-advent-paypacket');
  const engine = createStoryEngine({});
  const node = engine.goto('advent15_start');
  assert.equal(node.voiceEffect, 'grand-hall');
  assert.equal(node.ambience, 'grand-hall');
  assert.equal(node.art, 'paypacket-hall');
});

test('day fifteen carries either pay-packet route through the same Grand Hall reverb', () => {
  for (const [choice, flag] of [[0, 'delivered'], [1, 'logged']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent15_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent15_end');
    assert.equal(engine.state.flags.adventPayPacket, flag);
    for (const id of [...seen, 'advent15_end']) {
      const scene = STORY_NODES[id];
      assert.ok(storyVoiceKey(id), `${id} has a recorded line`);
      assert.equal(scene.voiceEffect, 'grand-hall', `${id} carries the hall voice treatment`);
      assert.ok(adventArt(scene.art), `${id} has accessible art`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day sixteen opens as a complete two-route story with a safe mug choice', () => {
  assert.equal(CHAPTER_ENTRIES.advent16, 'advent16_start');
  assert.equal(adventLabel('advent16'), 'December 16th. The Cracked Mug');
  assert.equal(trackForChapter('advent16'), 'music-advent-evening');
  for (const [choice, flag] of [[0, 'remembered'], [1, 'reused']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent16_start');
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent16_end');
    assert.equal(engine.state.flags.adventMug, flag);
    for (const id of ['advent16_start', 'advent16_joseph', 'advent16_leela', 'advent16_choice', choice === 0 ? 'advent16_shelf' : 'advent16_planter', 'advent16_end']) {
      const scene = STORY_NODES[id];
      const voiceKey = storyVoiceKey(id);
      assert.ok(voiceKey, `${id} has a recorded character voice`);
      assert.ok(AUDIO_MANIFEST[voiceKey], `${id} recording is in the audio manifest`);
      assert.equal(scene.voiceEffect, 'grand-hall', `${id} receives the requested voice chain`);
    }
  }
  assert.equal(adventDayStatus(16, day(11, 16)), 'open');
  assert.equal(STORY_NODES.advent16_leela.text.includes('not food-safe'), true);
});

test('day sixteen uses only existing recorded sound effects', () => {
  assert.deepEqual(STORY_NODES.advent16_start.sfx, ['door-open', 'paper-place']);
  assert.deepEqual(STORY_NODES.advent16_end.sfx, ['door-close']);
  for (const id of Object.keys(STORY_NODES).filter((key) => key.startsWith('advent16_'))) {
    const node = STORY_NODES[id];
    const cues = node.sfx == null ? [] : (Array.isArray(node.sfx) ? node.sfx : [node.sfx]);
    for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
  }
});

test('day seventeen plays recorded voices, illustrated scenes and both safe bus routes', () => {
  assert.equal(CHAPTER_ENTRIES.advent17, 'advent17_start');
  assert.equal(adventLabel('advent17'), 'December 17th. The Night Bus Home');
  assert.equal(trackForChapter('advent17'), 'music-advent-evening');
  for (const [choice, flag, branch] of [[0, 'together', 'advent17_accompany'], [1, 'announced', 'advent17_announce']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent17_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent17_end');
    assert.equal(engine.state.flags.adventNightBus, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent17_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has recorded dialogue rather than TTS fallback`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible night-bus artwork`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day eighteen has recorded dry voices and both paper-star choices', () => {
  assert.equal(CHAPTER_ENTRIES.advent18, 'advent18_start');
  assert.equal(adventLabel('advent18'), 'December 18th. The Paper Star');
  assert.equal(trackForChapter('advent18'), 'music-advent-night');
  for (const [choice, flag, branch] of [[0, 'mended', 'advent18_mend'], [1, 'copied', 'advent18_copy']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent18_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent18_end');
    assert.equal(engine.state.flags.adventPaperStar, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent18_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has its recorded narrator or character voice`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible paper-star artwork`);
      assert.equal(scene.voiceEffect, undefined, `${id} remains dry for the user’s separate editor treatment`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day nineteen has recorded voices and both accessible inspection routes', () => {
  assert.equal(CHAPTER_ENTRIES.advent19, 'advent19_start');
  assert.equal(adventLabel('advent19'), 'December 19th. The Last Shift');
  assert.equal(trackForChapter('advent19'), 'music-advent-evening');
  for (const [choice, flag, branch] of [[0, 'her-lead', 'advent19_lead'], [1, 'together', 'advent19_team']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent19_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent19_end');
    assert.equal(engine.state.flags.adventLastShift, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent19_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has its recorded narrator or character voice`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible last-shift artwork`);
      assert.equal(scene.voiceEffect, undefined, `${id} remains dry for the user's separate editor treatment`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day nineteen sound-effect slots line up with the story beats and uploader', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent19_start'), ['door-open']);
  assert.deepEqual(cuesOf('advent19_joseph'), ['metal-click']);
  assert.deepEqual(cuesOf('advent19_mithin'), ['paper-place']);
  assert.deepEqual(cuesOf('advent19_lead'), ['cloth']);
  assert.deepEqual(cuesOf('advent19_team'), ['metal-click']);
  assert.deepEqual(cuesOf('advent19_end'), ['door-close']);
  for (const slot of ['metal-click', 'paper-place', 'cloth']) {
    assert.ok(AUDIO_MANIFEST[slot], `${slot} has a local fallback`);
  }
});

test('day twenty has recorded voices and both shared-bonus choices', () => {
  assert.equal(CHAPTER_ENTRIES.advent20, 'advent20_start');
  assert.equal(adventLabel('advent20'), 'December 20th. The Bonus');
  assert.equal(trackForChapter('advent20'), 'music-advent-paypacket');
  for (const [choice, flag, branch] of [[0, 'lamp', 'advent20_lamp'], [1, 'breakfast', 'advent20_breakfast']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent20_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent20_end');
    assert.equal(engine.state.flags.adventBonus, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent20_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has its recorded narrator or character voice`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible bonus artwork`);
      assert.equal(scene.voiceEffect, undefined, `${id} remains dry for the user's editor treatment`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day twenty-one is a complete accessible story with two inclusive rehearsal routes', () => {
  assert.equal(CHAPTER_ENTRIES.advent21, 'advent21_start');
  assert.equal(adventLabel('advent21'), 'December 21st. The Shortest Day');
  assert.equal(trackForChapter('advent21'), 'music-mood-cinematic');
  for (const [choice, flag, branch] of [[0, 'hall', 'advent21_hall'], [1, 'bakery', 'advent21_bakery']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent21_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent21_end');
    assert.equal(engine.state.flags.adventShortestDay, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent21_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has a recorded narrator or character voice`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible art`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day twenty-one uses the random cinematic mood playlist context', () => {
  assert.equal(trackForChapter('advent21'), 'music-mood-cinematic');
});

test('day twenty-two is a complete accessible story with two no-pressure gift routes', () => {
  assert.equal(CHAPTER_ENTRIES.advent22, 'advent22_start');
  assert.equal(adventLabel('advent22'), 'December 22nd. The Wrapped Box');
  assert.equal(trackForChapter('advent22'), 'music-mood-warm');
  for (const [choice, flag, branch] of [[0, 'asked', 'advent22_ask'], [1, 'note', 'advent22_note']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent22_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent22_end');
    assert.equal(engine.state.flags.adventWrappedGift, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent22_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has a recorded narrator or character voice`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible art`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day twenty-two uses the warm random mood playlist', () => {
  assert.equal(trackForChapter('advent22'), 'music-mood-warm');
});

test('day twenty-three rehearses with two welcoming, accessible approaches', () => {
  assert.equal(CHAPTER_ENTRIES.advent23, 'advent23_start');
  assert.equal(adventLabel('advent23'), 'December 23rd. The Rehearsal');
  assert.equal(trackForChapter('advent23'), 'music-mood-warm');
  for (const [choice, flag, branch] of [[0, 'circle', 'advent23_circle'], [1, 'pairs', 'advent23_pairs']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent23_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent23_end');
    assert.equal(engine.state.flags.adventRehearsal, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent23_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has a recorded narrator or character voice`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible art`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day twenty-four follows both Christmas Eve welcome choices with carol music', () => {
  assert.equal(CHAPTER_ENTRIES.advent24, 'advent24_start');
  assert.equal(adventLabel('advent24'), 'December 24th. Christmas Eve Morning');
  assert.equal(trackForChapter('advent24'), 'music-advent-carol');
  assert.ok(AUDIO_MANIFEST['music-advent-carol'], 'Christmas Eve carol score is available');
  for (const [choice, flag, branch] of [[0, 'table', 'advent24_quiet'], [1, 'takeaway', 'advent24_takeaway']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent24_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent24_end');
    assert.equal(engine.state.flags.advent24Welcome, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent24_end']) {
      const scene = STORY_NODES[id];
      assert.ok(storyVoiceKey(id), `${id} has a recorded voice`);
      assert.ok(AUDIO_MANIFEST[storyVoiceKey(id)], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible scene art`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day twenty-five closes the story series through both inclusive Christmas finales', () => {
  assert.equal(CHAPTER_ENTRIES.advent25, 'advent25_start');
  assert.equal(adventLabel('advent25'), 'December 25th. Christmas Night');
  assert.equal(adventDayStatus(25, day(11, 25)), 'open');
  assert.equal(trackForChapter('advent25'), 'music-advent-carol');
  assert.ok(AUDIO_MANIFEST['music-advent-carol'], 'the original in-repo Christmas score is available');

  for (const [choice, flag, branch] of [[0, 'verse', 'advent25_verse'], [1, 'wishes', 'advent25_wishes']]) {
    const engine = createStoryEngine({});
    let node = engine.goto('advent25_start');
    const seen = [];
    let guard = 0;
    while (node && node.kind !== 'chapter_end' && guard++ < 20) {
      seen.push(node.id);
      assert.equal(node.kind, 'scene');
      node = node.choices?.length ? engine.choose(choice) : engine.advance();
    }
    assert.equal(node?.id, 'advent25_end');
    assert.equal(engine.state.flags.advent25Finale, flag);
    assert.ok(seen.includes(branch), `${branch} is reached for choice ${choice}`);
    for (const id of [...seen, 'advent25_end']) {
      const scene = STORY_NODES[id];
      const key = storyVoiceKey(id);
      assert.ok(key, `${id} has a recorded voice`);
      assert.ok(AUDIO_MANIFEST[key], `${id} recording resolves`);
      assert.ok(adventArt(scene.art), `${id} has accessible illustration`);
      const cues = scene.sfx == null ? [] : (Array.isArray(scene.sfx) ? scene.sfx : [scene.sfx]);
      for (const cue of cues) assert.ok(AUDIO_MANIFEST[cue] || SFX_ALIASES[cue], `${id} effect ${cue} resolves`);
    }
  }
});

test('day twenty uses the uploadable cloth and metal-click effect slots', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent20_start'), ['door-open']);
  assert.deepEqual(cuesOf('advent20_joseph'), ['metal-click']);
  assert.deepEqual(cuesOf('advent20_leela'), ['cloth']);
  assert.deepEqual(cuesOf('advent20_lamp'), ['metal-click']);
  assert.deepEqual(cuesOf('advent20_breakfast'), ['cloth']);
  assert.deepEqual(cuesOf('advent20_end'), ['door-close']);
  for (const slot of ['metal-click', 'cloth']) {
    assert.ok(REMOTE_SOUND_KEYS.has(slot), `${slot} is uploadable for all players`);
  }
});

test('day fifteen sound cues are existing recorded paper, door and crowd sounds', () => {
  const cuesOf = (id) => {
    const sfx = STORY_NODES[id].sfx;
    return sfx == null ? [] : (Array.isArray(sfx) ? sfx : [sfx]);
  };
  assert.deepEqual(cuesOf('advent15_start'), ['door-open', 'crowd-cheer']);
  assert.deepEqual(cuesOf('advent15_joseph'), ['paper-open']);
  assert.deepEqual(cuesOf('advent15_leela'), ['paper-place']);
  assert.deepEqual(cuesOf('advent15_choice'), ['cloth']);
  assert.deepEqual(cuesOf('advent15_deliver'), ['paper-place']);
  assert.deepEqual(cuesOf('advent15_lodge'), ['paper-place', 'coins']);
  assert.deepEqual(cuesOf('advent15_end'), ['door-close', 'crowd-cheer']);
});
