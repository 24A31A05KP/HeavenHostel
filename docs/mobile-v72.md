# Heaven Hostel v72

## Choose how it feels

| Setting | Effect |
| --- | --- |
| Touch look · Smooth | Distributes swipe motion across frames with a short 26 ms response time. |
| Touch look · Direct | Applies the full swipe on the next rendered frame. |
| Look sensitivity | Adjusts the turn distance for both styles. |
| Resolution · Auto | Reduces the pixel count during sustained slow frames and raises it again when performance recovers. |
| Resolution · Fixed | Holds the pixel ratio for the chosen graphics preset. |
| Graphics quality | Low reduces foliage. High adds mist and allows a higher rendering resolution. |

First launch uses Medium on most phones. It uses Low and disables multisample antialiasing when a touch device reports at most four logical processors or at most 3 GB of device memory. Hardware reports are approximate. Existing saved settings take priority. Choosing High on a constrained device raises the detail level but leaves multisampling off.

## Controls and interruptions

- Start from the stick or drag within the lower-left movement area. The right thumb can steer at the same time. Extra fingers cannot take over the camera.
- A highlighted action button shows what is under the crosshair. Use the backpack for inventory and the flashlight button to toggle the light.
- A rotation to portrait, a background event during play or a graphics context loss pauses the game. The pause screen stays visible on return. If the device discards the page, the existing save rules still apply. Practice does not create a save.
- Returning clears held movement, jump, run and outstanding camera motion. An unkept paper goes back to its original location on pause.

## Performance

Auto mode waits for sustained frame times over 35 ms before cutting resolution. Recovery requires at least six seconds below 22 ms per frame. This gap helps keep the resolution stable. The system skips new 3D frames while the page is hidden and avoids repeated draws of the unchanged pause screen.

The game starts loading Three.js earlier. It removes the old half-second delay after setup. Mobile clients load two poster images and up to four sound files at a time. They prepare the next illustrated story page as the current one is displayed. Trunk decorations finish in small batches after the room is built.

The 144 mapped trunk canvases went from 11,403,264 to 4,454,400 pixels in a touch-mode scene inspection. The difference is about 26.5 MiB at four bytes per pixel. This estimate applies only to those canvas pixels. Total process memory and GPU residency depend on the browser. The source posters, sounds, ghost models and story artwork remain intact.

## Verification

- From the project root, run `node tests/mobile72_test.mjs` to check response from 20 to 120 simulated frames per second, motion cancellation and the resolution bounds.
- With Python Playwright and Chromium installed, run `python tests/browser_checks.py --only mobile72` and `python tests/browser_checks.py --only mobile72_touch`. Both use touch emulation. The second sets a four-core hardware profile. They cover controls, settings, rendering scale, simulated background and context events, and resuming. Omit the option for the full browser suite.
- Desktop keyboard controls, E and Q for paper, drawer targeting, Ramu’s search rules and the previous sound system remain in the game.

## Remaining physical checks

Use an entry-level Android phone and a second device with a different screen shape. Try a full session including a chase, paper, cupboard, cellar, death and retry. Check the speakers and headphones after screen lock, interruptions and returning from another app. Track frame rate, temperature and browser memory over at least 20 minutes. Browser emulation cannot establish these results. This is a browser game and requires access to its Three.js imports.
