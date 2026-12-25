/**
 * Voice cast: one distinct voice per story character.
 *
 * Every speaking character in the campaign gets their own voice, and the
 * casting follows the story: women are voiced by women and men by men. Two
 * layers deliver this:
 *
 * 1. Recorded AI character voices (files in `assets/audio/story/`), played
 *    first whenever a recording exists for the node. These are the only
 *    generated audio in the project besides the short UI cues, and generated
 *    voices are explicitly allowed.
 * 2. Distinct per-character synthesis as the fallback: each profile carries
 *    its own pitch, rate and device-voice hints, so even nodes without a
 *    recording yet never collapse back into the single guidance voice.
 *
 * Pure data + pure functions: no DOM, no Web Audio at import time, fully
 * unit tested.
 *
 * @module story/voiceCast
 */

import { STORY_NODES } from './storyData.js';
import { STORY_BEATS, beatFileKey, beatsFor, validateBeatText } from './storyBeats.js';

/**
 * The hero name baked into the recorded clips. The recordings say "Aarav"; if
 * the player renames the hero, nodes that speak the name fall back to the
 * character's synthesis voice so the game never says the wrong name.
 */
export const BAKED_HERO_NAME = 'Aarav';

/**
 * The cast. `pitch`/`rate` are applied to the fallback synthesis voice and
 * are all distinct pairs, so characters stay distinguishable even on a device
 * with a single installed voice. `voiceHint` lists name fragments preferred
 * when the device offers several voices (matched case-insensitively).
 */
export const CHARACTER_VOICES = {
  narrator: {
    id: 'narrator',
    label: 'Narrator',
    gender: 'masculine',
    pitch: 0.95,
    rate: 1.0,
    voiceHint: ['daniel', 'david', 'alex', 'fred', 'male'],
    description: 'A warm male storyteller for scene narration and chapter endings.',
  },
  sudha: {
    id: 'sudha',
    label: 'Sudha, your mother',
    gender: 'feminine',
    pitch: 1.1,
    rate: 1.0,
    voiceHint: ['female', 'zira', 'samantha', 'karen', 'moira', 'tessa', 'veena'],
    description: 'A warm middle-aged woman, direct and worried in chapter one.',
  },
  ramesh: {
    id: 'ramesh',
    label: 'Ramesh, your father',
    gender: 'masculine',
    pitch: 0.82,
    rate: 0.94,
    voiceHint: ['male', 'david', 'daniel', 'ravi', 'deep'],
    description: 'An older weary man, flat at first, quieter when it matters.',
  },
  divya: {
    id: 'divya',
    label: 'Divya, your sister',
    gender: 'feminine',
    pitch: 1.32,
    rate: 1.06,
    voiceHint: ['female', 'zira', 'samantha', 'karen', 'junior', 'child', 'teen'],
    description: 'A thirteen-year-old girl: quick, blunt, higher than the adults.',
  },
  qureshi: {
    id: 'qureshi',
    label: 'Ms. Farida Qureshi',
    gender: 'feminine',
    pitch: 1.0,
    rate: 0.96,
    voiceHint: ['female', 'zira', 'samantha', 'heera', 'serena'],
    description: 'A measured professional woman. Conducts the interview and the negotiation.',
  },
  joseph: {
    id: 'joseph',
    label: 'Joseph',
    gender: 'masculine',
    pitch: 0.9,
    rate: 1.06,
    voiceHint: ['male', 'daniel', 'david', 'michael', 'rahul'],
    description: 'Loud and direct, the colleague who greets the hero by name.',
  },
  mithin: {
    id: 'mithin',
    label: 'Mithin',
    gender: 'masculine',
    pitch: 0.85,
    rate: 0.9,
    voiceHint: ['male', 'alex', 'fred', 'arjun', 'karan'],
    description: 'Quiet and measuring. Slower and lower than Joseph, always.',
  },
  leela: {
    id: 'leela',
    label: 'Ms. Leela Varma',
    gender: 'feminine',
    pitch: 1.06,
    rate: 1.0,
    voiceHint: ['female', 'samantha', 'zira', 'kavya', 'diya'],
    description: 'A confident race official who explains the controls in dialogue.',
  },
};

