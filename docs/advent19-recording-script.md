# December 19 — “The Last Shift”

## Story script and sound-effect cues

Cues marked **SFX** are short sound effects and are not part of the spoken dialogue. The game fires each cue on entry to its scene, before the narrator or character speaks. The five effects used here have owner-upload slots; the three workshop effects are shared globally with other uses of the same sound key.

### Scene 1 — Workshop arrival
**SFX slot: `door-open`** — handle click, then a soft door swing; about 1 second.

**Narrator:** December nineteenth. A stripe of sunset lies across the workshop floor, and the paper star from yesterday turns slowly beside the hall door. This is the crew’s last shift before the holiday closure. Nila has one final inspection to finish before the small red bakery pickup can go back to Mrs. D’Souza.

### Scene 2 — Joseph checks the repair
**SFX slot: `metal-click`** — one light tool or latch click; 0.2–1 second.

**Joseph:** The wheel is seated, the steering tracks straight, and the pickup rolls cleanly. Nila did the repair herself. All that remains is the safety checklist, and she wants to sign it with her own name.

### Scene 3 — Leela talks through the choice
**SFX:** none.

**Leela:** A good inspection is not a race to the clock. We can give Nila room to work through every item herself, or stand beside her and make it a shared check. Either way, she should know exactly what we checked and why.

### Scene 4 — Mithin lays out the checklist
**SFX slot: `paper-place`** — one sheet placed gently on the workbench; 0.3–1 second.

**Mithin:** I have put the checklist in order: tyres and axle, steering, brake, then a slow engine start. The work is ready. We only need to decide how to make this last check a good ending to her shift.

### Scene 5 — Player choice
**SFX:** none.

**Narrator:** How should the crew support Nila through the final inspection?

**Choice A:** Let Nila lead the checklist while Leela stays nearby for questions.

**Choice B:** Pair up and check each item together, explaining what each test confirms.

### Branch A — Nila leads
**SFX slot: `cloth`** — one very soft fabric brush or fold; 0.5–1.5 seconds.

**Leela:** I am right here if you want a second pair of eyes. You know the order, Nila. Take your time and tell us what each result means before you mark it down.

### Branch B — Team check
**SFX slot: `metal-click`** — one quiet tool check; 0.2–1 second.

**Joseph:** I will sit in the driver’s seat while you check the steering, Nila. Mithin can watch the tyres, and you can call out each item as we go. We will leave the checklist clear enough for anyone on the next shift to follow.

### Scene 7 — Shift ends
**SFX slot: `door-close`** — door swing followed by a gentle latch; about 1 second.

**Narrator:** The engine starts smoothly, the brake holds, and Nila signs the checklist. Mrs. D’Souza arrives to collect the pickup just as the workshop clock reaches six. The crew stacks the tools, leaves the paper star glowing by the door, and steps out together. One shift ends; the care they practised will carry into the next. Day nineteen is done. Come back tomorrow.

## Recording and upload notes

- Upload raw, clean recordings; do not add speech or music to an SFX file. The game keeps its existing fallback until an owner recording is uploaded.
- Keep each file under 4 MB. MP3, WAV, OGG, M4A, and WebM are accepted by the upload page.
- `metal-click`, `paper-place`, and `cloth` are shared game slots. Uploading one replaces that effect everywhere it is used, and players receive it on their next game load.
- To add a new effect such as a slap, specify the scene and moment. A new slot has to be wired into the game and protected upload endpoint before it can be uploaded safely.
