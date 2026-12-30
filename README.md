# Heaven Hostel v95

## Start here

On Windows with Python 3 installed, extract the full folder and double-click **Play_Offline.bat**. Leave its window open while you play. The launcher serves only the game folder on this computer. Mac and Linux users can run `python3 Play_Offline.py`. Internet access is unnecessary for these files.

**Existing saves** stay with the same browser profile, address and port. If you used the local server on port 8000 for v86, use the same command below to keep that progress. The new launcher has its own save location on port 8787.

**Offline phone play** works from the bundled Android project, or from a browser after a complete first load on HTTPS or localhost. Wait for **Offline ready** on the title screen before disconnecting. Keep the site data on the device. The optional leaderboard and account sync need a connection. The Android folder contains source, with no signed APK included.

**Display** now starts in Sharp mode. Auto is still available under Settings if your phone runs hot or the frame rate drops. Rendering is capped to protect memory on large or lower-powered displays.

### Manual server option

Extract the archive. Open a terminal in the folder containing this README and run `python -m http.server 8000 --directory frontend`. Open [the local game](http://localhost:8000) in a browser with WebGL enabled. Three.js is bundled. The static game needs no database. Use [local mode](http://localhost:8000/index.html?local=1) to skip the optional server check.

Use **New Game** to try puzzles and drawer interactions. **Practice** is for movement and exploration. Press **B** to open the field bag or **H** for a hint. On a phone, turn the device sideways and use the touch controls.

## What changed in v95

VIKRAAL now follows the sunken atrium and its stone steps during capture. The player camera follows the same path behind him, so it rises later. On the raised walkway and in a bedroom his feet return to the regular floor height. The same ground correction applies during a chase. Upper floors retain their fall protection.

To check the change, let VIKRAAL catch you on the centre path or near the edge of the lawn. Watch his feet and the base of the door as he pulls you inside. The automated checks in `tests/browser/atrium95.js` cover all four exits, catches near the rim and drags on both upper residential floors.

## What changed in v94

Use the **brain icon** or **H** while playing. The game pauses and shows the evidence you have. Each clue has up to three hints. Pick up a matching page or solve the puzzle and the suggestions change. Story pages no longer append directions to the next item. The original in-world papers still contain their intended puzzle information.

- In a browser, including Render and the offline launcher, hints are free.
- In the Android app, choose **Watch ad for 1 hint** or **No thanks**. Each new hint requires a completed reward. Reread hints for the current clue without a connection. A new game resets them.
- This project defaults to Google demo ads and earns no money. You need no AdMob account to build the test version. See [Android setup](android/README.md) for instructions and the two settings to add later.

## What changed in v93

This release removes 14 unused files from v92, including two earlier ghost models, three retired recordings, old artwork and a superseded stylesheet. The playable assets and offline cache contents are unchanged. Extract this ZIP into a fresh folder to keep earlier files out of the new copy.

## What changed in v92

The story, letters, room drawings and hint text use English throughout. The ghost is VIKRAAL from Kollanapalli. The ending sign reads Heaven Hostel. The register puzzle now uses English names. In a continued game, the same positions and solution order apply, so use the updated names on the diary pages.

Earlier release notes, save keys and asset filenames may still use legacy names. Keep those files in place.

## What changed in v91

Hold **Shift** while moving on a keyboard. On a phone, **pull the joystick beyond the ring to sprint** and ease back inside to walk. The separate Run button is gone. If the stamina bar empties, walking continues while you recover. The meter unlocks at 30%.

The menus now use animated torn paper with blood-red labels. See [the controls, screenshots and test notes](docs/v91.md).

## What changed in v90

Walk up the open cellar hatch and use the wider rooftop stairs. VIKRAAL has a brief wind-up at narrow exits and stays on his current flight during a change of target. Single beds offer E to hide and C to sleep. On touch screens use HIDE or SLEEP. The six book spines have their own targets.

The main key appears above the mobile controls. Pickups have distinct sound cues. The hostel menus and graveyard bedroom have new finishes. See [the full notes and test instructions](docs/v90.md).

## What changed in v89

- VIKRAAL first appears in a clear corridor on the first or second floor above ground. You still hear the entrance warning downstairs. He can follow you there via the stairs.
- Listen from the back of a bedroom. The chain grows louder as he nears your doorway and fades as he walks away. On the same floor, distant movement stays faintly audible.
- The existing chase cues now play over continuous breathing from the original recording. The kill recording starts during the cut to black before the graveyard appears.
- Each skull has its own swing. On the third loss, ten glass fragments briefly hold the image of VIKRAAL before seven pieces fall. The new graveyard score follows the Music slider.
- The room roof jump ends on the terrace. The jump guard keeps you out of the central opening and off the outer wall. Other dangerous falls can still cost a life.
- The 24 bedrooms have additional solid furniture and bathroom fixtures. Drawer and lid collision shapes follow their movement.

[How to check the new behavior](docs/v89.md) includes test coverage and limits. The sections below describe earlier versions.

## What changed in v88

- VIKRAAL starts on an upper hostel floor. The entrance warning still plays before he starts moving. He can walk down to ground level.
- The chain carries faintly across a floor. Listen from the back of a room to hear it rise near your door and fade as VIKRAAL walks away. A cupboard still muffles it.
- The v59 pursuit uses the original recorded warning, growl, breathing and “There you are” line. The v87 sighting alert and capture sounds remain in place.
- Each loss has a chain sweep, a sharp strike and a scatter of bone. On the last loss, large pieces of the graveyard view tumble away before the Game Over buttons appear. Reduced motion keeps the broken pane still.

See [the final hit and falling glass](docs/v88.md). Earlier version notes below describe the history of the game.

## Graveyard and gameplay in v87

- The main menu uses the real hostel entrance, with a slow camera move and lighting from the 3D scene. The pause screen holds the view still. Menu cards ease in as screens change.
- The three blood-marked skulls stand in the graveyard from the start. Follow the gate facing the hostel. The low stand is on the central approach, separated from the moving stair cover. The pause menu still shows remaining lives. The corner and center of the gameplay screen stay clear.
- Each death fades into the graveyard. VIKRAAL raises the chain and breaks one skull. On the last loss, the glass cracks before the game-over choices appear. Practice keeps unlimited retries. Retry and Continue restore the number of broken skulls from the original save flags.
- A confirmed sighting interrupts passive watching and stalking. If VIKRAAL stops making progress, he recalculates the approach on foot. Cellar pursuit keeps the last confirmed point briefly after a corner. Cover stops chase audio. The chain mix is up 15%.
- The mobile ACT control is larger and checks aim when pressed. The same control can also sit or use the swing. The dedicated SIT button remains.
- Follow the ground-floor corridor to the new mess counter. The south kitchen retains its swinging door, fridge, cupboard and hiding area under the table.

See [in-game screenshots and test notes](docs/v87.md).

## Sound and room trunks in v86

VIKRAAL’s first confirmed sighting plays your alert immediately. The v86 chase loop has been retired in v88. Hiding, search and capture stop the pursuit sounds. Pausing silences it and resuming a chase brings it back without repeating the sighting alert. VIKRAAL’s existing sight rules, movement, chain, capture sequence and three-life system are unchanged.

All 24 desk drawers use the original drawer recording in both directions. The warden’s drawer and the secret register drawer also use it when they unlock. Trunks have a lined interior, raised corner guards, hinges, twin latches and a leather grip. You can open and close them with **E** or the touch action. The cipher still locks Room 204’s trunk. Solving it lifts the lid and lets you take the cellar key if it was placed inside.

![Room 204 trunk closed](docs/Trunk_204_closed.jpg)

![Room 204 trunk open](docs/Trunk_204_open.jpg)

### Audio files

The files live in `frontend/assets/sounds`.

| File | Use |
| --- | --- |
| `ghost_seen_player.mp3` | Original uploaded MP3 at reduced mix volume |
| `drawer.mp3` | Existing recording. Closing plays slightly faster |
| `trunk_open.wav` and `trunk_close.wav` | Short, quiet edits of the game’s lock, cabinet and impact sounds |

Use `python tests/browser_checks.py --only furniture86` and `python tests/browser_checks.py --only furniture86_touch` to check the alert, v59 chase, furniture and cipher with Playwright and Chromium installed. The touch case simulates mobile controls. The Android folder contains project source for device testing.

## VIKRAAL in v85

This build combines the planned v82–v85 changes in one project based on v81. See the [complete A–Z list and tests](docs/v85.md).

At a railing you can see VIKRAAL and he can see you. He takes a moment to confirm a clear view between floors, then follows a stair route. A solid floor, wall or closed door can break sight. A cupboard stays safe from inspection if he missed you entering it. He can still investigate sounds nearby.

## VIKRAAL’s movement in v81

VIKRAAL waits for the main entrance warning, uses the graveyard gates and follows the actual roof steps. In the cellar he can lose sight of you. Break his view and hide before he catches you. He searches both branches and walks up the steps when you leave.

The [coordinate guide and checks](docs/v81.md) explain the routes and how to test them. The game retains v80’s difficulty choices, three lives, items, sounds and save format.

## The graveyard in v80

Built from v78. The title, play menu, story choice, pause, settings and achievement cards share a moonlit hostel and graveyard theme. [Release notes and tests](docs/v80.md) cover the fixes and mobile measurements.

Three blood-marked skulls show your remaining lives. When VIKRAAL catches you or a fatal fall ends an attempt, his chain swings down in the graveyard. One skull breaks and the earlier fragments stay on the slab. Reduced motion skips the strike and its sound. Retry and Main Menu work during the swing.

- **Life Lost** leaves two lives.
- **Last Life** leaves one. Both retries return you to the gate with your items and puzzle progress.
- **Game Over** ends the run. Start New Game restores all three skulls and resets progress.

Existing saves keep their remaining lives on the same site and browser. Practice still allows unlimited retries.

## Mobile controls, menus and graphics in v77

Open **Settings** from the menu or pause screen. Changes save automatically in this browser or app. On short screens, swipe up inside the settings list to reach the last controls.

- **Display** groups Graphics quality, Resolution, Frame rate and Brightness. Start with Medium and Auto on a phone. Try Low and 30 FPS if the device runs warm. Sharp prioritizes detail. The frame limit reduces how often the world is drawn while movement, sound and gameplay timers continue updating. Uncapped remains the default.
- **Controls** lets you adjust sensitivity and shake. On a touch screen, choose the left or right joystick, Smooth or Direct camera movement, and button opacity. The action buttons move opposite the joystick. Drag on that side to look. The action prompt stays bright when you aim at an object.
- **Sound** groups the three volume controls.

In Practice, follow one touch instruction at a time. Tap Menu to see the ghost model viewer. The flashlight button shows its toggle state, and the movement ring lights up while you pull beyond it. Outside Practice you still get three lives. VIKRAAL’s behaviour, puzzles and sounds are unchanged.

Check the upper corridors around the atrium for new moonlight and pillar shadows, weathered plaster, wood grain, stone flecks and brass floor details. The game creates the surface textures during loading and reuses the existing floor lighting map.

**Verification.** The desktop and simulated touch checks are in `tests/browser_checks.py`. Run `python tests/browser_checks.py --only polish77_touch` with Playwright and Chromium installed to check the phone layout, mirrored input and frame limit. The frame test counts draw requests with a simulated 60 Hz clock. Actual battery use, heat and sustained frame rates need a physical device. The [Android project](android/README.md) contains source and a device checklist. This archive does not include a signed APK.

## Picture quality and three lives in v76

Open **Settings → Resolution**. The size shown is the number of pixels the game draws for each frame.

- **Auto** starts at a higher resolution on high-density phones and adjusts to sustained slowdowns. A 1920 × 1080 laptop display at 100% scaling stays at full resolution in a fullscreen game.
- **Sharp** locks a higher resolution within the device limits. If the phone heats up or movement feels slow, return to Auto or lower Graphics. The previous Fixed setting now selects Sharp.

In a browser test at 844 × 390 with 3× display density, the same corridor started at 844 × 390 in v75 Auto, 1688 × 780 in v76 Auto and 2372 × 1096 in v76 Sharp. Results vary by device, graphics setting and browser size.

Three skulls show your remaining lives. VIKRAAL behaves as before. A capture or fatal fall costs one life, even if you reload during the capture.

- After the first two deaths, **Retry from gate** returns you inside the gate with your items, clues and solved puzzles.
- The third death ends the run and disables Continue. Choose **Start New Game** to begin outside the locked gate with three skulls and a fresh set of puzzles.
- **Practice** allows unlimited retries. Existing saves from v75 start with three lives when loaded in the same browser and site.

Run the display tests with `node tests/mobile72_test.mjs`. With Python Playwright and Chromium installed, run `python tests/browser_checks.py --only lives76` and `python tests/browser_checks.py --only lives76_touch` to check retries and saved progress.

## Chase and capture audio in v75

Try **New Game** with Master and Sound Effects turned up. A growl and chain rattle announce the chase. The pulse speeds up as VIKRAAL approaches. Hiding leaves the chain audible. The grab, chain pull and final blow have separate sounds, including in the cellar.

[Sound changes and listening checks](docs/sound-v75.md)

## Escape and replay in v74

Continue restores VIKRAAL’s letter after a reload. Finish the game to unlock **Replay ending**. New Game starts a fresh case at the gate and restores the night lighting.

- [Escape walkthrough and test coverage](docs/release-v74.md)
- [Android Studio project and phone checklist](android/README.md)

## Gameplay in v73

Try the back spiral stairs in Practice. Hold forward as you round the bends. You can look around without reversing direction. Walk backwards to reverse.

In New Game, aim at a drawer front to open it. Break VIKRAAL’s line of sight before entering a cupboard. While lives remain, **Retry from gate** keeps your clues, items and puzzle progress. **Retry Practice** stays in Practice.

[Gameplay changes, controls and test coverage](docs/gameplay-v73.md)

## Mobile play in v72

Try **Practice** in landscape. Move with your left thumb, starting on the stick or in the lower-left area. Drag the right side to look around. Pull the joystick beyond its ring to sprint, then ease back inside to walk. Tap **Menu** to pause.

Start with **Auto** resolution and **Smooth** touch look. Choose **Direct** for an immediate camera response. On lower-powered phones, try **Low** graphics. Turning the phone upright pauses active play. Return to landscape and tap **Resume**.

[Mobile settings, test results and device checks](docs/mobile-v72.md)

## VIKRAAL’s sound in v71

Start **New Game** and unlock the main door. Listen for the warning from inside. During patrol, turn when you hear the chain. His voice and breath move with him. Break his line of sight before hiding and listen for the chain receding.

[Sound changes, listening checks and tests](docs/sound-v71.md)

## Graphics in v70

Try **Practice** and look along the upper corridor, through the dorms and out over the courtyard. The burial ground has a new gate and memorial. The cellar lighting now follows you all the way to the two doors.

Start with **Medium** on a phone. Choose **Low** to reduce resolution and hide extra vegetation. Use **F** or the light button to compare the torch with the room lighting.

[All 15 visual changes and test results](docs/graphics-v70.md)

## VIKRAAL in v69

In **New Game**, wait until VIKRAAL is patrolling. Go to **Room 204**, aim at the small book with a brass label near the front of the desk and press **E** or tap **KNOCK**. Move away quietly. If VIKRAAL is nearby and has lost sight of you, he can follow the sound to where the book lands. The drawer still opens when you aim at its face or a clear part of the desktop.

VIKRAAL now glances through open doors and over the atrium rail. Watch where he turns his head when he hears a sound. If you break his line of sight before entering a cupboard, he can walk past it but cannot open it. He can still search under a bed.

[All 15 encounter changes and test instructions](docs/ramu-v69.md)

## VIKRAAL in v68

In **Practice**, press **G** or choose **Ghost 3D Model View**. Choose Stand, Patrol, Search or Chase. Select Face to see the eyes and mouth, then Body to return to the full figure. Drag to rotate, pinch or scroll to zoom, and press Escape or Close to exit.

VIKRAAL has pale eyes, darker sockets, finer hair, worn fingernails and a more pronounced curl in his free hand. His jaw opens at the lips and he keeps his gaze lower in pursuit. The checked shirt and its fastenings swing with his movement.

[Changes and testing](docs/ramu-v68.md)

## Paper controls in v67

Press **E** to read a paper. Press **E** again to keep it or **Q** to put it back. On a phone, use **Keep in Bag** or **Put Back**.

Pausing during a pickup or while reading an unkept note now returns the note to its original spot. After Resume, aim at it again and press **E**. A note already in the bag stays there. The hint panel fix from the v66 gallery is included.

See [v67 test details](docs/v67-testing.md) for the pause and resume checks.

## Previous changes in v66

- Smarter pursuit, adjustable difficulty, smoother movement and item pickup.
- Individual room artwork and furniture details, new washroom fittings, updated reception, terrace, graveyard and outdoor planting.
- An illustrated main menu, revised settings, puzzle progress on death, a touch-friendly field bag and hints that follow each randomized game.
- Faster collision queries and delayed loading of the ending model.

See [v66 changes, measured results and phone checklist](docs/v66-testing.md). Physical-device testing and a full uninterrupted playthrough are pending.

## Retained from v65

- The camera follows VIKRAAL’s eyes during the grab and final close-up. The view steadies before the screen fades. A soft light keeps his face visible even with the torch off.
- Aim at the drawer front, brass handle or tabletop in a bedroom. A gold ring and a glowing frame mark the selected drawer. Press **E** or tap **ACT** to open or close it. Aim at the exposed paper to pick it up. Aim below the desktop on the left to hide. Practice mode still disables drawers and clues.
- The cellar has a slate floor, clearer steps and framed chalk clues. Look for the **Store Room** and **Box Room** signs at the junction. The puzzle numbers still change with each new game.
- Follow the brass edges and amber lights down the two flights under the graveyard. The room has wooden parquet, teal panelling and soft lighting. Its entrance and ending requirements are unchanged.

To repeat the desk checks, use the browser console test in `tests/desk_aim.js` on the title screen.

## Previous outfit update

VIKRAAL now wears **Midnight Roll Call** (Option C). The long teal plaid overshirt opens over a stained grey undershirt. Small dried blood marks cross the chest, cuff and hem. Both layers are opaque and follow his skeleton.

The game loads `frontend/assets/models/ramu_v68.glb` for the ghost. The ending keeps its original model. This update leaves the v63 chase and cupboard rules in place.

Read [VIKRAAL’s v63 update](docs/ramu-v63.md) for the cupboard rule, eye tracking and new outfit.

Read [VIKRAAL’s v62 update](docs/ramu-v62.md) for all fifteen changes, tuning notes and checks.

See [VIKRAAL’s chase and search behavior](docs/ghost-ai.md) for the v61 changes and test instructions.

See [Rendering changes and performance tests](docs/v60-performance.md) for the nine-view comparison with v59.

A first-person horror mystery that runs in the browser (three.js). A boy named VIKRAAL died in Room 204.
Find out why, solve his ten puzzles, and give his letter back.

* Play on a **computer** (WASD + mouse) or a **phone / tablet** (touch controls appear by themselves).
* The way down to the cellar (Room 106 trapdoor): stone steps you walk down, a long tunnel (about 27 m), then a junction room with two doors (puzzle room / corridor to the box room).
* Spoilers and answers: `docs/puzzles.md`  (or press F12, type `hhSpoiler()` in the game).

## Folders
```
frontend/   the game (HTML + JavaScript + assets)
  js/         the game code (see the comment at the top of every file)
  assets/
    sounds/     all sounds
    story/      the 15 pictures of the story screens
    posters/    12 hero-fan / movie-fan posters used on the room trunks
    models/     the ghost
backend/    Flask server: serves the game + accounts, cloud save, leaderboard (optional)
docs/       story, game design, puzzles / spoilers
render.yaml deploy file for Render
```

## Run it on your computer
Just the game (no server):
```
cd frontend
python -m http.server 8000      # then open http://localhost:8000
```
Game + server (cloud save, leaderboard):
```
pip install -r requirements.txt
cd backend
python app.py                   # open http://localhost:5000
```

## Controls
| Keyboard | Phone |
|----------|-------|
| W A S D, mouse | stick (left thumb), drag on the right to look |
| E  use / pick up / hide | ACT |
| C  sit / crouch | SIT |
| Shift run, Space jump | Pull beyond the ring to sprint, tap JUMP |
| F torch | LIGHT |
| B bag | BAG |
| Esc pause | II |

Add `?touch=1` to the address to try the touch controls on a computer.

## Deploy on Render
**Option A - one web service with the server (recommended: cloud save + leaderboard)**
1. Push this repository to GitHub.
2. Render -> New + -> **Blueprint** -> pick the repository (it reads `render.yaml`).
3. Done. The address Render gives you serves the game at `/` and the API at `/api`.
   (Add a Disk and set `HH_DATABASE=/var/data/hostel.db` if you want the leaderboard to survive restarts.)

**Option B - static site only (no server)**: New + -> Static Site, Publish directory `frontend`.
The game works fully; cloud save and the leaderboard are simply switched off.

## Credits
Code, story and art: built for this project. All pictures and posters are original (no film characters);
every sound is one of your own files in `assets/sounds` (see `docs/SOUND_AUDIT.md` for the file-by-file list; the iron chain is `chain.mp3`, played in 3D).
