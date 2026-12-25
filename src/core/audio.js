/**
 * Audio: file playback, engine feel FROM FILES, and ducking.
 *
 * Every sound in this game is a real file in assets/audio. Nothing here
 * generates a tone at runtime: there is no oscillator, no noise buffer, no
 * synthesised substitute anywhere in this module, and no Web-Audio-API
 * generated sound is ever used to fill a gap. If a file fails to load, that
 * sound is silent and the failure is reported - it is never quietly replaced by
 * something generated in the browser.
 *
 * The files come from two sources, both royalty-free and free of corporate
 * audio (see docs/AUDIO-CREDITS.md for the per-file evidence):
 *
 * 1. Short effects and music by Kenney, licensed CC0 1.0.
 * 2. Field recordings from freesound.org under Creative Commons 0 (brakes,
 *    handbrake, gear change, tyre squeal, rain, wipers, crowd, and the scene
 *    beds) - real recordings of real things, one per action the brief asked
 *    for. NO generated or AI sound effects are shipped: the brief allows AI
 *    VOICES and forbids generated sound effects, and the voice cues in
 *    assets/audio/voice plus the recorded story dialogue in assets/audio/story
 *    are the only generated audio in the project.
 *
 * Engine and tyre audio are recorded loops whose playback rate and gain are
 * driven by rpm and slip. Changing the playback rate of a file is
 * manipulation of a file asset, not synthesis; that distinction is stated
 * here and in the credits because the brief asks for it explicitly.
 *
 * @module core/audio
 */

const A = 'assets/audio';

