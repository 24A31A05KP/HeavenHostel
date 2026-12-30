# Paper controls and hints in v67

## Issue reproduced in v66

The pause handler called the puzzle cleanup even when a paper was open. It cleared the reading state before the note could be put back. After Resume the page remained visible while E and Q went to gameplay. A Chromium test reproduced the inactive page and both ignored inputs.

## Fix

- Each panel releases its own controls. Pausing while reading an unkept paper puts it back. A saved paper stays in the bag.
- Interrupted paper animations finish before timers freeze. Releasing a key and pressing it again handles the next action. Holding E cannot repeatedly trigger a drawer.
- Losing mouse capture or failing to recapture the mouse uses the same cleanup.
- The hint panel is visible again. This includes the optional display fix previously supplied with the gallery.

## Verification

The checks ran in Chromium using a local static server, isolated browser contexts, local copies of Three.js modules and controlled frame stepping. They used simulated input events and a stub for the browser's pointer lock request.

- A test note survived a pause while reading, an immediate pause after Q and a pointer lock error. E kept it after repeated resumes. Opening it from the bag and pausing preserved the saved paper. Q returned to the bag and closed it.
- A room drawer was targeted through the interaction system with both desktop and emulated touch controls. The test interrupted pickup, reopened the same paper four times, returned it, used Save & Main Menu and resumed the same session, then kept the paper. It checked that the trigger appeared exactly once while available and disappeared after collection.
- The drawer puzzle closed separately on pause. The hint panel opened and advanced to the third hint.
- The existing movement and pickup checks are in tests/browser/pickup66.js.

To rerun after the test setup in [v66 testing](v66-testing.md), run these commands from the project root.

```sh
python tests/browser_checks.py --only resume67
python tests/browser_checks.py --only drawer67
python tests/browser_checks.py --only drawer67_touch
```

## Remaining release checks

- On a physical phone, check touch input, orientation, app switching, returning from a locked screen, sound and repeated note pickups.
- Measure frame rate, memory, loading time and heat on actual devices during extended play.
- Complete a fresh game from the gate through the ending. Check saved progress after closing and reopening the browser, death and retry, all puzzle transitions and collision hotspots.
- Playtest all three difficulty modes with players to tune chase timing if necessary.
