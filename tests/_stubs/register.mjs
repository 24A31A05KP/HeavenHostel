// node --import ./tests/_stubs/register.mjs tests/balcony_walk_test.mjs
// Lets the REAL atrium.js / stairs.js / collision.js run in plain Node: three.js (a CDN import) and
// haunted.js (the big visual builder) are replaced by tiny stand-ins that keep only what collision needs.
import { register } from "node:module";
register("./loader.mjs", import.meta.url);