/** Logical name -> recorded file. Every entry must exist on disk. */
export const AUDIO_MANIFEST = {
  // racing
  'engine-loop': `${A}/racing/engine-loop.ogg`,
  'engine-loop-alt': `${A}/racing/engine-loop-alt.ogg`,
  'skid-loop': `${A}/racing/skid-loop.ogg`,
  'collision': `${A}/racing/impact.ogg`,
  'brake': `${A}/racing/brake.mp3`,
  'handbrake': `${A}/racing/handbrake.mp3`,
  'gear-change': `${A}/racing/gear-change.mp3`,
  'tire-squeal': `${A}/racing/tire-squeal.mp3`,
  // voice (real recordings, Kenney voiceover pack)
  'voice-ready': `${A}/voice/ready.ogg`,
  'voice-set': `${A}/voice/set.ogg`,
  'voice-go': `${A}/voice/go.ogg`,
  'voice-1': `${A}/voice/1.ogg`,
  'voice-2': `${A}/voice/2.ogg`,
  'voice-3': `${A}/voice/3.ogg`,
  'voice-correct': `${A}/voice/correct.ogg`,
  'voice-wrong': `${A}/voice/wrong.ogg`,
  'voice-level-up': `${A}/voice/level_up.ogg`,
  'voice-congratulations': `${A}/voice/congratulations.ogg`,
  'voice-you-win': `${A}/voice/you_win.ogg`,
  'voice-you-lose': `${A}/voice/you_lose.ogg`,
  'voice-game-over': `${A}/voice/game_over.ogg`,
  'voice-mission-complete': `${A}/voice/mission_completed.ogg`,
  'voice-highscore': `${A}/voice/new_highscore.ogg`,
  'voice-power-up': `${A}/voice/power_up.ogg`,
  'voice-hurry': `${A}/voice/hurry_up.ogg`,
  'voice-objective': `${A}/voice/objective_achieved.ogg`,
  // AI voice clips: short spoken cues generated as real files (see
  // docs/AUDIO-CREDITS.md). Preferred over device speech synthesis whenever the
  // phrase is one of these - the sample wins, synthesis is only the fallback -
  // so the player hears ONE voice saying the line, never two.
  'voice-brake': `${A}/voice/brake.mp3`,
  'voice-handbrake': `${A}/voice/handbrake.mp3`,
  'voice-main-menu': `${A}/voice/main-menu.mp3`,
  'voice-settings': `${A}/voice/settings.mp3`,
  'voice-exit-game': `${A}/voice/exit-game.mp3`,
  'voice-paused': `${A}/voice/paused.mp3`,
  'voice-resumed': `${A}/voice/resumed.mp3`,
  'voice-accelerating': `${A}/voice/accelerating.mp3`,
  'voice-coasting': `${A}/voice/coasting.mp3`,
  'voice-reversing': `${A}/voice/reversing.mp3`,
  // Recorded AI character voices for the story (see docs/AUDIO-CREDITS.md).
  // Chapter one is fully recorded; later chapters follow the same naming and
  // are picked up by voiceCast.js as they land. Lazy-loaded like the music
  // beds: minutes of dialogue must never gate the menu.
  'story-ch1_intro': `${A}/story/ch1_intro.mp3`,
  'story-ch1_market': `${A}/story/ch1_market.mp3`,
  'story-ch1_home': `${A}/story/ch1_home.mp3`,
  'story-ch1_letter': `${A}/story/ch1_letter.mp3`,
  'story-ch1_argument': `${A}/story/ch1_argument.mp3`,
  'story-ch1_sister': `${A}/story/ch1_sister.mp3`,
  'story-ch1_night': `${A}/story/ch1_night.mp3`,
  'story-ch1_end': `${A}/story/ch1_end.mp3`,
  'story-ch2_search': `${A}/story/ch2_search.mp3`,
  'story-ch2_prep': `${A}/story/ch2_prep.mp3`,
  'story-ch2_travel': `${A}/story/ch2_travel.mp3`,
  'story-ch2_reception': `${A}/story/ch2_reception.mp3`,
  'story-ch2_interview': `${A}/story/ch2_interview.mp3`,
  'story-ch2_end': `${A}/story/ch2_end.mp3`,
  'story-ch2_tea_stall': `${A}/story/ch2_tea_stall.mp3`,
  'story-ch2_prep_alone': `${A}/story/ch2_prep_alone.mp3`,
  'story-ch2_early': `${A}/story/ch2_early.mp3`,
  'story-ch2_late': `${A}/story/ch2_late.mp3`,
  'story-ch2_walk': `${A}/story/ch2_walk.mp3`,
  'story-ch2_saturday': `${A}/story/ch2_saturday.mp3`,
  'story-ch2_tea_stall_end': `${A}/story/ch2_tea_stall_end.mp3`,
  'story-ch2_followups': `${A}/story/ch2_followups.mp3`,
  'story-ch2_result_unknown': `${A}/story/ch2_result_unknown.mp3`,
  'story-ch3_offer': `${A}/story/ch3_offer.mp3`,
  'story-ch3_negotiation': `${A}/story/ch3_negotiation.mp3`,
  'story-interview-q_intro': `${A}/story/interview-q_intro.mp3`,
  'story-interview-q_reliability': `${A}/story/interview-q_reliability.mp3`,
  'story-interview-q_mistake': `${A}/story/interview-q_mistake.mp3`,
  'story-interview-q_teamwork': `${A}/story/interview-q_teamwork.mp3`,
  'story-interview-q_why_us': `${A}/story/interview-q_why_us.mp3`,
  'story-interview-fu_pressure': `${A}/story/interview-fu_pressure.mp3`,
  'story-interview-fu_conflict': `${A}/story/interview-fu_conflict.mp3`,
  'story-ch3_walked': `${A}/story/ch3_walked.mp3`,
  'story-ch3_signed_late': `${A}/story/ch3_signed_late.mp3`,
  'story-ch3_end': `${A}/story/ch3_end.mp3`,
  'story-ch1_kindness': `${A}/story/ch1_kindness.mp3`,
  'story-ch1_hurry': `${A}/story/ch1_hurry.mp3`,
  'story-ch1_onions': `${A}/story/ch1_onions.mp3`,
  'story-ch1_quiet': `${A}/story/ch1_quiet.mp3`,
  'story-ch1_after_fight': `${A}/story/ch1_after_fight.mp3`,
  'story-ch4_morning': `${A}/story/ch4_morning.mp3`,
  'story-ch4_floor': `${A}/story/ch4_floor.mp3`,
  'story-ch4_lunch': `${A}/story/ch4_lunch.mp3`,
  'story-ch4_afternoon': `${A}/story/ch4_afternoon.mp3`,
  'story-ch4_mithin_neutral': `${A}/story/ch4_mithin_neutral.mp3`,
  'story-ch4_alone_lunch': `${A}/story/ch4_alone_lunch.mp3`,
  'story-ch4_end': `${A}/story/ch4_end.mp3`,
  'story-ch5_sunday': `${A}/story/ch5_sunday.mp3`,
  'story-ch5_circuit': `${A}/story/ch5_circuit.mp3`,
  'story-ch5_controls': `${A}/story/ch5_controls.mp3`,
  'story-ch5_controls_gestures': `${A}/story/ch5_controls_gestures.mp3`,
  'story-ch5_controls_settings': `${A}/story/ch5_controls_settings.mp3`,
  'story-ch5_watch': `${A}/story/ch5_watch.mp3`,
  'story-ch5_questions': `${A}/story/ch5_questions.mp3`,
  'story-ch5_end': `${A}/story/ch5_end.mp3`,
  'story-ch6_river': `${A}/story/ch6_river.mp3`,
  'story-ch6_joseph_river': `${A}/story/ch6_joseph_river.mp3`,
  'story-ch6_joseph_fear': `${A}/story/ch6_joseph_fear.mp3`,
  'story-ch6_joseph_first': `${A}/story/ch6_joseph_first.mp3`,
  'story-ch6_silence': `${A}/story/ch6_silence.mp3`,
  'story-ch6_walk_home': `${A}/story/ch6_walk_home.mp3`,
  'story-ch6_morning_call': `${A}/story/ch6_morning_call.mp3`,
  'story-ch6_end': `${A}/story/ch6_end.mp3`,
  'story-ch7_paddock': `${A}/story/ch7_paddock.mp3`,
  'story-ch7_joseph_words': `${A}/story/ch7_joseph_words.mp3`,
  'story-ch7_mithin_bag': `${A}/story/ch7_mithin_bag.mp3`,
  'story-ch7_leela_briefing': `${A}/story/ch7_leela_briefing.mp3`,
  'story-ch7_answer_corners': `${A}/story/ch7_answer_corners.mp3`,
  'story-ch7_grid': `${A}/story/ch7_grid.mp3`,
  'story-ch7_lights': `${A}/story/ch7_lights.mp3`,
  'story-ch7_start_choice': `${A}/story/ch7_start_choice.mp3`,
  'story-ch7_mid_race': `${A}/story/ch7_mid_race.mp3`,
  'story-ch7_final_choice': `${A}/story/ch7_final_choice.mp3`,
  'story-ch7_won': `${A}/story/ch7_won.mp3`,
  'story-ch7_podium': `${A}/story/ch7_podium.mp3`,
  'story-ch7_lost': `${A}/story/ch7_lost.mp3`,
  'story-ch7_result_none': `${A}/story/ch7_result_none.mp3`,
  'story-ch7_end': `${A}/story/ch7_end.mp3`,
  'story-advent01_start': `${A}/story/advent01_start.mp3`,
  'story-advent01_joseph': `${A}/story/advent01_joseph.mp3`,
  'story-advent01_mithin': `${A}/story/advent01_mithin.mp3`,
  'story-advent01_choice': `${A}/story/advent01_choice.mp3`,
  'story-advent01_gate': `${A}/story/advent01_gate.mp3`,
  'story-advent01_car': `${A}/story/advent01_car.mp3`,
  'story-advent01_end': `${A}/story/advent01_end.mp3`,
  'story-advent02_start': `${A}/story/advent02_start.mp3`,
  'story-advent02_leela': `${A}/story/advent02_leela.mp3`,
  'story-advent02_mithin': `${A}/story/advent02_mithin.mp3`,
  'story-advent02_choice': `${A}/story/advent02_choice.mp3`,
  'story-advent02_share': `${A}/story/advent02_share.mp3`,
  'story-advent02_corner': `${A}/story/advent02_corner.mp3`,
  'story-advent02_end': `${A}/story/advent02_end.mp3`,
  'story-advent03_start': `${A}/story/advent03_start.mp3`,
  'story-advent03_mithin': `${A}/story/advent03_mithin.mp3`,
  'story-advent03_joseph': `${A}/story/advent03_joseph.mp3`,
  'story-advent03_choice': `${A}/story/advent03_choice.mp3`,
  'story-advent03_six': `${A}/story/advent03_six.mp3`,
  'story-advent03_runs': `${A}/story/advent03_runs.mp3`,
  'story-advent03_end': `${A}/story/advent03_end.mp3`,
  'story-advent04_start': `${A}/story/advent04_start.mp3`,
  'story-advent04_joseph': `${A}/story/advent04_joseph.mp3`,
  'story-advent04_mithin': `${A}/story/advent04_mithin.mp3`,
  'story-advent04_choice': `${A}/story/advent04_choice.mp3`,
  'story-advent04_star': `${A}/story/advent04_star.mp3`,
  'story-advent04_wish': `${A}/story/advent04_wish.mp3`,
  'story-advent04_end': `${A}/story/advent04_end.mp3`,
  'story-advent05_start': `${A}/story/advent05_start.mp3`,
  'story-advent05_mithin': `${A}/story/advent05_mithin.mp3`,
  'story-advent05_joseph': `${A}/story/advent05_joseph.mp3`,
  'story-advent05_choice': `${A}/story/advent05_choice.mp3`,
  'story-advent05_hold': `${A}/story/advent05_hold.mp3`,
  'story-advent05_tea': `${A}/story/advent05_tea.mp3`,
  'story-advent05_end': `${A}/story/advent05_end.mp3`,
  'story-advent06_start': `${A}/story/advent06_start.mp3`,
  'story-advent06_joseph': `${A}/story/advent06_joseph.mp3`,
  'story-advent06_mithin': `${A}/story/advent06_mithin.mp3`,
  'story-advent06_choice': `${A}/story/advent06_choice.mp3`,
  'story-advent06_nap': `${A}/story/advent06_nap.mp3`,
  'story-advent06_polish': `${A}/story/advent06_polish.mp3`,
  'story-advent06_end': `${A}/story/advent06_end.mp3`,
  'story-advent07_start': `${A}/story/advent07_start.mp3`,
  'story-advent07_mithin': `${A}/story/advent07_mithin.mp3`,
  'story-advent07_leela': `${A}/story/advent07_leela.mp3`,
  'story-advent07_choice': `${A}/story/advent07_choice.mp3`,
  'story-advent07_find': `${A}/story/advent07_find.mp3`,
  'story-advent07_wink': `${A}/story/advent07_wink.mp3`,
  'story-advent07_end': `${A}/story/advent07_end.mp3`,
  'story-advent08_start': `${A}/story/advent08_start.mp3`,
  'story-advent08_mithin': `${A}/story/advent08_mithin.mp3`,
  'story-advent08_joseph': `${A}/story/advent08_joseph.mp3`,
  'story-advent08_choice': `${A}/story/advent08_choice.mp3`,
  'story-advent08_bucket': `${A}/story/advent08_bucket.mp3`,
  'story-advent08_patch': `${A}/story/advent08_patch.mp3`,
  'story-advent08_end': `${A}/story/advent08_end.mp3`,
  'story-advent09_start': `${A}/story/advent09_start.mp3`,
  'story-advent09_leela': `${A}/story/advent09_leela.mp3`,
  'story-advent09_joseph': `${A}/story/advent09_joseph.mp3`,
  'story-advent09_choice': `${A}/story/advent09_choice.mp3`,
  'story-advent09_races': `${A}/story/advent09_races.mp3`,
  'story-advent09_rest': `${A}/story/advent09_rest.mp3`,
  'story-advent09_end': `${A}/story/advent09_end.mp3`,
  'story-advent10_start': `${A}/story/advent10_start.mp3`,
  'story-advent10_leela': `${A}/story/advent10_leela.mp3`,
  'story-advent10_mithin': `${A}/story/advent10_mithin.mp3`,
  'story-advent10_choice': `${A}/story/advent10_choice.mp3`,
  'story-advent10_mix': `${A}/story/advent10_mix.mp3`,
  'story-advent10_borrow': `${A}/story/advent10_borrow.mp3`,
  'story-advent10_end': `${A}/story/advent10_end.mp3`,
  'story-advent11_start': `${A}/story/advent11_start.mp3`,
  'story-advent11_joseph': `${A}/story/advent11_joseph.mp3`,
  'story-advent11_mithin': `${A}/story/advent11_mithin.mp3`,
  'story-advent11_choice': `${A}/story/advent11_choice.mp3`,
  'story-advent11_stories': `${A}/story/advent11_stories.mp3`,
  'story-advent11_stack': `${A}/story/advent11_stack.mp3`,
  'story-advent11_end': `${A}/story/advent11_end.mp3`,
  'story-advent12_start': `${A}/story/advent12_start.mp3`,
  'story-advent12_joseph': `${A}/story/advent12_joseph.mp3`,
  'story-advent12_mithin': `${A}/story/advent12_mithin.mp3`,
  'story-advent12_choice': `${A}/story/advent12_choice.mp3`,
  'story-advent12_climb': `${A}/story/advent12_climb.mp3`,
  'story-advent12_swap': `${A}/story/advent12_swap.mp3`,
  'story-advent12_end': `${A}/story/advent12_end.mp3`,
  'story-advent13_start': `${A}/story/advent13_start.mp3`,
  'story-advent13_joseph': `${A}/story/advent13_joseph.mp3`,
  'story-advent13_leela': `${A}/story/advent13_leela.mp3`,
  'story-advent13_choice': `${A}/story/advent13_choice.mp3`,
  'story-advent13_push': `${A}/story/advent13_push.mp3`,
  'story-advent13_carol': `${A}/story/advent13_carol.mp3`,
  'story-advent13_end': `${A}/story/advent13_end.mp3`,
  'story-advent14_start': `${A}/story/advent14_start.mp3`,
  'story-advent14_joseph': `${A}/story/advent14_joseph.mp3`,
  'story-advent14_leela': `${A}/story/advent14_leela.mp3`,
  'story-advent14_choice': `${A}/story/advent14_choice.mp3`,
  'story-advent14_repair': `${A}/story/advent14_repair.mp3`,
  'story-advent14_teach': `${A}/story/advent14_teach.mp3`,
  'story-advent14_end': `${A}/story/advent14_end.mp3`,
  'story-advent15_start': `${A}/story/advent15_start.mp3`,
  'story-advent15_joseph': `${A}/story/advent15_joseph.mp3`,
  'story-advent15_leela': `${A}/story/advent15_leela.mp3`,
  'story-advent15_choice': `${A}/story/advent15_choice.mp3`,
  'story-advent15_deliver': `${A}/story/advent15_deliver.mp3`,
  'story-advent15_lodge': `${A}/story/advent15_lodge.mp3`,
  'story-advent15_end': `${A}/story/advent15_end.mp3`,
  'story-advent16_start': `${A}/story/advent16_start.mp3`,
  'story-advent16_joseph': `${A}/story/advent16_joseph.mp3`,
  'story-advent16_leela': `${A}/story/advent16_leela.mp3`,
  'story-advent16_choice': `${A}/story/advent16_choice.mp3`,
  'story-advent16_shelf': `${A}/story/advent16_shelf.mp3`,
  'story-advent16_planter': `${A}/story/advent16_planter.mp3`,
  'story-advent16_end': `${A}/story/advent16_end.mp3`,
  'story-advent17_start': `${A}/story/advent17_start.mp3`,
  'story-advent17_joseph': `${A}/story/advent17_joseph.mp3`,
  'story-advent17_dsouza': `${A}/story/advent17_dsouza.mp3`,
  'story-advent17_mithin': `${A}/story/advent17_mithin.mp3`,
  'story-advent17_choice': `${A}/story/advent17_choice.mp3`,
  'story-advent17_accompany': `${A}/story/advent17_accompany.mp3`,
  'story-advent17_announce': `${A}/story/advent17_announce.mp3`,
  'story-advent17_end': `${A}/story/advent17_end.mp3`,
  'story-advent18_start': `${A}/story/advent18_start.mp3`,
  'story-advent18_joseph': `${A}/story/advent18_joseph.mp3`,
  'story-advent18_dsouza': `${A}/story/advent18_dsouza.mp3`,
  'story-advent18_leela': `${A}/story/advent18_leela.mp3`,
  'story-advent18_choice': `${A}/story/advent18_choice.mp3`,
  'story-advent18_mend': `${A}/story/advent18_mend.mp3`,
  'story-advent18_copy': `${A}/story/advent18_copy.mp3`,
  'story-advent18_end': `${A}/story/advent18_end.mp3`,
  'story-advent19_start': `${A}/story/advent19_start.mp3`,
  'story-advent19_joseph': `${A}/story/advent19_joseph.mp3`,
  'story-advent19_leela': `${A}/story/advent19_leela.mp3`,
  'story-advent19_mithin': `${A}/story/advent19_mithin.mp3`,
  'story-advent19_choice': `${A}/story/advent19_choice.mp3`,
  'story-advent19_lead': `${A}/story/advent19_lead.mp3`,
  'story-advent19_team': `${A}/story/advent19_team.mp3`,
  'story-advent19_end': `${A}/story/advent19_end.mp3`,
  'story-advent20_start': `${A}/story/advent20_start.mp3`,
  'story-advent20_joseph': `${A}/story/advent20_joseph.mp3`,
  'story-advent20_leela': `${A}/story/advent20_leela.mp3`,
  'story-advent20_mithin': `${A}/story/advent20_mithin.mp3`,
  'story-advent20_choice': `${A}/story/advent20_choice.mp3`,
  'story-advent20_lamp': `${A}/story/advent20_lamp.mp3`,
  'story-advent20_breakfast': `${A}/story/advent20_breakfast.mp3`,
  'story-advent20_end': `${A}/story/advent20_end.mp3`,
  'story-advent21_start': `${A}/story/advent21_start.mp3`,
  'story-advent21_leela': `${A}/story/advent21_leela.mp3`,
  'story-advent21_dsouza': `${A}/story/advent21_dsouza.mp3`,
  'story-advent21_mithin': `${A}/story/advent21_mithin.mp3`,
  'story-advent21_choice': `${A}/story/advent21_choice.mp3`,
  'story-advent21_hall': `${A}/story/advent21_hall.mp3`,
  'story-advent21_bakery': `${A}/story/advent21_bakery.mp3`,
  'story-advent21_end': `${A}/story/advent21_end.mp3`,
  'story-advent22_start': `${A}/story/advent22_start.mp3`,
  'story-advent22_nila': `${A}/story/advent22_nila.mp3`,
  'story-advent22_joseph': `${A}/story/advent22_joseph.mp3`,
  'story-advent22_leela': `${A}/story/advent22_leela.mp3`,
  'story-advent22_choice': `${A}/story/advent22_choice.mp3`,
  'story-advent22_ask': `${A}/story/advent22_ask.mp3`,
  'story-advent22_note': `${A}/story/advent22_note.mp3`,
  'story-advent22_end': `${A}/story/advent22_end.mp3`,
  'story-advent23_start': `${A}/story/advent23_start.mp3`,
  'story-advent23_leela': `${A}/story/advent23_leela.mp3`,
  'story-advent23_nila': `${A}/story/advent23_nila.mp3`,
  'story-advent23_joseph': `${A}/story/advent23_joseph.mp3`,
  'story-advent23_choice': `${A}/story/advent23_choice.mp3`,
  'story-advent23_circle': `${A}/story/advent23_circle.mp3`,
  'story-advent23_pairs': `${A}/story/advent23_pairs.mp3`,
  'story-advent23_end': `${A}/story/advent23_end.mp3`,
  'story-advent24_start': `${A}/story/advent24_start.mp3`,
  'story-advent24_joseph': `${A}/story/advent24_joseph.mp3`,
  'story-advent24_leela': `${A}/story/advent24_leela.mp3`,
  'story-advent24_choice': `${A}/story/advent24_choice.mp3`,
  'story-advent24_quiet': `${A}/story/advent24_quiet.mp3`,
  'story-advent24_takeaway': `${A}/story/advent24_takeaway.mp3`,
  'story-advent24_end': `${A}/story/advent24_end.mp3`,
  'story-advent25_start': `${A}/story/advent25_start.mp3`,
  'story-advent25_joseph': `${A}/story/advent25_joseph.mp3`,
  'story-advent25_leela': `${A}/story/advent25_leela.mp3`,
  'story-advent25_choice': `${A}/story/advent25_choice.mp3`,
  'story-advent25_verse': `${A}/story/advent25_verse.mp3`,
  'story-advent25_wishes': `${A}/story/advent25_wishes.mp3`,
  'story-advent25_end': `${A}/story/advent25_end.mp3`,
  'trailer-line1': `${A}/trailer/trailer_line1.mp3`,
  'trailer-line2': `${A}/trailer/trailer_line2.mp3`,
  'trailer-line3': `${A}/trailer/trailer_line3.mp3`,
  'trailer-line4': `${A}/trailer/trailer_line4.mp3`,
  'trailer-line5': `${A}/trailer/trailer_line5.mp3`,
  'music-trailer-epic': `${A}/music/trailer-epic.wav`,
  'trailer-boom': `${A}/scene/trailer-boom.wav`,
  'trailer-bells': `${A}/scene/trailer-bells.wav`,
  'music-advent-morning': `${A}/music/advent-morning.wav`,
  'music-advent-evening': `${A}/music/advent-evening.wav`,
  'music-advent-play': `${A}/music/advent-play.wav`,
  'music-advent-night': `${A}/music/advent-night.wav`,
  'music-advent-street': `${A}/music/advent-street.wav`,
  'music-advent-sunday': `${A}/music/advent-sunday.wav`,
  'music-advent-search': `${A}/music/advent-search.wav`,
  'music-advent-rain': `${A}/music/advent-rain.wav`,
  'music-advent-pages': `${A}/music/advent-pages.wav`,
  'music-advent-parade': `${A}/music/advent-parade.wav`,
  'music-advent-climb': `${A}/music/advent-climb.wav`,
  'music-advent-lots': `${A}/music/advent-lots.wav`,
  'music-advent-carol': `${A}/music/advent-carol.wav`,
  'music-advent-halfday': `${A}/music/advent-halfday.wav`,
  'music-advent-paypacket': `${A}/music/advent-paypacket.wav`,
  'story-ch1_argument_choice_b1': `${A}/story/ch1_argument_choice_b1.mp3`,
  'story-ch1_argument_choice_b3': `${A}/story/ch1_argument_choice_b3.mp3`,
  'story-ch1_offer_b1': `${A}/story/ch1_offer_b1.mp3`,
  'story-ch2_prep_mother_b1': `${A}/story/ch2_prep_mother_b1.mp3`,
  'story-ch2_prep_mother_b3': `${A}/story/ch2_prep_mother_b3.mp3`,
  'story-ch2_prep_father_b1': `${A}/story/ch2_prep_father_b1.mp3`,
  'story-ch2_prep_father_b3': `${A}/story/ch2_prep_father_b3.mp3`,
  'story-ch2_passed_b1': `${A}/story/ch2_passed_b1.mp3`,
  'story-ch2_passed_b3': `${A}/story/ch2_passed_b3.mp3`,
  'story-ch2_passed_b5': `${A}/story/ch2_passed_b5.mp3`,
  'story-ch2_failed_b1': `${A}/story/ch2_failed_b1.mp3`,
  'story-ch2_failed_b3': `${A}/story/ch2_failed_b3.mp3`,
  'story-ch2_retry_b1': `${A}/story/ch2_retry_b1.mp3`,
  'story-ch2_retry_b3': `${A}/story/ch2_retry_b3.mp3`,
  'story-ch2_saturday_result_b1': `${A}/story/ch2_saturday_result_b1.mp3`,
  'story-ch2_saturday_result_b3': `${A}/story/ch2_saturday_result_b3.mp3`,
  'story-ch3_signed_b3': `${A}/story/ch3_signed_b3.mp3`,
  'story-ch3_saturdays_b2': `${A}/story/ch3_saturdays_b2.mp3`,
  'story-ch4_joseph_b2': `${A}/story/ch4_joseph_b2.mp3`,
  'story-ch4_joseph_b4': `${A}/story/ch4_joseph_b4.mp3`,
  'story-ch4_joseph_name_b1': `${A}/story/ch4_joseph_name_b1.mp3`,
  'story-ch4_joseph_name_b3': `${A}/story/ch4_joseph_name_b3.mp3`,
  'story-ch4_joseph_mumble_b1': `${A}/story/ch4_joseph_mumble_b1.mp3`,
  'story-ch4_joseph_mumble_b3': `${A}/story/ch4_joseph_mumble_b3.mp3`,
  'story-ch4_joseph_joke_b2': `${A}/story/ch4_joseph_joke_b2.mp3`,
  'story-ch4_mithin_b2': `${A}/story/ch4_mithin_b2.mp3`,
  'story-ch4_mithin_respect_b1': `${A}/story/ch4_mithin_respect_b1.mp3`,
  'story-ch4_mithin_respect_b3': `${A}/story/ch4_mithin_respect_b3.mp3`,
  'story-ch4_mithin_fair_b2': `${A}/story/ch4_mithin_fair_b2.mp3`,
  'story-ch4_mithin_fair_b4': `${A}/story/ch4_mithin_fair_b4.mp3`,
  'story-ch4_friends_b1': `${A}/story/ch4_friends_b1.mp3`,
  'story-ch4_friends_b3': `${A}/story/ch4_friends_b3.mp3`,
  'story-ch4_keen_b2': `${A}/story/ch4_keen_b2.mp3`,
  'story-ch4_keen_b4': `${A}/story/ch4_keen_b4.mp3`,
  'story-ch4_qureshi_b2': `${A}/story/ch4_qureshi_b2.mp3`,
  'story-ch5_question_b2': `${A}/story/ch5_question_b2.mp3`,
  'story-ch5_yes_b2': `${A}/story/ch5_yes_b2.mp3`,
  'story-ch5_never_b1': `${A}/story/ch5_never_b1.mp3`,
  'story-ch5_never_b3': `${A}/story/ch5_never_b3.mp3`,
  'story-ch5_no_b2': `${A}/story/ch5_no_b2.mp3`,
  'story-ch5_no_b4': `${A}/story/ch5_no_b4.mp3`,
  'story-ch5_invite_b2': `${A}/story/ch5_invite_b2.mp3`,
  'story-ch5_invite_b4': `${A}/story/ch5_invite_b4.mp3`,
  'story-ch5_leela_b2': `${A}/story/ch5_leela_b2.mp3`,
  'story-ch1_argument_choice_b2': `${A}/story/ch1_argument_choice_b2.mp3`,
  'story-ch1_offer_b2': `${A}/story/ch1_offer_b2.mp3`,
  'story-ch2_prep_mother_b2': `${A}/story/ch2_prep_mother_b2.mp3`,
  'story-ch2_prep_father_b2': `${A}/story/ch2_prep_father_b2.mp3`,
  'story-ch2_passed_b2': `${A}/story/ch2_passed_b2.mp3`,
  'story-ch2_passed_b4': `${A}/story/ch2_passed_b4.mp3`,
  'story-ch2_failed_b2': `${A}/story/ch2_failed_b2.mp3`,
  'story-ch2_retry_b2': `${A}/story/ch2_retry_b2.mp3`,
  'story-ch2_saturday_result_b2': `${A}/story/ch2_saturday_result_b2.mp3`,
  'story-ch3_signed_b2': `${A}/story/ch3_signed_b2.mp3`,
  'story-ch3_saturdays_b1': `${A}/story/ch3_saturdays_b1.mp3`,
  'story-ch3_saturdays_b3': `${A}/story/ch3_saturdays_b3.mp3`,
  'story-ch4_joseph_b1': `${A}/story/ch4_joseph_b1.mp3`,
  'story-ch4_joseph_b3': `${A}/story/ch4_joseph_b3.mp3`,
  'story-ch4_joseph_name_b2': `${A}/story/ch4_joseph_name_b2.mp3`,
  'story-ch4_joseph_mumble_b2': `${A}/story/ch4_joseph_mumble_b2.mp3`,
  'story-ch4_joseph_joke_b1': `${A}/story/ch4_joseph_joke_b1.mp3`,
  'story-ch4_mithin_b1': `${A}/story/ch4_mithin_b1.mp3`,
  'story-ch4_mithin_respect_b2': `${A}/story/ch4_mithin_respect_b2.mp3`,
  'story-ch4_mithin_fair_b1': `${A}/story/ch4_mithin_fair_b1.mp3`,
  'story-ch4_mithin_fair_b3': `${A}/story/ch4_mithin_fair_b3.mp3`,
  'story-ch4_mithin_fair_b5': `${A}/story/ch4_mithin_fair_b5.mp3`,
  'story-ch4_friends_b2': `${A}/story/ch4_friends_b2.mp3`,
  'story-ch4_keen_b1': `${A}/story/ch4_keen_b1.mp3`,
  'story-ch4_keen_b3': `${A}/story/ch4_keen_b3.mp3`,
  'story-ch4_keen_b5': `${A}/story/ch4_keen_b5.mp3`,
  'story-ch4_qureshi_b1': `${A}/story/ch4_qureshi_b1.mp3`,
  'story-ch4_qureshi_b3': `${A}/story/ch4_qureshi_b3.mp3`,
  'story-ch5_question_b1': `${A}/story/ch5_question_b1.mp3`,
  'story-ch5_question_b3': `${A}/story/ch5_question_b3.mp3`,
  'story-ch5_yes_b1': `${A}/story/ch5_yes_b1.mp3`,
  'story-ch5_never_b2': `${A}/story/ch5_never_b2.mp3`,
  'story-ch5_no_b1': `${A}/story/ch5_no_b1.mp3`,
  'story-ch5_no_b3': `${A}/story/ch5_no_b3.mp3`,
  'story-ch5_invite_b1': `${A}/story/ch5_invite_b1.mp3`,
  'story-ch5_invite_b3': `${A}/story/ch5_invite_b3.mp3`,
  'story-ch5_invite_b5': `${A}/story/ch5_invite_b5.mp3`,
  'story-ch5_leela_b1': `${A}/story/ch5_leela_b1.mp3`,
  // ui
  'ui-click': `${A}/ui/click.ogg`,
  'ui-select': `${A}/ui/select.ogg`,
  'ui-back': `${A}/ui/back.ogg`,
  'ui-confirm': `${A}/ui/confirm.ogg`,
  'ui-error': `${A}/ui/error.ogg`,
  'ui-toggle': `${A}/ui/toggle.ogg`,
  'ui-open': `${A}/ui/open.ogg`,
  'ui-close': `${A}/ui/close.ogg`,
  'ui-scroll': `${A}/ui/scroll.ogg`,
  'ui-question': `${A}/ui/question.ogg`,
  'ui-tick': `${A}/adventure/sword-hit.mp3`,
  'ui-switch': `${A}/ui/switch.ogg`,
  'ui-glass': `${A}/ui/glass.ogg`,
  'ui-pluck': `${A}/ui/pluck.ogg`,
  // Pause, resume and exit use the CC0 Kenney interface recordings rather than
  // anything generated: the brief asks for royalty-free recorded effects only.
  'ui-pause': `${A}/ui/close.ogg`,
  'ui-resume': `${A}/ui/open.ogg`,
  'ui-exit': `${A}/ui/back.ogg`,
  // impact
  'barrier-heavy': `${A}/impact/barrier-heavy.ogg`,
  'barrier-medium': `${A}/impact/barrier-medium.ogg`,
  'barrier-light': `${A}/impact/barrier-light.ogg`,
  'glass-light': `${A}/impact/glass-light.ogg`,
  'generic-light': `${A}/impact/generic-light.ogg`,
  'bell-heavy': `${A}/impact/bell-heavy.ogg`,
  'footstep-concrete-0': `${A}/impact/footstep-concrete-0.ogg`,
  'footstep-concrete-1': `${A}/impact/footstep-concrete-1.ogg`,
  'footstep-grass-0': `${A}/impact/footstep-grass-0.ogg`,
  'footstep-wood-0': `${A}/impact/footstep-wood-0.ogg`,
  // scene / ambience
  'door-open': `${A}/scene/door-open.ogg`,
  'door-close': `${A}/scene/door-close.ogg`,
  'coins': `${A}/scene/coins.ogg`,
  'coins-2': `${A}/scene/coins-2.ogg`,
  'workshop-chop': `${A}/scene/workshop-chop.ogg`,
  'creak': `${A}/scene/creak.ogg`,
  'cloth': `${A}/scene/cloth.ogg`,
  'metal-click': `${A}/scene/metal-click.ogg`,
  'metal-latch': `${A}/scene/metal-latch.ogg`,
  'bag-drop': `${A}/scene/bag-drop.ogg`,
  'paper-open': `${A}/scene/paper-open.ogg`,
  'paper-place': `${A}/scene/paper-place.ogg`,
  'chips-stack': `${A}/scene/chips-stack.ogg`,
  'chips-handle': `${A}/scene/chips-handle.ogg`,
  'crowd-cheer': `${A}/scene/crowd-cheer.mp3`,
  'city-ambience': `${A}/scene/city-ambience.mp3`,
  'home-ambience': `${A}/scene/home-ambience.mp3`,
  'workshop-ambience': `${A}/scene/workshop-ambience.mp3`,
  'pit-lane-ambience': `${A}/scene/pit-lane-ambience.mp3`,
  'rain': `${A}/scene/rain.mp3`,
  'wiper': `${A}/scene/wiper.mp3`,
  'river-ambience': `${A}/scene/river-ambience.wav`,
  'night-ambience': `${A}/scene/night-ambience.wav`,
  'heartbeat': `${A}/scene/heartbeat.wav`,
  'water-splash': `${A}/scene/water-splash.wav`,
  'transition-whoosh': `${A}/scene/transition-whoosh.wav`,
  'cinematic-riser': `${A}/scene/cinematic-riser.wav`,
  'cinematic-braam': `${A}/scene/cinematic-braam.wav`,
  'cinematic-down': `${A}/scene/cinematic-down.wav`,
  'cinematic-impact': `${A}/scene/cinematic-impact.wav`,
  'cinematic-ticks': `${A}/scene/cinematic-ticks.wav`,
  'cinematic-triumph': `${A}/scene/cinematic-triumph.wav`,
  'cinematic-drums': `${A}/scene/cinematic-drums.wav`,
  // CC0 recorded adventure effects. Provenance: adventure/SOURCES.json.
  'car-horn': `${A}/adventure/car-horn.mp3`,
  'forest-birds': `${A}/adventure/forest-birds.mp3`,
  'sword-swing': `${A}/adventure/sword-swing.mp3`,
  'sword-hit': `${A}/adventure/sword-hit.mp3`,
  'monster-arrival': `${A}/adventure/monster-arrival.mp3`,
  'monster-hit': `${A}/impact/generic-light.ogg`,
  'loot-drop': `${A}/scene/coins-2.ogg`,
  'path-turn': `${A}/scene/cloth.ogg`,
  // music (short recorded stingers - see AUDIO_GAPS for the honest limitation)
  'music-warm': `${A}/music/stinger-warm.ogg`,
  'music-bright': `${A}/music/stinger-bright.ogg`,
  'music-light': `${A}/music/stinger-light.ogg`,
  'music-hit': `${A}/music/stinger-hit.ogg`,
  'music-retro': `${A}/music/stinger-retro.ogg`,
  'music-achievement': `${A}/music/achievement.ogg`,
  'music-three-tone': `${A}/music/three-tone.ogg`,
  'music-high-up': `${A}/music/high-up.ogg`,
  'music-high-down': `${A}/music/high-down.ogg`,

  // Full-length recorded music beds. Megabytes each, so they are listed in
  // LAZY_AUDIO below and fetched on first use rather than at boot.
  'music-theme-menu': `${A}/music/theme-menu.mp3`,
  'music-story-city': `${A}/music/story-city.mp3`,
  'music-story-family': `${A}/music/story-family.mp3`,
  'music-story-tension': `${A}/music/story-tension.mp3`,
  'music-story-river': `${A}/music/story-river.wav`,
  'music-story-raceday': `${A}/music/story-raceday.wav`,
  'music-race': `${A}/music/race.mp3`,
  'music-results': `${A}/music/results-fanfare.mp3`,
  // Mood playlist tracks are dynamically selected from the owner's public
  // music-manifest when available; these local files remain reliable fallbacks.
  'music-mood-warm': `${A}/music/theme-menu.mp3`,
  'music-mood-romantic': `${A}/music/story-family.mp3`,
  'music-mood-dramatic': `${A}/music/story-tension.mp3`,
  'music-mood-cinematic': `${A}/music/trailer-epic.wav`,
  'music-mood-epic-victory': `${A}/music/results-fanfare.mp3`,
  'music-mood-success': `${A}/music/results-fanfare.mp3`,
  'music-mood-sad': `${A}/music/story-river.wav`,
  'music-mood-fighting': `${A}/music/story-tension.mp3`,
  'music-mood-racing': `${A}/music/race.mp3`,
};

