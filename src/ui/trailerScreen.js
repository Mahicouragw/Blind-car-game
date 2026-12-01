/**
 * December Stories trailer: a five-beat cinematic montage.
 *
 * The timeline is pure data (story/trailer.js); this screen only plays it:
 * each beat shows its caption, fires its sound effects, then plays its
 * recorded narration line over the epic music bed. Beats chain on the voice
 * clip's `ended` event, so the montage always fits the recordings exactly.
 *
 * Autoplay honesty: browsers only allow sound after a user gesture, so the
 * first play attempt may be blocked. When that happens the screen says so and
 * offers one big Play button instead of failing silently.
 *
 * @module ui/trailerScreen
 */

import { bus } from '../core/bus.js';
import {
  TRAILER_BEATS,
  TRAILER_END_HOLD_MS,
  TRAILER_GAP_MS,
  TRAILER_MUSIC_KEY,
  trailerAssetKeys,
} from '../story/trailer.js';
import { makeButton } from './screens.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * @param {object} config
 * @param {object} config.gameState
 * @param {object} config.screens
 * @param {object} config.speech
 * @param {object} config.audio
 * @param {boolean} [config.autoplay=true] try to start on mount
 * @param {(reason: string) => void} [config.onDone] called on every exit path
 */
export function buildTrailerScreen(config = {}) {
  const { screens, speech, audio, autoplay = true, onDone } = config;

  const root = el('section', 'screen screen-trailer');
  root.appendChild(el('p', 'trailer-kicker', 'Vettaru · December Stories · Official trailer'));
  root.appendChild(el('h2', 'trailer-title', 'The December stories are coming'));
  const captionEl = el('p', 'trailer-caption', 'Loading the trailer…');
  root.appendChild(captionEl);

  const progressEl = el('div', 'trailer-progress');
  progressEl.setAttribute('role', 'progressbar');
  progressEl.setAttribute('aria-label', 'Trailer progress');
  progressEl.setAttribute('aria-valuemin', '0');
  progressEl.setAttribute('aria-valuemax', String(TRAILER_BEATS.length));
  progressEl.setAttribute('aria-valuenow', '0');
  const progressFill = el('div', 'trailer-progress-fill');
  progressEl.appendChild(progressFill);
  root.appendChild(progressEl);

  const statusEl = el('p', 'trailer-status', 'Loading the trailer…');
  root.appendChild(statusEl);

  const transportWrap = el('div', 'menu-list');
  const endWrap = el('div', 'menu-list');
  endWrap.hidden = true;
  root.appendChild(transportWrap);
  root.appendChild(endWrap);

  // The focus ring holds this same array, so swapping transport buttons for
  // end buttons is an in-place rewrite, exactly like the story screen.
  const trailerButtons = [];

  function setCaption(text) {
    captionEl.textContent = text;
  }
  function setStatus(text) {
    statusEl.textContent = text;
  }
  function setProgress(done) {
    progressEl.setAttribute('aria-valuenow', String(done));
    progressFill.style.width = `${Math.round((done / TRAILER_BEATS.length) * 100)}%`;
  }

  let phase = 'idle'; // idle|loading|playing|paused|blocked|ended
  let beatIndex = -1;
  let generation = 0;
  let destroyed = false;
  let gapTimer = null;
  let gapEndsAt = 0;
  let gapRemaining = 0;
  let gapCallback = null;
  let gapGen = 0;
  let voiceEndedWhilePaused = false;

  function clearTimers() {
    if (gapTimer) clearTimeout(gapTimer);
    gapTimer = null;
    gapCallback = null;
    gapRemaining = 0;
  }

  function stopSound() {
    try {
      audio?.music?.stop?.(0.15);
    } catch {
      /* ignore */
    }
    try {
      audio?.stopAll?.();
    } catch {
      /* ignore */
    }
  }

  /** Generation guard: stale voice callbacks from a skipped run die here. */
  function armGap(ms, callback, gen) {
    clearTimers();
    gapCallback = callback;
    gapGen = gen;
    gapRemaining = ms;
    gapEndsAt = Date.now() + ms;
    gapTimer = setTimeout(() => {
      gapTimer = null;
      gapCallback = null;
      if (gen !== generation || destroyed) return;
      callback();
    }, ms);
  }

  function showTransport() {
    endWrap.hidden = true;
    transportWrap.hidden = false;
    trailerButtons.length = 0;
    trailerButtons.push(playPauseBtn, replayBtn, skipBtn);
  }

  function showEndButtons() {
    transportWrap.hidden = true;
    endWrap.hidden = false;
    trailerButtons.length = 0;
    trailerButtons.push(adventBtn, replayEndBtn, menuBtn);
  }

  function blocked(reason) {
    if (destroyed) return;
    phase = 'blocked';
    playPauseBtn.setLabel('Play trailer');
    setStatus(reason);
    try {
      speech?.sayEssential?.(reason);
    } catch {
      /* ignore */
    }
  }

  function playBeat(i, gen) {
    if (gen !== generation || destroyed) return;
    if (i >= TRAILER_BEATS.length) {
      finish(gen);
      return;
    }
    beatIndex = i;
    const beat = TRAILER_BEATS[i];
    setCaption(beat.caption);
    setProgress(i);
    setStatus(`Playing part ${i + 1} of ${TRAILER_BEATS.length}.`);
    for (const sfx of beat.sfx) {
      try {
        audio?.play?.(sfx, { group: 'sfx' });
      } catch {
        /* one dead effect must not stop the montage */
      }
    }
    let ok = false;
    try {
      ok = audio?.play?.(beat.voice, { group: 'voice', onEnded: () => onVoiceEnded(gen) }) ?? false;
    } catch {
      ok = false;
    }
    if (!ok) {
      if (audio?.ready) {
        // Unlocked but the clip itself would not play (a failed download on
        // a slow connection): the device voice reads the caption, so a blind
        // player still hears the trailer instead of sitting in silence.
        speakFallback(beat, gen);
      } else {
        blocked('Tap Play to watch the trailer with sound.');
      }
    }
  }

  function speakFallback(beat, gen) {
    setStatus(`Playing part ${beatIndex + 1} of ${TRAILER_BEATS.length}, read aloud.`);
    try {
      speech?.say?.(beat.caption, { priority: 3, essential: true, cooldownMs: 0 });
    } catch {
      /* without speech either, the captions still tell the story */
    }
    // No ended event for synthesis: hold each line by its length, roughly one
    // spoken minute per 800 characters, clamped to a trailer's pace.
    const holdMs = Math.min(9000, Math.max(3000, beat.caption.length * 75));
    armGap(holdMs, () => {
      if (gen !== generation || destroyed || phase !== 'playing') return;
      setProgress(beatIndex + 1);
      playBeat(beatIndex + 1, gen);
    }, gen);
  }

  function onVoiceEnded(gen) {
    if (gen !== generation || destroyed) return;
    if (phase === 'paused') {
      // No audio clock to freeze on (or the pause landed mid-word): advance
      // when the player presses Play again instead of stalling silently.
      voiceEndedWhilePaused = true;
      return;
    }
    if (phase !== 'playing') return;
    setProgress(beatIndex + 1);
    armGap(TRAILER_GAP_MS, () => playBeat(beatIndex + 1, gen), gen);
  }

  function finish(gen) {
    if (gen !== generation || destroyed) return;
    phase = 'ended';
    setProgress(TRAILER_BEATS.length);
    setCaption('From tomorrow... the December stories begin!');
    armGap(TRAILER_END_HOLD_MS, () => showEnd(gen), gen);
  }

  function showEnd(gen) {
    if (gen !== generation || destroyed) return;
    stopSound();
    setStatus('Trailer finished. Open December Stories, replay the trailer, or go back to the menu.');
    showEndButtons();
    try {
      speech?.sayEssential?.('Trailer finished.');
    } catch {
      /* ignore */
    }
  }

  async function start(fromBeat = 0) {
    const gen = ++generation;
    clearTimers();
    stopSound();
    voiceEndedWhilePaused = false;
    beatIndex = -1;
    phase = 'loading';
    showTransport();
    playPauseBtn.setLabel('Play trailer');
    setCaption('Loading the trailer…');
    setStatus('Loading the trailer…');
    setProgress(0);
    // Some browsers never settle resume() before the first gesture: race the
    // unlock against a timeout so the trailer falls into its honest "Tap
    // Play" state instead of hanging on "Loading" in silence forever.
    try {
      await Promise.race([
        audio?.unlock?.(),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      /* locked until the first gesture; the blocked state below says so */
    }
    // Voice first: the five narration clips are tiny, so the story starts in a
    // second or two even on a slow connection. The two-megabyte epic bed and
    // the effects join in the background whenever they arrive.
    const voiceKeys = TRAILER_BEATS.map((b) => b.voice);
    try {
      await Promise.all(voiceKeys.map((key) => audio?.ensureLoaded?.(key)));
    } catch {
      /* a missing clip is read aloud instead; see speakFallback */
    }
    if (gen !== generation || destroyed) return;
    if (!audio || audio.available === false) {
      blocked('This browser cannot play sound, so the trailer cannot play. The captions above tell the same story.');
      return;
    }
    phase = 'playing';
    playPauseBtn.setLabel('Pause trailer');
    playBeat(fromBeat, gen);
    void (async () => {
      try {
        const rest = trailerAssetKeys().filter((key) => !voiceKeys.includes(key));
        await Promise.all(rest.map((key) => audio?.ensureLoaded?.(key)));
      } catch {
        /* the montage still works over silence */
      }
      if (gen !== generation || destroyed || phase !== 'playing') return;
      try {
        await audio.music?.play?.(TRAILER_MUSIC_KEY, { volume: 0.9 });
      } catch {
        /* the montage still works over silence */
      }
    })();
  }

  function pausePlayback() {
    if (phase !== 'playing') return;
    phase = 'paused';
    if (gapTimer) {
      gapRemaining = Math.max(0, gapEndsAt - Date.now());
      clearTimeout(gapTimer);
      gapTimer = null;
    } else {
      gapRemaining = 0;
    }
    try {
      audio?.context?.suspend?.();
    } catch {
      /* without a clock the voice simply finishes; onVoiceEnded stashes it */
    }
    playPauseBtn.setLabel('Play trailer');
    setStatus('Paused. Press Play to continue.');
  }

  function resumePlayback() {
    if (phase !== 'paused') return;
    phase = 'playing';
    try {
      const resumed = audio?.context?.resume?.();
      resumed?.catch?.(() => {});
    } catch {
      /* ignore */
    }
    playPauseBtn.setLabel('Pause trailer');
    setStatus('Playing…');
    const gen = gapGen || generation;
    if (voiceEndedWhilePaused) {
      voiceEndedWhilePaused = false;
      setProgress(beatIndex + 1);
      armGap(TRAILER_GAP_MS, () => playBeat(beatIndex + 1, gen), gen);
    } else if (gapCallback && gapRemaining > 0) {
      armGap(gapRemaining, gapCallback, gen);
    }
  }

  function onPlayPause() {
    if (phase === 'playing') pausePlayback();
    else if (phase === 'paused') resumePlayback();
    else void start(0);
  }

  function stopPlayback() {
    generation += 1;
    clearTimers();
    stopSound();
    voiceEndedWhilePaused = false;
    phase = 'idle';
  }

  function exitToMenu(reason) {
    stopPlayback();
    try {
      onDone?.(reason);
    } finally {
      screens?.back?.();
    }
  }

  const playPauseBtn = makeButton({
    label: 'Pause trailer',
    hint: 'Plays automatically. Pause or resume here.',
    onActivate: onPlayPause,
  });
  const replayBtn = makeButton({
    label: 'Replay trailer',
    hint: 'Start the trailer again from the beginning.',
    onActivate: () => void start(0),
  });
  const skipBtn = makeButton({
    label: 'Skip trailer',
    hint: 'Go straight to the main menu.',
    onActivate: () => exitToMenu('skip'),
  });
  const adventBtn = makeButton({
    label: 'Open December Stories',
    hint: 'Play the Christmas stories, one per day.',
    className: 'ui-button-primary',
    onActivate: () => {
      stopPlayback();
      try {
        onDone?.('advent');
      } finally {
        screens?.back?.();
        screens?.openAdventList?.();
      }
    },
  });
  const replayEndBtn = makeButton({
    label: 'Replay trailer',
    hint: 'Watch it again.',
    onActivate: () => void start(0),
  });
  const menuBtn = makeButton({
    label: 'Back to menu',
    hint: 'Continue to the game.',
    onActivate: () => exitToMenu('menu'),
  });
  transportWrap.append(playPauseBtn.element, replayBtn.element, skipBtn.element);
  endWrap.append(adventBtn.element, replayEndBtn.element, menuBtn.element);
  showTransport();

  // Phones unlock sound on the first tap: if the trailer is still waiting when
  // a tap or keypress lands anywhere, that gesture starts it - the closest a
  // browser allows to true autoplay with sound. Skipping still wins: the tap
  // on Skip starts a run that the very same tap's navigation discards.
  const onFirstGesture = () => {
    if (destroyed) return;
    if (phase === 'loading' || phase === 'blocked') void start(0);
  };
  if (autoplay && typeof window !== 'undefined') {
    window.addEventListener('pointerdown', onFirstGesture);
    window.addEventListener('keydown', onFirstGesture);
  }

  // Someone navigated forward over the trailer (settings, a phone call screen
  // and back): the montage stops dead rather than playing underneath, and the
  // end card is waiting when the player comes back.
  const offStopVoice = bus.on('story:stop-voice', () => {
    if (phase !== 'playing' && phase !== 'paused' && phase !== 'loading') return;
    generation += 1;
    clearTimers();
    stopSound();
    phase = 'ended';
    showEndButtons();
    setStatus('Trailer stopped. Replay it, open December Stories, or go back to the menu.');
  });

  return {
    id: 'trailer',
    title: 'December Stories trailer',
    summary: 'The official five-part trailer. It plays by itself; if it does not start, press Play. Skip goes to the menu.',
    element: root,
    focusItems: trailerButtons,
    get focusButtons() {
      return trailerButtons;
    },
    onMount() {
      if (autoplay) void start(0);
    },
    suspend() {
      pausePlayback();
    },
    resume() {
      resumePlayback();
    },
    destroy() {
      destroyed = true;
      generation += 1;
      clearTimers();
      stopSound();
      try {
        offStopVoice?.();
      } catch {
        /* ignore */
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
      }
      root.remove();
    },
  };
}
