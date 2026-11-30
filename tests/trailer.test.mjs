/**
 * December Stories trailer: timeline data, asset wiring and the voice-ended
 * chaining hook the montage runs on.
 *
 * The five narration lines are real recordings, the epic bed/boom/bells are
 * rendered WAVs, and every key must resolve through the manifest to a file on
 * disk with licence evidence - exactly like the story dialogue.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AUDIO_MANIFEST,
  LAZY_AUDIO,
  MUSIC_CREDITS,
  createAudio,
  resolveSoundName,
} from '../src/core/audio.js';
import { trackForScreen } from '../src/core/musicDirector.js';
import {
  TRAILER_BEATS,
  TRAILER_END_HOLD_MS,
  TRAILER_GAP_MS,
  TRAILER_MUSIC_KEY,
  trailerAssetKeys,
} from '../src/story/trailer.js';
import { createFakeAudioContext, createFakeFetch } from './helpers/audio.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const onDisk = (key) => existsSync(join(ROOT, AUDIO_MANIFEST[key]));

test('the trailer is a five-beat montage with unique ids and real captions', () => {
  assert.equal(TRAILER_BEATS.length, 5);
  const ids = TRAILER_BEATS.map((b) => b.id);
  assert.equal(new Set(ids).size, 5, 'beat ids must be unique');
  for (const beat of TRAILER_BEATS) {
    assert.ok(beat.caption && beat.caption.length > 10, `${beat.id} needs a real caption`);
    assert.ok(beat.voice, `${beat.id} needs a narration key`);
    assert.ok(Array.isArray(beat.sfx) && beat.sfx.length > 0, `${beat.id} needs at least one effect`);
  }
  assert.match(TRAILER_BEATS[0].caption, /December/i, 'it opens on December');
  assert.match(TRAILER_BEATS[4].caption, /tomorrow/i, 'it closes on tomorrow');
});

test('every trailer asset resolves through the manifest to a file on disk', () => {
  for (const key of trailerAssetKeys()) {
    assert.ok(AUDIO_MANIFEST[key], `${key} is not in the manifest`);
    assert.ok(onDisk(key), `${key} -> ${AUDIO_MANIFEST[key]} does not exist`);
  }
  assert.ok(onDisk(TRAILER_MUSIC_KEY), 'the epic bed must exist on disk');
});

test('trailer sound effects resolve, including shared cinematic keys', () => {
  for (const beat of TRAILER_BEATS) {
    for (const sfx of beat.sfx) {
      const resolved = resolveSoundName(sfx);
      assert.ok(AUDIO_MANIFEST[resolved], `${sfx} does not resolve to a manifest key`);
    }
  }
});

test('trailer files are lazy and carry licence evidence', () => {
  for (const key of trailerAssetKeys()) {
    assert.ok(LAZY_AUDIO.has(key), `${key} must be lazy so the trailer never gates the boot`);
    assert.ok(
      MUSIC_CREDITS.some((c) => c.key === key),
      `${key} ships without licence evidence`
    );
  }
});

test('the trailer owns its soundtrack: the director holds the menu bed', () => {
  assert.equal(trackForScreen('trailer'), null, 'menu bed plus epic bed would be two soundtracks fighting');
});

test('the pacing gaps are sane', () => {
  assert.ok(TRAILER_GAP_MS >= 300 && TRAILER_GAP_MS <= 1500, 'beat gap should breathe, not drag');
  assert.ok(TRAILER_END_HOLD_MS >= 1500 && TRAILER_END_HOLD_MS <= 5000, 'the title card should hold, then yield');
});

test('play() fires onEnded when the recording ends, so beats can chain', async () => {
  const fake = createFakeAudioContext();
  const audio = createAudio({ AudioContext: fake.AudioContext, fetch: createFakeFetch() });
  assert.equal(await audio.unlock(), true);
  await audio.ensureLoaded('trailer-line1');
  let ended = 0;
  assert.equal(audio.play('trailer-line1', { group: 'voice', onEnded: () => { ended += 1; } }), true);
  const src = fake.sources[fake.sources.length - 1];
  assert.equal(typeof src.onended, 'function', 'the mixer must wire the callback onto the source');
  src.onended();
  assert.equal(ended, 1, 'ending the recording must fire the callback exactly once');
});

test('a throwing onEnded callback cannot break the mixer', async () => {
  const fake = createFakeAudioContext();
  const audio = createAudio({ AudioContext: fake.AudioContext, fetch: createFakeFetch() });
  assert.equal(await audio.unlock(), true);
  await audio.ensureLoaded('trailer-line2');
  assert.equal(
    audio.play('trailer-line2', {
      group: 'voice',
      onEnded: () => { throw new Error('boom'); },
    }),
    true
  );
  const src = fake.sources[fake.sources.length - 1];
  assert.doesNotThrow(() => src.onended());
});