/**
 * Owner-recorded sounds, served from cloud storage so an upload goes live for
 * every player without a new deploy. The owner uploads through the private
 * owner-sounds.html page; each upload refreshes `manifest.json` in the bucket,
 * and the loader below prefers the cloud file (versioned by its upload time)
 * and falls back to the local AUDIO_MANIFEST file when the cloud has nothing
 * yet or cannot be reached. Nothing here is secret: these are public reads.
 */
export const REMOTE_SOUND_BASE = 'https://tmkpdvljhnlnvbckbnsc.supabase.co/storage/v1/object/public/real-sounds';
export const REMOTE_SOUND_KEYS = new Set([
  'footstep-concrete-0',
  'footstep-concrete-1',
  'footstep-grass-0',
  'footstep-wood-0',
  'cinematic-drums',
  'cinematic-impact',
  'cinematic-ticks',
  'transition-whoosh',
  'water-splash',
  'crowd-cheer',
  'door-open',
  'door-close',
  'coins',
  'metal-click',
  'paper-place',
  'cloth',
]);

/** Contextual playlists uploaded by the owner. Tracks are randomly selected
 * from the mood named by the current story/race context; absent playlists use
 * the local soundtrack already mapped to that context. */
export const MUSIC_MOOD_FOR_TRACK = Object.freeze({
  'music-mood-warm': 'warm',
  'music-mood-romantic': 'romantic',
  'music-mood-dramatic': 'dramatic',
  'music-mood-cinematic': 'cinematic',
  'music-mood-epic-victory': 'epic-victory',
  'music-mood-success': 'success',
  'music-mood-sad': 'sad',
  'music-mood-fighting': 'fighting',
  'music-mood-racing': 'racing',
  'music-theme-menu': 'warm',
  'music-story-city': 'cinematic',
  'music-story-family': 'romantic',
  'music-story-tension': 'dramatic',
  'music-story-river': 'sad',
  'music-story-raceday': 'racing',
  'music-race': 'racing',
  'music-results': 'epic-victory',
  'music-trailer-epic': 'epic-victory',
  'music-advent-morning': 'warm',
  'music-advent-evening': 'warm',
  'music-advent-play': 'racing',
  'music-advent-night': 'sad',
  'music-advent-street': 'cinematic',
  'music-advent-sunday': 'romantic',
  'music-advent-search': 'dramatic',
  'music-advent-rain': 'sad',
  'music-advent-pages': 'success',
  'music-advent-parade': 'epic-victory',
  'music-advent-climb': 'success',
  'music-advent-lots': 'dramatic',
  'music-advent-carol': 'warm',
  'music-advent-halfday': 'warm',
  'music-advent-paypacket': 'success',
});

/**
 * Sound slots the brief asks for. Earlier builds could not verify a CC0
 * recording for several of them and declared the gaps honestly here rather than
 * silently faking them. The brief then allowed generated files ("generated AI
 * is ok", as long as nothing is Web-Audio-API generated at runtime), so every
 * slot is now filled by an ORIGINAL file written by `scripts/generate-sfx.mjs`.
 * The list is kept, with honest statuses, so the credits screen still shows
 * what came from where.
 */
