// Episode 1 · 6 Extraction, first half (15 s) · map C · THERMAL · 17:40:06
// The company airboat comes in on the west channel by itself (run from the feed) and holds against the old observation boardwalk. HOUND runs
// to the islet's west shore and puts a tether bolt into the boat. KNOX walks HARLAN to the shore; HARLAN clips on and is hauled across the
// water to the boat; KNOX and HOUND wade over along the line; REYES comes down the boardwalk and steps aboard. The boat backs off west.
import { map, at, say, waterLife, checker, soundFor, frame, pxTrack, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("C"), P = m.P, DUR = 15, pal = undefined;
const MOOR = [5.0, 2.2], OUT = [2.5, 2.2], SHORE = [11.8, -3.2];
const boatT = [[0, -4.0, 2.2, 0], [4.0, ...MOOR, 0], [12.0, ...MOOR, 0], [DUR, ...OUT, 0]];
const ride = (dx, dy, from) => [[from, MOOR[0] + dx, MOOR[1] + dy, 180], [12.0, MOOR[0] + dx, MOOR[1] + dy, 180], [DUR, OUT[0] + dx, OUT[1] + dy, 180]];
const tracks = {
  A: [[0, 24.0, -0.9, -90], [0.8, 23.4, -1.6, 180], [6.0, 14.4, -0.9, 180], [7.5, 14.2, -0.9, 180], [11.0, 6.4, 1.0, 180], ...ride(0.8, -0.6, 11.6)],
  K: [[0, 24.0, -2.6, 90], [0.8, 22.8, -2.4, 180], [6.0, 13.6, -1.7, 180], [7.0, 12.9, -2.1, 180], [10.6, 6.4, 2.4, 180], ...ride(-0.3, 0.4, 11.0)],
  B: [[0, 32.1, 1.3, 180], [3.6, 17.0, 1.2, 180], [4.2, 16.0, -0.6, 220], [4.9, 13.6, -3.0, 190], [5.3, ...SHORE, 160], [6.6, ...SHORE, 160], [8.0, ...SHORE, 180], [12.0, 3.6, 1.7, 180], ...ride(-1.4, -0.5, 12.0).slice(1)],
  C: [[0, 9.3, 4.1, 180], [3.5, 9.3, 4.1, 180], [6.0, 5.4, 4.0, 180], [7.0, 4.0, 2.9, 180], ...ride(-1.0, 0.7, 7.5)],
};
const sprites = {
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "walk", loop: true }, { from: 6.0, action: "idle", loop: true }, { from: 7.5, action: "walk", loop: true }, { from: 11.6, action: "idle", loop: true }] },
  K: { dir: L + "harlan_nohat", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "walk", loop: true }, { from: 6.0, action: "idle", loop: true }, { from: 7.0, action: "dragged" }, { from: 11.0, action: "sit", loop: true }] },
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "run", loop: true }, { from: 6.6, action: "aim", loop: true }, { from: 6.7, action: "shoot" }, { from: 7.0, action: "idle", loop: true }, { from: 8.0, action: "walk", loop: true }, { from: 12.0, action: "idle", loop: true }] },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 3.5, action: "walk", loop: true }, { from: 7.5, action: "idle", loop: true }] },
};
const tl = {
  ...frame(m, { mode: "THERMAL", dur: DUR, clock: "17:40:06" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: { interp: "linear", keys: [[0, -900, -900, 0, 0, 0, 1, 0, 0, 0], [DUR, -900, -900, 0, 0, 0, 1, 0, 0, 0]] },
  sprites, fire: [{ t: 6.7, who: "HOUND", kind: "bolt", sample: "tether_bolt", target: "BOAT", at: P(MOOR[0] + 1.2, MOOR[1] - 0.4) }], impacts: [], flashes: [], repels: [],
  props: [
    waterLife(m, pal, DUR),
    { kind: "haze", from: -5, to: DUR + 5, x: P(22, -2)[0], y: P(22, -2)[1], r: 22 * m.M, drift: [0, 0], seed: 41, fadeIn: 0.01, density: 0.6 },
    { kind: "boat", from: 0, to: DUR + 1, ppm: m.M, run: [[0, 4.2], [12.0, DUR + 1]], pal, track: pxTrack(m, boatT) },
    { kind: "line", from: 6.8, to: 11.8, ax: P(MOOR[0] + 1.2, MOOR[1] - 0.4)[0], ay: P(MOOR[0] + 1.2, MOOR[1] - 0.4)[1], pal, track: pxTrack(m, [[0, ...SHORE, 0], [DUR, ...SHORE, 0]]) },
    { kind: "client", from: 0, to: DUR, track: pxTrack(m, tracks.K) },
    { kind: "breath", from: 0, to: 10.0, period: 1.0, track: pxTrack(m, tracks.K) },
  ],
  events: [{ from: 0.5, to: 4.5, x: P(...MOOR)[0], y: P(...MOOR)[1] - 40, text: "ATC CRAFT 07 // REMOTE PILOT" }],
  camera: [cam(m, 0, 18.0, 0.0, 1.35), cam(m, 6.0, 12.0, 1.0, 1.55), cam(m, DUR, 7.0, 2.0, 1.6)],
  subtitles: [],
};
soundFor(tl, { ambience: "amb_swamp_dusk", extra: [{ type: "oneshot", t: -10.0, sample: "airboat_run", gain: 0.7 }, { type: "oneshot", t: 3.2, sample: "airboat_cut", gain: 0.6 }, { type: "oneshot", t: 12.0, sample: "airboat_run", gain: 0.7 }] });
write("act6t", tl);
const c = checker(m);
c.ground({ A: tracks.A.filter(k => k[0] <= 7.5), K: tracks.K.filter(k => k[0] <= 7.0), C: tracks.C.filter(k => k[0] <= 6.0), B: tracks.B.filter(k => k[0] <= 8.0) }, DUR);
c.spacing(tracks, DUR, 0.75);
process.exit(c.report("act6t") ? 1 : 0);
