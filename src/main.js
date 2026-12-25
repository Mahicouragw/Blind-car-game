/**
 * Application bootstrap.
 *
 * Wires the pure modules (story, race, physics, settings, gestures) to the
 * browser adapters (WebGL, Web Audio, Web Speech, DOM) and owns the screen
 * controller. Everything the player can reach goes through `screens`.
 *
 * @module main
 */

import { bus } from './core/bus.js';
import { createMusicDirector } from './core/musicDirector.js';
import { createGameState, SCREEN } from './core/gameState.js';
import { createAudio } from './core/audio.js';
import { createSpeech } from './a11y/speech.js';
import { SPEECH_PRIORITY } from './a11y/speechQueue.js';
import { attachKeyboard } from './input/keyboard.js';
import { createPointerBus } from './input/pointerBus.js';
import { SENSITIVITY_THRESHOLDS, GESTURE_DEFAULTS } from './input/gestures.js';
import { createDrivingInput, DRIVING_ZONE, DRIVING_ROLE, isDownLeftSwipe } from './input/drivingInput.js';
import { createRaceScreen } from './race/raceScreen.js';
import { dirtLevel, WASH_COST } from './race/garage.js';
import { webglAvailable } from './world/scene3d.js';
import { getTrack } from './world/trackData.js';
import { getCar } from './vehicles/carCatalog.js';
import { getLevel, LEVELS, PRACTICE_LEVEL, nextLevel } from './race/levels.js';
import { createScreenManager, createFocusRing, createZoneMap, makeButton, ZONE_ROLE } from './ui/screens.js';
import {
  buildAudioStatusScreen,
  buildCarSelectScreen,
  buildChapterScreen,
  buildAdventScreen,
  buildConfirmScreen,
  buildExitScreen,
  buildGarageScreen,
  buildLevelScreen,
  buildMapScreen,
  buildMenuScreen,
  buildNameScreen,
  buildRecapScreen,
  buildResultsScreen,
  buildSettingsScreen,
  buildTutorialScreen,
  buildVoicePickerScreen,
  createCarPreview,
} from './ui/menuScreens.js';
import { buildStoryScreen } from './ui/storyScreen.js';
import { buildTrailerScreen } from './ui/trailerScreen.js';
import { buildEasyWorldScreen } from './ui/easyWorldScreen.js';
import { christmasDayGreeting } from './story/advent.js';
import { buildFreeRoamScreen } from './ui/freeRoamScreen.js';

const FIRST_RUN_KEY = 'vettaru.firstrun.v1';