/** Every cast member id, in story order. */
export const CAST_IDS = ['narrator', 'sudha', 'ramesh', 'divya', 'qureshi', 'joseph', 'mithin', 'leela'];

/**
 * Normalize a node's speaker string to a cast id.
 *
 * @param {string|null|undefined} speaker
 * @returns {string} a key of CHARACTER_VOICES; unknown or missing speakers
 *   are narrated rather than failing.
 */
export function speakerKey(speaker) {
  if (!speaker) return 'narrator';
  const s = String(speaker).toLowerCase();
  if (s.includes('sudha') || s.includes('mother')) return 'sudha';
  if (s.includes('ramesh') || s.includes('father')) return 'ramesh';
  if (s.includes('divya') || s.includes('sister')) return 'divya';
  if (s.includes('qureshi') || s.includes('farida')) return 'qureshi';
  if (s.includes('joseph')) return 'joseph';
  if (s.includes('mithin')) return 'mithin';
  if (s.includes('leela') || s.includes('varma')) return 'leela';
  return 'narrator';
}

/** The voice profile for a speaker string. Never null. */
export function voiceForSpeaker(speaker) {
  return CHARACTER_VOICES[speakerKey(speaker)] ?? CHARACTER_VOICES.narrator;
}

/** The voice profile for a described story node. Never null. */
export function voiceForNode(node) {
  return voiceForSpeaker(node?.speaker ?? null);
}

/**
 * Story nodes with a recorded character-voice file, mapped to manifest keys
 * in `src/core/audio.js`. Files live in `assets/audio/story/` and are
 * lazy-loaded like the music beds so the boot download stays small.
 */
