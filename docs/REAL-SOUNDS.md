# Real Sounds — Owner Uploads (Live for All Players)

The 16 sounds below play from **cloud storage** when the owner has uploaded a
real recording, and from the local placeholder file otherwise. An upload goes
**live for every player on their next game load** — no game update needed.

## How to upload (owner only)

1. Open the private upload page: `https://mahicouragw.github.io/Blind-car-game/owner-sounds.html`
2. Choose **Sign in with Google** and use the project owner's authorized Google account. No shared owner key is needed.
3. On each card: choose your recording, listen, then **Upload & publish**.
4. A green **LIVE** badge means every player hears your recording.

The page is deliberately **not linked from the game** and carries `noindex`.
The edge function validates the signed-in account against a server-side email
allowlist before it accepts any upload; a publishable browser API key alone
cannot publish sounds. Re-upload anytime to replace a sound.

## Mood-based music playlists

The same publisher accepts longer music files (up to 12 MB, ten tracks per mood). The owner page groups uploads into nine playlists: warm/peaceful, romantic/love, dramatic, cinematic, epic victory, success, sad/reflective, fighting/action, and racing. Upload at least one track to a mood; if its playlist is empty, the game's existing local score remains the fallback. When a matching scene starts, the player randomly selects an uploaded track from that mood, avoiding an immediate repeat when there is more than one choice. The selection crossfades through the existing music bus and respects the player's music volume setting.

| Mood | Situations mapped in the game |
|---|---|
| Warm / peaceful | Main menu, home scenes, quiet celebrations, several Advent days |
| Romantic / love | Family affection, gentle Sunday and reunion moments |
| Dramatic tension | Story pressure, suspense, search and hard choices |
| Cinematic | City reveals, transitions and December 21's community-hall story |
| Epic victory | Race results, parade and major finales |
| Success / achievement | Pay packet, progress, completed goals and rewards |
| Sad / reflective | River, rain, night and reflective Advent scenes |
| Fighting / action | Adventure-world combat encounters |
| Racing | Race day and driving sessions |

Only upload music that you own or are licensed to redistribute in the public game. Playlist files and their mood manifest are public so every player can stream them; the upload endpoint remains restricted to the signed-in owner.

## How the game picks recordings up

- `src/core/audio.js` keeps `REMOTE_SOUND_BASE` + `REMOTE_SOUND_KEYS` (public
  reads, nothing secret). The loader fetches the bucket's `manifest.json` once,
  plays `real-sounds/<slot>.<ext>?v=<upload time>` when an entry exists, and
  falls back to the local `AUDIO_MANIFEST` file on any failure.
- The `upload-sound` edge function (Supabase project `tmkpdvljhnlnvbckbnsc`,
  bucket `real-sounds`, public read, writes via service role only) stores the
  file and refreshes `manifest.json` with the new upload time, which doubles as
  the cache-buster — overwrites reach players immediately.
- `tests/remoteSounds.test.mjs` pins the behaviour: cloud-first, local fallback
  when the slot/manifest/file is missing, and no cloud traffic for other keys.

## Recording rules (all sounds)

- MP3, WAV, OGG, M4A or WebM. Max 4 MB each.
- Record in a quiet room. No talking, no TV, no wind.
- Hold the phone close to the sound, not across the room.
- One clean sound per file, then stop the recording.

## The 16 slots

| # | Slot | Where it plays | How to record |
|---|---|---|---|
| 1 | `footstep-concrete-0` | Walking on roads/floors | Walk past the phone in hard shoes on tiles/concrete, 2–4 steps |
| 2 | `footstep-concrete-1` | Step variation | Same, different shoes or slower pace |
| 3 | `footstep-grass-0` | Night walk to the river (ch6) | Walk on grass/mud/dry leaves near the phone, 2–4 steps |
| 4 | `footstep-wood-0` | Home/office interiors | Walk on a wooden floor or plank, 2–4 steps |
| 5 | `cinematic-drums` | Race-day morning, last lap (ch7) | Hit a bucket, water can, or table with palms — slow start, one BIG final hit |
| 6 | `cinematic-impact` | Salary reveal, first sight of circuit, race win | One deep boom: heavy book on table, mattress thump, or soft box kick |
| 7 | `cinematic-ticks` | Starting-lights countdown (ch7) | One take: 5 wooden taps (1/sec) then a deep palm thump for lights-out |
| 8 | `transition-whoosh` | Every chapter break, Leela's arrival | Swing a towel past the phone, or one breathy "whooosh" |
| 9 | `water-splash` | Joseph's stone in the river (ch6) | Drop a stone into a bucket of water, phone held close above |
| 10 | `crowd-cheer` | Grid + last lap grandstand (ch7) | Cheer and clap with family/friends, loud and joyful, 3–6 s |
| 11 | `door-open` | Doors in ch1–4 | Real door: handle click plus swing, phone near hinges |
| 12 | `door-close` | Doors closing | Real door: swing plus latch click |
| 13 | `coins` | Salary/winnings moments | Handful of coins into a steel bowl, let them settle |
| 14 | `metal-click` | Day 19 workshop checks; Day 20 bonus tin and lamp clamp | One small, clean tool or latch click, 0.2–1 s |
| 15 | `paper-place` | Day 19 checklist; Day 20 bonus note on the table | Set one sheet down gently, 0.3–1 s |
| 16 | `cloth` | Day 19 soft fabric beat; Day 20 tin wrap and shared breakfast | One soft brush or fold, 0.5–1.5 s |

These are shared sound keys: uploading one replaces that effect everywhere it is used in the game. The local sound remains the fallback if no upload exists.

## Local tools (offline backup)

- `tools/sound-upload/server.mjs` + `index.html`: the earlier sandbox upload
  station (needs the sandbox running; kept as a backup).
- `tools/sound-upload/standalone.html`: fully offline single-file packer that
  renames recordings to exact game filenames for chat handoff.
- `tools/sound-upload/slots.json`: the canonical slot list tests pin against.
