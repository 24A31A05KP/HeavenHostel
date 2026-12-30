# Heaven Hostel v66 | Release checks

## What changed

| Option | Change |
| --- | --- |
| G | Ramu plans short detours around solid objects, checks each part of a long step and slows at bends. If he loses sight before the player hides, he leaves the cupboard closed. |
| I | All 24 bedrooms use room-specific prints, furnishings and combinations of six themes. The rooms retain their existing dimensions and playable routes. |
| J | Washrooms have framed mirrors, basin taps, tile trim, towel rails, drain covers and door casings. |
| K | The terrace has a marked approach, tank bands and plumbing, parapet caps and a weather vane. |
| L | The graveyard has a signed entrance, stone paving, lamps and edged grave plots with flowers. The secret door retains its story conditions. |
| M | Reception has a timber counter face, plaque, bell and desk lamp. Room 104, the warden’s store, has a filing rack. |
| N | Low-poly plants cluster around tree roots, grave plots and the entrance. |
| O | Door frames, hinges, window rails, latches, sill brackets and desk braces add depth. |
| P | The player accelerates into a walk or run. Footsteps and head movement follow the distance actually travelled. Releasing movement stops the player immediately. |
| Q | A collected paper rises, turns and settles. Returning it restores the original position and orientation. |
| R | Field bag tiles and buttons let the player inspect tools, open a record, switch pages and close the bag. Keyboard navigation still works. |
| S | Hints show progress out of ten puzzles. The third hint can identify the assigned room and where to look. Papers are tracked by their drawer IDs. |
| U | Easy, Normal and Nightmare have different chase speeds, attack ranges and search delays. Pursuit ramps up and adapts to the slower touch controls. |
| W | The stick supports partial movement and a centre dead zone. Interrupted controls reset on focus loss. Landscape controls and small-screen menus were checked in emulation. |
| X | A spatial index limits collision work. Shared materials and a single atlas serve the new posters. The title, menu and settings skip hidden world redraws. The second character model loads late in the story. |
| Y | Regression checks cover doors, drawers, hiding, stairs, chase transitions, pickups and puzzle hints. Remaining hardware and playthrough checks are below. |
| Z | The title and main menu use an original night illustration. Settings adapt to the screen and the death screen reports puzzle progress. |

## Verified in development

- Chromium compared 7,808 spatial-index queries against a full collision scan across indoor, outdoor and underground positions and 56 doors in two positions. All results matched.
- Four batches of 4,500 collision queries each took about 60–79 ms in v66 and 511–993 ms in v65 in the test environment. Each batch found 2,122 hits. This measures collision queries only. Hardware FPS, battery use and peak memory remain unmeasured.
- All 49 ghost and character checks passed, including witnessed and unwitnessed hiding, locked doors, interrupted searches, stairs, capture and retry.
- All 24 desks passed aiming checks. Additional checks covered aiming at a wall, opening and closing a drawer, selecting the exposed paper and traversing both underground routes in both directions.
- Simulated inventory and puzzle states checked 510 hint locations across 30 randomized cases. The ending model was requested once after the letter flag. These isolated checks skip actual puzzle entry and dialogue timing.
- Separate pickup tests covered returning and keeping a paper. Walking, running and immediate release passed. Desktop Chromium opened Play, Settings, Back and Practice with the game loop running.
- Chromium touch emulation covered run, partial joystick movement, focus loss, multi-page inventory and opening and closing a record. Menus were inspected at 844 × 390 and 390 × 844.
- All eight Node checks passed. The game can run as a static site. The optional backend health probe can return 404 in static mode.

## Repeat the checks

Run the commands from the project root. The browser tests use disposable local browser profiles. The test runner supplies a local web server and controls frame stepping. The game requires access to the Three.js modules it normally loads. Development used a local copy of the same Three.js version for Chromium.

```sh
cd tests
node route_test.mjs
node pursuit_test.mjs
node chain_hide_test.mjs
node gate_open_test.mjs
node gaze_test.mjs
node occ_test.mjs
node ramu_motion_test.mjs
node spiral_climb_descend_sim.js
cd ..
python -m pip install playwright
python -m playwright install chromium
python tests/browser_checks.py
```

For a single browser test, run `python tests/browser_checks.py --only check66`. The other cases are `verify66`, `story66`, `pickup66`, `more65` and `perf66`.

## Pending physical phone and full playthrough checks

No physical phone was connected. The following checks are still open. Record the device, OS, browser, graphics preset and steps for any issue.

- [ ] Start in portrait, rotate to landscape, then test both orientations around the camera cutout. Verify every button is reachable.
- [ ] Move and look with two thumbs, toggle Run, jump, aim at a desk and use ACT. Switch apps while moving, then return. Movement and turning should stop.
- [ ] Pick up a paper, return it and pick it up again. Fill two inventory pages and reopen a record. Check that the keypad stays clear of the reader.
- [ ] Compare Easy, Normal and Nightmare around beds, corners, doors and stair landings. Hide once in view and once after breaking sight. Listen for the chain during both attempts.
- [ ] Walk up and down the terrace, cellar and graveyard steps. Check for clipping near the roof opening, trees, graves, reception desk and washroom doors.
- [ ] Complete a normal run from the gate through all ten puzzles, the letter and the final scene. Test a saved game, death, retry and returning to the menu.
- [ ] Compare cold and repeat loads, minimum and average FPS, memory and heat after 15 minutes on Low and Medium. Repeat on a second device if available.