export const STORY_VOICE_FILES = {
  ch1_intro: 'story-ch1_intro',
  ch1_market: 'story-ch1_market',
  ch1_home: 'story-ch1_home',
  ch1_letter: 'story-ch1_letter',
  ch1_argument: 'story-ch1_argument',
  ch1_sister: 'story-ch1_sister',
  ch1_night: 'story-ch1_night',
  ch1_end: 'story-ch1_end',
  ch2_search: 'story-ch2_search',
  ch2_prep: 'story-ch2_prep',
  ch2_travel: 'story-ch2_travel',
  ch2_reception: 'story-ch2_reception',
  ch2_interview: 'story-ch2_interview',
  ch2_end: 'story-ch2_end',
  ch2_tea_stall: 'story-ch2_tea_stall',
  ch2_prep_alone: 'story-ch2_prep_alone',
  ch2_early: 'story-ch2_early',
  ch2_late: 'story-ch2_late',
  ch2_walk: 'story-ch2_walk',
  ch2_saturday: 'story-ch2_saturday',
  ch2_tea_stall_end: 'story-ch2_tea_stall_end',
  ch2_followups: 'story-ch2_followups',
  ch2_result_unknown: 'story-ch2_result_unknown',
  ch3_offer: 'story-ch3_offer',
  ch3_negotiation: 'story-ch3_negotiation',
  ch3_walked: 'story-ch3_walked',
  ch3_signed_late: 'story-ch3_signed_late',
  ch3_end: 'story-ch3_end',
  ch1_kindness: 'story-ch1_kindness',
  ch1_hurry: 'story-ch1_hurry',
  ch1_onions: 'story-ch1_onions',
  ch1_quiet: 'story-ch1_quiet',
  ch1_after_fight: 'story-ch1_after_fight',
  ch4_morning: 'story-ch4_morning',
  ch4_floor: 'story-ch4_floor',
  ch4_lunch: 'story-ch4_lunch',
  ch4_afternoon: 'story-ch4_afternoon',
  ch4_mithin_neutral: 'story-ch4_mithin_neutral',
  ch4_alone_lunch: 'story-ch4_alone_lunch',
  ch4_end: 'story-ch4_end',
  ch5_sunday: 'story-ch5_sunday',
  ch5_circuit: 'story-ch5_circuit',
  ch5_controls: 'story-ch5_controls',
  ch5_controls_gestures: 'story-ch5_controls_gestures',
  ch5_controls_settings: 'story-ch5_controls_settings',
  ch5_watch: 'story-ch5_watch',
  ch5_questions: 'story-ch5_questions',
  ch5_end: 'story-ch5_end',
  ch6_river: 'story-ch6_river',
  ch6_joseph_river: 'story-ch6_joseph_river',
  ch6_joseph_fear: 'story-ch6_joseph_fear',
  ch6_joseph_first: 'story-ch6_joseph_first',
  ch6_silence: 'story-ch6_silence',
  ch6_walk_home: 'story-ch6_walk_home',
  ch6_morning_call: 'story-ch6_morning_call',
  ch6_end: 'story-ch6_end',
  ch7_paddock: 'story-ch7_paddock',
  ch7_joseph_words: 'story-ch7_joseph_words',
  ch7_mithin_bag: 'story-ch7_mithin_bag',
  ch7_leela_briefing: 'story-ch7_leela_briefing',
  ch7_answer_corners: 'story-ch7_answer_corners',
  ch7_grid: 'story-ch7_grid',
  ch7_lights: 'story-ch7_lights',
  ch7_start_choice: 'story-ch7_start_choice',
  ch7_mid_race: 'story-ch7_mid_race',
  ch7_final_choice: 'story-ch7_final_choice',
  ch7_won: 'story-ch7_won',
  ch7_podium: 'story-ch7_podium',
  ch7_lost: 'story-ch7_lost',
  ch7_result_none: 'story-ch7_result_none',
  ch7_end: 'story-ch7_end',
  advent01_start: 'story-advent01_start',
  advent01_joseph: 'story-advent01_joseph',
  advent01_mithin: 'story-advent01_mithin',
  advent01_choice: 'story-advent01_choice',
  advent01_gate: 'story-advent01_gate',
  advent01_car: 'story-advent01_car',
  advent01_end: 'story-advent01_end',
  advent02_start: 'story-advent02_start',
  advent02_leela: 'story-advent02_leela',
  advent02_mithin: 'story-advent02_mithin',
  advent02_choice: 'story-advent02_choice',
  advent02_share: 'story-advent02_share',
  advent02_corner: 'story-advent02_corner',
  advent02_end: 'story-advent02_end',
  advent03_start: 'story-advent03_start',
  advent03_mithin: 'story-advent03_mithin',
  advent03_joseph: 'story-advent03_joseph',
  advent03_choice: 'story-advent03_choice',
  advent03_six: 'story-advent03_six',
  advent03_runs: 'story-advent03_runs',
  advent03_end: 'story-advent03_end',
  advent04_start: 'story-advent04_start',
  advent04_joseph: 'story-advent04_joseph',
  advent04_mithin: 'story-advent04_mithin',
  advent04_choice: 'story-advent04_choice',
  advent04_star: 'story-advent04_star',
  advent04_wish: 'story-advent04_wish',
  advent04_end: 'story-advent04_end',
  advent05_start: 'story-advent05_start',
  advent05_mithin: 'story-advent05_mithin',
  advent05_joseph: 'story-advent05_joseph',
  advent05_choice: 'story-advent05_choice',
  advent05_hold: 'story-advent05_hold',
  advent05_tea: 'story-advent05_tea',
  advent05_end: 'story-advent05_end',
  advent06_start: 'story-advent06_start',
  advent06_joseph: 'story-advent06_joseph',
  advent06_mithin: 'story-advent06_mithin',
  advent06_choice: 'story-advent06_choice',
  advent06_nap: 'story-advent06_nap',
  advent06_polish: 'story-advent06_polish',
  advent06_end: 'story-advent06_end',
  advent07_start: 'story-advent07_start',
  advent07_mithin: 'story-advent07_mithin',
  advent07_leela: 'story-advent07_leela',
  advent07_choice: 'story-advent07_choice',
  advent07_find: 'story-advent07_find',
  advent07_wink: 'story-advent07_wink',
  advent07_end: 'story-advent07_end',
  advent08_start: 'story-advent08_start',
  advent08_mithin: 'story-advent08_mithin',
  advent08_joseph: 'story-advent08_joseph',
  advent08_choice: 'story-advent08_choice',
  advent08_bucket: 'story-advent08_bucket',
  advent08_patch: 'story-advent08_patch',
  advent08_end: 'story-advent08_end',
  advent09_start: 'story-advent09_start',
  advent09_leela: 'story-advent09_leela',
  advent09_joseph: 'story-advent09_joseph',
  advent09_choice: 'story-advent09_choice',
  advent09_races: 'story-advent09_races',
  advent09_rest: 'story-advent09_rest',
  advent09_end: 'story-advent09_end',
  advent10_start: 'story-advent10_start',
  advent10_leela: 'story-advent10_leela',
  advent10_mithin: 'story-advent10_mithin',
  advent10_choice: 'story-advent10_choice',
  advent10_mix: 'story-advent10_mix',
  advent10_borrow: 'story-advent10_borrow',
  advent10_end: 'story-advent10_end',
  advent11_start: 'story-advent11_start',
  advent11_joseph: 'story-advent11_joseph',
  advent11_mithin: 'story-advent11_mithin',
  advent11_choice: 'story-advent11_choice',
  advent11_stories: 'story-advent11_stories',
  advent11_stack: 'story-advent11_stack',
  advent11_end: 'story-advent11_end',
  advent12_start: 'story-advent12_start',
  advent12_joseph: 'story-advent12_joseph',
  advent12_mithin: 'story-advent12_mithin',
  advent12_choice: 'story-advent12_choice',
  advent12_climb: 'story-advent12_climb',
  advent12_swap: 'story-advent12_swap',
  advent12_end: 'story-advent12_end',
  advent13_start: 'story-advent13_start',
  advent13_joseph: 'story-advent13_joseph',
  advent13_leela: 'story-advent13_leela',
  advent13_choice: 'story-advent13_choice',
  advent13_push: 'story-advent13_push',
  advent13_carol: 'story-advent13_carol',
  advent13_end: 'story-advent13_end',
  advent14_start: 'story-advent14_start',
  advent14_joseph: 'story-advent14_joseph',
  advent14_leela: 'story-advent14_leela',
  advent14_choice: 'story-advent14_choice',
  advent14_repair: 'story-advent14_repair',
  advent14_teach: 'story-advent14_teach',
  advent14_end: 'story-advent14_end',
  advent15_start: 'story-advent15_start',
  advent15_joseph: 'story-advent15_joseph',
  advent15_leela: 'story-advent15_leela',
  advent15_choice: 'story-advent15_choice',
  advent15_deliver: 'story-advent15_deliver',
  advent15_lodge: 'story-advent15_lodge',
  advent15_end: 'story-advent15_end',
  advent16_start: 'story-advent16_start',
  advent16_joseph: 'story-advent16_joseph',
  advent16_leela: 'story-advent16_leela',
  advent16_choice: 'story-advent16_choice',
  advent16_shelf: 'story-advent16_shelf',
  advent16_planter: 'story-advent16_planter',
  advent16_end: 'story-advent16_end',
  advent17_start: 'story-advent17_start',
  advent17_joseph: 'story-advent17_joseph',
  advent17_dsouza: 'story-advent17_dsouza',
  advent17_mithin: 'story-advent17_mithin',
  advent17_choice: 'story-advent17_choice',
  advent17_accompany: 'story-advent17_accompany',
  advent17_announce: 'story-advent17_announce',
  advent17_end: 'story-advent17_end',
  advent18_start: 'story-advent18_start',
  advent18_joseph: 'story-advent18_joseph',
  advent18_dsouza: 'story-advent18_dsouza',
  advent18_leela: 'story-advent18_leela',
  advent18_choice: 'story-advent18_choice',
  advent18_mend: 'story-advent18_mend',
  advent18_copy: 'story-advent18_copy',
  advent18_end: 'story-advent18_end',
  advent19_start: 'story-advent19_start',
  advent19_joseph: 'story-advent19_joseph',
  advent19_leela: 'story-advent19_leela',
  advent19_mithin: 'story-advent19_mithin',
  advent19_choice: 'story-advent19_choice',
  advent19_lead: 'story-advent19_lead',
  advent19_team: 'story-advent19_team',
  advent19_end: 'story-advent19_end',
  advent20_start: 'story-advent20_start',
  advent20_joseph: 'story-advent20_joseph',
  advent20_leela: 'story-advent20_leela',
  advent20_mithin: 'story-advent20_mithin',
  advent20_choice: 'story-advent20_choice',
  advent20_lamp: 'story-advent20_lamp',
  advent20_breakfast: 'story-advent20_breakfast',
  advent20_end: 'story-advent20_end',
  advent21_start: 'story-advent21_start',
  advent21_leela: 'story-advent21_leela',
  advent21_dsouza: 'story-advent21_dsouza',
  advent21_mithin: 'story-advent21_mithin',
  advent21_choice: 'story-advent21_choice',
  advent21_hall: 'story-advent21_hall',
  advent21_bakery: 'story-advent21_bakery',
  advent21_end: 'story-advent21_end',
  advent22_start: 'story-advent22_start',
  advent22_nila: 'story-advent22_nila',
  advent22_joseph: 'story-advent22_joseph',
  advent22_leela: 'story-advent22_leela',
  advent22_choice: 'story-advent22_choice',
  advent22_ask: 'story-advent22_ask',
  advent22_note: 'story-advent22_note',
  advent22_end: 'story-advent22_end',
  advent23_start: 'story-advent23_start',
  advent23_leela: 'story-advent23_leela',
  advent23_nila: 'story-advent23_nila',
  advent23_joseph: 'story-advent23_joseph',
  advent23_choice: 'story-advent23_choice',
  advent23_circle: 'story-advent23_circle',
  advent23_pairs: 'story-advent23_pairs',
  advent23_end: 'story-advent23_end',
  advent24_start: 'story-advent24_start',
  advent24_joseph: 'story-advent24_joseph',
  advent24_leela: 'story-advent24_leela',
  advent24_choice: 'story-advent24_choice',
  advent24_quiet: 'story-advent24_quiet',
  advent24_takeaway: 'story-advent24_takeaway',
  advent24_end: 'story-advent24_end',
  advent25_start: 'story-advent25_start',
  advent25_joseph: 'story-advent25_joseph',
  advent25_leela: 'story-advent25_leela',
  advent25_choice: 'story-advent25_choice',
  advent25_verse: 'story-advent25_verse',
  advent25_wishes: 'story-advent25_wishes',
  advent25_end: 'story-advent25_end',
};

