# Easy play: Racing Ground, Forest, City, Christmas Fair, Explore House

These are **new, untimed, spoken mini-game modes**, available from the main menu
without finishing the story or gesture tutorial. The existing Three.js simulation
races, opponents, garage and story remain available; the 3D circuit races now
default to **Easy Race** (below), with the original controls kept as Classic.
The easy areas use a simplified endless route and a high-contrast 2D
visual companion, not a new full 3D open-world engine.

## Easy Race: the 3D circuit races

Applies to every 3D circuit race, including the story races. It is the default
**Driving style**; Classic is one change away in Game TalkBack settings.

- The car **accelerates by itself** from the green light. No holding to move.
- It **slows itself for corners** by the same proven target-speed controller
  the opponents use, at a pace that matches the best opponent on the grid.
- A **strong steering assist follows the racing line**, so the player only
  steers with one finger on top of that help. Releasing the steering lets the
  car centre itself. Yaw damping is strong at speed and fades in slow hairpins
  so tight corners stay turnable.
- **Tap once to brake** any time; the car sets off again on its own.
- **Light barrier or car contact is a bump, not a stop**: felt and heard, but
  only a heavy hit stops the car and offers Try again. Off-track grace is
  nearly doubled, and the assist steers back to the strip by itself.
- Turn guidance grows a **midpoint call at 250 metres** plus coaching with the
  first call ("The car slows itself. Be ready to steer left."). Classic keeps
  exactly the early and 50-metre calls with the original wording.
- Everything else - horn, U-turn, reverse, race menu, pausing - works as in
  Classic, and the starting briefing teaches the one control up front.

## One menu rule, everywhere

- Swipe up, down, left or right to move the cursor.
- **Single tap anywhere confirms and speaks the current cursor item.** It never
  moves selection to a different item under the finger and never activates.
- Double tap anywhere activates the cursor item.
- Down-left opens the local menu; up-left (or up then left promptly) goes back.
- In an area's menu, back resumes play. From play, back returns to the main menu.
- Keyboard: Tab moves menu focus; Enter activates; Escape goes back; P opens the
  area menu. W holds, S stops/strikes, A/D select left/right, Space sits/stands,
  R heals. Swipe up aims at a monster ahead during a fight; at gates it walks
  through (forest entrance, North Gate, Bolt Green, Fair Gate).

Choose **Start** after hearing the introduction. **How to play** in each local
menu reads that area's controls. There is no time limit or tutorial gate.

## Easy Racing Ground

- The car starts driving automatically at a gentle speed.
- Hold **more than three seconds** to accelerate; release and it keeps driving.
- Single tap, or hold one/two seconds and release, to stop and stay stopped.
- The route has spoken junctions with real left, straight and right choices; legs are 350–500 metres. At a multi-road junction, choose left/right with a swipe or A/D, or swipe up / press C to go straight. The car turns automatically at the junction. If only one road is open, it takes that road automatically. If a player reaches a multi-road junction without choosing, the car stops safely and waits rather than crashing. Directions are announced early and again at 50 metres. Forest/city walking guidance is unchanged.
- **Double tap and hold the second press over one second** for a real recorded car horn. Release stops the horn. It is not acceleration or a handbrake; it does not trigger the short-hold stop on release. Single tap still brakes immediately. The first contact brakes for safety; the second contact restores the previous cruise for the compound horn gesture.
- Choose an available road at a multi-road junction before reaching it. The
  actual turn happens automatically at the junction, not at the swipe. An
  unavailable exit is rejected and the valid choice remains selected. If no
  choice is made, the car stops safely at the junction and waits; choosing a
  road resumes automatic driving. No crash or retry is required for a missed
  route choice.
- One coin every 25 metres, with no finite limit on the route. Pickup sounds play
  for every coin; automatic coin speech is silent in the ground to leave room for directions. Where am I reads the total on request.
- Petrol burns with distance, not while paused or stationary. Low fuel is spoken.
  When empty, the car stops and the local menu opens **with Petrol selected**.
  Single tap anywhere still says Petrol; double tap refills it.
