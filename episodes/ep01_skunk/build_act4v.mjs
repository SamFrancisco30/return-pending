// Episode 1 · 4 The cloud, first half (20 s) · map B · VISUAL · 17:15:00
// The tag slides along the north shore under the water, round the team: the wind is from the north and it is taking the upwind side.
// HOUND sees it first. KNOX: masks, now (three seals). A yellow-brown cloud rolls down off the north shore and swallows the picture; DISPATCH
// switches the feed to thermal (the cut to act4t carries the interference).
import { map, at, BASE, say, waterLife, checker, soundFor, frame, pxTrack, entityKeys, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("B"), P = m.P, DUR = 20, pal = "color", STOP = m.scene.places.harlan_stop, POOL = m.scene.places.pool;
const tracks = {
  B: [[0, 13.0, 1.0, 5], [3.0, 13.0, 1.0, -60], [DUR, 13.0, 1.0, -80]],
  K: [[0, ...STOP, face(STOP, POOL)], [5.0, ...STOP, -60], [DUR, ...STOP, -80]],
  A: [[0, 10.5, 0.0, 10], [8.0, 10.5, 0.0, -60], [10.5, 11.6, -0.7, -80], [DUR, 11.6, -0.7, -90]],
  C: [[0, 8.8, -1.4, 8], [8.0, 8.8, -1.4, -60], [DUR, 8.8, -1.4, -40]],
};
const Ek = [[0, 47.4, -3.0, -80, 0], [5.0, 46.0, -12.4, -120, 0], [12.0, 33.0, -12.9, 180, 0], [DUR, 18.0, -12.8, 180, 0]];
const sprites = {
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "aim", loop: true }] },
  K: { dir: L + "harlan", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "aim", loop: true }, { from: 5.0, action: "idle", loop: true }, { from: 9.0, action: "aim", loop: true }] },
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 8.0, action: "walk", loop: true }, { from: 10.5, action: "idle", loop: true }] },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "snipe_aim", loop: true }, { from: 8.0, action: "idle", loop: true }, { from: 11.0, action: "aim", loop: true }] },
  ENTITY: { dir: L + "skunk", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "walk", loop: true }] },
};
const subtitles = [say(3.4, "HOUND", "It's going round us"), say(6.2, "REYES", "...It's beautiful"), say(8.3, "KNOX", "Masks. Now"), say(15.6, "DISPATCH", "Visual's gone")];
const tl = {
  ...frame(m, { mode: "VISUAL", dur: DUR, clock: "17:15:00" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: entityKeys(m, Ek), sprites, fire: [], impacts: [], flashes: [], repels: [],
  props: [
    waterLife(m, pal, DUR),
    { kind: "client", from: 0, to: DUR, track: pxTrack(m, tracks.K) },
    { kind: "tag", from: -1, to: DUR + 1, label: "TAG 01 // UNK-SA", track: pxTrack(m, Ek) },
    { kind: "haze", from: 3.8, to: DUR + 10, x: P(26, -16)[0], y: P(26, -16)[1], r: 34 * m.M, drift: [0, 1.35 * m.M], seed: 21, fadeIn: 4, rgb: "226,186,98", speck: "255,236,168" },      // golden in the low sun
    { kind: "haze", from: 12.0, to: DUR + 10, x: P(12, -8)[0], y: P(12, -8)[1], r: 22 * m.M, drift: [0, 0.6 * m.M], seed: 22, fadeIn: 6, rgb: "176,156,88", speck: "232,214,140" },
  ],
  events: [{ from: 3.0, to: 8.0, x: P(44, -12.2)[0], y: P(44, -12.2)[1], text: "TAG 01 // UPWIND OF PARTY" }, { from: 16.0, to: DUR, x: P(11, -1)[0], y: P(11, -1)[1] - 40, text: "VISUAL OBSCURED // SPORE DENSITY HIGH" }],
  camera: [cam(m, 0, 30.0, -4.0, 1.05), cam(m, 6.0, 26.0, -5.0, 1.05), cam(m, 9.0, 14.0, -2.5, 1.45), cam(m, DUR, 11.0, -1.5, 1.75)],
  subtitles,
};
soundFor(tl, { ambience: "amb_swamp_day", extra: [8.95, 9.3, 9.75].map((t, i) => ({ type: "oneshot", t, sample: "mask_seal", gain: 0.7, pan: [-0.2, 0, 0.2][i] })).concat([{ type: "oneshot", t: 10.6, sample: "amb_spore", gain: 0.6 }]) });
write("act4v", tl);
const c = checker(m); c.ground(tracks, DUR); c.spacing(tracks, DUR, 1.0);
c.check(Math.hypot(11.6 - 8.8, -0.7 + 1.4) > 2.5 && Math.hypot(11.6 - 8.8, -0.7 + 1.4) < 3.5, "KNOX ends about three metres in front of REYES (act 4t starts from here)");
process.exit(c.report("act4v") ? 1 : 0);