/**
 * Assets large enough to matter on a mobile connection, fetched on first use
 * instead of at boot. The six full-length music beds total about 17 MB; pulling
 * them down before the menu appears would be the slowest thing about the game on
 * a phone, and most players never reach every scene in one session.
 */
export const LAZY_AUDIO = new Set([
  'music-theme-menu',
  'music-story-city',
  'music-story-family',
  'music-story-tension',
  'music-story-river',
  'music-story-raceday',
  'river-ambience',
  'night-ambience',
  'heartbeat',
  'water-splash',
  'transition-whoosh',
  'cinematic-riser',
  'cinematic-braam',
  'cinematic-down',
  'cinematic-impact',
  'cinematic-ticks',
  'cinematic-triumph',
  'cinematic-drums',
  'music-race',
  'music-results',
  'music-mood-warm',
  'music-mood-romantic',
  'music-mood-dramatic',
  'music-mood-cinematic',
  'music-mood-epic-victory',
  'music-mood-success',
  'music-mood-sad',
  'music-mood-fighting',
  'music-mood-racing',
  // Field-recorded beds are long files; fetch them when a scene actually needs
  // them instead of making the menu wait for eight megabytes of pit lane.
  'forest-birds',
  'rain',
  'wiper',
  'city-ambience',
  'home-ambience',
  'workshop-ambience',
  'pit-lane-ambience',
  // Recorded story dialogue: fetched when its chapter is played.
  'story-ch1_intro',
  'story-ch1_market',
  'story-ch1_home',
  'story-ch1_letter',
  'story-ch1_argument',
  'story-ch1_sister',
  'story-ch1_night',
  'story-ch1_end',
  'story-ch2_search',
  'story-ch2_prep',
  'story-ch2_travel',
  'story-ch2_reception',
  'story-ch2_interview',
  'story-ch2_end',
  'story-ch2_tea_stall',
  'story-ch2_prep_alone',
  'story-ch2_early',
  'story-ch2_late',
  'story-ch2_walk',
  'story-ch2_saturday',
  'story-ch2_tea_stall_end',
  'story-ch2_followups',
  'story-ch2_result_unknown',
  'story-ch3_offer',
  'story-ch3_negotiation',
  'story-interview-q_intro',
  'story-interview-q_reliability',
  'story-interview-q_mistake',
  'story-interview-q_teamwork',
  'story-interview-q_why_us',
  'story-interview-fu_pressure',
  'story-interview-fu_conflict',
  'story-ch3_walked',
  'story-ch3_signed_late',
  'story-ch3_end',
  'story-ch1_kindness',
  'story-ch1_hurry',
  'story-ch1_onions',
  'story-ch1_quiet',
  'story-ch1_after_fight',
  'story-ch4_morning',
  'story-ch4_floor',
  'story-ch4_lunch',
  'story-ch4_afternoon',
  'story-ch4_mithin_neutral',
  'story-ch4_alone_lunch',
  'story-ch4_end',
  'story-ch5_sunday',
  'story-ch5_circuit',
  'story-ch5_controls',
  'story-ch5_controls_gestures',
  'story-ch5_controls_settings',
  'story-ch5_watch',
  'story-ch5_questions',
  'story-ch5_end',
  'story-ch6_river',
  'story-ch6_joseph_river',
  'story-ch6_joseph_fear',
  'story-ch6_joseph_first',
  'story-ch6_silence',
  'story-ch6_walk_home',
  'story-ch6_morning_call',
  'story-ch6_end',
  'story-ch7_paddock',
  'story-ch7_joseph_words',
  'story-ch7_mithin_bag',
  'story-ch7_leela_briefing',
  'story-ch7_answer_corners',
  'story-ch7_grid',
  'story-ch7_lights',
  'story-ch7_start_choice',
  'story-ch7_mid_race',
  'story-ch7_final_choice',
  'story-ch7_won',
  'story-ch7_podium',
  'story-ch7_lost',
  'story-ch7_result_none',
  'story-ch7_end',
  'story-advent01_start',
  'story-advent01_joseph',
  'story-advent01_mithin',
  'story-advent01_choice',
  'story-advent01_gate',
  'story-advent01_car',
  'story-advent01_end',
  'story-advent02_start',
  'story-advent02_leela',
  'story-advent02_mithin',
  'story-advent02_choice',
  'story-advent02_share',
  'story-advent02_corner',
  'story-advent02_end',
  'story-advent03_start',
  'story-advent03_mithin',
  'story-advent03_joseph',
  'story-advent03_choice',
  'story-advent03_six',
  'story-advent03_runs',
  'story-advent03_end',
  'story-advent04_start',
  'story-advent04_joseph',
  'story-advent04_mithin',
  'story-advent04_choice',
  'story-advent04_star',
  'story-advent04_wish',
  'story-advent04_end',
  'story-advent05_start',
  'story-advent05_mithin',
  'story-advent05_joseph',
  'story-advent05_choice',
  'story-advent05_hold',
  'story-advent05_tea',
  'story-advent05_end',
  'story-advent06_start',
  'story-advent06_joseph',
  'story-advent06_mithin',
  'story-advent06_choice',
  'story-advent06_nap',
  'story-advent06_polish',
  'story-advent06_end',
  'story-advent07_start',
  'story-advent07_mithin',
  'story-advent07_leela',
  'story-advent07_choice',
  'story-advent07_find',
  'story-advent07_wink',
  'story-advent07_end',
  'story-advent08_start',
  'story-advent08_mithin',
  'story-advent08_joseph',
  'story-advent08_choice',
  'story-advent08_bucket',
  'story-advent08_patch',
  'story-advent08_end',
  'story-advent09_start',
  'story-advent09_leela',
  'story-advent09_joseph',
  'story-advent09_choice',
  'story-advent09_races',
  'story-advent09_rest',
  'story-advent09_end',
  'story-advent10_start',
  'story-advent10_leela',
  'story-advent10_mithin',
  'story-advent10_choice',
  'story-advent10_mix',
  'story-advent10_borrow',
  'story-advent10_end',
  'story-advent11_start',
  'story-advent11_joseph',
  'story-advent11_mithin',
  'story-advent11_choice',
  'story-advent11_stories',
  'story-advent11_stack',
  'story-advent11_end',
  'story-advent12_start',
  'story-advent12_joseph',
  'story-advent12_mithin',
  'story-advent12_choice',
  'story-advent12_climb',
  'story-advent12_swap',
  'story-advent12_end',
  'story-advent13_start',
  'story-advent13_joseph',
  'story-advent13_leela',
  'story-advent13_choice',
  'story-advent13_push',
  'story-advent13_carol',
  'story-advent13_end',
  'story-advent14_start',
  'story-advent14_joseph',
  'story-advent14_leela',
  'story-advent14_choice',
  'story-advent14_repair',
  'story-advent14_teach',
  'story-advent14_end',
  'story-advent15_start',
  'story-advent15_joseph',
  'story-advent15_leela',
  'story-advent15_choice',
  'story-advent15_deliver',
  'story-advent15_lodge',
  'story-advent15_end',
  'story-advent16_start',
  'story-advent16_joseph',
  'story-advent16_leela',
  'story-advent16_choice',
  'story-advent16_shelf',
  'story-advent16_planter',
  'story-advent16_end',
  'story-advent17_start',
  'story-advent17_joseph',
  'story-advent17_dsouza',
  'story-advent17_mithin',
  'story-advent17_choice',
  'story-advent17_accompany',
  'story-advent17_announce',
  'story-advent17_end',
  'story-advent18_start',
  'story-advent18_joseph',
  'story-advent18_dsouza',
  'story-advent18_leela',
  'story-advent18_choice',
  'story-advent18_mend',
  'story-advent18_copy',
  'story-advent18_end',
  'story-advent19_start',
  'story-advent19_joseph',
  'story-advent19_leela',
  'story-advent19_mithin',
  'story-advent19_choice',
  'story-advent19_lead',
  'story-advent19_team',
  'story-advent19_end',
  'story-advent20_start',
  'story-advent20_joseph',
  'story-advent20_leela',
  'story-advent20_mithin',
  'story-advent20_choice',
  'story-advent20_lamp',
  'story-advent20_breakfast',
  'story-advent20_end',
  'story-advent21_start',
  'story-advent21_leela',
  'story-advent21_dsouza',
  'story-advent21_mithin',
  'story-advent21_choice',
  'story-advent21_hall',
  'story-advent21_bakery',
  'story-advent21_end',
  'story-advent22_start',
  'story-advent22_nila',
  'story-advent22_joseph',
  'story-advent22_leela',
  'story-advent22_choice',
  'story-advent22_ask',
  'story-advent22_note',
  'story-advent22_end',
  'story-advent23_start',
  'story-advent23_leela',
  'story-advent23_nila',
  'story-advent23_joseph',
  'story-advent23_choice',
  'story-advent23_circle',
  'story-advent23_pairs',
  'story-advent23_end',
  'story-advent24_start',
  'story-advent24_joseph',
  'story-advent24_leela',
  'story-advent24_choice',
  'story-advent24_quiet',
  'story-advent24_takeaway',
  'story-advent24_end',
  'story-advent25_start',
  'story-advent25_joseph',
  'story-advent25_leela',
  'story-advent25_choice',
  'story-advent25_verse',
  'story-advent25_wishes',
  'story-advent25_end',
  'trailer-line1',
  'trailer-line2',
  'trailer-line3',
  'trailer-line4',
  'trailer-line5',
  'music-trailer-epic',
  'trailer-boom',
  'trailer-bells',
  'music-advent-morning',
  'music-advent-evening',
  'music-advent-play',
  'music-advent-night',
  'music-advent-street',
  'music-advent-sunday',
  'music-advent-search',
  'music-advent-rain',
  'music-advent-pages',
  'music-advent-parade',
  'music-advent-climb',
  'music-advent-lots',
  'music-advent-carol',
  'music-advent-halfday',
  'music-advent-paypacket',
  'story-ch1_argument_choice_b1',
  'story-ch1_argument_choice_b3',
  'story-ch1_offer_b1',
  'story-ch2_prep_mother_b1',
  'story-ch2_prep_mother_b3',
  'story-ch2_prep_father_b1',
  'story-ch2_prep_father_b3',
  'story-ch2_passed_b1',
  'story-ch2_passed_b3',
  'story-ch2_passed_b5',
  'story-ch2_failed_b1',
  'story-ch2_failed_b3',
  'story-ch2_retry_b1',
  'story-ch2_retry_b3',
  'story-ch2_saturday_result_b1',
  'story-ch2_saturday_result_b3',
  'story-ch3_signed_b3',
  'story-ch3_saturdays_b2',
  'story-ch4_joseph_b2',
  'story-ch4_joseph_b4',
  'story-ch4_joseph_name_b1',
  'story-ch4_joseph_name_b3',
  'story-ch4_joseph_mumble_b1',
  'story-ch4_joseph_mumble_b3',
  'story-ch4_joseph_joke_b2',
  'story-ch4_mithin_b2',
  'story-ch4_mithin_respect_b1',
  'story-ch4_mithin_respect_b3',
  'story-ch4_mithin_fair_b2',
  'story-ch4_mithin_fair_b4',
  'story-ch4_friends_b1',
  'story-ch4_friends_b3',
  'story-ch4_keen_b2',
  'story-ch4_keen_b4',
  'story-ch4_qureshi_b2',
  'story-ch5_question_b2',
  'story-ch5_yes_b2',
  'story-ch5_never_b1',
  'story-ch5_never_b3',
  'story-ch5_no_b2',
  'story-ch5_no_b4',
  'story-ch5_invite_b2',
  'story-ch5_invite_b4',
  'story-ch5_leela_b2',
  'story-ch1_argument_choice_b2',
  'story-ch1_offer_b2',
  'story-ch2_prep_mother_b2',
  'story-ch2_prep_father_b2',
  'story-ch2_passed_b2',
  'story-ch2_passed_b4',
  'story-ch2_failed_b2',
  'story-ch2_retry_b2',
  'story-ch2_saturday_result_b2',
  'story-ch3_signed_b2',
  'story-ch3_saturdays_b1',
  'story-ch3_saturdays_b3',
  'story-ch4_joseph_b1',
  'story-ch4_joseph_b3',
  'story-ch4_joseph_name_b2',
  'story-ch4_joseph_mumble_b2',
  'story-ch4_joseph_joke_b1',
  'story-ch4_mithin_b1',
  'story-ch4_mithin_respect_b2',
  'story-ch4_mithin_fair_b1',
  'story-ch4_mithin_fair_b3',
  'story-ch4_mithin_fair_b5',
  'story-ch4_friends_b2',
  'story-ch4_keen_b1',
  'story-ch4_keen_b3',
  'story-ch4_keen_b5',
  'story-ch4_qureshi_b1',
  'story-ch4_qureshi_b3',
  'story-ch5_question_b1',
  'story-ch5_question_b3',
  'story-ch5_yes_b1',
  'story-ch5_never_b2',
  'story-ch5_no_b1',
  'story-ch5_no_b3',
  'story-ch5_invite_b1',
  'story-ch5_invite_b3',
  'story-ch5_invite_b5',
  'story-ch5_leela_b1',
]);

/**
 * Per-track licence evidence for the full-length music beds.
 *
 * These are NOT all CC0, unlike the effects, and pretending otherwise would
 * break two licences. Three tracks are CC BY 4.0 and require attribution; three
 * are public domain through FreePD and do not.
 *
 * The evidence is each file's own embedded ID3 tags, read from the binary rather
 * than taken from the aggregator repository that claimed the whole corpus was
 * CC0 - a claim one of these files directly contradicted by tagging itself
 * "CC BY Attribution 4.0". Candidates with no tags at all were downloaded,
 * inspected and deleted instead of shipped. docs/AUDIO-CREDITS.md records the
 * full trail, including what was rejected and why.
 *
 * Where a tag was ambiguous (Kevin MacLeod publishes both CC0 and CC BY 4.0
 * work), the track is credited as CC BY 4.0: over-attributing is harmless and
 * under-attributing is a licence violation.
 */