- A refill costs five coins. A player with fewer than five gets an explicitly
  announced free emergency refill, preventing a dead end. A full tank is never
  charged twice. Return to play, then hold over three seconds to drive again.

## Forest Adventure

- Hold for half a second to start walking; release to stop. Double tap to sit/stand; holding stands up again.
- Select announced left/right paths with swipes. At an unselected junction, stop
  safely and hear the direction again rather than falling into a hazard.
- Monsters appear ahead, left or right and stop walking. **Single tap attacks
  the announced nearby monster with automatic aim.** Directional swipes may
  still aim, but are not required to make a sword attack work.
- Four real creatures cycle in order — goblin, giant spider, grey wolf, moss
  imp — so the same one never appears twice in a row. Each is announced by
  name with its own description.
- Spiders fall in one sword hit, goblins and wolves in two, moss imps in
  three. Creature health and player health are spoken. Every five seconds an
  undefeated creature strikes: wolves hit hardest (ten damage), spiders and
  imps lightest (six).
- Triple tap heals up to 50 health using one potion. Start with three; at full
  health no potion is wasted. Triple tap does not also trigger the double-tap sit
  action: this play surface defers double tap until the third-tap window closes.
- Defeating a monster gives five coins and **25 XP** toward the existing saved
  player level. Every third defeat during a visit also drops one healing potion
  (bag cap 99). The loot and any level-up are spoken once. Defeating a monster
  cannot reward twice. The local menu reads experience and level.
- Walking also gives coins. At zero health,
  restart safely at the entrance after three seconds; keep the wallet.
- Swipe down walks backward (footsteps guide you); swipe down again for
  forward. Re-walked ground pays nothing twice.
- Swipe up at the forest entrance to walk back through the City Gate. Fights
  play tense music; the forest bed returns when the creature falls.

## City Walk

- Hold/release to walk/stop; double tap to sit/stand; swipe to select paths;
  swipe down walks backward.
- Walk one real map: Harbour Gate, Market Square, the Palace Steps, Bolt Green
  and the North Gate, each announced on arrival.
- Two doorstep shops: the potion shop (left, healing potions 3 coins) and the
  city coin shop (right, 25 coins, earns while you walk). Shops announce side
  and distance; swipe toward one and tap to confirm — a wrong-side swipe never
  enters.
- Tap at the Palace Steps for the herald's quest: drive out three forest
  creatures for twenty bonus coins.
- Swipe up at the North Gate to walk the road to the forest; swipe up at Bolt
  Green in December to enter the Christmas fair.
- Collect coins while walking. No monsters or combat in the city.
- The menu sells healing potions for three coins, and one city coin shop for 25.
  An owned shop earns one extra coin per 30 seconds of city walking, never while
  idle, paused or offline. Ownership cannot be bought twice.
- Menu links open the forest, easy ground, original racing events and garage.
- Optional easy quest: collect ten coins in one visit to any area, with no timer;
  receive ten bonus coins, once per save. Free exploration is never gated by it.

## Christmas Bolt Fair

- Open every real-world December 1st through 31st, with its own menu button
  and a Bolt Green gate in the city. Outside December the gate names the date
  instead of opening — there are no fake doors.
- Walk the fair loop on foot — Fair Gate, Bolt Tree, Gift Stalls, Carol
  Corner — to finish the Starlight Quest for fifteen bonus coins.
- The fair plays the warm family music bed. Swipe up at the Fair Gate to
  return to the city. No timer, no combat.

## Explore House

- True free-roam: a real position and facing on a connected house map —
  main hallway plus living room, bedroom, kitchen and washroom, joined by
  physical doorways. Walk through a doorway to change rooms; nothing teleports.
- Single tap starts/stops walking; hold walks while held; two-finger tap or
  the Stop button stops at once. Swipe left/right to turn (45/90/180 degrees
  in settings, facing announced); swipe up/down to step; circle turns around.
  Turning never moves. Walls, furniture and closed doors are solid and named.
