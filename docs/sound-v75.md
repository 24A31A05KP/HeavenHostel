# Ramu’s chase and capture sounds in v75

## Listen in the game

Start **New Game** with Master and Sound Effects turned up. Practice disables Ramu. Open the main door, let him spot you and listen as you run. If a device suspended audio, tap the game or press a key to resume it.

- **Spotted** — one sharp chain rattle and growl announces a chase, including one that starts far away.
- **Pursuit** — a repeating heartbeat, strained breathing and lighter metal sounds build as Ramu closes in. The alert and pulse stay centred. His physical chain and voice keep their direction.
- **Hiding** — the pulse fades when you hide or Ramu loses your trail. His nearby iron chain remains audible. He still has to see you hide to open your cupboard.
- **Grab and drag** — the contact sound follows the timing of the lunge, hook or cupboard pull. Chain tension continues through the struggle and drag.
- **Final blow** — a short growl leads into the impact. A cellar capture now uses the in-place sequence so the death screen waits for the sound. The death message is unchanged.

The five new mono WAV files in frontend/assets/sounds are edits of the game’s own chain, heartbeat, breath, growl, thud and kill recordings. The original files remain in place. No music or ghost footsteps were added. The effects respond to the Master and Sound Effects controls. If a new alert, pulse, grab or impact file fails to decode, the mixer can use the corresponding original recording.

## Verification

From the game folder, with Playwright and Chromium available, run the following checks.

```sh
python tests/browser_checks.py --only sound75
python tests/browser_checks.py --only sound75_touch
python tests/browser_checks.py --only sound71
python tests/browser_checks.py --only sound71_touch
```

The v75 tests exercise late audio activation, decode the actual files, measure both channels of a 12-second Web Audio render, and check the chase, hiding, search, pause, resume, three attack poses, cellar, death, retry and legacy fallbacks. The sound preview is the centred encounter mix with other game audio excluded. It leaves out the optional dialogue and room echo. A physical phone speaker check remains open.
