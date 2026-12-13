# Story, characters and branching

All original writing for this game. The city, the circuit, the company, the cars
and every character are invented. No commercial game's story, map or characters
are reproduced.

---

## Setting

**Anandapur** — a harbour city with a port, a fish market, salt flats beyond the
port road, and harbour cranes that run all night.

**Vettaru International Circuit** ("the Vettaru Ring") — 3,312 m, out past the
port. See [README.md](../README.md#the-circuit) for the full layout.

---

## Characters

| Character | Role | Notes |
| --- | --- | --- |
| **{hero}** (default **Aarav**) | The player | **Name is configurable** and used by every other character |
| **Sudha** | Mother | Gives interview advice if asked; relationship tracked |
| **Ramesh** | Father | Thirty years of being hired badly; gives different advice |
| **Divya** | Sister, 13 | The school term fee is the deadline that drives chapter 1 |
| **Mr. Nadar** | Landlord | The rent letter |
| **Ms. Farida Qureshi** | Workshop manager, Kalpesh Motors | Conducts the interview and the negotiation |
| **Mr. Deepak Rao** | Manager | Referenced in the workplace chapters |
| **Joseph** | Colleague | **Separate character.** Loud, direct, invites you racing |
| **Mithin** | Colleague | **Separate character.** Quiet, measuring, lends a helmet he denies buying |
| **Rehan Saxena** | Mentor / opponent | Races at level 2 and 3 |
| **Ms. Leela Varma** | Race official | Runs club days; explains the controls in chapter 5 |
| **Kabir Anand** | Rival | Level 3 and 4 |

**Joseph and Mithin are never conflated.** They have separate scene nodes
(`ch4_joseph`, `ch4_mithin`), separate `relationships` counters, separate
speakers, and separate dialogue voices. Joseph is the one who greets the hero and
asks their name; the hero answers with the configured name. A test asserts they
are distinct.

### Voice cast

Every speaking character has their own distinct voice, and the casting follows
the story: women are voiced by women and men by men. The cast lives in
`src/story/voiceCast.js`, the synchronized player in `src/story/storyVoice.js`:

| Voice | Character | Notes |
| --- | --- | --- |
| Narrator (male) | Scene narration, chapter endings | Warm storyteller; never the guidance voice |
| Sudha (female) | Mother | Warm, direct, worried in chapter 1 |
| Ramesh (male) | Father | Older, weary, flat-then-quiet |
| Divya (female, young) | Sister, 13 | Quick and blunt, higher than the adults |
| Ms. Farida Qureshi (female) | Workshop manager | Measured; conducts the interview and negotiation |
| Joseph (male) | Colleague | Loud and direct |
| Mithin (male) | Colleague | Quiet and measuring; slower and lower than Joseph |
| Ms. Leela Varma (female) | Race official | Confident; explains the controls in chapter 5 |

Two layers deliver this. Dialogue is split into **narrator beats and character
beats** (`src/story/storyBeats.js`): the narrator speaks only scene, action and
"X says" introductions while each character speaks only their own dialogue —
including quoted lines inside another character's scene (Joseph's words in
Mithin's nodes are Joseph's voice). Character beats and narrator beats are
**recorded** in their own AI voices (`assets/audio/story/`, one file per beat,
lazy-loaded like the music beds) throughout chapters 1–7, and the interview
questions are recorded. By design, only the dynamic salary line (the signed
contract speaks your exact figure), the negotiation answers, and the unspoken
tutorial/race/action handoffs (spoken by the screens they open) stay **distinct
per-character synthesis** — each cast member's own pitch, rate and
device-voice hints — so nothing ever collapses back into the single guidance
voice. Recordings bake in the default hero name ("Aarav"); if the player
renames the hero, beats that speak the name fall back to the character's
synthesis voice so the game never says the wrong name. A validation test proves
every split rejoins its node text exactly across all seven chapters.

