# Heaven Hostel v74

## Playing this build

Extract the ZIP. From the directory containing this README, run `python -m http.server 8000 --directory frontend`. Open [Heaven Hostel](http://localhost:8000/index.html?local=1). This address uses local files and browser saves. No database or internet connection is needed once the local server is running. Opening index.html directly from a file manager will not load the JavaScript modules.

Use the same browser, host and port to see an existing save. A phone installation has its own storage. Choosing New Game replaces the previous case and immediately updates the starting checkpoint.

## Escape walkthrough

The exact puzzle solutions and many item locations change between cases. Press H to get a hint for the current case. On a touch screen, use the action button when the prompt appears.

1. Find the heavy stone by the entrance. Aim at the gate lock and hit it three times. Open the gate, let it swing clear and walk into the compound.
2. Search the yard for the main-door key. Keep the key and unlock the hostel. Listen for Ramu’s chain. Break his line of sight before hiding.
3. Check the name list in Room 204. Count the crossed-out names for the warden’s drawer. Work out the word for the locked trunk from the notebook and postcard. Pull the indicated book in the mess hall.
4. Use the switch cards at the terrace fuse box. Set the reception radio using the station card and the letter. Match the room clue to the reception key board.
5. Search for the cheese and take it to the rat hole. Collect the rusty Room 104 key on the terrace. Collect the brass Room 101 key on the roof of the terrace room. Room 104 holds the lever handle. Room 101 holds a diary page for the final register puzzle.
6. Fit the handle in the terrace room and pull the lever. Find the cellar key, unlock the Room 106 hatch and count the chalk marks in north, east, south, west order. Use those counts at the tin box.
7. Use the diary pages to select the seven registers in order. Check the bag for the blade. Cut open the swing seat under the dead tree and take Ramu’s letter.
8. Go to the graveyard behind the hostel. Open the old cellar door, descend both stone flights and lay the letter on the bed. Wait for the farewell and the walk out. Advance the story pages to the title screen. Replay ending shows the final pictures again without recording another completion.

## What changed

- The app loads Three.js r180 from the project. The interface uses local fallback fonts. Startup no longer removes caches and service workers belonging to other pages.
- Chapter cards suspend the 3D redraw and game clock. The farewell model stops updating after it disappears. The ending removes its temporary lights, materials and geometry, then restores the night sky and fog.
- Continue restores the letter text and keeps spent items out of the world. A pickup animation from an earlier case cannot award an item in a new one.
- The Android project shares the game source. Its staged assets exclude the unused v63 and v64 models and the legacy worker. The full source ZIP retains the older models.

## Automated checks

With Python, Playwright and Chromium available, run these from the extracted project folder.

```sh
python tests/browser_checks.py --only escape74
python tests/browser_checks.py --only escape74_touch
python tests/release74.py --assets-only
python tests/release74.py
```

Run `python tests/browser_checks.py` for the full set. The escape checks move the player to clear positions near each target and use the game’s aim and interaction code for collection. They use generated answers, controlled frame timing and no live chase. They do not grant puzzle items. Each checks a real page reload after the swing, the letter, the graveyard, the ending, the lighting reset, replay and a new case. The desktop and touch cases check that 20 frames behind the replay cards produce no WebGL redraws. The release check runs the selected Android assets in a browser with outside requests blocked.

The automated route does not establish that a player can walk every section while being chased. A complete unaided escape, sustained FPS, memory pressure, audio on phone speakers and the installed app still need a physical device. See [Android build and device checks](../android/README.md).
