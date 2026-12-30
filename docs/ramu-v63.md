# Ramu in Heaven Hostel v63

## Cupboards

Ramu can open a cupboard only if he saw the player enter that particular cupboard and the player is still inside. Losing sight around a corner or behind a closed door makes it safe to hide. A noise or memory can bring him back to the area, but the cupboard stays closed. Leaving during an inspection cancels it. He needs to see the next entry to try again. Beds still follow the earlier search rules.

## Option I — Eye tracking

The amber eyes follow the current look target independently. Each turns inward slightly at close range. Ramu makes small eye movements and blinks at uneven intervals. He blinks less often while angry. The eyelids and lashes move together. Eye animation uses the existing AI target and adds no new detection ability.

## Hair and clothes

The new ghost model has a layered dark fringe, a worn teal checked shirt with rolled cuffs and charcoal trousers. The fabric is opaque. A solid body underneath follows the skeleton at the neck, torso, arms and legs. The original model remains available for the ending.

## Checking the update

1. Lead Ramu towards Room 204. Get inside and close the room door before hiding in the cupboard. Wait through the search. The cupboard should stay shut.
2. On another attempt, let Ramu see you enter. Wait for him to walk up and reach for the handle. Try leaving during the inspection, then repeat while staying hidden to test capture.
3. Move sideways in clear view. Watch his eyes follow and blink. Check the side and back of his outfit while he walks and turns.

Run `node tests/gaze_test.mjs` from the project directory with Node.js 24 to check gaze movement, blink timing and the model’s opaque materials.
