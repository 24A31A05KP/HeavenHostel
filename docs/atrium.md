# Central atrium and U-shaped stairs (v51, balcony reworked in v52)

All numbers live in `frontend/js/layout.js` (no three.js, shared by the world builder, player, ghost and tests).

* **Atrium**: x -7.5..7.5, z -1.1..1.1 (v52; it was +-1.75, which left only a 2.0 m strip once rails and pillars were counted), open from the ground floor to the sky. Floors y=4, 8 and the terrace (y=12) have a hole there (`HOLES`). The rest of the hall is the balcony walkway; the ghost's lanes (z = +-2.4) run along it.
* **Stairs** (same zig-zag as before): A ground->1st (west), B 1st->2nd (east), C 2nd->terrace (west). Each is a U: two flights of 10 steps (0.2 x 0.26 m) and a 1.4 m landing. B starts on the 1st floor because the east shaft on the ground floor is the entrance room.
* `stairs.js` builds the steps (solid blocks, flagged `isStair`), handrails and rail colliders. `atrium.js` builds the railings round the openings, pillars, beams, roof kerb, ground stains and moonlight.
* Rail colliders are 0.86 m high, so the ghost's sight test (which counts things above 0.9 m) still sees across the atrium.
* Ghost: `ghosts.js` builds each stair as a chain of corner nodes (`stairPath`) and takes the height linearly along each edge (`edgeY`).
* Upper-floor furniture of the common room and study hall moved to the nooks beside the stairs and the ends of the hall.

## Balcony (v52)

* North / south walkway: z 1.1..3.75 = 2.65 m (2.55 m clear of the railing; 1.9 m beside a hiding cabinet). West / east sections are 4 m deep (x 7.5..11.5).
* Rails: `atriumRailRuns()` and `stairHoleRailRuns(st)` in `layout.js` give the rail lines; `atrium.js` draws them and `flatRail` (stairs.js) adds a 0.08 m thick collider (`RAIL_T`) on the line. Rails stand `RAIL_EDGE` (0.06 m) outside the hole, on the slab (the hall-side rail of a stair hole used to stand 6 cm inside the hole).
* Pillars are 0.2 m square, centred on the edge of the opening, so their outer face is flush with the rail collider. Their own collider starts above the rail collider (0.88 m) so nothing overlaps and the player never catches on a pillar corner.
* The east-end ping-pong table (floor 2) moved 0.55 m east and the east-end study table (floor 3) is turned to run north-south, so the east section keeps >= 2.2 m free.
* Test: `node --import ./tests/_stubs/register.mjs tests/balcony_walk_test.mjs` flood-fills the player (real collision / player rules) over floors 2, 3 and the terrace and the three staircases. `SRC=<other js folder>` runs it on an older copy.