- The narrator announces room entries, nearby doors and furniture by relative
  direction (directly ahead, slightly left, on your right), and names what
  blocks you. Nothing repeats while standing still.
- Double tap collects, opens, or uses the nearest thing in reach — apples in
  three rooms, a wooden chest (5 coins, 2 apples, once), doors — or reads
  orientation when nothing is near. Approaching never collects by itself.
  The Satchel menu speaks what you carry; takes survive reloads. Walking works
  up hunger: the narrator warns when hungry or starving, starving drains
  health, and fainting wakes you at the entrance with no penalty. Eat an apple
  in the Satchel menu for hunger down and a little healing. Triple tap
  repeats the last announcement. Here, Back is one up-and-left stroke, since
  swipe up then left is ordinary walking.
- Turn off Tap to walk and circles in Game TalkBack settings; sensitivity
  (relaxed/standard/swift) forgives or sharpens all gestures at once.
- The main entrance gate leads out to City Walk (Harbour Gate); the Cottage
  Door leads back. The forest road leaves from the city North Gate, so the
  house, city and forest are one connected walk. Menus offer Visit links.
- Keyboard: W/S walk, A/D turn, Space orientation, R use door.

## Saving, sound and lifecycle

All areas share the existing saved coin wallet. Potion inventory, shop ownership
and the quest flags (easy quest, palace quest progress, Starlight Quest)
survive reloads. Current location, fuel and health are
session state; entering an area starts a fresh visit.

Only existing, credited recorded SFX are used: engine, brake, gear change, impacts,
footsteps and UI/pickup recordings. No generated or synthesized sound effects
were added. Spoken text uses the existing speech system.

Exit is mapped to silence, not the fallback menu theme. Backgrounding/pagehide
stops music, ambience, engine and one-shots, including pending/delayed audio.
Foregrounding a play area opens a safe menu instead of resuming movement
unexpectedly. Returning to the Exit screen remains silent. The input recognizer
is ticked every 25 ms so a delayed tap resolves even when no further touch comes.

Tests: `tests/easyWorld.test.mjs` (pure model and recognizer),
`tests/easyWorld.dom.test.mjs` (real application routing, cursor, purchases and
lifecycle), plus audio/music regressions in their existing test files. These are
automated tests, **not a claim of hands-on Android/TalkBack verification**.


## Phone tap regression fix

Android-style Pointer Events normally send `pointerup`, `lostpointercapture`,
`pointerout`, then `pointerleave` when a finger lifts. Leave is **not** a cancel.
The old adapter cancelled every pending tap at that point, so swipes worked but
single/double/triple taps were lost. The adapter now uses pointer capture, ignores
leave, rejects cancellation from a different finger, and listens to **one** event
family (Pointer Events or legacy Touch Events), never both. Legacy touchend uses
`changedTouches`, not the other fingers remaining on screen.

Menu tap chains follow the cursor across physical button boundaries. A 600 ms
window and position-independent taps support a deliberate rhythm. Forest double
tap waits through the third-tap window, so a triple tap only heals. Short taps no
longer start walking or overwrite attack/heal feedback with “Standing”.

## Independent audio controls

Music defaults to **20%**, sound effects (including engine/horn) to **70%**.
Every local game menu has separate Increase/Decrease music volume and
Increase/Decrease sound effects volume buttons, in 5% steps, clamped to 0–100%.
They save immediately; the main settings screen has the same independent controls.
**Speech never ducks, lowers or restores any of these groups.** Background/Exit
silence still applies. The exact old default pair (50% music, 85% effects) is
upgraded once; other custom pairs are preserved, and the saved migration marker
prevents a later deliberate choice of 50%/85% from being re-migrated.

Crash/missed-turn manual Try again also applies to the original 3D simulation.
Keyboard Space still holds its handbrake; touch double-tap-and-hold is now horn.
Forest health-zero recovery remains the separate, safe entrance recovery.
