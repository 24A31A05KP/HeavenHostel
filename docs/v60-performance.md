# Heaven Hostel v60 rendering update

The renderer skips a mesh when its bounds are outside the camera view or fully hidden by a solid wall, floor, closed door or outdoor ground. It checks door angles every frame so rooms can become visible as a door swings. The test leaves gaps for windows, stairs, the atrium and the Room 106 opening. Mesh layers are restored after rendering so interaction checks still see the original scene.

The forest now uses separate trees with progressively simpler branches at a distance. Look for changes in branch silhouettes around 20 and 37 world units from the trunk. The gate bars and chain links are grouped by material while the two gate hinges remain independent. Exterior walls use fewer material groups.

## Measured work per frame

| Camera | v59 draw calls | v60 draw calls | v59 triangles | v60 triangles |
|---|---:|---:|---:|---:|
| Gate | 4,411 | 390 | 794,311 | 172,594 |
| Yard | 3,501 | 255 | 755,889 | 61,794 |
| Garden | 1,792 | 319 | 683,136 | 182,544 |
| Hall | 1,919 | 430 | 685,325 | 152,254 |
| Room 204 | 714 | 200 | 587,922 | 113,248 |
| Roof | 2,744 | 637 | 738,326 | 204,992 |
| Cellar | 806 | 256 | 585,868 | 110,282 |
| Entrance with doors open | 3,028 | 448 | 751,127 | 134,420 |
| Open room | 1,084 | 198 | 604,866 | 97,650 |

These counts come from Three.js 0.180 in Chromium with software WebGL, a 480 × 270 viewport, touch mode and the default medium touch setting. The test supplied the same Three.js files locally, skipped external fonts, seeded random generation, suspended the animation loop and discarded a warm-up frame. The last two views rotated 25 door pivots to 1.5 radians. Frame rate depends on the device and the CPU time spent testing visibility. These measurements do not predict FPS.

## Check another device

1. Start the static server from the frontend folder as described in the README. Internet access is needed for Three.js.
2. Open the game with the same graphics quality, window size and orientation in each version. Stay on the title screen.
3. Run the contents of tests/render_probe.js in the browser developer console. The script prints nine rows and restores the camera and door rotations. It also works in v59. Live animation and random scenery can change the exact counts.
4. To evaluate smoothness, record a performance trace during a walk from the gate into the hall and up to Room 204 on the same device in both builds. Watch for objects disappearing through open doors and for sudden changes in distant branches.
