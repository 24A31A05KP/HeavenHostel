# Ramu in Heaven Hostel v63

## How to escape

Break Ramu’s line of sight before hiding. A closed door or solid wall can help. If he sees you enter a hiding place, he walks over and checks it. You have until he finishes checking to get away. If he missed the entry, a cupboard stays closed. He can still check under beds during an ordinary search.

Listen for the iron chain after he leaves. Sometimes Ramu walks away, waits briefly and comes back to scan the corridor. His chain follows his location throughout the return.

## What changed

- During a chase Ramu estimates movement from successive sightings. When the lane is clear he can aim a short distance ahead. He falls back to the last sighting when he loses you.
- After a chase he first searches the last known position. He ranks up to four follow-up destinations by distance, travel direction, previous inspections and a small random variation. A sound can draw him elsewhere.
- A witnessed hide requires sight of the player's position at entry on the same floor. A recent chase alone gives him no certainty. He must arrive within 0.85 world units of the exit and see it to inspect the spot. Getting stuck or abandoning a route cannot complete an inspection.
- Leaving and hiding again unseen clears the certainty of the first sighting. A missed bed inspection gives that bed 35 seconds of protection against chance discovery. A newly witnessed entry can still lead to capture.
- After an eligible lost chase, Ramu can turn back once. He needs a suitable corridor on the same floor, outside the cellar and terrace. Each attempt that starts has an 85-second cooldown. A new sound or sighting can interrupt him.

| Difficulty | Maximum lead in world units | Chance to try a return after an eligible search |
|---|---:|---:|
| Easy | 0.65 | 8% |
| Normal | 1.15 | 22% |
| Nightmare | 1.65 | 38% |

See [Ramu’s v63 update](ramu-v63.md) for the model and cupboard changes.

## Testing

From the project folder, run `node tests/pursuit_test.mjs` with Node.js 24 to check lead limits, movement history, locked destinations, search ranking and the target count. The game itself still runs in a browser.

For a manual check, lead Ramu towards Room 204. Try hiding under a bed in his view, then try again after closing the door while he is in the corridor. Only the first situation should guarantee a check of that bed. To test a return, let him lose sight in a hallway and listen for the chain moving away and coming back. A return is deliberately uncommon.

The pursuit math lives in `frontend/js/pursuit.js`. The state transitions and difficulty settings are in `frontend/js/ghosts.js`. The entry position passes from `player.js` through `haunted.js` before the ghost evaluates the hide.