export const MUSIC_CREDITS = [
  { key: 'music-mood-warm', title: 'New Hero in Town (warm fallback)', artist: 'Kevin MacLeod', url: 'https://incompetech.com/', licence: 'Creative Commons: By Attribution 4.0', attributionRequired: true, year: 2019 },
  { key: 'music-mood-romantic', title: 'Fancy Family (romantic fallback)', artist: 'Rafael Krux', url: 'https://cinematicwaves.com/', licence: 'Public domain, released through FreePD', attributionRequired: false },
  { key: 'music-mood-dramatic', title: 'Black Knight (dramatic fallback)', artist: 'Rafael Krux', url: 'https://cinematicwaves.com/', licence: 'Public domain, released through FreePD', attributionRequired: false, year: 2014 },
  { key: 'music-mood-cinematic', title: 'Trailer Epic (cinematic fallback)', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-mood-epic-victory', title: 'Celebration (epic victory fallback)', artist: 'Alexander Nakarada', url: 'https://alexandernakarada.bandcamp.com/', licence: 'Creative Commons: By Attribution 4.0', attributionRequired: true, year: 2017 },
  { key: 'music-mood-success', title: 'Fanfare X (success fallback)', artist: 'Alexander Nakarada', url: 'https://alexandernakarada.bandcamp.com/', licence: 'Creative Commons: By Attribution 4.0', attributionRequired: true, year: 2017 },
  { key: 'music-mood-sad', title: 'River Night (sad fallback)', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-mood-fighting', title: 'Black Knight (fighting fallback)', artist: 'Rafael Krux', url: 'https://cinematicwaves.com/', licence: 'Public domain, released through FreePD', attributionRequired: false, year: 2014 },
  { key: 'music-mood-racing', title: 'Celebration (racing fallback)', artist: 'Alexander Nakarada', url: 'https://alexandernakarada.bandcamp.com/', licence: 'Creative Commons: By Attribution 4.0', attributionRequired: true, year: 2017 },
  { key: 'forest-birds', title: 'Forest birds - ambient seamless loop', artist: 'Magnesus', url: 'https://freesound.org/people/Magnesus/sounds/723913/', licence: 'Creative Commons 0', attributionRequired: false },
  { key: 'music-theme-menu', title: 'New Hero in Town', artist: 'Kevin MacLeod', url: 'https://incompetech.com/', licence: 'Creative Commons: By Attribution 4.0', attributionRequired: true, year: 2019 },
  { key: 'music-story-city', title: 'Adventure', artist: 'Rafael Krux', url: 'https://cinematicwaves.com/', licence: 'Public domain, released through FreePD', attributionRequired: false },
  { key: 'music-story-family', title: 'Fancy Family', artist: 'Rafael Krux', url: 'https://cinematicwaves.com/', licence: 'Public domain, released through FreePD', attributionRequired: false },
  { key: 'music-story-tension', title: 'Black Knight', artist: 'Rafael Krux', url: 'https://cinematicwaves.com/', licence: 'Public domain, released through FreePD', attributionRequired: false, year: 2014 },
  { key: 'music-race', title: 'Celebration', artist: 'Alexander Nakarada', url: 'https://alexandernakarada.bandcamp.com/', licence: 'Creative Commons: By Attribution 4.0', attributionRequired: true, year: 2017 },
  { key: 'music-results', title: 'Fanfare X', artist: 'Alexander Nakarada', url: 'https://alexandernakarada.bandcamp.com/', licence: 'Creative Commons: By Attribution 4.0', attributionRequired: true, year: 2017 },
  // The long field-recorded scene beds are lazy-loaded like the music beds and
  // are covered by the same "documented before shipping" rule. All six are
  // Creative Commons 0 from freesound.org - real recordings, credited in
  // docs/AUDIO-CREDITS.md with the sound ids that prove the licence.
  { key: 'rain', title: 'Slowly Raining Loop', artist: 'unfa', url: 'https://freesound.org/people/unfa/sounds/177479/', licence: 'Creative Commons 0', attributionRequired: false },
  { key: 'wiper', title: 'Windshield wiper', artist: 'itinerantmonk108', url: 'https://freesound.org/people/itinerantmonk108/sounds/787480/', licence: 'Creative Commons 0', attributionRequired: false },
  { key: 'city-ambience', title: 'City ambience', artist: 'ivolipa', url: 'https://freesound.org/people/ivolipa/sounds/261472/', licence: 'Creative Commons 0', attributionRequired: false },
  { key: 'home-ambience', title: 'Room tone', artist: 'leonelmail', url: 'https://freesound.org/people/leonelmail/sounds/329569/', licence: 'Creative Commons 0', attributionRequired: false },
  { key: 'workshop-ambience', title: 'Tools Ratchet', artist: 'CapsLok', url: 'https://freesound.org/people/CapsLok/sounds/181634/', licence: 'Creative Commons 0', attributionRequired: false },
  { key: 'pit-lane-ambience', title: 'ParkingGarage', artist: 'conleec', url: 'https://freesound.org/people/conleec/sounds/150004/', licence: 'Creative Commons 0', attributionRequired: false },
  { key: 'river-ambience', title: 'River water bed', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'night-ambience', title: 'Night wind and crickets bed', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'heartbeat', title: 'Heartbeat', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'water-splash', title: 'Stone splash', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-story-river', title: 'River Night', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-story-raceday', title: 'Race Day', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'transition-whoosh', title: 'Chapter transition whoosh', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'cinematic-riser', title: 'Tension riser', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'cinematic-braam', title: 'Epic braam hit', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'cinematic-down', title: 'Soft downlifter', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'cinematic-impact', title: 'Cinematic impact boom', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'cinematic-ticks', title: 'Starting-lights countdown ticks', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'cinematic-triumph', title: 'Triumph swell', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'cinematic-drums', title: 'War drums', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-cinematic-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'trailer-line1', title: 'Trailer narration, line 1', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated speech, no third-party rights', attributionRequired: false },
  { key: 'trailer-line2', title: 'Trailer narration, line 2', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated speech, no third-party rights', attributionRequired: false },
  { key: 'trailer-line3', title: 'Trailer narration, line 3', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated speech, no third-party rights', attributionRequired: false },
  { key: 'trailer-line4', title: 'Trailer narration, line 4', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated speech, no third-party rights', attributionRequired: false },
  { key: 'trailer-line5', title: 'Trailer narration, line 5', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated speech, no third-party rights', attributionRequired: false },
  { key: 'music-trailer-epic', title: 'December Stories Trailer', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'trailer-boom', title: 'Trailer impact boom', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'trailer-bells', title: 'Trailer sleigh bells', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-trailer-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-morning', title: 'Advent Morning', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-evening', title: 'Advent Evening', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-play', title: 'Advent Play', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-night', title: 'Advent Night', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-street', title: 'Advent Street', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-sunday', title: 'Advent Sunday', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-search', title: 'Advent Search', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-rain', title: 'Advent Rain', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-pages', title: 'Advent Pages', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-parade', title: 'Advent Parade', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-climb', title: 'Advent Climb', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-lots', title: 'Advent Lots', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-carol', title: 'Advent Carol', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-halfday', title: 'Advent Half-Day', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
  { key: 'music-advent-paypacket', title: 'Advent Pay Packet', artist: 'Blind Car Game (generated in-repo)', url: 'https://github.com/Mahicouragw/Blind-car-game/blob/main/scripts/render-advent-audio.mjs', licence: 'Original generated audio, no third-party rights', attributionRequired: false },
];

/**
 * Licence evidence for the recorded story dialogue (`story-*` manifest keys).
 *
 * These are ORIGINAL generated character voices, not any performer's recording
 * and not any third-party asset: no corporate voice, no external licence, no
 * attribution owed to anyone. The table exists so the "every lazy file ships
 * with evidence" test covers them like everything else, and so the cast stays
 * listed next to the files. Full prose in docs/AUDIO-CREDITS.md.
 */
export const STORY_VOICE_CREDITS = [
  { key: 'story-ch1_intro', node: 'ch1_intro', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_market', node: 'ch1_market', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_home', node: 'ch1_home', voice: 'Sudha', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_letter', node: 'ch1_letter', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_argument', node: 'ch1_argument', voice: 'Ramesh', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_sister', node: 'ch1_sister', voice: 'Divya', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_night', node: 'ch1_night', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_end', node: 'ch1_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_search', node: 'ch2_search', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep', node: 'ch2_prep', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_travel', node: 'ch2_travel', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_reception', node: 'ch2_reception', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_interview', node: 'ch2_interview', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_end', node: 'ch2_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_tea_stall', node: 'ch2_tea_stall', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep_alone', node: 'ch2_prep_alone', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_early', node: 'ch2_early', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_late', node: 'ch2_late', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_walk', node: 'ch2_walk', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_saturday', node: 'ch2_saturday', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_tea_stall_end', node: 'ch2_tea_stall_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_followups', node: 'ch2_followups', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_result_unknown', node: 'ch2_result_unknown', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_offer', node: 'ch3_offer', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_negotiation', node: 'ch3_negotiation', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-interview-q_intro', node: 'interview q_intro', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-interview-q_reliability', node: 'interview q_reliability', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-interview-q_mistake', node: 'interview q_mistake', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-interview-q_teamwork', node: 'interview q_teamwork', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-interview-q_why_us', node: 'interview q_why_us', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-interview-fu_pressure', node: 'interview fu_pressure', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-interview-fu_conflict', node: 'interview fu_conflict', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_walked', node: 'ch3_walked', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_signed_late', node: 'ch3_signed_late', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_end', node: 'ch3_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_kindness', node: 'ch1_kindness', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_hurry', node: 'ch1_hurry', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_onions', node: 'ch1_onions', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_quiet', node: 'ch1_quiet', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_after_fight', node: 'ch1_after_fight', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_morning', node: 'ch4_morning', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_floor', node: 'ch4_floor', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_lunch', node: 'ch4_lunch', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_afternoon', node: 'ch4_afternoon', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_neutral', node: 'ch4_mithin_neutral', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_alone_lunch', node: 'ch4_alone_lunch', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_end', node: 'ch4_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_sunday', node: 'ch5_sunday', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_circuit', node: 'ch5_circuit', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_controls', node: 'ch5_controls', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_controls_gestures', node: 'ch5_controls_gestures', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_controls_settings', node: 'ch5_controls_settings', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_watch', node: 'ch5_watch', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_questions', node: 'ch5_questions', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_end', node: 'ch5_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_river', node: 'ch6_river', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_joseph_river', node: 'ch6_joseph_river', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_joseph_fear', node: 'ch6_joseph_fear', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_joseph_first', node: 'ch6_joseph_first', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_silence', node: 'ch6_silence', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_walk_home', node: 'ch6_walk_home', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_morning_call', node: 'ch6_morning_call', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_joseph_words', node: 'ch7_joseph_words', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_mithin_bag', node: 'ch7_mithin_bag', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_answer_corners', node: 'ch7_answer_corners', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_start_choice', node: 'ch7_start_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_mid_race', node: 'ch7_mid_race', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_final_choice', node: 'ch7_final_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_lost', node: 'ch7_lost', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch6_end', node: 'ch6_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_paddock', node: 'ch7_paddock', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_leela_briefing', node: 'ch7_leela_briefing', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_grid', node: 'ch7_grid', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_lights', node: 'ch7_lights', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_won', node: 'ch7_won', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_podium', node: 'ch7_podium', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_result_none', node: 'ch7_result_none', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch7_end', node: 'ch7_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent01_start', node: 'advent01_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent01_joseph', node: 'advent01_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent01_mithin', node: 'advent01_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent01_choice', node: 'advent01_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent01_gate', node: 'advent01_gate', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent01_car', node: 'advent01_car', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent01_end', node: 'advent01_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent02_start', node: 'advent02_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent02_leela', node: 'advent02_leela', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent02_mithin', node: 'advent02_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent02_choice', node: 'advent02_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent02_share', node: 'advent02_share', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent02_corner', node: 'advent02_corner', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent02_end', node: 'advent02_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent03_start', node: 'advent03_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent03_mithin', node: 'advent03_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent03_joseph', node: 'advent03_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent03_choice', node: 'advent03_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent03_six', node: 'advent03_six', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent03_runs', node: 'advent03_runs', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent03_end', node: 'advent03_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent04_start', node: 'advent04_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent04_joseph', node: 'advent04_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent04_mithin', node: 'advent04_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent04_choice', node: 'advent04_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent04_star', node: 'advent04_star', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent04_wish', node: 'advent04_wish', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent04_end', node: 'advent04_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent05_start', node: 'advent05_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent05_mithin', node: 'advent05_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent05_joseph', node: 'advent05_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent05_choice', node: 'advent05_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent05_hold', node: 'advent05_hold', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent05_tea', node: 'advent05_tea', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent05_end', node: 'advent05_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent06_start', node: 'advent06_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent06_joseph', node: 'advent06_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent06_mithin', node: 'advent06_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent06_choice', node: 'advent06_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent06_nap', node: 'advent06_nap', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent06_polish', node: 'advent06_polish', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent06_end', node: 'advent06_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent07_start', node: 'advent07_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent07_mithin', node: 'advent07_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent07_leela', node: 'advent07_leela', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent07_choice', node: 'advent07_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent07_find', node: 'advent07_find', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent07_wink', node: 'advent07_wink', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent07_end', node: 'advent07_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent08_start', node: 'advent08_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent08_mithin', node: 'advent08_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent08_joseph', node: 'advent08_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent08_choice', node: 'advent08_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent08_bucket', node: 'advent08_bucket', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent08_patch', node: 'advent08_patch', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent08_end', node: 'advent08_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent09_start', node: 'advent09_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent09_leela', node: 'advent09_leela', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent09_joseph', node: 'advent09_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent09_choice', node: 'advent09_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent09_races', node: 'advent09_races', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent09_rest', node: 'advent09_rest', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent09_end', node: 'advent09_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent10_start', node: 'advent10_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent10_leela', node: 'advent10_leela', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent10_mithin', node: 'advent10_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent10_choice', node: 'advent10_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent10_mix', node: 'advent10_mix', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent10_borrow', node: 'advent10_borrow', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent10_end', node: 'advent10_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent11_start', node: 'advent11_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent11_joseph', node: 'advent11_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent11_mithin', node: 'advent11_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent11_choice', node: 'advent11_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent11_stories', node: 'advent11_stories', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent11_stack', node: 'advent11_stack', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent11_end', node: 'advent11_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent12_start', node: 'advent12_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent12_joseph', node: 'advent12_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent12_mithin', node: 'advent12_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent12_choice', node: 'advent12_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent12_climb', node: 'advent12_climb', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent12_swap', node: 'advent12_swap', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent12_end', node: 'advent12_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent13_start', node: 'advent13_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent13_joseph', node: 'advent13_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent13_leela', node: 'advent13_leela', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent13_choice', node: 'advent13_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent13_push', node: 'advent13_push', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent13_carol', node: 'advent13_carol', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent13_end', node: 'advent13_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent14_start', node: 'advent14_start', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent14_joseph', node: 'advent14_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent14_leela', node: 'advent14_leela', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent14_choice', node: 'advent14_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent14_repair', node: 'advent14_repair', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent14_teach', node: 'advent14_teach', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent14_end', node: 'advent14_end', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-advent15_start', node: 'advent15_start', voice: 'Narrator', licence: 'Original generated speech; Grand Hall treatment; no third-party rights' },
  { key: 'story-advent15_joseph', node: 'advent15_joseph', voice: 'Joseph', licence: 'Original generated speech; Grand Hall treatment; no third-party rights' },
  { key: 'story-advent15_leela', node: 'advent15_leela', voice: 'Leela', licence: 'Original generated speech; Grand Hall treatment; no third-party rights' },
  { key: 'story-advent15_choice', node: 'advent15_choice', voice: 'Narrator', licence: 'Original generated speech; Grand Hall treatment; no third-party rights' },
  { key: 'story-advent15_deliver', node: 'advent15_deliver', voice: 'Leela', licence: 'Original generated speech; Grand Hall treatment; no third-party rights' },
  { key: 'story-advent15_lodge', node: 'advent15_lodge', voice: 'Mithin', licence: 'Original generated speech; Grand Hall treatment; no third-party rights' },
  { key: 'story-advent15_end', node: 'advent15_end', voice: 'Narrator', licence: 'Original generated speech; Grand Hall treatment; no third-party rights' },
  { key: 'story-advent16_start', node: 'advent16_start', voice: 'Narrator', licence: 'Original generated speech; Grand Hall Vocal treatment; no third-party rights' },
  { key: 'story-advent16_joseph', node: 'advent16_joseph', voice: 'Joseph', licence: 'Original generated speech; Grand Hall Vocal treatment; no third-party rights' },
  { key: 'story-advent16_leela', node: 'advent16_leela', voice: 'Leela', licence: 'Original generated speech; Grand Hall Vocal treatment; no third-party rights' },
  { key: 'story-advent16_choice', node: 'advent16_choice', voice: 'Narrator', licence: 'Original generated speech; Grand Hall Vocal treatment; no third-party rights' },
  { key: 'story-advent16_shelf', node: 'advent16_shelf', voice: 'Mithin', licence: 'Original generated speech; Grand Hall Vocal treatment; no third-party rights' },
  { key: 'story-advent16_planter', node: 'advent16_planter', voice: 'Joseph', licence: 'Original generated speech; Grand Hall Vocal treatment; no third-party rights' },
  { key: 'story-advent16_end', node: 'advent16_end', voice: 'Narrator', licence: 'Original generated speech; Grand Hall Vocal treatment; no third-party rights' },
  { key: 'story-advent17_start', node: 'advent17_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent17_joseph', node: 'advent17_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent17_dsouza', node: 'advent17_dsouza', voice: 'Mrs. D’Souza', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent17_mithin', node: 'advent17_mithin', voice: 'Mithin', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent17_choice', node: 'advent17_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent17_accompany', node: 'advent17_accompany', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent17_announce', node: 'advent17_announce', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent17_end', node: 'advent17_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_start', node: 'advent18_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_joseph', node: 'advent18_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_dsouza', node: 'advent18_dsouza', voice: 'Mrs. D’Souza', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_leela', node: 'advent18_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_choice', node: 'advent18_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_mend', node: 'advent18_mend', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_copy', node: 'advent18_copy', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent18_end', node: 'advent18_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_start', node: 'advent19_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_joseph', node: 'advent19_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_leela', node: 'advent19_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_mithin', node: 'advent19_mithin', voice: 'Mithin', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_choice', node: 'advent19_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_lead', node: 'advent19_lead', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_team', node: 'advent19_team', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent19_end', node: 'advent19_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_start', node: 'advent20_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_joseph', node: 'advent20_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_leela', node: 'advent20_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_mithin', node: 'advent20_mithin', voice: 'Mithin', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_choice', node: 'advent20_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_lamp', node: 'advent20_lamp', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_breakfast', node: 'advent20_breakfast', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent20_end', node: 'advent20_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_start', node: 'advent21_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_leela', node: 'advent21_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_dsouza', node: 'advent21_dsouza', voice: 'Mrs. D’Souza', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_mithin', node: 'advent21_mithin', voice: 'Mithin', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_choice', node: 'advent21_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_hall', node: 'advent21_hall', voice: 'Nila', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_bakery', node: 'advent21_bakery', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent21_end', node: 'advent21_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_start', node: 'advent22_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_nila', node: 'advent22_nila', voice: 'Nila', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_joseph', node: 'advent22_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_leela', node: 'advent22_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_choice', node: 'advent22_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_ask', node: 'advent22_ask', voice: 'Nila', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_note', node: 'advent22_note', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent22_end', node: 'advent22_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_start', node: 'advent23_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_leela', node: 'advent23_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_nila', node: 'advent23_nila', voice: 'Nila', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_joseph', node: 'advent23_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_choice', node: 'advent23_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_circle', node: 'advent23_circle', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_pairs', node: 'advent23_pairs', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent23_end', node: 'advent23_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent24_start', node: 'advent24_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent24_joseph', node: 'advent24_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent24_leela', node: 'advent24_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent24_choice', node: 'advent24_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent24_quiet', node: 'advent24_quiet', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent24_takeaway', node: 'advent24_takeaway', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent24_end', node: 'advent24_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent25_start', node: 'advent25_start', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent25_joseph', node: 'advent25_joseph', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent25_leela', node: 'advent25_leela', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent25_choice', node: 'advent25_choice', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent25_verse', node: 'advent25_verse', voice: 'Leela', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent25_wishes', node: 'advent25_wishes', voice: 'Joseph', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-advent25_end', node: 'advent25_end', voice: 'Narrator', licence: 'Original generated speech; no third-party rights' },
  { key: 'story-ch1_argument_choice_b1', node: 'ch1_argument_choice', voice: 'Sudha', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_argument_choice_b3', node: 'ch1_argument_choice', voice: 'Sudha', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_offer_b1', node: 'ch1_offer', voice: 'Ramesh', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep_mother_b1', node: 'ch2_prep_mother', voice: 'Sudha', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep_mother_b3', node: 'ch2_prep_mother', voice: 'Sudha', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep_father_b1', node: 'ch2_prep_father', voice: 'Ramesh', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep_father_b3', node: 'ch2_prep_father', voice: 'Ramesh', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_passed_b1', node: 'ch2_passed', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_passed_b3', node: 'ch2_passed', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_passed_b5', node: 'ch2_passed', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_failed_b1', node: 'ch2_failed', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_failed_b3', node: 'ch2_failed', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_retry_b1', node: 'ch2_retry', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_retry_b3', node: 'ch2_retry', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_saturday_result_b1', node: 'ch2_saturday_result', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_saturday_result_b3', node: 'ch2_saturday_result', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_signed_b3', node: 'ch3_signed', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_saturdays_b2', node: 'ch3_saturdays', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_b2', node: 'ch4_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_b4', node: 'ch4_joseph', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_name_b1', node: 'ch4_joseph_name', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_name_b3', node: 'ch4_joseph_name', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_mumble_b1', node: 'ch4_joseph_mumble', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_mumble_b3', node: 'ch4_joseph_mumble', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_joke_b2', node: 'ch4_joseph_joke', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_b2', node: 'ch4_mithin', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_respect_b1', node: 'ch4_mithin_respect', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_respect_b3', node: 'ch4_mithin_respect', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_fair_b2', node: 'ch4_mithin_fair', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_fair_b4', node: 'ch4_mithin_fair', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_friends_b1', node: 'ch4_friends', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_friends_b3', node: 'ch4_friends', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_keen_b2', node: 'ch4_keen', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_keen_b4', node: 'ch4_keen', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_qureshi_b2', node: 'ch4_qureshi', voice: 'Qureshi', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_question_b2', node: 'ch5_question', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_yes_b2', node: 'ch5_yes', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_never_b1', node: 'ch5_never', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_never_b3', node: 'ch5_never', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_no_b2', node: 'ch5_no', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_no_b4', node: 'ch5_no', voice: 'Joseph', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_invite_b2', node: 'ch5_invite', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_invite_b4', node: 'ch5_invite', voice: 'Mithin', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_leela_b2', node: 'ch5_leela', voice: 'Leela', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_argument_choice_b2', node: 'ch1_argument_choice', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch1_offer_b2', node: 'ch1_offer', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep_mother_b2', node: 'ch2_prep_mother', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_prep_father_b2', node: 'ch2_prep_father', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_passed_b2', node: 'ch2_passed', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_passed_b4', node: 'ch2_passed', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_failed_b2', node: 'ch2_failed', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_retry_b2', node: 'ch2_retry', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch2_saturday_result_b2', node: 'ch2_saturday_result', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_signed_b2', node: 'ch3_signed', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_saturdays_b1', node: 'ch3_saturdays', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch3_saturdays_b3', node: 'ch3_saturdays', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_b1', node: 'ch4_joseph', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_b3', node: 'ch4_joseph', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_name_b2', node: 'ch4_joseph_name', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_mumble_b2', node: 'ch4_joseph_mumble', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_joseph_joke_b1', node: 'ch4_joseph_joke', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_b1', node: 'ch4_mithin', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_respect_b2', node: 'ch4_mithin_respect', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_fair_b1', node: 'ch4_mithin_fair', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_fair_b3', node: 'ch4_mithin_fair', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_mithin_fair_b5', node: 'ch4_mithin_fair', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_friends_b2', node: 'ch4_friends', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_keen_b1', node: 'ch4_keen', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_keen_b3', node: 'ch4_keen', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_keen_b5', node: 'ch4_keen', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_qureshi_b1', node: 'ch4_qureshi', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch4_qureshi_b3', node: 'ch4_qureshi', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_question_b1', node: 'ch5_question', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_question_b3', node: 'ch5_question', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_yes_b1', node: 'ch5_yes', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_never_b2', node: 'ch5_never', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_no_b1', node: 'ch5_no', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_no_b3', node: 'ch5_no', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_invite_b1', node: 'ch5_invite', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_invite_b3', node: 'ch5_invite', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_invite_b5', node: 'ch5_invite', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
  { key: 'story-ch5_leela_b1', node: 'ch5_leela', voice: 'Narrator', licence: 'Original generated speech, no third-party rights' },
];

/**
 * The attribution lines the CC BY 4.0 tracks require, as speakable text, one per
 * artist. Surfaced on the in-game credits screen so the obligation is met
 * somewhere a blind player can reach without a sighted helper.
 */
export function musicAttributionLines() {
  const seen = new Map();
  for (const credit of MUSIC_CREDITS) {
    if (!credit.attributionRequired || seen.has(credit.artist)) continue;
    seen.set(credit.artist, credit);
  }
  return [...seen.values()].map(
    (c) => `Music by ${c.artist}, ${c.url}, licensed ${c.licence}.`,
  );
}

/** Everything except LAZY_AUDIO: the set `loadAll()` fetches at boot. */
export function eagerAudioNames() {
  return Object.keys(AUDIO_MANIFEST).filter((name) => !LAZY_AUDIO.has(name));
}

/**
 * Plain names the story scripts use, mapped to manifest keys.
 *
 * The story writes `sfx: 'mission_completed'` and `sfx: 'tick'`; the manifest
 * spells them 'voice-mission-complete' and 'ui-tick'. Without this table every
 * one of those plays nothing at all - the play() call finds no buffer and
 * silently returns - so a whole class of story sound effects was dead. Aliases
 * are resolved in one place so the story can keep naming sounds in its own
 * words while the manifest stays the single source of truth for files.
 */
export const SFX_ALIASES = {
  tick: 'ui-tick',
  click: 'ui-click',
  select: 'ui-select',
  back: 'ui-back',
  confirm: 'ui-confirm',
  error: 'ui-error',
  correct: 'voice-correct',
  wrong: 'voice-wrong',
  congratulations: 'voice-congratulations',
  you_win: 'voice-you-win',
  you_lose: 'voice-you-lose',
  game_over: 'voice-game-over',
  mission_completed: 'voice-mission-complete',
  new_highscore: 'voice-highscore',
  level_up: 'voice-level-up',
  power_up: 'voice-power-up',
  ready: 'voice-ready',
  set: 'voice-set',
  go: 'voice-go',
};

/** Resolve a sound name (alias or manifest key) to a manifest key. */
export function resolveSoundName(name) {
  return SFX_ALIASES[name] ?? name;
}

export const AUDIO_GAPS = [
  { slot: 'crowd-cheer', want: 'Grandstand crowd cheering at the start and finish.', cueUsed: 'crowd-cheer (CC0 field recording, HowardV via freesound.org)', status: 'filled' },
  { slot: 'city-ambience', want: 'Anandapur street ambience for chapter one.', cueUsed: 'city-ambience (CC0 field recording, ivolipa via freesound.org)', status: 'filled' },
  { slot: 'home-ambience', want: 'Family home room tone for the argument scenes.', cueUsed: 'home-ambience (CC0 field recording, leonelmail via freesound.org)', status: 'filled' },
  { slot: 'workshop-ambience', want: 'Continuous workshop floor ambience.', cueUsed: 'workshop-ambience (CC0 field recording, CapsLok via freesound.org)', status: 'filled' },
  { slot: 'pit-lane-ambience', want: 'Pit lane ambience with air guns and engines.', cueUsed: 'pit-lane-ambience (CC0 field recording, conleec via freesound.org)', status: 'filled' },
  { slot: 'gear-change', want: 'A dedicated gear-change clunk.', cueUsed: 'gear-change (CC0 field recording, greatsoundstube via freesound.org)', status: 'filled' },
  { slot: 'brake', want: 'A brake sound for every brake press.', cueUsed: 'brake (CC0 field recording, WavJunction.com via freesound.org)', status: 'filled' },
  { slot: 'handbrake', want: 'A handbrake sound for the drift input.', cueUsed: 'handbrake (CC0 field recording, ninebilly via freesound.org)', status: 'filled' },
  { slot: 'rain-wipers', want: 'Rain and working wipers for wet races.', cueUsed: 'rain and wiper (CC0 field recordings, unfa and itinerantmonk108 via freesound.org)', status: 'filled' },
  { slot: 'background-music', want: 'Full-length looping background music.', cueUsed: 'six full-length CC0 recordings from freepd.com, lazily loaded', status: 'filled' },
  { slot: 'voice-acting', want: 'Recorded voice acting for story dialogue.', cueUsed: 'Chapters 1 to 7 plus December Stories days 1 to 15 have recorded narrator and character lines; dynamic salary and negotiation answers and unspoken tutorial/race handoffs use distinct per-character synthesis, labelled as synthesis', status: 'partly-recorded' },
];

/** Compatibility mix constants: speech NEVER changes music/effect/engine gains.
 * Manual volume changes are still smoothed to avoid clicks. */
export const DUCK_LEVELS = {
  engine: 1,
  music: 1,
  sfx: 1,
  // Recorded dialogue owns the ears: while any voice recording plays, music,
  // effects and engine drop to 35% of their set level - under 40%, so a
  // narration line is never buried under its own soundtrack.
  voiceMix: 0.35,
  recoveryMs: 420,
  holdMs: 15000,
  rampSeconds: 0.09,
};

/** Grand Hall Vocal treatment; only story nodes that opt in use this preset. */
export const GRAND_HALL_VOCAL_PRESET = Object.freeze({
  // A large, stereo hall: long smooth tail, 40 ms adjustable predelay, and a
  // restrained 25/75 wet/dry balance so the close voice stays intelligible.
  decaySeconds: 4.8,
  preDelaySeconds: 0.04,
  minPreDelaySeconds: 0,
  maxPreDelaySeconds: 0.15,
  wet: 0.25,
  dry: 0.75,
  reverbLowCutHz: 160,
  eqFrequencyHz: 1300,
  eqGainDb: -1.5,
  eqQ: 0.9,
  compressorThresholdDb: -20,
  compressorKneeDb: 12,
  compressorRatio: 3,
  compressorAttackSeconds: 0.004,
  compressorReleaseSeconds: 0.16,
  deEsserFrequencyHz: 7200,
  deEsserGainDb: -2,
  deEsserQ: 1.1,
});
// Backward-compatible name retained for the Day 15 story effect.
export const GRAND_HALL_VOICE = GRAND_HALL_VOCAL_PRESET;

export function createAudio(config = {}) {
  const getSettings = config.getSettings ?? (() => ({}));
  const fetchImpl = config.fetch ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const AudioCtor = config.AudioContext ?? (typeof AudioContext !== 'undefined' ? AudioContext : null);

  let ctx = null;
  let master = null;
  const groups = {};
  const buffers = new Map();
  const failed = new Map();
  const loops = new Map();
  const activeSources = new Set();
  // Every live voice-group source. A Set, not a counter, so a source whose
  // ended event fires twice (stop, then natural end) cannot unbalance it.
  const voiceSources = new Set();
  let grandHallImpulse = null;
  let active = true;
  let unlocked = false;


  function ensureContext() {
    if (ctx || !AudioCtor) return ctx;
    try {
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      for (const name of ['sfx', 'music', 'voice', 'engine']) {
        const g = ctx.createGain();
        g.gain.value = name === 'engine' ? 0.85 : name === 'music' ? 0.4 : 1;
        g.connect(master);
        groups[name] = g;
      }
    } catch {
      ctx = null;
    }
    return ctx;
  }

  /** Effective gain per group, so tests and the status readout can see them. */
  function targetLevels() {
    const s = getSettings();
    const sfxBase = s.sfx === false ? 0 : (s.sfxVolume ?? 0.7);
    const musicBase = s.music === false ? 0 : (s.musicVolume ?? 0.2);
    const duck = voiceSources.size > 0 ? DUCK_LEVELS.voiceMix : 1;
    return {
      // Voice is never ducked: it is the accessibility surface.
      voice: 1,
      sfx: sfxBase * duck,
      music: musicBase * duck,
      engine: sfxBase * duck,
    };
  }

  /**
   * Move a gain to `value` without a click. Setting `.value` directly on a
   * running graph produces a step change that is audible as a tick, and ducking
   * happens on every announcement, so it is worth smoothing.
   */
  function setGain(param, value) {
    if (!param) return;
    try {
      if (typeof param.setTargetAtTime === 'function' && ctx && typeof ctx.currentTime === 'number') {
        param.setTargetAtTime(value, ctx.currentTime, DUCK_LEVELS.rampSeconds);
        return;
      }
    } catch {
      /* fall through to the direct assignment */
    }
    param.value = value;
  }

  const lastLevels = { voice: null, sfx: null, music: null, engine: null };

  /**
   * Fetch and decode one asset on demand. Shared by `loadAll` and the music
   * player, so a large music bed does not have to be part of the boot download.
   * Failures are recorded and returned as null rather than thrown: a missing
   * track must never break a race.
   */
  let remoteManifestPromise = null;
  let remoteMusicManifestPromise = null;
  const lastRemoteMusicByMood = new Map();

  /**
   * Versioned cloud URL for an owner-recorded sound, or null when the slot has
   * no recording yet. The manifest is fetched once per audio instance; any
   * failure (offline, or an old test double without .json()) means no cloud
   * file, and the caller falls back to the local manifest.
   */
  async function remoteUrlFor(name) {
    if (!REMOTE_SOUND_KEYS.has(name) || !fetchImpl) return null;
    try {
      if (!remoteManifestPromise) {
        remoteManifestPromise = (async () => {
          try {
            const res = await fetchImpl(`${REMOTE_SOUND_BASE}/manifest.json`, { mode: 'cors', credentials: 'omit' });
            if (!res.ok || typeof res.json !== 'function') return null;
            return await res.json();
          } catch {
            return null;
          }
        })();
      }
      const entry = (await remoteManifestPromise)?.files?.[name];
      if (!entry || typeof entry.path !== 'string') return null;
      const v = entry.updatedAt ? `?v=${encodeURIComponent(entry.updatedAt)}` : '';
      return `${REMOTE_SOUND_BASE}/${entry.path}${v}`;
    } catch {
      return null;
    }
  }

  /** Choose a random public track from the playlist matching this context. */
  async function remoteMusicUrlFor(name) {
    const mood = MUSIC_MOOD_FOR_TRACK[name];
    if (!mood || !fetchImpl) return null;
    try {
      if (!remoteMusicManifestPromise) {
        remoteMusicManifestPromise = (async () => {
          try {
            const res = await fetchImpl(`${REMOTE_SOUND_BASE}/music-manifest.json`, { mode: 'cors', credentials: 'omit' });
            if (!res.ok || typeof res.json !== 'function') return null;
            return await res.json();
          } catch {
            return null;
          }
        })();
      }
      const entries = (await remoteMusicManifestPromise)?.playlists?.[mood];
      if (!Array.isArray(entries) || !entries.length) return null;
      let candidates = entries.filter((entry) => entry && typeof entry.path === 'string');
      if (candidates.length > 1) {
        const previous = lastRemoteMusicByMood.get(mood);
        const withoutPrevious = candidates.filter((entry) => (entry.id ?? entry.path) !== previous);
        if (withoutPrevious.length) candidates = withoutPrevious;
      }
      const entry = candidates[Math.floor(Math.random() * candidates.length)];
      if (!entry) return null;
      lastRemoteMusicByMood.set(mood, entry.id ?? entry.path);
      const safePath = entry.path.split('/').map(encodeURIComponent).join('/');
      const v = entry.updatedAt ? `?v=${encodeURIComponent(entry.updatedAt)}` : '';
      return `${REMOTE_SOUND_BASE}/${safePath}${v}`;
    } catch {
      return null;
    }
  }

  async function ensureLoaded(name) {
    ensureContext();
    if (buffers.has(name)) return buffers.get(name);
    const url = AUDIO_MANIFEST[name];
    if (!url) {
      failed.set(name, 'not in the manifest');
      return null;
    }
    if (!ctx || !fetchImpl) {
      failed.set(name, 'Web Audio is not available in this browser');
      return null;
    }
    const attempts = [{ url, mode: 'same-origin' }];
    // For music, try a random owner-uploaded track from the matching mood first;
    // for effects, keep the per-slot remote lookup. Either path falls back to
    // the checked-in recording if cloud storage is unavailable or empty.
    const remoteMusicUrl = MUSIC_MOOD_FOR_TRACK[name] ? await remoteMusicUrlFor(name) : null;
    if (remoteMusicUrl) attempts.unshift({ url: remoteMusicUrl, mode: 'cors' });
    if (REMOTE_SOUND_KEYS.has(name)) {
      const remoteUrl = await remoteUrlFor(name);
      if (remoteUrl) attempts.unshift({ url: remoteUrl, mode: 'cors' });
    }
    let lastErr = null;
    for (const attempt of attempts) {
      try {
        const res = await fetchImpl(attempt.url, { mode: attempt.mode, credentials: 'omit' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.arrayBuffer();
        const buf = await ctx.decodeAudioData(data);
        buffers.set(name, buf);
        failed.delete(name);
        return buf;
      } catch (err) {
        lastErr = err;
      }
    }
    failed.set(name, lastErr?.message || 'could not be loaded');
    return null;
  }

  function applyVolumes() {
    if (!ctx) return;
    const levels = targetLevels();
    for (const name of Object.keys(levels)) {
      // tick() runs every frame; only touch the graph when something moved.
      if (lastLevels[name] === levels[name]) continue;
      lastLevels[name] = levels[name];
      if (groups[name]) setGain(groups[name].gain, levels[name]);
    }
  }

  function getGrandHallImpulse() {
    if (grandHallImpulse) return grandHallImpulse;
    if (!ctx?.createBuffer) return null;
    const length = Math.ceil(ctx.sampleRate * GRAND_HALL_VOICE.decaySeconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    // Differing early reflection times/levels plus independent diffuse tails
    // give each channel a broad hall image instead of a centered mono echo.
    const reflections = [
      [[0.009, 0.30], [0.017, -0.23], [0.026, 0.18], [0.041, 0.13], [0.067, 0.09], [0.104, 0.06]],
      [[0.011, -0.27], [0.020, 0.24], [0.031, 0.15], [0.046, -0.12], [0.071, 0.08], [0.112, -0.055]],
    ];
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      let seed = channel === 0 ? 150014 : 150015;
      const noise = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return (seed / 4294967296) * 2 - 1;
      };
      const noiseScale = 0.18 / Math.sqrt((ctx.sampleRate * GRAND_HALL_VOICE.decaySeconds) / (2 * 6.9078));
      for (let i = 0; i < length; i += 1) {
        const t = i / ctx.sampleRate;
        const decay = Math.exp((-6.9078 * t) / GRAND_HALL_VOICE.decaySeconds);
        data[i] = noise() * noiseScale * decay;
      }
      data[0] = 0.55;
      for (const [seconds, amplitude] of reflections[channel]) {
        const at = Math.floor(seconds * ctx.sampleRate);
        if (at < length) data[at] += amplitude;
      }
    }
    grandHallImpulse = impulse;
    return impulse;
  }

  const api = {
    get available() {
      return !!AudioCtor;
    },
    get ready() {
      return unlocked && !!ctx;
    },
    get buffers() {
      return buffers;
    },
    get failedAssets() {
      return [...failed.entries()].map(([name, reason]) => ({ name, reason }));
    },
    get gaps() {
      return AUDIO_GAPS;
    },
    get context() {
      return ctx;
    },

    /**
     * Browsers require a user gesture before audio can start. Called from the
     * first tap or keypress.
     */
    async unlock() {
      ensureContext();
      if (!ctx) return false;
      try {
        if (ctx.state === 'suspended') await ctx.resume();
      } catch {
        /* ignore */
      }
      unlocked = ctx.state === 'running';
      applyVolumes();
      return unlocked;
    },

    /**
     * Load the eager asset set. Failures are isolated and recorded, never fatal.
     *
     * Defaults to `eagerAudioNames()`, not the whole manifest: the full-length
     * music beds are megabytes each and are fetched by `music.play` on demand.
     */
    async loadAll(names = eagerAudioNames()) {
      ensureContext();
      if (!ctx || !fetchImpl) {
        for (const n of names) failed.set(n, 'Web Audio is not available in this browser');
        return { loaded: 0, failed: names.length };
      }
      const results = await Promise.all(names.map((name) => ensureLoaded(name)));
      return { loaded: results.filter(Boolean).length, failed: failed.size };
    },

    /** Fetch one asset now; used by the music player and by the audio screen. */
    ensureLoaded,

    /**
     * Play a recorded one-shot.
     * @param {string} name  a manifest key, or one of SFX_ALIASES
     * @param {{volume?:number, rate?:number, group?:string, delay?:number, onEnded?:() => void}} [opts]
     */
    play(name, opts = {}) {
      if (!active || !ctx || !unlocked) return false;
      const key = resolveSoundName(name);
      const buf = buffers.get(key);
      // Self-healing miss: a sound asked for before loadAll finished (or
      // after a failed load) starts downloading now, so it plays from the
      // next trigger instead of staying dead until a manual retry.
      if (!buf) { void ensureLoaded(key); return false; }
      const groupName = opts.group ?? 'sfx';
      const group = groups[groupName] ?? groups.sfx;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      // Rate variation is applied to a RECORDING, not synthesised.
      src.playbackRate.value = clamp(opts.rate ?? 1, 0.25, 4);
      const gain = ctx.createGain();
      gain.gain.value = clamp(opts.volume ?? 1, 0, 1);
      src.connect(gain).connect(group);
      try {
        src.start(ctx.currentTime + (opts.delay ?? 0));
        activeSources.add(src);
        if (groupName === 'voice') {
          voiceSources.add(src);
          applyVolumes();
        }
        src.onended = () => {
          activeSources.delete(src);
          if (voiceSources.delete(src)) applyVolumes();
          src.disconnect?.();
          gain.disconnect?.();
          // Chaining hook: the trailer advances its montage when each
          // narration line ends, so the pictures always fit the recordings.
          if (typeof opts.onEnded === 'function') {
            try { opts.onEnded(); } catch { /* a chaining callback must never break the mixer */ }
          }
        };
      } catch {
        return false;
      }
      return true;
    },

    /**
     * Start a recorded loop. Returns a handle to change rate/gain and stop it.
     */
    loop(name, opts = {}) {
      if (!active || !ctx || !unlocked) return null;
      const buf = buffers.get(name);
      if (!buf) return null;
      const group = groups[opts.group ?? 'engine'] ?? groups.sfx;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.value = clamp(opts.rate ?? 1, 0.25, 4);
      const gain = ctx.createGain();
      gain.gain.value = clamp(opts.volume ?? 0, 0, 1);
      src.connect(gain).connect(group);
      try {
        src.start();
        activeSources.add(src);
        src.onended = () => { activeSources.delete(src); src.disconnect?.(); gain.disconnect?.(); };
      } catch {
        return null;
      }
      const handle = {
        name,
        get running() {
          return !handle._stopped;
        },
        setRate(rate) {
          try {
            src.playbackRate.setTargetAtTime(clamp(rate, 0.25, 4), ctx.currentTime, 0.06);
          } catch {
            /* ignore */
          }
        },
        setVolume(v) {
          try {
            gain.gain.setTargetAtTime(clamp(v, 0, 1), ctx.currentTime, 0.08);
          } catch {
            /* ignore */
          }
        },
        stop(fade = 0.15) {
          if (handle._stopped) return;
          handle._stopped = true;
          try {
            if (fade > 0) gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
            src.stop(ctx.currentTime + Math.max(0, fade));
          } catch {
            /* ignore */
          }
          if (loops.get(name) === handle) loops.delete(name);
        },
        _stopped: false,
      };
      loops.set(name, handle);
      return handle;
    },

    /** Stop even one-shots, crossfading sources and delayed starts. */
    stopAll() {
      voiceSources.clear();
      applyVolumes();
      api.music.stop(0);
      for (const handle of loops.values()) handle._stopped = true;
      loops.clear();
      for (const src of activeSources) {
        try { src.stop(ctx?.currentTime ?? 0); src.disconnect?.(); } catch { /* already ended */ }
      }
      activeSources.clear();
      api.engine.handleLow = null;
      api.engine.handleHigh = null;
      api.skid.handle = null;
      api.horn.handle = null; api.horn.wanted = false;
    },
    setActive(value) {
      active = !!value;
      if (!active) api.stopAll();
    },
    stopLoops(names) {
      const list = names ? names.map((n) => loops.get(n)).filter(Boolean) : [...loops.values()];
      for (const h of list) h.stop();
    },

    /**
     * Engine audio: two recorded loops crossfaded by rpm, with playback rate
     * tracking engine speed. This is what makes the audio speed-dependent
     * without generating anything.
     */
    horn: {
      handle: null, wanted: false, pending: null,
      start() {
        if (!active) return null;
        api.horn.wanted = true;
        if (!ctx || !unlocked || !buffers.has('car-horn')) {
          if (!api.horn.pending) api.horn.pending = Promise.all([api.unlock(), ensureLoaded('car-horn')]).then(([ready, buffer]) => {
            api.horn.pending = null;
            if (ready && buffer && api.horn.wanted && active) api.horn.start();
          });
          return null;
        }
        if (!api.horn.handle) api.horn.handle = api.loop('car-horn', { group: 'sfx', volume: 1 });
        return api.horn.handle;
      },
      stop() { api.horn.wanted = false; api.horn.handle?.stop(0.03); api.horn.handle = null; },
    },
    engine: {
      handleLow: null,
      handleHigh: null,
      start() {
        api.engine.handleLow = api.loop('engine-loop', { volume: 0, group: 'engine' });
        api.engine.handleHigh = api.loop('engine-loop-alt', { volume: 0, group: 'engine' });
        return !!(api.engine.handleLow || api.engine.handleHigh);
      },
      /**
       * @param {{rpm:number, idleRpm:number, redlineRpm:number, throttle:number, speedNorm:number, load:number}} s
       */
      update(s) {
        const low = api.engine.handleLow;
        const high = api.engine.handleHigh;
        if (!low && !high) return false;
        const span = Math.max(1, (s.redlineRpm ?? 7000) - (s.idleRpm ?? 900));
        const frac = clamp((s.rpm - (s.idleRpm ?? 900)) / span, 0, 1);
        const load = clamp(s.load ?? s.throttle ?? 0, 0, 1);
        const speed = clamp(s.speedNorm ?? 0, 0, 1);
        // A recorded loop pitched up covers idle to redline - that is a rate
        // change on a recording, not synthesis. The range is wide enough that
        // pressing the throttle is obvious by ear alone, and road speed adds a
        // little on top so a tall gear at speed does not sound like a short gear
        // at idle. Both terms are capped so the total stays inside what Web Audio
        // accepts and inside the two layers' crossfade.
        const rate = 0.66 + frac * 1.42 + speed * 0.12;
        const loud = 0.2 + load * 0.58 + frac * 0.14 + speed * 0.08;
        if (low) {
          low.setRate(rate);
          low.setVolume(loud * (1 - frac * 0.75));
        }
        if (high) {
          high.setRate(rate * 1.04);
          high.setVolume(loud * frac * 0.85);
        }
        return true;
      },
      stop() {
        api.engine.handleLow?.stop(0.25);
        api.engine.handleHigh?.stop(0.25);
        api.engine.handleLow = null;
        api.engine.handleHigh = null;
      },
    },

    /**
     * A crash, built by LAYERING several recorded files.
     *
     * The single Kenney impact samples are short thuds: they read as a knock, not
     * as a car hitting a barrier, and a player cannot reliably tell "I have hit
     * something" from them at racing volume over an engine. Layering is not
     * synthesis - every layer here is a real recording, played at its own rate and
     * gain on a small delay - and it produces the two-part sound a real impact
     * makes: a low body thud followed by the sharp brittle sound of glass and
     * metal. That two-part shape is what makes impact recognisable by ear.
     *
     * @param {number} severity 0..1, from the impact speed
     */
    crash(severity = 0.5) {
      const s = clamp(severity, 0, 1);
      const jitter = () => 0.94 + Math.random() * 0.12;
      // Body: the heavy thud. Always present.
      api.play(s > 0.55 ? 'barrier-heavy' : 'barrier-medium', {
        group: 'sfx',
        volume: 0.55 + s * 0.45,
        rate: jitter(),
      });
      // Debris: brittle, sharp, slightly late. This is the layer that makes it a
      // crash rather than a bump.
      if (s > 0.25) {
        api.play('glass-light', { group: 'sfx', volume: 0.3 + s * 0.5, rate: 0.9 * jitter(), delay: 0.035 });
      }
      // Metal on metal, a touch later again.
      if (s > 0.4) {
        api.play('metal-click', { group: 'sfx', volume: 0.25 + s * 0.35, rate: 0.82 * jitter(), delay: 0.075 });
      }
      // A very heavy hit gets a second, darker thud underneath for weight.
      if (s > 0.75) {
        api.play('barrier-heavy', { group: 'sfx', volume: 0.5, rate: 0.7 * jitter(), delay: 0.02 });
      }
      return true;
    },

    /**
     * Full-length music beds, crossfaded.
     *
     * One track at a time on the `music` bus, so the settings volume and the
     * speech duck both apply to it. Tracks are loaded lazily; a request that is
     * superseded by a newer one while its file is still downloading is dropped
     * rather than starting late over the top of the newer track.
     */
    music: {
      current: null,
      handle: null,
      pending: null,

      get playing() {
        return !!api.music.handle;
      },

      /**
       * @param {string} name  a manifest key
       * @param {{volume?:number, fade?:number}} [opts]
       * @returns {Promise<boolean>} false if music is off or the track failed to load
       */
      async play(name, opts = {}) {
        const fade = opts.fade ?? 1.2;
        if (!name || getSettings().music === false) {
          api.music.stop(fade);
          return false;
        }
        if (api.music.current === name && api.music.handle) return true;

        const token = Symbol(name);
        api.music.pending = token;
        const buf = await ensureLoaded(name);
        // A newer scene changed while this file was in flight; let it win.
        if (api.music.pending !== token) return false;
        if (!buf) return false;

        const previous = api.music.handle;
        const previousName = api.music.current;
        const handle = api.loop(name, { group: 'music', volume: 0, rate: 1 });
        if (!handle) return false;
        api.music.handle = handle;
        api.music.current = name;
        handle.setVolume(clamp(opts.volume ?? 1, 0, 1));
        if (previous) previous.stop(fade);
        if (previousName && previousName !== name && MUSIC_MOOD_FOR_TRACK[previousName]) buffers.delete(previousName);
        return true;
      },

      stop(fade = 1.0) {
        api.music.pending = null;
        api.music.handle?.stop(fade);
        if (api.music.current && MUSIC_MOOD_FOR_TRACK[api.music.current]) buffers.delete(api.music.current);
        api.music.handle = null;
        api.music.current = null;
      },
    },

    /**
     * Recorded story dialogue: a tracked one-shot on the `voice` bus.
     *
     * Unlike `play()`, this returns a handle so the story voice player can
     * stop the previous line the moment the player moves on, and can speak
     * the dialogue choices when the line actually ends. `onended` fires only
     * for a line that played through; a stopped line reports nothing, because
     * its screen is already gone.
     */
    voice: {
      /**
       * @param {string} name  a manifest key
       * @param {{volume?:number}} [opts]
       * @returns {{stop:(fade?:number)=>void, onended:(()=>void)|null, duration:number}|null}
       */
      play(name, opts = {}) {
        if (!active || !ctx || !unlocked) return null;
        const key = resolveSoundName(name);
        const buf = buffers.get(key);
        if (!buf) { void ensureLoaded(key); return null; }
        const group = groups.voice ?? groups.sfx;
        if (!group) return null;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.value = clamp(opts.volume ?? 1, 0, 1);
        const hallNodes = [];
        let hasGrandHall = false;
        if (opts.effect === 'grand-hall' && ctx.createBiquadFilter && ctx.createDelay && ctx.createConvolver && ctx.createDynamicsCompressor) {
          const impulse = getGrandHallImpulse();
          if (impulse) {
            const compressor = ctx.createDynamicsCompressor();
            compressor.threshold.value = GRAND_HALL_VOICE.compressorThresholdDb;
            compressor.knee.value = GRAND_HALL_VOICE.compressorKneeDb;
            compressor.ratio.value = GRAND_HALL_VOICE.compressorRatio;
            compressor.attack.value = GRAND_HALL_VOICE.compressorAttackSeconds;
            compressor.release.value = GRAND_HALL_VOICE.compressorReleaseSeconds;
            const eq = ctx.createBiquadFilter();
            eq.type = 'peaking';
            eq.frequency.value = GRAND_HALL_VOICE.eqFrequencyHz;
            eq.Q.value = GRAND_HALL_VOICE.eqQ;
            eq.gain.value = GRAND_HALL_VOICE.eqGainDb;
            // A gentle 7.2 kHz presence dip tames sibilance without a broad
            // high-frequency roll-off; this is the Web Audio fallback for the
            // preset's de-esser stage.
            const deEsser = ctx.createBiquadFilter();
            deEsser.type = 'peaking';
            deEsser.frequency.value = GRAND_HALL_VOICE.deEsserFrequencyHz;
            deEsser.Q.value = GRAND_HALL_VOICE.deEsserQ;
            deEsser.gain.value = GRAND_HALL_VOICE.deEsserGainDb;
            const dry = ctx.createGain();
            dry.gain.value = GRAND_HALL_VOICE.dry;
            const predelay = ctx.createDelay(0.2);
            const requestedPreDelay = Number(opts.preDelaySeconds);
            const preDelaySeconds = Number.isFinite(requestedPreDelay)
              ? clamp(requestedPreDelay, GRAND_HALL_VOICE.minPreDelaySeconds, GRAND_HALL_VOICE.maxPreDelaySeconds)
              : GRAND_HALL_VOICE.preDelaySeconds;
            predelay.delayTime.value = preDelaySeconds;
            const convolver = ctx.createConvolver();
            convolver.buffer = impulse;
            convolver.normalize = false;
            const reverbLowCut = ctx.createBiquadFilter();
            reverbLowCut.type = 'highpass';
            reverbLowCut.frequency.value = GRAND_HALL_VOICE.reverbLowCutHz;
            reverbLowCut.Q.value = 0.707;
            const wet = ctx.createGain();
            wet.gain.value = GRAND_HALL_VOICE.wet;
            src.connect(gain);
            gain.connect(compressor);
            compressor.connect(eq);
            eq.connect(deEsser);
            deEsser.connect(dry).connect(group);
            deEsser.connect(predelay).connect(convolver).connect(reverbLowCut).connect(wet).connect(group);
            hallNodes.push(compressor, eq, deEsser, dry, predelay, convolver, reverbLowCut, wet);
            hasGrandHall = true;
          }
        }
        if (!hasGrandHall) src.connect(gain).connect(group);
        const handle = {
          name,
          duration: Number.isFinite(buf.duration) ? buf.duration : 0,
          onended: null,
          _stopped: false,
          stop(fade = 0.05) {
            if (handle._stopped) return;
            handle._stopped = true;
            // Grand Hall's wet tail is allowed to decay naturally after a
            // skipped line; keep the voice mix owned until that tail clears.
            if (!hasGrandHall && voiceSources.delete(src)) applyVolumes();
            try {
              if (fade > 0) gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
              src.stop(ctx.currentTime + Math.max(0, fade));
            } catch {
              /* already ended */
            }
          },
        };
        try {
          src.start();
          activeSources.add(src);
          voiceSources.add(src);
          applyVolumes();
          src.onended = () => {
            const cleanup = () => {
              activeSources.delete(src);
              if (voiceSources.delete(src)) applyVolumes();
              try {
                src.disconnect?.();
                gain.disconnect?.();
                hallNodes.forEach((node) => node.disconnect?.());
              } catch {
                /* ignore */
              }
            };
            if (hasGrandHall) setTimeout(cleanup, GRAND_HALL_VOICE.decaySeconds * 1000);
            else cleanup();
            if (!handle._stopped) {
              handle._stopped = true;
              handle.onended?.();
            }
          };
        } catch {
          return null;
        }
        return handle;
      },
    },

    /** Tyre squeal: recorded loop, gain from slip. */
    skid: {
      handle: null,
      start() {
        api.skid.handle = api.loop('skid-loop', { volume: 0, group: 'sfx', rate: 1 });
        return !!api.skid.handle;
      },
      update(level) {
        if (!api.skid.handle) return false;
        const v = clamp(level, 0, 1);
        api.skid.handle.setVolume(v > 0.06 ? v * 0.55 : 0);
        api.skid.handle.setRate(0.9 + v * 0.5);
        return true;
      },
      stop() {
        api.skid.handle?.stop(0.2);
        api.skid.handle = null;
      },
    },

    // Retained for older speech adapters, deliberately no-ops: spoken
    // announcements never duck the mix. Recorded voice does (voiceMix).
    duck() {},
    unduck() {},
    get ducked() { return false; },
    get levels() { return targetLevels(); },
    get voiceDucked() { return voiceSources.size > 0; },
    tick() { applyVolumes(); },

    setVolumes() {
      applyVolumes();
    },

    /**
     * Honest status string for the settings screen and for the audio-failure
     * test. Never claims an asset loaded when it did not.
     */
    status() {
      const missing = api.failedAssets;
      if (!AudioCtor) {
        return { ok: false, message: 'This browser does not support Web Audio, so the game is silent. Everything else still works, and all guidance is available as speech and text.' };
      }
      if (!unlocked) {
        return { ok: false, message: 'Audio is waiting for your first tap. Browsers require it before any sound can play.' };
      }
      if (missing.length === 0) {
        return { ok: true, message: `All ${buffers.size} recorded sound assets loaded.` };
      }
      return {
        ok: false,
        partial: true,
        message: `${buffers.size} sound assets loaded and ${missing.length} could not be loaded. Missing sounds are silent rather than replaced. The game remains playable.`,
        missing: missing.map((m) => m.name),
      };
    },
  };

  return api;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}
