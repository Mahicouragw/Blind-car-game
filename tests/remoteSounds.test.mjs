import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAudio, AUDIO_MANIFEST, REMOTE_SOUND_BASE, REMOTE_SOUND_KEYS } from '../src/core/audio.js';
import { createFakeAudioContext } from './helpers/audio.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const MANIFEST_URL = `${REMOTE_SOUND_BASE}/manifest.json`;

/** Fake fetch that can serve a cloud manifest; everything else 64 fake bytes. */
function makeRemoteFetch({ manifest = undefined, fail = [] } = {}) {
  const requested = [];
  const failSet = new Set(fail);
  const impl = async (url) => {
    requested.push(String(url));
    if (failSet.has(String(url))) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    if (String(url) === MANIFEST_URL) {
      if (manifest === undefined) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
      return { ok: true, status: 200, json: async () => manifest, arrayBuffer: async () => new ArrayBuffer(8) };
    }
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(64) };
  };
  impl.requested = requested;
  return impl;
}

function makeAudio(fetchImpl) {
  const fake = createFakeAudioContext();
  const audio = createAudio({ getSettings: () => ({}), AudioContext: fake.AudioContext, fetch: fetchImpl });
  return { audio, fake };
}

test('an uploaded recording plays from the cloud, versioned by upload time', async () => {
  const updatedAt = '2026-11-29T00:00:00.000Z';
  const fetchImpl = makeRemoteFetch({ manifest: { files: { coins: { path: 'coins.mp3', updatedAt } } } });
  const { audio } = makeAudio(fetchImpl);
  const buf = await audio.ensureLoaded('coins');
  assert.ok(buf, 'loads');
  const remote = `${REMOTE_SOUND_BASE}/coins.mp3?v=${encodeURIComponent(updatedAt)}`;
  assert.ok(fetchImpl.requested.includes(remote), `cloud file fetched: ${fetchImpl.requested.join(', ')}`);
  assert.ok(!fetchImpl.requested.includes(AUDIO_MANIFEST.coins), 'local placeholder untouched');
});

test('Day 19 workshop effects can load owner uploads from the cloud', async () => {
  const updatedAt = '2026-12-20T00:00:00.000Z';
  const fetchImpl = makeRemoteFetch({ manifest: { files: { 'paper-place': { path: 'paper-place.mp3', updatedAt } } } });
  const { audio } = makeAudio(fetchImpl);
  const buf = await audio.ensureLoaded('paper-place');
  assert.ok(buf, 'loads');
  assert.ok(fetchImpl.requested.includes(`${REMOTE_SOUND_BASE}/paper-place.mp3?v=${encodeURIComponent(updatedAt)}`));
  assert.ok(!fetchImpl.requested.includes(AUDIO_MANIFEST['paper-place']), 'local placeholder untouched');
});

test('a slot with no recording falls back to the local file', async () => {
  const fetchImpl = makeRemoteFetch({ manifest: { files: {} } });
  const { audio } = makeAudio(fetchImpl);
  const buf = await audio.ensureLoaded('coins');
  assert.ok(buf, 'still loads');
  assert.ok(fetchImpl.requested.includes(AUDIO_MANIFEST.coins), 'local file fetched');
});

test('a missing cloud manifest falls back to the local file', async () => {
  const fetchImpl = makeRemoteFetch({ manifest: undefined });
  const { audio } = makeAudio(fetchImpl);
  const buf = await audio.ensureLoaded('door-open');
  assert.ok(buf, 'still loads');
  assert.equal(fetchImpl.requested.filter((u) => u === MANIFEST_URL).length, 1, 'manifest attempted once');
  assert.ok(fetchImpl.requested.includes(AUDIO_MANIFEST['door-open']), 'local file fetched');
});

test('a dead cloud file falls back to the local file', async () => {
  const updatedAt = '2026-11-29T00:00:00.000Z';
  const remote = `${REMOTE_SOUND_BASE}/crowd-cheer.mp3?v=${encodeURIComponent(updatedAt)}`;
  const fetchImpl = makeRemoteFetch({
    manifest: { files: { 'crowd-cheer': { path: 'crowd-cheer.mp3', updatedAt } } },
    fail: [remote],
  });
  const { audio } = makeAudio(fetchImpl);
  const buf = await audio.ensureLoaded('crowd-cheer');
  assert.ok(buf, 'still loads from local');
  assert.ok(fetchImpl.requested.includes(AUDIO_MANIFEST['crowd-cheer']), 'local file fetched');
});

test('keys outside the remote set never touch the cloud', async () => {
  const fetchImpl = makeRemoteFetch({ manifest: { files: {} } });
  const { audio } = makeAudio(fetchImpl);
  await audio.ensureLoaded('ui-click');
  assert.ok(!fetchImpl.requested.some((u) => u.includes('supabase.co')), 'no cloud request');
});

test('the cloud slot list matches the upload slots', () => {
  const slots = JSON.parse(readFileSync(resolve(here, '../tools/sound-upload/slots.json'), 'utf8'));
  assert.deepEqual(new Set(slots.map((s) => s.key)), REMOTE_SOUND_KEYS);
});