/** The manifest key for a node's recording, or null when there is none yet. */
export function storyVoiceKey(nodeId) {
  return STORY_VOICE_FILES[nodeId] ?? null;
}

/**
 * Interview questions with a recorded Qureshi voice file, asked text only.
 * The answers and feedback are the player's own lines and stay guidance.
 */
export const INTERVIEW_VOICE_FILES = {
  q_intro: 'story-interview-q_intro',
  q_reliability: 'story-interview-q_reliability',
  q_mistake: 'story-interview-q_mistake',
  q_teamwork: 'story-interview-q_teamwork',
  q_why_us: 'story-interview-q_why_us',
  fu_pressure: 'story-interview-fu_pressure',
  fu_conflict: 'story-interview-fu_conflict',
};

/** The manifest key for a question's recording, or null when unrecorded. */
export function interviewVoiceKey(questionId) {
  return INTERVIEW_VOICE_FILES[questionId] ?? null;
}

/**
 * Whether the recorded clip for a node may be used with this story state.
 *
 * Recordings bake in the default hero name and fixed wording. A node whose
 * text speaks the hero's name can only use its clip while the hero is still
 * called that; a node whose text speaks the salary (which is negotiated, so
 * never fixed) can never use a clip. Everything else with a clip may.
 *
 * @param {string} nodeId
 * @param {object} [state] story state (needs `heroName`)
 */
