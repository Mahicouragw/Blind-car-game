import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const slots = JSON.parse(readFileSync(resolve(here, '../tools/sound-upload/slots.json'), 'utf8'));

test('sound upload slots are well-formed and unique', () => {
  assert.ok(Array.isArray(slots) && slots.length >= 10, 'at least 10 real-sound slots');
  const keys = new Set();
  const files = new Set();
  for (const s of slots) {
    for (const f of ['key', 'file', 'title', 'plays', 'tip', 'target']) {
      assert.ok(s[f] && typeof s[f] === 'string', `${s.key}: ${f} present`);
    }
    assert.ok(!keys.has(s.key), `${s.key} listed once`);
    assert.ok(!files.has(s.file), `${s.file} listed once`);
    assert.ok(!s.file.includes('/') && !s.file.includes('\\'), `${s.file} is a bare filename`);
    keys.add(s.key);
    files.add(s.file);
  }
});

test('every upload slot matches a real manifest key', async () => {
  const { AUDIO_MANIFEST } = await import('../src/core/audio.js');
  for (const s of slots) {
    assert.ok(AUDIO_MANIFEST[s.key], `${s.key} exists in AUDIO_MANIFEST`);
  }
});

test('the upload station files and published endpoint source exist', () => {
  assert.ok(existsSync(resolve(here, '../tools/sound-upload/server.mjs')));
  assert.ok(existsSync(resolve(here, '../tools/sound-upload/index.html')));
  assert.ok(existsSync(resolve(here, '../docs/REAL-SOUNDS.md')));
  assert.ok(existsSync(resolve(here, '../supabase/functions/upload-sound/index.ts')));
  assert.ok(existsSync(resolve(here, '../tools/sound-upload/music-moods.json')));
});

test('the protected upload endpoint allows every canonical slot only and verifies the owner session', () => {
  const source = readFileSync(resolve(here, '../supabase/functions/upload-sound/index.ts'), 'utf8');
  for (const s of slots) assert.ok(source.includes(`'${s.key}'`), `endpoint allows ${s.key}`);
  assert.ok(source.includes("Deno.env.get('OWNER_UPLOAD_EMAIL')"), 'owner email allowlist stays server-side');
  assert.ok(source.includes("/auth/v1/user"), 'server validates the Supabase session with Auth');
  assert.ok(source.includes('user.email.trim().toLowerCase() === OWNER_EMAIL'), 'only the authorized email can publish');
  assert.ok(!source.includes('OWNER_UPLOAD_SECRET'), 'the legacy shared key is not part of the new path');
  assert.ok(!source.includes('body.secret'), 'requests do not send an owner secret');
  const moods = JSON.parse(readFileSync(resolve(here, '../tools/sound-upload/music-moods.json'), 'utf8'));
  for (const mood of moods) {
    assert.ok(source.includes(`'${mood.key}'`), `music endpoint permits ${mood.key}`);
    assert.ok(htmlHasMusicMood(mood.key), `owner page exposes ${mood.key}`);
  }
  assert.ok(source.includes("Deno.env.get('OWNER_UPLOAD_EMAIL')"));
  function htmlHasMusicMood(key) {
    return readFileSync(resolve(here, '../owner-sounds.html'), 'utf8').includes(`key:"${key}"`);
  }
});

test('the upload station is never published to players', async () => {
  const { PUBLISH_INCLUDE, PUBLISH_EXCLUDE } = await import('../scripts/publish-list.mjs');
  assert.ok(!PUBLISH_INCLUDE.some((e) => e === 'tools' || e.startsWith('tools/')), 'tools/ not in publish includes');
  assert.ok(PUBLISH_EXCLUDE.has('tools'), 'tools/ explicitly excluded');
});

test('the standalone offline page covers every slot and needs no network', () => {
  const html = readFileSync(resolve(here, '../tools/sound-upload/standalone.html'), 'utf8');
  assert.ok(!html.includes('http://') && !html.includes('https://') && !html.includes('/api/'), 'fully self-contained');
  for (const s of slots) {
    assert.ok(html.includes(s.key), `standalone covers ${s.key}`);
  }
});

test('the published owner page uses passwordless Google login, not a pasted owner key', () => {
  const html = readFileSync(resolve(here, '../owner-sounds.html'), 'utf8');
  for (const s of slots) assert.ok(html.includes(s.key), `owner page covers ${s.key}`);
  assert.ok(html.includes('functions/v1/upload-sound'), 'page targets the upload function');
  assert.ok(html.includes('Sign in with Google'), 'page offers passwordless Google sign-in');
  assert.ok(html.includes('ownerSoundAccessToken'), 'session token is kept only in this browser session');
  assert.ok(html.includes("sessionStorage.removeItem('ownerSoundSecret')"), 'legacy pasted key is cleared');
  assert.ok(html.includes('music-manifest.json'), 'music playlists are shown from the public playlist manifest');
  assert.ok(html.includes('12 MB'), 'music allows longer tracks than short effects');
  assert.ok(!html.includes('keyInput') && !html.includes('keyBtn'), 'no owner-key entry form remains');
  assert.ok(!/[0-9a-f]{48,64}/.test(html), 'no private secret is embedded in the page');
  assert.ok(html.includes('noindex'), 'page asks search engines to stay out');
});

test('the owner page ships with the site', async () => {
  const { PUBLISH_INCLUDE } = await import('../scripts/publish-list.mjs');
  assert.ok(PUBLISH_INCLUDE.includes('owner-sounds.html'), 'owner page is published');
});