Synchronization: the scene's sound effect plays first (the door opens, then
Sudha speaks), music continues underneath at its own level, advancing stops
the previous line and any leftover button speech so characters never overlap
and a recording never plays over the tap that started it. Split nodes play beat
by beat with a short pause wherever the voice changes, and dialogue choices
follow the last beat in the guidance voice — choices are interface, not character lines.
Voices never announce their own names aloud; the speaker caption above the text
shows who is talking, so recordings and synthesis both start straight into the line.
`Character voices` in the settings switches the whole system back to the
single guidance voice for players who prefer it.

### Sponsors (original, on the ad boards)

Nexora Fuel · Brightline Tyres · Kalpesh Motors · Sunridge Bank · Volt & Vine ·
Meraki Coffee · AeroGrip · Trident Logistics · Vettaru Marine · Anandapur Port

Board artwork is generated at runtime from this list by `makeSponsorTexture()` in
`src/world/trackside.js`. No real company's branding is reproduced.

---

## Chapters

### 1 — The Weight of the City
City intro. A market walk with three choices (help a stranger, hurry, listen to
an argument about onions). Home. Mr. Nadar's rent letter: 400 rupees more a
month. An argument between Sudha and Ramesh with **four** choices — side with
father, side with mother, offer to find work, or say nothing — each recording a
different relationship delta and a different flag. Divya and the term fee. A
night awake doing the arithmetic.

### 2 — The Interview
Job search (Kalpesh Motors, or the certain-but-dead-end tea stall). Preparation:
ask your mother, ask your father, or prepare alone — three different pieces of
advice. Travel: the 7:50 bus (early), the 8:20 bus (late, sets `late_arrival`
which *reduces* your negotiating leverage in chapter 3), or walk (free, two
hours, arrive sweaty). Then the interview itself.

### 3 — The Number
Salary negotiation. See below.

### 4 — The First Day
The workshop floor. Joseph asks your name and you tell him. Mithin chalks a
square for you to stand in, or doesn't, depending on how you answer. Lunch on
upturned crates: sit with them, eat alone, or keep working to look keen — and
Joseph's answer to the last one is the one you remember. Ms. Qureshi at the gate
about the paid training day.

### 5 — An Invitation
**"Do you like car racing?"** Three answers, all of which lead somewhere. A Sunday
club day at the circuit. Ms. Leela Varma explains Game TalkBack, every gesture,
both routes into the settings, and what happens if you leave the track — **in
dialogue**, as the brief requires, before any race can start.

### 6 — The Night Before
No driving. The night before the race: a walk to the river, Joseph's company
and counsel (or a shared silence), the walk home under night wind, and Leela's
morning call. River water, night ambience and an emotional music bed carry it.
**Chapter 7 opens when the story is finished** — there is no driving test.

### 7 — Race Day
The paddock at six in the morning. Joseph's advice, Mithin's helmet and the entry
form. The driver briefing with a real question you can ask. The grid, six painted
staggered positions, you third on the left. The five-light gantry. Then the race
is driven by **your calls at racing speed** — turn one, then the last-lap U-turn —
and the **result follows from those calls**, not from driving skill. Three
different endings — win, second, last — each written and recorded as its own
scene, with crowd, heartbeat and a warm race-day music bed.

### 8 — The Second Season
The week after the race. The paper, the workshop, Ms. Qureshi's paid training
day (spend it on a certificate or bank it), Leela's winter-series call, and the
entry-fee decision. Pure story, no gates.

### 9 — Away From Home
Four hours up the coast by night bus. A cheap lodge, a dusty seaside track,
fifth in qualifying, and a race driven by one call: steady, bold, or flat out.
Three different finishes, all honest.

### 10 — The Vettaru Championship
The championship at home: a full grandstand, Joseph's counsel, Leela's
briefing, fourth on the grid, the five lights, and a last lap decided at turn
eleven. Champion, second, or third — then December arrives.

### 11 — The Christmas Market
December the first. Lights all the way to the harbour, forty-one stars (later
forty-two), plum-cake maths with mother, and one written-down thing Divya
wants. The race money finally has a purpose: joy, or next season.

### 12 — Christmas Eve
The twenty-fourth. Two invitations, one evening: the midnight service with
mother, or fairy lights on the Kestrel with the crew. Both forgive you. Neither
forgets.

### 13 — Christmas Morning
The twenty-fifth. Cake for breakfast, father's stopwatch, and the crew's gift:
the helmet, given, never lent. Leela brings next season's dates. Season one
ends here.

