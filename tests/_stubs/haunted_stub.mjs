const noop = () => {};
const any = () => new Proxy(function () {}, { get: (t, k) => (k === "merge" ? [] : any()), apply: () => any() });

export const U = { box: {}, sph: {}, cyl: {} };
export const M = () => new Proxy({}, { get: () => ({}) });
export const canvasTexture = () => null;
export const applyBoxUV = noop;
export const getRustIronMaterial = () => ({});
export const mulberry32 = (a) => () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
export const newBuilder = () => ({ box: noop, _m: noop, finish: noop, merge: [], group: {}, pln: noop, cyl: noop, sph: noop, collider: noop });