export function bakedVoiceUsable(nodeId, state = {}) {
  if (!storyVoiceKey(nodeId)) return false;
  const raw = STORY_NODES[nodeId]?.text;
  const src = typeof raw === 'string' ? raw : '';
  if (src.includes('{hero}') && (state.heroName ?? BAKED_HERO_NAME) !== BAKED_HERO_NAME) return false;
  if (src.includes('{salary}')) return false;
  return true;
}

/**
 * The manifest key for a beat's recording, or null when the beat is never
 * recorded: only `{salary}` beats speak a negotiated figure no recording
 * can bake in.
 *
 * @param {string} nodeId
 * @param {number} beatIndex 0-based position in the node's beats
 */
export function storyBeatKey(nodeId, beatIndex) {
  return beatFileKey(nodeId, beatIndex);
}

/**
 * Beat-level version of bakedVoiceUsable: a beat whose text speaks the
 * hero's name can only use its clip while the hero is still called that.
 * `{salary}` beats never have clips (see storyBeatKey).
 */
export function bakedBeatUsable(nodeId, beatIndex, state = {}) {
  if (!storyBeatKey(nodeId, beatIndex)) return false;
  const beat = beatsFor(nodeId)?.[beatIndex];
  const src = beat && typeof beat.text === 'string' ? beat.text : '';
  if (src.includes('{hero}') && (state.heroName ?? BAKED_HERO_NAME) !== BAKED_HERO_NAME) return false;
  return true;
}

