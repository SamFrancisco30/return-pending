// Episode 1 · 6 Extraction, second half (12 s) · map C · VISUAL · 17:40:21
// Out of the cloud: the feed is back to colour, the last light on the water. The boat heads west for the fog line. "Did I get it?" -
// "You got its attention." The picture goes back across the channel to the east bank: it stands knee-deep in the mud by its pool, one shoulder
// dark, and watches them go. Then it lies back down into the mud and is gone; a ring on the mud. (Unseen in both feeds, by the same rule.)
import { map, at, say, waterLife, checker, soundFor, frame, pxTrack, entityKeys, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("C"), P = m.P, DUR = 12, pal = "color";
const B0 = [2.5, 2.2], B1 = [-3.5, 2.2], HOME = [33.2, -3.8];
const boatT = [[0, ...B0, 0], [DUR, ...B1, 0]];
const ride = (dx, dy, h = 180) => [[0, B0[0] + dx, B0[1] + dy, h], [DUR, B1[0] + dx, B1[1] + dy, h]];
const tracks = { A: ride(0.8, -0.6), K: ride(-0.3, 0.4), B: ride(-1.4, -0.5), C: ride(-1.0, 0.7) };
const Ek = [[0, ...HOME, face(HOME, B0), 1], [8.6, ...HOME, face(HOME, B0), 1], [10.6, ...HOME, face(HOME, B0), 0], [DUR, ...HOME, face(HOME, B0), 0]];
const sprites = {
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }] },
  K: { dir: L + "harlan_nohat", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "sit", loop: true }] },
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }] },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }] },
  ENTITY: { dir: L + "skunk", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 8.6, action: "sink" }] },
};
const xy = (x, y) => { const [a, b] = P(x, y); return { x: a, y: b }; };
const tl = {
  ...frame(m, { mode: "VISUAL", dur: DUR, clock: "17:40:21" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: entityKeys(m, Ek), sprites, fire: [], impacts: [], flashes: [], repels: [],
  props: [
    waterLife(m, pal, DUR),
    { kind: "boat", from: -1, to: DUR + 1, ppm: m.M, run: [[-1, DUR + 1]], pal, track: pxTrack(m, boatT) },
    { kind: "client", from: 0, to: DUR, track: pxTrack(m, tracks.K) },
    { kind: "haze", from: -5, to: DUR + 5, x: P(24, -2)[0], y: P(24, -2)[1], r: 16 * m.M, drift: [0, 0], seed: 51, fadeIn: 0.01, rgb: "176,158,96", speck: "226,210,150" },
    { kind: "haze", from: -5, to: DUR + 5, x: P(0, 0)[0], y: P(0, 0)[1], r: 5 * m.M, drift: [0, 0], seed: 52, fadeIn: 0.01, rgb: "232,230,222", speck: "245,245,240" },
    { kind: "splash", from: 9.0, to: DUR + 1, t: 9.1, ...xy(...HOME), size: 40, pal, seed: 21 },
  ],
  events: [],
  camera: [cam(m, 0, 2.0, 2.0, 1.6), cam(m, 4.8, 1.0, 2.0, 1.6), cam(m, 6.8, 31.5, -3.4, 1.75), cam(m, DUR, 32.0, -3.6, 1.8)],
  static: [[0.0, 0.45]],      // the switch: one hit of interference as the feed changes mode
  subtitles: [say(0.6, "HARLAN", "Did I get it"), say(2.6, "HOUND", "You got its attention")],
};
soundFor(tl, { ambience: "amb_swamp_dusk", extra: [{ type: "oneshot", t: 0.0, sample: "feed_switch", gain: 1.0 }, { type: "oneshot", t: -4.0, sample: "airboat_run", gain: 0.6 }, { type: "oneshot", t: 8.8, sample: "mud_sink", gain: 0.8 }] });
write("act6v", tl);
const c = checker(m); c.spacing(tracks, DUR, 0.75);
process.exit(c.report("act6v") ? 1 : 0);
