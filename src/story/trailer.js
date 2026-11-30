/**
 * The December Stories trailer: a five-beat cinematic montage.
 *
 * Pure data - no DOM, no audio at import time - so the timeline is testable
 * without a browser. The player (ui/trailerScreen.js) walks these beats in
 * order: each beat shows its caption, fires its sound effects, then plays its
 * recorded narration line over the epic music bed. Beats chain on the voice
 * clip's `ended` event, so the montage always fits the recordings exactly.
 *
 * @module story/trailer
 */

/** The epic music bed under the whole trailer. */
export const TRAILER_MUSIC_KEY = 'music-trailer-epic';

/** Breathing room between the end of one narration line and the next beat. */
export const TRAILER_GAP_MS = 600;

/** How long the final title card holds before the end buttons appear. */
export const TRAILER_END_HOLD_MS = 2500;

export const TRAILER_BEATS = [
  {
    id: 'december',
    caption: 'This December... magic comes to Anandapur.',
    voice: 'trailer-line1',
    sfx: ['trailer-bells', 'cinematic-riser'],
  },
  {
    id: 'twentyfive',
    caption: 'Twenty-five days. Twenty-five Christmas stories.',
    voice: 'trailer-line2',
    sfx: ['trailer-boom'],
  },
  {
    id: 'cast',
    caption: 'Joseph. Mithin. Leela. And you.',
    voice: 'trailer-line3',
    sfx: ['transition-whoosh'],
  },
  {
    id: 'racecar',
    caption: 'Lights, laughter... and one glowing race car.',
    voice: 'trailer-line4',
    sfx: ['trailer-bells', 'transition-whoosh'],
  },
  {
    id: 'tomorrow',
    caption: 'From tomorrow... the December stories begin!',
    voice: 'trailer-line5',
    sfx: ['cinematic-braam', 'trailer-boom', 'cinematic-triumph'],
  },
];

/** Every manifest key the trailer needs, so the player can preload them. */
export function trailerAssetKeys() {
  const keys = [TRAILER_MUSIC_KEY];
  for (const beat of TRAILER_BEATS) {
    keys.push(beat.voice, ...beat.sfx);
  }
  return [...new Set(keys)];
}
