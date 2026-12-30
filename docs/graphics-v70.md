# Heaven Hostel v70 | Graphics and environment

## Where to look

In Practice, walk around the first upper corridor and look toward the rail. Enter a north-facing dorm and look along the floor toward its window. Compare the blue light on the tiles with the shadows under the beds. In a normal game, visit the junction beyond Room 106 and the burial ground. The underground room and its stairs still unlock through the story.

## The 15 changes

| Area | Change |
| --- | --- |
| A1 | The sky fades from a blue horizon to a darker overhead sky, with a glow around the moon. |
| A2 | Cooler outdoor haze and lower indoor ambient light separate nearby doors from distant corridors. |
| A3 | The torch has a wider, softer edge and reduced peak intensity. |
| A4 | A shared light map shades the floor under furniture across 24 rooms. |
| A5 | Window bars and upper railings leave light and shadow patterns across the tiles. |
| A6 | Walls have a skirting board, finer painted trim, chipped paint and damp marks near the base. |
| A7 | A slate band and thin inlay follow the corridor doors. Tile roughness varies across the floor. |
| A8 | Teak grain, worn lower door panels, dull metal and stitched blanket borders distinguish materials. |
| A9 | The lawn has shaded edges, softer greens and a border around its stone path. |
| A10 | Roof tiles have cooler damp patches, revised edge shading and a shadow at the water tank. |
| A11 | The cellar retains its own lighting beneath the yard. New blockwork, pipes, a valve and drain mark the junction. |
| A12 | The secret room has warmer lighting and softer furniture shadows. The stair rail and lights stay below the ground cover. |
| A13 | The burial ground has gate lanterns, inscribed headstones and a sculpted hooded memorial. |
| A14 | Clumps of folded leaves, leaf litter and shadows surround the outdoor trees. |
| A15 | Touch mode uses a smaller floor light map and fewer leaves. Low quality hides extra vegetation. Enclosed underground views skip surface meshes. |

The valve and memorial are scenery. The new furniture and rail shadows are static. They stay in place when you turn the torch. Ramu’s moving silhouette and the rule requiring him to see a cupboard entry are unchanged.

## Testing and performance

After the [browser setup](v66-testing.md#repeat-the-checks), run the entire suite with `python tests/browser_checks.py`. For the graphics tests alone, run the following from the project folder.

```sh
python tests/browser_checks.py --only graphics70
python tests/browser_checks.py --only graphics70_touch
```

The checks cover the lighting zones, 24-room light map, hidden entrance, foliage budget, quality settings and rendering in five locations. Desktop and simulated touch runs used Chromium, software WebGL and cached Three.js modules. Development also included a visual inspection of the covered and open stairwell.

These sample counts are for fixed camera positions in a 480 × 270 simulated touch session during development. Each draw call submits a batch of geometry to the renderer. The new detail costs a few additional calls in some locations. The largest saving came from skipping the surface while inside the hidden room.

| View | v69 draw calls | v70 draw calls |
| --- | ---: | ---: |
| Secret room | 443 | 126 |
| Cellar junction | 65 | 67 |
| Dorm | 182 | 185 |
| Upper corridor | 354 | 357 |

These counts do not establish a frame rate. A full uninterrupted playthrough and on-device Android tests for temperature, sustained frame rate, memory and screen brightness remain open.