/**
 * Separation validation for every split node in chapters 1-7. Each split
 * rejoins its node text exactly, every beat speaker maps into the cast, and
 * no two adjacent beats share a voice. Returns error strings; empty is
 * valid.
 */
export function validateStoryBeats() {
  const errors = validateBeatText();
  for (const [nodeId, beats] of Object.entries(STORY_BEATS)) {
    beats.forEach((beat, i) => {
      const key = speakerKey(beat.speaker);
      if (!CHARACTER_VOICES[key]) errors.push(`${nodeId} beat ${i + 1}: speaker ${JSON.stringify(beat.speaker)} is not in the cast`);
    });
  }
  return errors;
}

/**
 * How long the scene's sound effect gets before the voice starts, in ms.
 *
 * The door opens, the paper unfolds, the coins land — and then the character
 * speaks. Without this the effect and the first word land on top of each
 * other. Chapter fanfares get longer; UI ticks get none.
 */
export function voiceLeadMs(node) {
  if (!node?.sfx) return 0;
  const sfx = String(node.sfx);
  if (sfx === 'mission_completed') return 900;
  if (sfx === 'coins' || sfx === 'coins-2') return 700;
  if (sfx === 'correct' || sfx === 'wrong' || sfx === 'congratulations') return 550;
  if (sfx === 'you_win' || sfx === 'you_lose') return 800;
  if (sfx === 'tick' || sfx === 'click' || sfx === 'select') return 120;
  return 450;
}

/**
 * Spoken lines describing the cast for the Audio and credits screen, so a
 * blind player can meet every voice by name without a sighted helper.
 */
export function voiceCastLines() {
  return [
    'Story dialogue is performed in a distinct voice per character: women are voiced by women, and men by men.',
    `Every chapter is split into narrator beats and character beats, so the narrator speaks only scene, action and introductions while each character speaks only their own dialogue, with a short pause wherever the voice changes. Character beats and narrator beats are all recorded in their own voices throughout chapters one to seven, apart from the dynamic salary line, and the interview questions are recorded. Unrecorded lines use distinct per-character synthesis voices until their recordings are added, and nothing is ever described as recorded when it is synthesised.`,
    `The cast: ${CAST_IDS.map((id) => `${CHARACTER_VOICES[id].label}, ${CHARACTER_VOICES[id].description}`).join(' ')}`,
  ];
}
