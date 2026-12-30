# Heaven Hostel v62

## What to try first

Get Ramu's attention near Room 204. Turn a corner, close the door and hide. On a separate attempt, let him watch you enter a cupboard. He should have to walk over, reach for the handle and inspect it. Try a bed to see the lower search pose. Listen for the chain both inside and outside cover.

## A through O

| Option | What changed |
|---|---|
| A · Walking | Speed eases into the stride. The hips shift between feet, shoulders counter-rotate and the chain arm swings less. Foot placement is animated. The iron chain remains the audible warning. |
| B · Chase | Faster motion brings a longer stride, forward lean, arm drive and banking during turns. |
| C · Face | The brow tightens in pursuit, one side of the mouth rises during inspections and the jaw moves during recorded lines. Speech motion is approximate. |
| D · Chain | The existing linked chain accounts for changes in frame time and friction. Each simulation point checks its own tread height on the main stairs. |
| E · Body | Movement, turn angle, inspection depth and grip influence the hips, knees and torso. |
| F · Capture | Ramu winds up, lunges and curls his fingers. A brief camera recoil, tilt and focus change mark contact. A capture in cover starts the camera at the exit. |
| G · Doors | Ramu pauses before opening a door and aims his free hand at the swinging handle. Chained rooms stay locked. Hand contact is an animated approximation. |
| H · Hiding | Ramu bends lower at beds. A hinged cupboard panel swings out during inspection and closes on interruption. The cupboard collision box stays fixed. |
| I · Stairs | Each leg solves for a planted or swinging foot on the three straight flights. The spiral and cellar keep their existing movement systems. |
| J · Appearance | The original mesh gains weathering on the clothes, shading on the skin and movement in the hair and torn fabric. The ending uses its own character styling. |
| K · Personality | Calm, alert, intent, frustrated and angry states affect expression, gaze and posture. Losing the trail prompts a short frustrated scan. |
| L · Vision | The eyes lead the head towards a target. While scanning, the sight cone turns partway with the head. Walls and closed doors still block sight. |
| M · Memory | Recently witnessed hiding places and repeated escape directions influence search order. He still needs to reach a spot to inspect it. |
| N · Voice | Existing lines and subtitles respond to noise, a chase, losing sight, a witnessed hide or a return. The playback position follows the floor. A cooldown limits overlapping lines. |
| O · Navigation | Ramu slows at sharp corners and checks for a clear path around nearby furniture before using his existing stuck recovery. |

## Tuning and tests

Memory stays in the game session and clears on retry. A witnessed hiding place loses its extra weight over 180 seconds. The last eight escape directions are relevant for 150 seconds within six world units on the same floor. This uses rules and no training service.

The movement and memory helpers live in `frontend/js/ramuMotion.js`. The appearance changes live in `frontend/js/ramuDetail.js`. The game applies them at runtime to the supplied model. Keep the assets folder intact.

From the project folder with Node.js 24, run `node tests/ramu_motion_test.mjs` and `node tests/pursuit_test.mjs`. These check stair placement, movement smoothing, moods, memory, prediction and search ranking. For the browser, follow the README and keep internet access available for Three.js. Test the stairs in both directions and try a locked room before and after getting the key.