export function bootApp(config = {}) {
  const canvas = config.canvas ?? document.getElementById('scene');
  const host = config.host ?? document.getElementById('screen-host');
  const overlay = config.overlay ?? document.getElementById('race-overlay');
  const liveRegion = config.liveRegion ?? document.getElementById('live-region');
  const gestureLayer = config.gestureLayer ?? document.getElementById('gesture-layer');

  // ------------------------------------------------------------- subsystems
  const gameState = createGameState({ storage: config.storage });
  const speech = createSpeech({
    getSettings: () => gameState.settings,
  });
  speech.attach(liveRegion);
  speech.setEnabled(gameState.settings.talkback !== false);

  const audio = createAudio({ getSettings: () => gameState.settings });
  const track = getTrack();

  // Music follows the scene rather than being started by each screen, so the six
  // full-length beds are mapped in one place and two screens cannot fight over
  // the same channel. The race screen is not a bus screen, so it is driven
  // explicitly from beginRace below.
  const musicDirector = createMusicDirector({
    audio,
    events: bus,
    getSettings: () => gameState.settings,
  });

  const drivingInput = createDrivingInput({ keyboard: null });
  const keyboard = attachKeyboard(typeof window !== 'undefined' ? window : null, {
    allowInField: (e) => {
      const t = e.target;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    },
  });

  // Tutorial harness: records which gestures the player has actually performed,
  // so "controls understood" is earned rather than assumed.
  const tutorialHarness = createTutorialHarness();

  // ----------------------------------------------------------- zone defaults
  let defaultZone = { id: 'background', role: ZONE_ROLE.MENU, immediateTap: true, allowSwipe: true };
  const screens = createScreenManager({
    host,
    speech,
    audio,
    get defaultZone() {
      return defaultZone;
    },
  });

  let focusRing = null;
  let pauseRing = null;
  /**
   * Hit-test map for whichever menu panel is currently floating over the game
   * (the race menu or the quick menu). Without it, taps on the panel fell
   * through to the focused item and "Repair" pressed "Go back" - and swipes on
   * the panel never reached the recognizer at all. The panel sits UNDER the
   * gesture layer (pointer-events: none) and is operated the same way every
   * screen is: swipes move the ring, a tap confirms the current cursor.
   */
  let panelZoneMap = null;
  let quickMenuRing = null;
  let raceScreen = null;
  let carPreview = null;
  let previewRaf = null;
  let storyReturnChapter = null;
  let lastRaceLevel = null;
  let lastRaceOptions = {};

  // ---------------------------------------------------------------- pointers
  function applyGestureSensitivity() {
    const preset = SENSITIVITY_THRESHOLDS[gameState.settings.gestureSensitivity] ?? {};
    pointerBus.recognizer.setThresholds({ ...GESTURE_DEFAULTS, ...preset });
  }
  const pointerBus = createPointerBus({
    element: gestureLayer,
    zoneAt: (x, y) => {
      // A floating menu panel owns the touch wherever one of its buttons is.
      if (panelZoneMap) {
        const z = panelZoneMap.zoneAt(x, y);
        if (z?.element) return z;
        // Taps between buttons activate the focused option - the behaviour the
        // panel announces when it opens.
        return { id: 'panelBackground', role: ZONE_ROLE.MENU, immediateTap: true };
      }
      if (raceScreen && !raceScreen.state.paused) {
        // While racing the whole layer is the driving surface. HUD controls sit
        // ABOVE this layer in CSS and receive native pointer events, so they
        // never reach the recognizer and can never be mistaken for a gesture.
        return DRIVING_ZONE;
      }
      if (screens.current?.playing && !quickMenuRing) return screens.current.zone;
      const zone = screens.zoneAt(x, y);
      if (zone) return zone;
      return defaultZone;
    },
  }).attach();
  applyGestureSensitivity();

  // DRIVING_ZONE is imported from drivingInput rather than redeclared here: the
  // handlers that decide whether a gesture is a driving gesture, and the zone
  // that says "this is the driving surface", have to agree, and keeping a second
  // copy of this object is how they stopped agreeing once already.
  //
  // This file compares gesture zones against ZONE_ROLE.DRIVING (from ui/screens)
  // while drivingInput compares against DRIVING_ROLE. Two spellings of one
  // contract, so check them at boot: if they drift, every driving gesture is
  // silently ignored and the game becomes unplayable by touch while the test
  // suite stays green.
  if (ZONE_ROLE.DRIVING !== DRIVING_ROLE) {
    throw new Error(
      `Driving zone role mismatch: ui/screens says "${ZONE_ROLE.DRIVING}", input/drivingInput says "${DRIVING_ROLE}". ` +
        'Driving gestures would be ignored. Make them the same string.',
    );
  }

  // --------------------------------------------------- press feedback (every button)
  //
  // The brief asks for a sound effect for every action and for the game to talk
  // back the button that was actually pressed - "exit game, main menu, settings
  // like that, where I am to press that button" - and only that: the current
  // present announcement, never a queue of old ones.
  //
  // ONE delegated listener covers every button in the game (menus, settings
  // rows, the pause panel, the HUD) however it was pressed: tap, click or
  // Enter. It runs in the capture phase so the label is spoken BEFORE the
  // button's own action speaks; whatever the action then says supersedes it,
  // which is exactly the "only the present" rule.

  /**
   * Speak a fixed phrase through its AI voice FILE when one exists; device
   * speech synthesis is only the fallback. The brief prefers real files over
   * Web-API-generated speech, and playing both would say every line twice -
   * so exactly one of the two ever runs.
   */
  function speakCue(text, voiceName, opts = {}) {
    const volume = Number.isFinite(gameState.settings.speechVolume) ? gameState.settings.speechVolume : 1;
    const hasSample = !!voiceName && audio.ready && audio.buffers?.has(voiceName);
    if (hasSample && volume > 0) {
      speech.mirror?.(text);
      audio.play(voiceName, { group: 'voice', volume: Math.max(0, Math.min(1, volume)) });
      return true;
    }
    if (volume <= 0) {
      speech.mirror?.(text);
      return true;
    }
    return speech.say(text, opts);
  }

  /** Fixed phrases that have their own AI voice clip. */
  const PHRASE_SAMPLES = {
    'Main menu': 'voice-main-menu',
    'Exit game': 'voice-exit-game',
    Settings: 'voice-settings',
    'Game TalkBack settings': 'voice-settings',
    'Resume the race': 'voice-resumed',
  };

  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target?.closest?.('button');
      if (!btn || btn.disabled) return;
      const label = (
        btn.querySelector('.ui-button-label')?.textContent ||
        btn.dataset.announceLabel ||
        btn.textContent ||
        ''
      )
        .trim()
        .slice(0, 80);
      if (!label) return;
      bus.emit('ui:press', { label });
    },
    true,
  );

  bus.on('ui:press', ({ label } = {}) => {
    if (!label) return;
    audio.play('ui-click', { group: 'sfx', volume: 0.5 });
    const line = /[.!?]$/.test(label) ? label : `${label}.`;
    // Essential: pressing a button is the accessibility surface itself, so the
    // label is heard even with game chatter off - a blind player must always
    // know where they just pressed.
    const opts = {
      priority: SPEECH_PRIORITY.HIGH,
      essential: true,
      key: 'uiPress',
      cooldownMs: 250,
      ttlMs: 2500,
      interrupt: true,
    };
    const sample = PHRASE_SAMPLES[label];
    if (sample && speakCue(line, sample, opts)) return;
    speech.say(line, opts);
  });

  // ------------------------------------------------------------ gesture map
  //
  // The focus ring that gestures and keys should drive right now:
  // - racing: nothing (the pause panel is its own ring, and the menu behind the
  //   race MUST NOT be reachable - it used to announce menu options mid-race);
  // - paused: the pause panel's ring;
  // - otherwise: the mounted screen's ring.
  function activeRing() {
    if (quickMenuRing) return quickMenuRing;
    if (screens.current?.playing) return null;
    if (raceScreen) return raceScreen.state.paused ? pauseRing : null;
    return screens.current?.focusRing ?? focusRing;
  }

  function routePlayGesture(type, d) {
    const screen = screens.current;
    if (quickMenuRing || !screen?.playing) return false;
    return screen.handleGesture?.(type, d) ?? false;
  }
  bus.on('gesture:pressStart', d => { unlockAudio(); routePlayGesture('pressStart', d); });
  bus.on('gesture:pressEnd', d => routePlayGesture('pressEnd', d));
  bus.on('race:hornStarted', () => { if (raceScreen && !raceScreen.state.paused) audio.horn.start(); });
  bus.on('race:hornStopped', () => audio.horn.stop());

  bus.on('gesture:tap', (d) => {
    unlockAudio();
    if (routePlayGesture('tap', d)) return;
    // While racing the driving surface is the brake (drivingInput.js). Taps
    // never select anything over a moving car.
    if (raceScreen && !raceScreen.state.paused) return;
    // The player's rule, twice stated: "single tap, anywhere, and the item the
    // CURSOR is on is the one selected - never some other item under my
    // finger." A tap confirms and re-says the cursor; it never moves the
    // selection and never activates. Double tap activates.
    activeRing()?.announceCurrent?.();
  });

  bus.on('gesture:tapSuperseded', () => {
    // The first tap of a double (or triple) tap already read the cursor aloud,
    // and the multi-tap meaning arrives next with its own speech. Cut the tap's
    // announcement now, or the player hears the label twice: once from the tap
    // and once from the press ("Continue... Continue."), with the reply buried
    // underneath. A newer gesture always owns the ears.
    speech.stop();
  });

  bus.on('gesture:doubleTap', (d) => {
    unlockAudio();
    if (routePlayGesture('doubleTap', d)) return;
    // While racing, the driving surface's double tap is the brake.
    if (raceScreen && !raceScreen.state.paused) return;
    // The player asked for this explicitly: double tap takes you to whatever
    // the cursor is on - it ACTIVATES the selected control.
    const ring = activeRing();
    if (ring?.activate()) return;
    if (d.zone?.element) d.zone.element.click();
  });

  bus.on('gesture:twoFingerTap', (d) => {
    unlockAudio();
    routePlayGesture('twoFingerTap', d);
  });

  bus.on('gesture:tripleTap', (d) => {
    if (routePlayGesture('tripleTap', d)) return;
    // Requirement 12: three quick taps must never start a race. The Start Race
    // control is a non-immediate zone, so three taps produce this event and
    // zero activations. We say so rather than staying silent.
    if (d.zone?.role === ZONE_ROLE.MENU) {
      speech.say('Three quick taps do nothing on purpose, so a race can never start by accident. Single tap selects, double tap activates.', {
        priority: SPEECH_PRIORITY.HIGH,
        key: 'tripleExplained',
        cooldownMs: 4000,
      });
    }
  });

  // ---- the "go back" flick: up, then left (or one up-and-left diagonal) ----
  // The player asked for this after taps failed them: "after swiping up,
  // without any delay, swipe left - that should take it back." Tracked here,
  // not in the recognizer, so the same two ordinary swipes keep meaning
  // "move" on their own and only the pair (within 450 ms) is the back gesture.
  let lastSwipe = { dir: null, at: -Infinity };

  /** "Get me out of here": close the open menu, else leave the screen. */
  function goBack() {
    if (quickMenuRing) {
      closeQuickMenu();
      return;
    }
    if (raceScreen) {
      // From driving there is no parent screen - the way back is the race menu
      // (it holds Go back, Main menu, Exit). From the menu, back resumes.
      if (raceScreen.state.paused) resumeRace();
      else pauseRace('race-menu');
      return;
    }
    if (screens.current?.handleGesture) {
      if (screens.current.isMenu) screens.current.closeMenu();
      else screensApi.gotoMenu();
      return;
    }
    screens.back();
  }

  bus.on('gesture:swipe', (d) => {
    unlockAudio();
    const zone = d.zone;
    if (zone?.role === ZONE_ROLE.CAR_BROWSER) {
      const screen = screens.current;
      if (screen?.browse) {
        screen.browse(d.direction === 'left' ? -1 : 1);
        tutorialHarness.record('menuNavigated');
      }
      return;
    }
    // Back: an up-and-left diagonal, or an up flick followed at once by a left.
    // In Explore House the PAIR is exempt: swipe up steps forward and a quick
    // swipe left turns, which is ordinary walking, not leaving. The one-stroke
    // diagonal still goes back everywhere.
    const upLeft = (d.dx ?? 0) <= -24 && (d.dy ?? 0) <= -24;
    const roamPlay = d.zone?.id === 'roam-play';
    const upThenLeft = !roamPlay && lastSwipe.dir === 'up' && d.direction === 'left' && Date.now() - lastSwipe.at < 450;
    lastSwipe = { dir: d.direction, at: Date.now() };
    if (upLeft || upThenLeft) {
      lastSwipe = { dir: null, at: -Infinity };
      goBack();
      return;
    }
    // Down and left opens the menu everywhere: the race menu while racing, the
    // quick menu anywhere else.
    if (isDownLeftSwipe(d)) {
      if (screens.current?.handleGesture && !raceScreen) screens.current.openMenu();
      else if (raceScreen && !raceScreen.state.paused) pauseRace('race-menu');
      else if (!raceScreen && !quickMenuRing) openQuickMenu();
      return;
    }
    if (routePlayGesture('swipe', d)) return;
    // Everything else moves the focus ring - the cursor the player speaks of.
    const ring = activeRing();
    if (!ring) return;
    if (d.direction === 'up') ring.move(-1);
    else if (d.direction === 'down') ring.move(1);
    else if (d.direction === 'left') ring.move(-1);
    else if (d.direction === 'right') ring.move(1);
    tutorialHarness.record('menuNavigated');
  });

  bus.on('gesture:doubleTapHold', (d) => {
    unlockAudio();
    if (routePlayGesture('doubleTapHold', d)) return;
    // While racing, the driving surface owns this gesture: double-tap-and-hold
    // sounds the recorded horn, never the handbrake.
    // It must never open a menu over a moving car. The race menu is the
    // down-and-left swipe, and the pause menu is Escape, P, or the Pause button.
    if (raceScreen && !raceScreen.state.paused) return;
    // The documented way into Game TalkBack settings from anywhere, and the
    // accessible alternative is F1 (see input/keyboard.js).
    if (d.zone?.doubleTapHoldTarget || d.zone?.role === ZONE_ROLE.SETTINGS_HOTSPOT || d.zone?.role === ZONE_ROLE.DRIVING) {
      screensApi.openSettings();
      tutorialHarness.record('openedSettings');
      return;
    }
    if (!raceScreen || raceScreen.state.paused) {
      screensApi.openSettings();
      tutorialHarness.record('openedSettings');
    }
  });

  // The recognizer emits longPressStart/longPressEnd; `longPress` on its own was
  // never a thing, so this alternative route into the voice settings was dead and
  // only the double-tap-and-hold worked.
  bus.on('gesture:longPressStart', (d) => {
    if (routePlayGesture('longPressStart', d)) return;
    if (d.zone?.role === ZONE_ROLE.SETTINGS_HOTSPOT) {
      screensApi.openSettings();
      tutorialHarness.record('openedSettings');
    }
  });

  bus.on('gesture:circle', (d) => {
    tutorialHarness.record('uturned');
    if (!raceScreen || raceScreen.state.paused) routePlayGesture('circle', d);
  });
  bus.on('gesture:pressStart', () => tutorialHarness.record('accelerated'));
  bus.on('gesture:pressEnd', () => tutorialHarness.record('coasted'));
  bus.on('gesture:tap', (d) => {
    // A single tap on the driving surface brakes (and announces "Brake").
    if (d.zone?.role === ZONE_ROLE.DRIVING) tutorialHarness.record('braked');
  });
  bus.on('gesture:doubleTap', (d) => {
    // A quick double tap brakes too - the play-tested mapping.
    if (d.zone?.role === ZONE_ROLE.DRIVING) tutorialHarness.record('braked');
  });
  bus.on('gesture:doubleTapHold', (d) => {
    if (d.zone?.role === ZONE_ROLE.DRIVING) tutorialHarness.record('horned');
  });
  bus.on('gesture:dragEnd', (d) => {
    // `dragEnd` carries `dx`, not `totalDx`. Reading a field that does not exist
    // made this always false, so the tutorial never recorded "steered" and
    // chapter seven stayed locked no matter how well the player drove.
    if (d.zone?.role === ZONE_ROLE.DRIVING && Math.abs(d.dx ?? 0) > 24) tutorialHarness.record('steered');
  });

  // ---------------------------------------------------------- keyboard map
  bus.on('key:activate', () => { unlockAudio(); activeRing()?.activate(); });
  bus.on('key:down', d => {
    unlockAudio();
    if (!quickMenuRing) screens.current?.handleKey?.('down', d);
  });
  bus.on('key:up', d => { if (!quickMenuRing) screens.current?.handleKey?.('up', d); });
  bus.on('key:nextFocus', () => activeRing()?.move(1));
  bus.on('key:back', () => goBack());
  bus.on('key:repeatLastAnnouncement', () => speech.repeat());
  bus.on('key:openVoiceSettings', () => screensApi.openSettings());
  bus.on('key:toggleMuteGuidance', () => {
    const on = !gameState.settings.talkback;
    gameState.setSettingValue('talkback', on);
    speech.sayEssential(on ? 'Game TalkBack is on.' : 'Game TalkBack is off. This settings screen keeps speaking. Press F1 to turn it back on.');
  });
  bus.on('key:pause', () => {
    if (screens.current?.playing) screens.current.openMenu();
    else if (raceScreen) pauseRace();
  });

  function unlockAudio() {
    if (gameState.session.audioUnlocked) return;
    gameState.session.audioUnlocked = true;
    audio.unlock().then(async (ok) => {
      if (!ok) {
        if (typeof document !== 'undefined' && !document.hidden && screens.current?.id !== 'exit') speech.sayEssential(audio.status().message);
        return;
      }
      if (!document.hidden && screens.current?.id !== 'exit') musicDirector.resume();
      const res = await audio.loadAll();
      const status = audio.status();
      if (!status.ok && typeof document !== 'undefined' && !document.hidden && screens.current?.id !== 'exit') speech.sayEssential(status.message);
      void res;
    });
  }

  // ------------------------------------------------------------- screen API
  // NOTE: spreading `screens` would copy its `current` GETTER as a frozen
  // value (null at construction time), so the live properties are re-declared.
  /**
   * End the previous screen's narration before building the next one.
   *
   * A screen speaks as it is built, so this has to happen BEFORE the builder runs
   * or it would throw away the new screen's own opening lines. Without it, a
   * story passage still queued when the player moved on kept playing over the
   * next screen - the game announcing the previous thing while you are already
   * doing the next one.
   */
  function endPreviousSpeech() {
    speech?.stop?.();
    // A recorded story line is not synthesis, so speech.stop() cannot reach
    // it: the story screen listens for this and silences its voice player.
    bus.emit('story:stop-voice', {});
  }

  const screensApi = {
    get current() {
      return screens.current;
    },
    get zoneMap() {
      return screens.zoneMap;
    },
    zoneAt: (x, y) => screens.zoneAt(x, y),
    mount: (...args) => screens.mount(...args),
    remeasure: () => screens.remeasure(),
    clearStack: () => screens.clearStack(),
    openEasyWorld(area = 'ground') {
      endPreviousSpeech();
      stopPreview();
      if (quickMenuRing) closeQuickMenu();
      screens.clearStack();
      const screen = buildEasyWorldScreen({
        area, gameState, screens: screensApi, speech, audio,
        onControlsChanged: changed => {
          if (screens.current === changed) rebuildFocus(changed);
        },
      });
      mount(screen, { replace: true });
    },
    openFreeRoam() {
      endPreviousSpeech();
      stopPreview();
      if (quickMenuRing) closeQuickMenu();
      screens.clearStack();
      const screen = buildFreeRoamScreen({
        gameState, screens: screensApi, speech, audio,
        onControlsChanged: changed => {
          if (screens.current === changed) rebuildFocus(changed);
        },
      });
      mount(screen, { replace: true });
    },
    gotoMenu() {
      endPreviousSpeech();
      stopPreview();
      screens.clearStack();
      mountMenu();
    },
    back() {
      const prev = screens.back();
      if (!prev) mountMenu();
      else rebuildFocus(prev);
      return prev;
    },
    openStory(chapterId) {
      endPreviousSpeech();
      stopPreview();
      storyReturnChapter = chapterId;
      const screen = buildStoryScreen({ gameState, screens: screensApi, speech, audio, chapterId });
      mount(screen);
      return screen;
    },
    openChapterList() {
      endPreviousSpeech();
      stopPreview();
      mount(buildChapterScreen({ gameState, screens: screensApi }));
    },
    openAdventList() {
      endPreviousSpeech();
      stopPreview();
      mount(buildAdventScreen({ gameState, screens: screensApi }));
    },
    openTrailer(opts = {}) {
      endPreviousSpeech();
      stopPreview();
      mount(buildTrailerScreen({
        gameState,
        screens: screensApi,
        speech,
        audio,
        autoplay: opts.autoplay ?? true,
        onDone: onTrailerDone,
      }));
    },
    openGarage(keepId) {
      endPreviousSpeech();
      const screen = buildGarageScreen({ gameState, screens: screensApi, speech, audio, keepId });
      // The first open stacks on top of wherever the player came from, so Back
      // returns there. A rebuild after a purchase REPLACES the previous garage
      // instead, so the stack does not grow one layer per coin spent.
      mount(screen, keepId ? { replace: true, silent: true } : {});
      return screen;
    },
    openCarSelect() {
      endPreviousSpeech();
      const screen = buildCarSelectScreen({ gameState, screens: screensApi, speech, audio });
      mount(screen);
      startPreview(screen);
      return screen;
    },
    openSettings() {
      endPreviousSpeech();
      const screen = buildSettingsScreen({
        gameState,
        screens: screensApi,
        speech,
        audio,
        onSettingsChanged: (key, value) => {
          if (key === 'gestureSensitivity') applyGestureSensitivity();
          if (key === 'speechRate' || key === 'speechVolume' || key === 'speechPitch') audio.setVolumes();
          if (key === 'textScale') document.documentElement.style.setProperty('--text-scale', String(value));
          if (key === 'talkback') {
            speech.setEnabled(value !== false);
            bus.emit('speech:talkback', { on: !!value });
          }
        },
      });
      mount(screen);
      return screen;
    },
    openTutorial(opts = {}) {
      endPreviousSpeech();
      const screen = buildTutorialScreen({ gameState, screens: screensApi, speech, audio, tutorialHarness });
      mount(screen);
      if (opts.returnToStory) storyReturnChapter = storyReturnChapter;
      return screen;
    },
    openLevelSelect() {
      endPreviousSpeech();
      stopPreview();
      mount(buildLevelScreen({ gameState, screens: screensApi }));
    },
    openMap() {
      endPreviousSpeech();
      stopPreview();
      mount(buildMapScreen({ screens: screensApi, speech, track }));
    },
    openRecap() {
      endPreviousSpeech();
      stopPreview();
      mount(buildRecapScreen({ gameState, screens: screensApi, speech }));
    },
    openAudioStatus() {
      endPreviousSpeech();
      stopPreview();
      mount(buildAudioStatusScreen({ screens: screensApi, speech, audio }));
    },
    openExit() {
      endPreviousSpeech();
      stopPreview();
      // The play-test: "after closing the game the game music is still playing -
      // fix this". Saying goodbye must silence the game: the music bed, the
      // scene ambience loops and the music bus all stop together.
      musicDirector.stop();
      audio.stopAll();
      screens.clearStack();
      mount(buildExitScreen({ gameState, screens: screensApi, speech, audio }), { replace: true });
    },
    editHeroName() {
      mount(buildNameScreen({ screens: screensApi, speech, gameState }));
    },
    pickVoice() {
      mount(buildVoicePickerScreen({ screens: screensApi, speech, gameState }));
    },
    confirmReset() {
      mount(
        buildConfirmScreen({
          screens: screensApi,
          speech,
          title: 'Reset all progress',
          message:
            'This erases your story chapters, your driver level, your coins, your selected car and your accessibility settings, and it cannot be undone. Are you sure?',
          confirmLabel: 'Yes, erase everything',
          onConfirm: () => {
            gameState.reset();
            tutorialHarness.reset();
            speech.sayEssential('All progress erased. A new game has started.');
            screensApi.gotoMenu();
          },
        })
      );
    },

    /** Start a race from the menu or level select. */
    startRace(level, opts = {}) {
      const lvl = level ?? lastRaceLevel ?? getLevel(gameState.nextLevelId());
      if (opts.restart) lastRaceLevel = lvl;
      else lastRaceLevel = lvl;
      beginRace(lvl);
    },

    /** Story handoff to a real race. Chapters 6 and 7 are choice-driven and no longer use it; kept for future chapters. */
    startRaceFromStory(chapterId) {
      storyReturnChapter = chapterId;
      if (!gameState.save.controlsUnderstood) {
        speech.sayCritical(
          'This story race needs the controls to be understood first, and the tutorial is not complete yet. Let us go back to the lesson. Nothing is lost; your story progress is saved.'
        );
        gameState.syncStory();
        screensApi.openTutorial();
        return;
      }
      beginRace(getLevel(1), { fromStory: true, chapterId });
    },
  };

  // ------------------------------------------------------------- race flow
  function beginRace(level, opts = {}) {
    lastRaceLevel = level; lastRaceOptions = opts;
    // If WebGL is unavailable the race cannot be rendered, and the honest thing
    // is to say so rather than to show a black screen or pretend it started.
    if (!webglAvailable()) {
      speech.sayCritical(
        'This browser cannot create a WebGL context, so the 3D race cannot be drawn. The story, the settings, the gesture tutorial and your saved progress all still work. To race, open the game in Chrome on Android or in a current desktop browser with hardware acceleration enabled.'
      );
      screensApi.openAudioStatus();
      return;
    }
    stopPreview();
    musicDirector.playTrack('music-race');
    const car = gameState.car;
    host.hidden = true;
    canvas.hidden = false;
    overlay.hidden = false;
    gestureLayer.classList.add('is-driving');

    defaultZone = DRIVING_ZONE;
    raceScreen = createRaceScreen({
      canvas,
      overlay,
      track,
      level,
      playerCar: car,
      gameState,
      speech,
      audio,
      drivingInput,
      getCar,
      quality: pickQuality(),
      onFinish: (result) => endRace(result, level, opts),
      onRetryNeeded: () => pauseRace('retry'),
      onAbort: () => abortRace(level, opts),
    });
    raceScreen.hud.pauseButton.addEventListener('click', () => pauseRace());
    raceScreen.start();
    bus.emit('race:start', { levelId: level.id, carId: car.id });
  }

  function pickQuality() {
    // Mobile-first: default to medium, drop to low on small or slow devices.
    const cores = navigator.hardwareConcurrency ?? 4;
    const small = Math.min(window.innerWidth, window.innerHeight) < 480;
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    if ((coarse && small) || cores <= 4) return 'low';
    if (cores >= 8) return 'high';
    return 'medium';
  }

  /**
   * Mount a floating menu panel UNDER the gesture layer and hand back its
   * focus ring. The panel is `pointer-events: none` (see styles/main.css): the
   * recognizer owns every touch, the zone map hit-tests which button is under
   * the finger, and swipes move the ring - exactly like every screen. That is
   * what makes its buttons truly tappable instead of "the focused one wins".
   */
  function mountMenuPanel(panel, buttons) {
    for (const b of buttons) panel.appendChild(b.element);
    overlay.appendChild(panel);
    overlay.hidden = false;
    panelZoneMap = createZoneMap(panel, null, gestureLayer);
    panelZoneMap.rebuild();
    screens.remeasure();
    const ring = createFocusRing(buttons, { speech, audio });
    panel.querySelector('button')?.focus();
    return ring;
  }

  /** Remove whichever menu panel is up and return hit-testing to the game. */
  function dismissPanel(panel) {
    panel?.remove();
    panelZoneMap = null;
  }

  /**
   * The QUICK MENU. The "swipe down and left" gesture opens this from anywhere
   * in the game that is not a race - chapters, garage, story, settings - so the
   * menu is never more than one gesture away. It speaks where you are and the
   * handful of things you most often want.
   */
  function openQuickMenu() {
    if (raceScreen || quickMenuRing) return;
    screens.current?.suspend?.();
    const panel = document.createElement('div');
    panel.className = 'pause-panel';
    panel.id = 'pause-panel';
    panel.innerHTML = '<h2 class="pause-title">Menu</h2>';
    const buttons = [
      makeButton({
        label: 'Go back and close this menu',
        hint: 'Return to where you were',
        className: 'ui-button-primary',
        onActivate: () => closeQuickMenu(),
      }),
      makeButton({
        label: 'Where am I',
        hint: 'The screen you are on',
        onActivate: () => {
          const cur = screens.current;
          speech.sayEssential(`You are in ${cur?.title ?? 'the game'}.${cur?.summary ? ` ${cur.summary}` : ''}`, {
            key: 'whereAmI',
            cooldownMs: 0,
          });
        },
      }),
      makeButton({
        label: 'Coins',
        hint: 'How many coins you have',
        onActivate: () => {
          const coins = gameState.save.coins ?? 0;
          speech.sayEssential(`You have ${coins} ${coins === 1 ? 'coin' : 'coins'}.`, { key: 'coins', cooldownMs: 0 });
        },
      }),
      makeButton({
        label: 'Experience level',
        hint: 'Your driver level',
        onActivate: () => {
          speech.sayEssential(`You are driver level ${gameState.save.level ?? 1}.`, { key: 'xp', cooldownMs: 0 });
        },
      }),
      makeButton({ label: 'Game TalkBack settings', hint: 'Speech and announcement settings', onActivate: () => screensApi.openSettings() }),
      makeButton({
        label: 'How to play',
        hint: 'Every driving control, spoken',
        onActivate: () => speech.sayEssential(controlsSummary(), { key: 'controls', cooldownMs: 0 }),
      }),
      makeButton({
        label: 'Cars garage',
        hint: 'Look at and buy cars',
        onActivate: () => {
          closeQuickMenu();
          screensApi.openGarage();
        },
      }),
      makeButton({
        label: 'Main menu',
        hint: 'Go to the game main menu',
        onActivate: () => {
          closeQuickMenu();
          screensApi.gotoMenu();
        },
      }),
      makeButton({
        label: 'Exit game',
        hint: 'Says goodbye and closes the session',
        onActivate: () => {
          closeQuickMenu();
          screensApi.openExit();
        },
      }),
    ];
    quickMenuRing = mountMenuPanel(panel, buttons);
    speech.say('Menu.', { priority: 4, essential: true, interrupt: true, replace: true });
    speech.say(
      `${buttons.length} options. ${buttons[0].label} is first. Swipe up or down to move between them, single tap to select, double tap to activate. To go back, swipe up then left.`,
      { priority: 2, essential: true, cooldownMs: 0, replace: true }
    );
  }

  /** Leave the quick menu and go back to whatever the player was doing. */
  function closeQuickMenu() {
    const panel = document.getElementById('pause-panel');
    dismissPanel(panel);
    quickMenuRing = null;
    screens.current?.resume?.();
    if (!raceScreen) overlay.hidden = true;
    audio.play('ui-close', { group: 'sfx', volume: 0.55 });
    speech.say('Menu closed.', { priority: 3, essential: true, key: 'menuClosed', cooldownMs: 600, replace: true });
    focusRing?.apply?.();
  }

  /**
   * The RACE MENU. Reached by the Pause button, Escape, P, or the "swipe down
   * and left" gesture. The race is paused behind it. The item list is the one
   * the player asked for: where am I, coins, experience, repair, wash, petrol,
   * settings, garage, how to play, go back, main menu, exit.
   *
   * @param {string} reason 'pause' from the button/key, 'race-menu' from the swipe
   */
  function pauseRace(reason = 'pause') {
    if (!raceScreen || raceScreen.state.paused) return;
    raceScreen.pause();
    audio.play('ui-pause', { group: 'sfx', volume: 0.6 });
    const panel = document.createElement('div');
    panel.className = 'pause-panel';
    panel.id = 'pause-panel';
    panel.innerHTML = '<h2 class="pause-title">Race menu</h2>';
    // Every option is a real, announced, focus-ring-navigable button. Swiping
    // up or down moves between them exactly like in the menus.
    const buttons = [
      makeButton({
        label: reason === 'retry' ? 'Try again' : 'Go back and resume the race',
        hint: reason === 'retry' ? 'Start a new attempt only when you choose' : 'Close this menu and keep driving',
        className: 'ui-button-primary',
        onActivate: () => {
          if (reason !== 'retry') return resumeRace();
          dismissPanel(panel); pauseRing = null; destroyRace(); beginRace(lastRaceLevel, lastRaceOptions);
        },
      }),
      makeButton({
        label: 'Where am I on the track',
        hint: 'Lap, position and race time',
        onActivate: () => {
          speech.sayEssential(describeRacePosition(), { key: 'whereAmI', cooldownMs: 0 });
        },
      }),
      makeButton({
        label: 'Coins',
        hint: 'How many coins you have',
        onActivate: () => {
          const coins = gameState.save.coins ?? 0;
          speech.sayEssential(`You have ${coins} ${coins === 1 ? 'coin' : 'coins'}.`, { key: 'coins', cooldownMs: 0 });
        },
      }),
      makeButton({
        label: 'Experience level',
        hint: 'Your driver level',
        onActivate: () => {
          speech.sayEssential(`You are driver level ${gameState.save.level ?? 1}.`, { key: 'xp', cooldownMs: 0 });
        },
      }),
      makeButton({
        label: 'Repair',
        hint: 'Repairs the car for 8 coins',
        onActivate: () => {
          const save = gameState.save;
          const coins = save.coins ?? 0;
          if (coins < 8) {
            speech.sayEssential(`Not enough coins. A repair costs 8 coins and you have ${coins}.`, { key: 'repair', cooldownMs: 0 });
            return;
          }
          save.coins = coins - 8;
          save.grime = 0;
          gameState.persist();
          speech.sayEssential(`Car repaired. 8 coins spent, ${save.coins} left.`, { key: 'repair', cooldownMs: 0 });
          audio.play('ui-confirm', { group: 'sfx', volume: 0.5 });
        },
      }),
      makeButton({
        label: 'Go for a wash',
        hint: 'Washes the car clean',
        onActivate: () => {
          const save = gameState.save;
          const cost = WASH_COST;
          const coins = save.coins ?? 0;
          if (coins < cost) {
            speech.sayEssential(`Not enough coins. A wash costs ${cost} coins and you have ${coins}.`, { key: 'wash', cooldownMs: 0 });
            return;
          }
          save.coins = coins - cost;
          save.grime = 0;
          gameState.persist();
          speech.sayEssential(`Car washed clean. ${cost} coins spent, ${save.coins} left.`, { key: 'wash', cooldownMs: 0 });
          audio.play('ui-confirm', { group: 'sfx', volume: 0.5 });
        },
      }),
      makeButton({
        label: 'Petrol',
        hint: 'The fuel level',
        onActivate: () => {
          speech.sayEssential('The tank is full. There is no fuel use during a race.', { key: 'petrol', cooldownMs: 0 });
        },
      }),
      makeButton({ label: 'Game TalkBack settings', hint: 'Speech and announcement settings', onActivate: () => screensApi.openSettings() }),
      makeButton({
        label: 'Cars garage',
        hint: 'Leaves the race and opens the garage',
        onActivate: () => {
          dismissPanel(panel);
          pauseRing = null;
          raceScreen.abort('player');
          screensApi.openGarage();
        },
      }),
      makeButton({
        label: 'How to play',
        hint: 'Every driving control, spoken',
        onActivate: () => speech.sayEssential(controlsSummary(), { key: 'controls', cooldownMs: 0 }),
      }),
      makeButton({
        label: 'Main menu',
        hint: 'Abandons the race and returns to the menu',
        className: 'ui-button-danger',
        onActivate: () => {
          dismissPanel(panel);
          pauseRing = null;
          raceScreen.abort('player');
        },
      }),
      makeButton({
        label: 'Exit game',
        hint: 'Says goodbye and closes the session',
        onActivate: () => {
          dismissPanel(panel);
          pauseRing = null;
          raceScreen.abort('player');
          screensApi.openExit();
        },
      }),
    ];
    for (const b of buttons) panel.appendChild(b.element);
    overlay.appendChild(panel);
    panelZoneMap = createZoneMap(panel, null, gestureLayer);
    panelZoneMap.rebuild();
    screens.remeasure();
    pauseRing = createFocusRing(buttons, { speech, audio });
    const first = buttons[0].label;
    // "Paused." comes from its AI voice clip when available; the options list is
    // dynamic text and is always synthesised. One clip, one line, no doubles.
    if (reason === 'retry') {
      speech.say('The car is stopped after a crash or missed turn. Choose Try again when you are ready.', { priority: 4, essential: true, hardInterrupt: true, replace: true });
    } else if (reason === 'race-menu') {
      speech.say('Race menu.', { priority: 4, essential: true, interrupt: true, replace: true });
    } else {
      speakCue('Paused.', 'voice-paused', { priority: 4, essential: true, interrupt: true, replace: true });
    }
    speech.say(`${buttons.length} options. ${first} is first. Swipe up or down to move between them, single tap to select, double tap to activate. ${reason === 'retry' ? 'The game will not restart automatically.' : 'To go back to the race, swipe up then left.'}`, {
      priority: 2,
      essential: true,
      cooldownMs: 0,
      replace: true,
    });
    panel.querySelector('button')?.focus();
  }

  /** Leave the pause panel and go back to driving. */
  function resumeRace() {
    if (!raceScreen || !raceScreen.state.paused) return;
    if (raceScreen.state.awaitingRetry) { speech.sayEssential('Choose Try again to start a new attempt.', { hardInterrupt: true, replace: true }); return; }
    dismissPanel(document.getElementById('pause-panel'));
    pauseRing = null;
    raceScreen.resume();
    audio.play('ui-resume', { group: 'sfx', volume: 0.6 });
    speakCue('Resumed.', 'voice-resumed', { priority: 4, essential: true, interrupt: true });
  }

  function describeRacePosition() {
    if (!raceScreen) return 'There is no race running.';
    const race = raceScreen.race;
    const p = race.player;
    return `You are on lap ${Math.min(p.lap, race.totalLaps)} of ${race.totalLaps}, in position ${p.position} of ${race.racers.length}. Race time so far ${Math.round(race.elapsed)} seconds.`;
  }

  function controlsSummary() {
    return [
      'Press and hold anywhere to accelerate, and release to coast.',
      'Tap once - or twice quickly - to brake. The game says Brake when you do.',
      'Double tap and hold the second tap for over one second to sound the recorded car horn. Release to stop the horn. Keyboard Space still controls the handbrake.',
      'Drag left or right to steer gradually. Hold the drag through the corner. After the turn, let go of the steering: the wheel straightens itself. Then accelerate.',
      'Draw a circle for a U-turn where the track allows it.',
      'Swipe straight down to reverse.',
      'Swipe down and left to open the race menu, with coins, repair, petrol, settings and where you are.',
      'Press R to be placed back on the racing line.',
      'Press Escape, P, or the Pause button to pause and open the menu.',
    ].join(' ');
  }

  function endRace(result, level, opts) {
    const enriched = gameState.recordRaceResult({
      position: result.position,
      fieldSize: result.fieldSize,
      lapsCompleted: result.lapsCompleted,
      totalLaps: result.totalLaps,
      cleanLaps: result.cleanLaps,
      grime: result.grime,
      bestLapTime: result.bestLapTime,
      totalTime: result.totalTime,
      levelId: level.id,
      finished: result.finished,
    });

    destroyRace();

    if (opts.fromStory) {
      // Feed the genuine result back into the story graph.
      gameState.story.setState({
        raceResult: {
          position: result.position,
          fieldSize: result.fieldSize,
          lapsCompleted: result.lapsCompleted,
          won: result.position === 1,
          timeSeconds: result.totalTime,
        },
      });
      gameState.syncStory();
      gameState.story.goto('ch7_result');
      host.hidden = false;
      canvas.hidden = true;
      overlay.hidden = true;
      gestureLayer.classList.remove('is-driving');
      defaultZone = { id: 'background', role: ZONE_ROLE.MENU, immediateTap: true, allowSwipe: true };
      const screen = buildStoryScreen({ gameState, screens: screensApi, speech, audio, chapterId: opts.chapterId ?? 7 });
      mount(screen, { silent: true });
      screen.focusButtons?.length;
      return;
    }

    const screen = buildResultsScreen({
      gameState,
      screens: screensApi,
      speech,
      audio,
      result: { ...result, ...enriched, level, nextLevel: nextLevel(level.id) },
    });
    host.hidden = false;
    canvas.hidden = true;
    overlay.hidden = true;
    gestureLayer.classList.remove('is-driving');
    defaultZone = { id: 'background', role: ZONE_ROLE.MENU, immediateTap: true, allowSwipe: true };
    mount(screen);
  }

  function abortRace(level, opts) {
    destroyRace();
    host.hidden = false;
    canvas.hidden = true;
    overlay.hidden = true;
    gestureLayer.classList.remove('is-driving');
    defaultZone = { id: 'background', role: ZONE_ROLE.MENU, immediateTap: true, allowSwipe: true };
    if (opts?.fromStory) {
      // Fair recovery: an abandoned race is recorded as not finished, and the
      // story offers to run it again rather than pretending it happened.
      gameState.story.goto('ch7_result_none');
      const screen = buildStoryScreen({ gameState, screens: screensApi, speech, audio, chapterId: opts.chapterId ?? 7 });
      mount(screen, { silent: true });
      return;
    }
    speech.say(
      `Race abandoned after ${Math.round(level.laps)} laps were scheduled. Nothing is recorded as finished. You can start it again whenever you like.`,
      { priority: 4, essential: true, interrupt: true }
    );
    void level;
    screensApi.gotoMenu();
  }

  function destroyRace() {
    if (!raceScreen) return;
    raceScreen.destroy();
    raceScreen = null;
    drivingInput.reset();
  }

  // ------------------------------------------------------------- preview 3D
  function startPreview(screen) {
    const previewCanvas = screen?.previewCanvas;
    if (!previewCanvas) return;
    // Check for a WebGL context BEFORE handing the canvas to three.js. Without
    // this guard a browser that cannot create a context throws from inside the
    // renderer, which took the whole car selection screen down: the screen is
    // usable without a picture, and says so.
    if (!webglAvailable()) {
      screen.reportNoPreview?.();
      return;
    }
    carPreview = createCarPreview(previewCanvas, { quality: 'low' });
    const dirt = dirtLevel(gameState.save);
    carPreview.setCar(getCar(screen.currentCar?.id ?? gameState.save.carId), { dirt });
    const onIndex = ({ carId }) => carPreview?.setCar(getCar(carId), { dirt: dirtLevel(gameState.save) });
    bus.on('carSelect:index', onIndex);
    screen._offPreview = () => bus.off('carSelect:index', onIndex);
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      carPreview?.render(dt);
      previewRaf = requestAnimationFrame(tick);
    };
    previewRaf = requestAnimationFrame(tick);
  }

  function stopPreview() {
    if (previewRaf) cancelAnimationFrame(previewRaf);
    previewRaf = null;
    carPreview?.dispose();
    carPreview = null;
  }

  // ----------------------------------------------------------------- mount
  function mount(screen, opts = {}) {
    screens.mount(screen, opts);
    rebuildFocus(screen);
    screen.onMount?.(focusRing);
    return screen;
  }

  function rebuildFocus(screen) {
    const items = screen.focusItems ?? screen.focusButtons ?? [];
    focusRing = createFocusRing(items, { speech, audio });
    screen.focusRing = focusRing;
    screens.remeasure();
  }

  function mountMenu() {
    const screen = buildMenuScreen({ gameState, screens: screensApi, speech, audio });
    // Replace rather than stack: the menu is the root, so whatever was mounted
    // before (including a tutorial screen and its polling timer) is destroyed.
    screens.clearStack();
    mount(screen, { replace: true });
  }

  // ------------------------------------------------------------ first run
  /**
   * The spoken welcome, including every gesture and both routes into the voice
   * settings. Requirement: a player must never have to discover the controls by
   * swiping around, so this runs before any race can be started.
   */
  function firstRunAnnouncement() {
    let seen = false;
    try {
      seen = localStorage.getItem(FIRST_RUN_KEY) === '1';
      localStorage.setItem(FIRST_RUN_KEY, '1');
    } catch {
      seen = false;
    }
    const seasonalGreeting = christmasDayGreeting();
    const lines = [
      'Welcome to Vettaru, The Blind Driver.',
      ...(seasonalGreeting ? [seasonalGreeting] : []),
      'This game has its own spoken guidance called Game TalkBack. It does not need TalkBack or any screen reader on your phone to be switched on.',
      speech.explainStatus(),
      'Controls. Press and hold anywhere on the driving surface to accelerate, and release to coast. Tap once to brake. A quick double tap brakes too. Drag left or right to steer, or swipe left or right once for steering that stays on, and swipe up to straighten. The steering is gradual, never instant. Draw a circle to ask for a U-turn, which the game only performs where the track allows it. On a keyboard, hold the space bar for the handbrake, which makes the car slide.',
      'In menus, swiping up, down, left or right moves the cursor. A single tap anywhere confirms the current selection. Double tap activates it. Swipe left and right on a car preview to browse cars.',
      'Tap twice and hold on the settings area, or press F1 on a keyboard, to open the voice settings at any time. There is also always a button on the menu.',
      'Three quick taps never start a race. That is deliberate.',
      'You can practise all of this in the gesture tutorial, and then on the empty circuit, before any race starts.',
    ];
    speech.say(lines.join(' '), { priority: SPEECH_PRIORITY.CRITICAL, essential: true, cooldownMs: 0, interrupt: true });
    void seen;
  }

  // ------------------------------------------------------------------ start
  document.documentElement.style.setProperty('--text-scale', String(gameState.settings.textScale ?? 1));
  document.documentElement.classList.toggle('talkback-off', !gameState.settings.talkback);
  bus.on('settings:applied', ({ key, settings }) => {
    audio.setVolumes();
    if (key === 'textScale') document.documentElement.style.setProperty('--text-scale', String(settings.textScale));
    document.documentElement.classList.toggle('talkback-off', !settings.talkback);
    screens.remeasure();
  });
  bus.on('progress:levelUp', ({ to }) => {
    audio.play('voice-level-up', { group: 'voice', volume: 1 });
    audio.play('music-high-up', { group: 'music', volume: 0.8 });
    speech.sayCritical(`Level up. You are now driver level ${to}. New cars may be available in the garage.`);
  });

  const inputTimer = setInterval(() => { if (typeof document !== 'undefined' && !document.hidden) pointerBus.tick(); }, 25);
  inputTimer.unref?.();

  mountMenu();
  // The welcome is spoken after the menu is on screen so the player hears both.
  const welcomeDelay = Number.isFinite(config.welcomeDelay) ? config.welcomeDelay : 900;
  const welcomeTimer = setTimeout(announceWelcome, welcomeDelay);
  // The trailer opens itself over the menu shortly after boot and tries to
  // play. Sound needs a first tap on phones, so if the browser blocks it the
  // trailer says so and offers one big Play button instead. Only fires while
  // the player is still on the menu: a fast player who already navigated
  // somewhere is left alone, and the menu keeps a Play trailer button.
  let trailerTimer = null;
  if (config.trailerAutoplay) {
    const trailerDelay = Number.isFinite(config.trailerDelay) ? config.trailerDelay : 800;
    trailerTimer = setTimeout(() => {
      trailerTimer = null;
      if (screens.current?.id === 'menu') screensApi.openTrailer({ autoplay: true });
      else {
        trailerDone = true;
        announceWelcome();
      }
    }, trailerDelay);
  }

  // The trailer owns the opening moment: the spoken welcome waits until the
  // trailer has been shown (or deliberately skipped by a fast player), so the
  // two never talk over each other.
  let trailerDone = !config.trailerAutoplay;
  let welcomeSpoken = false;
  function onTrailerDone() {
    trailerDone = true;
    announceWelcome();
  }
  function announceWelcome() {
    if (document.hidden || screens.current?.id === 'exit') return;
    if (!trailerDone || welcomeSpoken) return;
    welcomeSpoken = true;
    firstRunAnnouncement();
    if (gameState.session.loadRejected?.length) {
      speech.sayEssential(`Some saved data could not be used and was reset: ${gameState.session.loadRejected.join('; ')}.`);
    }
    if (gameState.session.storageWarning) {
      speech.sayEssential(gameState.session.storageWarning);
    }
  }

  function stopForBackground() {
    pointerBus.reset();
    drivingInput.reset();
    if (raceScreen && !raceScreen.state.paused) pauseRace();
    screens.current?.suspend?.();
    musicDirector.suspend();
    audio.setActive(false);
    speech.stop();
  }
  function onVisibility() {
    if (document.hidden) stopForBackground();
    else {
      audio.setActive(true);
      musicDirector.resume();
      screens.current?.resume?.();
    }
  }
  function onPageHide() { gameState.syncStory(); stopForBackground(); }
  function onPageShow() { if (!document.hidden) onVisibility(); }
  window.addEventListener('beforeunload', onPageHide);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  document.addEventListener('visibilitychange', onVisibility);

  /** Tear everything down: timers, listeners, WebGL and audio. */
  function destroy() {
    clearTimeout(welcomeTimer);
    if (trailerTimer) clearTimeout(trailerTimer);
    clearInterval(inputTimer);
    window.removeEventListener('beforeunload', onPageHide);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('visibilitychange', onVisibility);
    musicDirector.destroy();
    audio.setActive(false);
    destroyRace();
    stopPreview();
    screens.destroyAll();
    pointerBus.detach();
    keyboard.detach();
    drivingInput.detach();
    bus.clear();
    speech.stop();
  }

  return {
    destroy,
    gameState,
    speech,
    audio,
    screens: screensApi,
    track,
    get raceScreen() {
      return raceScreen;
    },
    tutorialHarness,
    announceWelcome,
    pointerBus,
    keyboard,
    drivingInput,
    LEVELS,
    PRACTICE_LEVEL,
    SCREEN,
  };
}

/**
 * Records which gestures the player has genuinely performed, so the tutorial
 * and the chapter seven gate are based on evidence rather than on tapping
 * "Finish".
 */
export function createTutorialHarness() {
  const seen = new Set();
  return {
    record(action) {
      if (!action || seen.has(action)) return false;
      seen.add(action);
      bus.emit('tutorial:gesture', { action });
      return true;
    },
    report() {
      return {
        accelerated: seen.has('accelerated'),
        coasted: seen.has('coasted'),
        braked: seen.has('braked'),
        horned: seen.has('horned'),
        steered: seen.has('steered'),
        uturned: seen.has('uturned'),
        openedSettings: seen.has('openedSettings'),
        menuNavigated: seen.has('menuNavigated'),
      };
    },
    has(action) {
      return seen.has(action);
    },
    reset() {
      seen.clear();
    },
    get all() {
      return [...seen];
    },
  };
}

/**
 * Production boot lives in index.html, not here: importing this module must
 * never boot an app as a side effect, or every test that imports it gets a
 * second, invisible game fighting over the same DOM and bus.
 */
