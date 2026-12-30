# Ramu in Heaven Hostel v68

## Changes

- B1–B5. Darker eye sockets, hollow cheeks, subtle vein shading and an uneven lip line. The pearl-grey eyes brighten as Ramu becomes alert. The chase expression raises one side of his upper lip. The jaw opens along the lip seam so the front teeth stay inside his mouth.
- B6–B8. Extra tapered locks follow the existing hairstyle. The bloodstained teal shirt, ash undershirt, trousers and opaque inner body remain on the original skeleton. The upper arm and torso coverage from the earlier model is retained. The shirt has extra shading at the cuff and lower panel.
- B9–B11. Extended fingertips, individually shaped worn nails and more pronounced finger curl on the free hand. Rust varies across the links. The original chain simulation still follows the other hand.
- B12–B15. The chain pulls one shoulder down during patrol. The hunter straightens his head as he takes aim. Tracking uses the existing AI target. The shirt hem and fastenings swing with speed and turns, then settle. This is animated fabric driven by the rig.

The changes are confined to the hunter, his presentation and the Practice viewer. The ending uses its previous model. The game still requires a witnessed entry before Ramu can open the player's cupboard. No AI detection rules or sound triggers have changed.

## How to inspect the model

Open Practice and use G or the Ghost 3D Model View button. Stand rotates automatically until you drag. Patrol, Search and Chase show the animation in place. Choose Face and switch poses to compare the expressions. The viewer uses studio lighting. The actual lighting changes from room to room.

## Checks

Run these from the project folder after the [browser setup](v66-testing.md).

```sh
node tests/gaze_test.mjs
node tests/ramu_motion_test.mjs
python tests/browser_checks.py --only ramu68
python tests/browser_checks.py --only verify66
python tests/browser_checks.py --only resume67
python tests/browser_checks.py --only drawer67_touch
```

Chromium checks used a local static server, cached Three.js modules, controlled frame stepping and simulated input. The static server has no optional health endpoint. The preview test checks animation transitions, cloth settling, eye intensity, the separate model, pose controls, zoom and WebGL rendering. The pursuit checks cover witnessed hiding, losing sight, stairs, doors, chain clearance and the grab. The grab and final portrait were also inspected indoors and outdoors.

These checks do not measure performance on physical Android devices or cover a complete uninterrupted game.
