# Heaven Hostel v73

## Movement and encounters

- On the back spiral stairs, enter from a landing and hold forward. Looking around the bend no longer flips the direction of travel. Press back to reverse.
- Swinging doors use the actual angle of the door panel. If a door swings into you, step away from it. Ramu waits for the opening to clear and checks the space between route points for narrow obstacles.
- Ramu still needs to see you hide to open your cupboard. If he loses sight of you first, let his chain fade before coming out.
- Easy gives you a brief head start when a chase begins. Ramu builds speed fastest on Nightmare. His cellar pursuit now accounts for the movement speed setting.

## Interactions and saves

- Aim at the drawer front. Turning away before you press E or tap cancels the old prompt. A closed door blocks assisted pickup.
- If you pause while reading a loose note, resume, then open it again. E keeps the note and Q closes it.
- Locked puzzle prompts give directions. Continue can recover a held clue and queue a chapter if you exited between solving its final puzzle and seeing the chapter.
- The death screen shows solved puzzles and a tip. Retry from gate keeps the clues, inventory and solved puzzles and saves the gate position. It clears the previous chase and movement state. Retry Practice keeps Ramu disabled.

## Checks

Run from the project folder with Python, Playwright and Chromium installed. The standard runner needs network access for Three.js.

```sh
python tests/browser_checks.py --only play73
python tests/browser_checks.py --only play73_touch
python tests/browser_checks.py --only progress73
python tests/browser_checks.py --only progress73_touch
node tests/route_test.mjs
```

Run `python tests/browser_checks.py` for the full browser suite. The v73 checks ran in headless Chromium with locally cached Three.js modules and controlled frame timing. They covered both directions of the spiral using 20, 30 and 60 simulated steps per second, all three straight flights, moving doors, restarting after a fall, all three chase difficulties, all 24 desks, and note controls after repeated pauses. These timing checks do not measure rendered FPS.

The puzzle checks invoke station interactions directly, supply cheese and the lever handle, and use answers from the generated case. They verify the ten rewards, chapter transitions, blade unlock and retained progress. A separate browser reload verified that a held clue reopened and a pending chapter played.

A complete escape with natural item collection and a physical Android playtest remain to be done. On a phone, check sustained performance, thumb reach, hearing the chain from a cupboard, returning from the background and completing the escape after a retry.
