# Heaven Hostel v69 | Ramu’s encounters

## Try the distraction

Start a normal game and wait for the chain to tell you Ramu is near. In Room 204, use **E** on the loose book or tap **KNOCK** on a phone. The book slides past the edge of the desk and tumbles to the floor. The sound comes from where it lands. You can move away while he investigates, but he will keep chasing if he has seen you. Each loose book can be used once until the world resets. Your notes, puzzle items and inventory stay intact.

## Changes

| Option | What happens in play |
| --- | --- |
| C1 | Ramu turns his head before his shoulders during a patrol glance. |
| C2 | He pauses, tilts his head and turns toward a sound before moving. |
| C3 | He snaps his gaze toward the player and leans forward at the start of a chase. The speed settings stay the same. |
| C4 | He can look through an open room door when he has a clear view. |
| C5 | He bends low and sweeps his hand while checking under a bed. |
| C6 | His search path can take him past a cupboard. He can open it only if he saw you enter and you are still inside. |
| C7 | A soft silhouette stretches from his feet on level corridors. It shortens near the edges and disappears on stairs. This uses a small fixed texture to limit rendering cost. |
| C8 | His gaze can lead his turn into a corner along his route. |
| C9 | He pauses at an upper walkway to look down at the courtyard. His detection range stays the same. |
| C10 | He lunges after a sudden encounter, reaches across after a longer chase or pulls you out of hiding. |
| C11 | The grab camera follows the movement and respects the camera shake setting. |
| C12 | The last close-up holds his eyes in frame. The strike and impact sound play before the fade. |
| C13 | You can knock loose books from selected desks to distract him. A pause also pauses the fall. |
| C14 | Opening or closing a room door makes a sound at the doorway. He ignores doors he moves himself. |
| C15 | After losing sight, he can glance along your last observed direction of travel. The search uses confirmed sightings. |

The previous random scare triggers for fake shadows, falling books, footsteps, flickers and door nudges have been removed from Ramu’s encounter logic. His v68 model, checked shirt, iron chain and sound files are retained. The separate story ending is unchanged.

## Checks

After the [browser setup](v66-testing.md#repeat-the-checks), run these commands from the project folder.

```sh
python tests/browser_checks.py --only encounters69
python tests/browser_checks.py --only verify66
python tests/browser_checks.py --only drawer67_touch
```

Run `python tests/browser_checks.py` for the full browser suite. The tests use a fixed random seed, controlled frames and simulated input. The new checks include aiming at each loose book in the test layout, the touch action, the impact position, interruption by a door sound, cupboard permissions, the three grabs and eye position before the fade.

Development checks used Chromium with software WebGL and cached Three.js modules. Physical phone performance, phone speaker balance and a complete uninterrupted playthrough still require testing.