**Voice note:** chapters 1–7 are recorded clips; chapters 8–13 speak in the same
cast's distinct per-character synthesis voices until recordings are made. The
narration voice never changes.

## December trailer (autoplay montage)

`src/story/trailer.js` + `src/ui/trailerScreen.js`. A five-beat cinematic
montage that opens itself over the menu shortly after boot (production only;
tests opt in with `trailerAutoplay`). Each beat shows its caption, fires its
sound effects, then plays its recorded narration line over the 52-second epic
bed; beats chain on the voice clip's `ended` event, so the montage always fits
the recordings. Voice loads first, so the story starts in a second or two
even on a slow connection while the two-megabyte bed joins in the background;
a clip that still will not play is read aloud by the device voice, never left
as silence. Sound needs a first tap on phones, so a blocked autoplay
becomes one honest Play button instead of silence. Transport is
Play/Pause, Replay and Skip; the end card offers December Stories, Replay, or
the menu. The spoken welcome waits until the trailer is done, so the two never
talk over each other.

## December Stories (one per day, December 1–25)

`src/story/advent.js`. A real advent calendar: day N opens on December N (local
time) and the calendar resets every January, except day 1, which stays open
all year as the free preview. Each open day plays a short voiced
scene with its own music bed and effects through the normal story screen; locked
days are disabled with their honest opening date, and a date that arrives before
its story does reads "Arriving today". Only finished days ship an entry node,
so there is never a button to nowhere.

| Day | Title | Status |
|---|---|---|
| 1 | The Lights Go Up | Voiced (narrator, Joseph, Mithin), music-box morning bed, cinematic cues: door + bells, bulb clink, box drop, gate bell + triumph swell, latch + jingle, closing swell + bells |
| 2 | The Cake Tin | Voiced (narrator, Leela, Mithin, Joseph), evening bed, tin-lid + napkin + caught-red-handed cues |
| 3 | Six Into the Lights | Voiced (narrator, Mithin, Joseph), match-day bed, last-ball ticks + the six into the lights |
| 4 | Stars Over the Harbour | Voiced (narrator, Joseph, Mithin), starlit night bed, power-cut + torch + water + wish cues |
| 5 | The Longest Queue | Voiced (narrator, Mithin, Joseph), street-sway bed, coins + curb-flop + tea-glass cues |
| 6 | The Quiet Sunday | Voiced (narrator, Joseph, Mithin), Sunday-hymn bed, church bell + chair creak + deliberate silence |
| 7 | The Spare Bulb | Voiced (narrator, Mithin, Leela), rummaging search bed, light bells + triumph + twinkle cues |
| 8 | Rain in December | Voiced (narrator, Mithin, Joseph), rain-patter bed, rain + drip + bucket cues |
| 9 | The New Calendar | Voiced (narrator, Leela, Joseph), fresh-page waltz bed, paper + marker + triumph cues |
| 10 | The Painted Banner | Voiced (narrator, Leela, Mithin), jaunty parade bed, street cheer + paint + trade cues |
| 11 | The Borrowed Ladder | Voiced (narrator, Joseph, Mithin), climbing bed with wooden knocks, creak + tea + spanner cues |
| 12 | The Short Straw | Voiced (narrator, Joseph, Mithin), held-breath 5/4 lottery bed, creak + rustle + deal cues |
| 13 | The Carol Van | Voiced (narrator, Joseph, Leela, Mithin), rolling carol bed, horn + bells + singalong cues, two chapter illustrations |
| 14–25 | See `ADVENT_TITLES` | One per morning through December |

---

## Interview scoring

`src/story/interview.js`. Five questions, each with one strong (3), one middling
(1 or 2) and one weak (0) answer. Maximum 15.

| Ratio | Band | Outcome |
| --- | --- | --- |
| ≥ 0.78 | **pass** | An offer is made; chapter 3 opens |
| ≥ 0.50 | **mixed** | **Follow-up questions** (two more, scored the same way), then pass or fail |
| < 0.50 | **fail** | Retry the interview now, **or** take the Saturday workshop route, **or** go to the tea stall |

