# Heaven Hostel v71

## Listen for Ramu

This update reuses the recordings in the game. It adds no music, ghost footsteps or database. Audio uses Ramu’s position and the objects between him and the player. These sound calculations never give him information about you.

| Moment | What to listen for |
| --- | --- |
| Main entrance | The opening breath and warning stay at the door when you turn. A short chain sound leads toward the far knock. |
| Patrol | The scrape follows his movement. Individual clanks can land earlier when a link hits the ground. His stride influences the timing and the yard softens the metal. |
| Close approach | Breath fades out at 9 metres on patrol and 12 metres during a chase. Each breath finishes before the next begins. |
| Dialogue | Recorded lines move as he walks. Breathing, growls, warnings and chain sounds drop in level under speech. |
| Closed rooms | Walls, furniture and closed doors reduce volume and high frequencies. The cellar has its own list of obstacles, including both junction doors. |
| Hiding | The listener moves to the hiding spot. The chain can still be heard nearby. Entering a cupboard unseen still prevents Ramu from opening it. |
| Chase | Faster breathing and clanks accompany pursuit. A recorded response takes priority over the opening growl. |
| Capture | A lunge, hook or pull triggers a single grab at its own contact time. Listen for the chain tightening and the final growl followed by the impact. |
| Phone | A low-frequency cut, gentle boost around 2.15 kHz and narrower voice panning help the cues carry on small speakers. |

## Quick listening check

1. Use **New Game** with stereo headphones at a comfortable level. When the chain is on one side, turn halfway around. Listen for the sound to switch sides.
2. Compare an open door with a closed one while Ramu is nearby. Listen for less treble with the door closed.
3. Hide after losing sight of Ramu. Listen for his chain to grow quieter as he passes. Pause, resume, then return to the menu and check for lingering sounds.
4. On a phone, compare the speakers with headphones in landscape orientation. Check that lines are understandable during a chase. Try a second run after locking and unlocking the phone.

## Automated checks

From the game folder with a recent Node.js version, run `node tests/audio71_test.mjs`. For the older scripts that read relative paths, change into `tests` first and run `node chain_hide_test.mjs` and `node occ_test.mjs`.

For browser checks, install Python Playwright and its Chromium browser. From the game folder run `python tests/browser_checks.py --only sound71` and `python tests/browser_checks.py --only sound71_touch`. Omit the option to run the complete browser suite. The game needs access to its normal Three.js imports.

The audio tests decode real samples, measure the channels of a stereo render, check both cellar doors and step through all three capture animations. The touch profile is emulated. Speaker quality, backgrounding and sustained performance on physical devices still need a listening and play session.
