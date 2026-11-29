# Real Sounds — Recording & Upload Guide

The game currently plays **synthetic placeholder sounds** for several effects.
This guide lists every sound the owner records for real, how to record each one,
and how the swap-in works. No synthetic sound stays once its real recording is wired in.

## How to upload

1. Start the upload station: `node tools/sound-upload/server.mjs` (default port 8137).
2. Open the page it prints (or the live preview URL) — on the phone you record with, if possible.
3. Each card is one sound: read the recording tip, record, pick the file, preview it, upload.
4. Uploads land in `assets/audio/real/` and are logged in `tools/sound-upload/uploads.json`.
   **Nothing in the game changes until the wiring pass.**
5. When every card is green, say "wire them in": the manifest keys flip to the
   `real/` files, credits update to "recorded by the owner", and tests verify every file.

## Recording rules (all sounds)

- MP3 or WAV preferred; phone recorder files (m4a) also accepted. Max 10 MB each.
- Record in a quiet room. No talking, no TV, no wind.
- Hold the phone close to the sound, not across the room.
- One clean sound per file, then stop the recording.

## The 13 slots

| # | Slot (manifest key) | Where it plays | How to record |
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

## After wiring

- `src/core/audio.js` points each key at its `assets/audio/real/` file.
- `MUSIC_CREDITS` lists the owner as the recording artist.
- The synthetic originals stay on disk as backups but are no longer played.
- `tests/soundSlots.test.mjs` keeps guarding the slot list; the audio suite
  verifies every wired file exists.