**Every option carries its own written explanation of why it landed the way it
did**, spoken immediately after you choose, and available again as a full
per-question review. The feedback explains consequences and employer reasoning,
not just "good answer".

Follow-up results are **merged** with the original score rather than replacing it
(`mergeInterviewResults`), so doing well under pressure actually rescues a mixed
interview.

The fail branch is a genuine alternative route, not a dead end: working the
Saturday sets `workshop_saturday`, which raises your negotiating goodwill in
chapter 3 and changes what Ms. Qureshi says to you.

---

## Salary negotiation

`src/story/negotiation.js`. A deterministic state machine — **nothing random**.

**The opening offer depends on:**

- the interview **band** (pass / mixed / fail sets the base)
- the interview **ratio** (fine-tunes within the band)
- whether you already have another offer (forces the opening up)

**The employer's ceiling depends on recorded story state**, via `LEVERAGE_SOURCES`.
Each source has a value *and a spoken reason*, so the player understands their own
position:

| Source | Value | Why |
| --- | --- | --- |
| `interview_pass` | +0.22 | They already decided they want you |
| `interview_mixed` | +0.06 | Less certain about you |
| `interview_fail` | −0.08 | Only reconsidered after a second attempt |
| `workshop_saturday` | +0.18 | They have seen you work |
| `joseph_recommendation` | +0.12 | Cost him something, so it counts |
| `mithin_recommendation` | +0.10 | Vouched for you to the supervisor |
| `family_pressure` | −0.14 | They can tell you need this quickly |
| `other_offer` | +0.20 | The strongest position anyone can negotiate from |
| `late_arrival` | −0.10 | You were late to this meeting |

**Three rounds**, then the last figure stands. Choices each round: ask modestly,
ask boldly, ask about hours and training instead, accept, or (from round two)
walk away.

- Asking **within** the ceiling is granted; a bold ask still costs goodwill.
- Asking **above** it gets a counter at the ceiling.
- Asking boldly **above** it with no goodwill left **reduces the offer** — pushing
  too hard has a real cost.
- Asking about **conditions rather than money** raises goodwill *and* the figure,
  because you asked about the work.
- **Walking away** withdraws the offer and routes the story to the Saturday
  workshop branch, where a higher figure is eventually offered because you came
  back.

**The accepted salary is recorded** in story state and reused: chapter 3's
contract scene, the recap screen and the save file all quote the same number.
Money is spoken as words ("nine thousand five hundred rupees"), never digits.

Market band: floor 7,500 / typical 9,500 / good 11,500 / ceiling 15,000 per month.
Tests assert no outcome escapes that band.

---

## Branching and state

`src/story/storyEngine.js` walks a scene graph of **101 nodes**. Node kinds:
`scene`, `dialogue`, `action`, `interview`, `negotiation`, `tutorial`, `race`,
`chapter_end`.

- **Choices** carry `effects` (flags, relationships, top-level fields) and an
  optional `requires(state)` predicate, so options can appear or disappear based
  on what you did.
- **`next` may be a function of state**, which is how the interview result, the
  negotiation outcome and the race result route to different nodes.
- **Relationships** are per-character counters that change later dialogue.
- `{hero}` and other placeholders resolve from state, so the configured name
  flows through all seven chapters without duplicated strings.
- `applyEffects` never mutates the previous state.

### Chapter 7's result comes from the race, not from a script

`ch7_race` hands control to the real race screen. When the race ends, the genuine
finishing position is written into story state and `ch7_result` routes to
`ch7_won`, `ch7_podium` or `ch7_lost` accordingly. If no result was recorded —
the race was abandoned, or the page was reloaded mid-race — the story routes to
`ch7_result_none` and offers to run the race again rather than inventing a
finishing position.

---

## What is recorded in the save

Hero name, chapters completed, current node, visited nodes, all flags, all
relationship counters, the interview result, the salary, employment status and
route, whether the controls are understood, tutorial steps demonstrated, the last
race result, best lap times, XP, coins, level, achievements, unlocked cars,
selected car, and all accessibility settings.

Everything read back is validated by `coerceSave()` — see
[TESTING.md](TESTING.md#saving-and-validation).
