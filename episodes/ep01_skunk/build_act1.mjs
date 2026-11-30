// Episode 1 · 1 Insertion (45 s) · map A · VISUAL · 17:12:19
//   node episodes/ep01_skunk/build_act1.mjs     (RP_REAL=1 for the colour feed: this part is VISUAL)
// The airboat comes out of the fog line on the west and noses up to the dock; the engine dies. HOUND (who drove) is first off, then the
// client, KNOX, REYES. They walk the dock and the boardwalk east, then north to the old ticket booth at its end. HOUND, on point, looks at
// the booth (helmet shot inserted at assembly, 29.0-30.8 s). HARLAN stops in front of it: his father brought him here in '84. KNOX states
// the contract; HARLAN wrote it. (2026-11-29: no talk while the boat glides in and the engine dies: a wide, quiet look at the place.) They go on north toward the hammock.
import { map, at, clipsFor, hold, BASE, say, waterLife, checker, soundFor, frame, pxTrack, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("A"), P = m.P, DUR = 45, pal = "color";
// ---- the boat: [t, x, y, heading]
const MOOR = [15.5, 1.9], boatT = [[0, -4.0, 1.9, 0], [6.5, 11.5, 1.9, 0], [8.8, MOOR[0], MOOR[1], -3], [DUR, MOOR[0], MOOR[1], -3]];
const onBoat = (dx, dy, until) => [[0, -4.0 + dx, 1.9 + dy, 0], [6.5, 11.5 + dx, 1.9 + dy, 0], [8.8, MOOR[0] + dx, MOOR[1] + dy, 0], [until, MOOR[0] + dx, MOOR[1] + dy, 0]];
// ---- people, each off the boat in turn, along the dock (y = 0) and the boardwalk, then north to the booth
const CORNER = [27.1, 0], BOOTH = [27.1, -5.6];
const tracks = {
  B: [...onBoat(1.4, -0.5, 10.0), [10.8, 16.9, 0.1, -90], [11.4, 17.4, 0.0, 0], [18.5, 25.6, 0.0, 0], [20.0, 27.1, -0.6, -90], [25.5, 27.1, -4.4, -90], [27.0, 27.1, -5.2, -90], [33.5, 27.1, -5.2, -90], [35.0, 28.2, -6.0, -60], [DUR, 30.6, -8.2, -45]],      // HOUND
  K: [...onBoat(0.4, 0.4, 11.2), [12.2, 15.9, 0.1, -90], [12.8, 16.4, 0.0, 0], [22.5, 25.0, 0.0, 0], [24.5, 26.6, -0.9, -70], [28.6, 26.2, -4.2, -90], [30.2, 25.8, -5.0, -60], [43.0, 25.8, -5.0, -60], [DUR, 26.3, -6.4, -60]],      // HARLAN
  A: [...onBoat(-0.6, -0.5, 12.4), [13.2, 14.9, 0.1, -90], [13.8, 15.4, 0.0, 0], [24.0, 23.6, 0.0, 0], [26.5, 25.4, -0.3, -30], [30.5, 25.4, -2.6, -80], [DUR, 25.4, -3.6, -80]],      // KNOX
  C: [...onBoat(-1.6, 0.4, 13.6), [14.4, 13.9, 0.1, -90], [15.0, 14.4, 0.0, 0], [25.0, 22.0, 0.0, 0], [27.5, 23.6, 0.0, 0], [30.5, 24.3, -1.0, -60], [DUR, 24.3, -1.6, -60]],      // REYES
};
tracks.K[tracks.K.length - 3][3] = face([25.8, -5.0], BOOTH); tracks.K[tracks.K.length - 2][3] = face([25.8, -5.0], BOOTH);
const sprites = {
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.B, BASE, [hold(0, 10.0, "idle"), hold(27.0, 33.5, "idle")]) },
  K: { dir: L + "harlan", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.K, BASE, [hold(0, 11.2, "idle")]) },
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.A, BASE, [hold(0, 12.4, "idle")]) },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.C, BASE, [hold(0, 13.6, "idle")]) },
};
const subtitles = [
  say(1.2, "DISPATCH", "Trip zero-seven"),
  say(11.0, "DISPATCH", "Reyes, first trip"), say(13.6, "REYES", "Copy"),
  say(31.2, "HARLAN", "My father brought"), say(35.4, "HARLAN", "Two dollars"), say(37.4, "KNOX", "Thirty metres"), say(41.0, "HARLAN", "I wrote the contract"),
];
const tl = {
  ...frame(m, { mode: "VISUAL", dur: DUR, clock: "17:12:19" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: { interp: "linear", keys: [[0, -900, -900, 0, 0, 0, 1, 0, 0, 0], [DUR, -900, -900, 0, 0, 0, 1, 0, 0, 0]] },
  sprites, fire: [], impacts: [], flashes: [], repels: [],
  props: [
    waterLife(m, pal, DUR),
    { kind: "boat", from: 0, to: DUR + 1, ppm: m.M, run: [[0, 8.6]], pal, track: pxTrack(m, boatT) },
    { kind: "client", from: 0, to: DUR, track: pxTrack(m, tracks.K) },
    { kind: "haze", from: -5, to: DUR + 5, x: P(2.5, 0)[0], y: P(2.5, 0)[1], r: 6.5 * m.M, drift: [6, 0], seed: 11, fadeIn: 0.01, rgb: "232,230,222", speck: "245,245,240" },      // the fog line
  ],
  events: [{ from: 1.0, to: 5.0, x: P(...MOOR)[0], y: P(...MOOR)[1] - 30, text: "ENTERING MERCY SLOUGH LAPSE" }, { from: 27.5, to: 31.5, x: P(27.5, -7.4)[0], y: P(27.5, -7.4)[1], text: "STRUCTURE // TICKET BOOTH (DISUSED)" }],
  camera: [cam(m, 0, 12.0, 0.0, 0.95), cam(m, 6.0, 13.0, 0.6, 1.02), cam(m, 9.5, 15.0, 0.6, 1.25), cam(m, 12.0, 16.5, 0.6, 1.55), cam(m, 16.0, 19.5, 0.0, 1.45), cam(m, 24.0, 24.5, -1.5, 1.45), cam(m, 31.0, 26.0, -4.0, 1.6), cam(m, DUR, 26.4, -4.6, 1.6)],
  subtitles,
};
soundFor(tl, { ambience: "amb_swamp_day", extra: [{ type: "oneshot", t: -6.0, sample: "airboat_run", gain: 0.8 }, { type: "oneshot", t: 7.6, sample: "airboat_cut", gain: 0.9 }] });
write("act1", tl);
// ---- checks (from the moment each is on the dock)
const c = checker(m), off = { B: 11.4, K: 12.8, A: 13.8, C: 15.0 };
for (const [id, tr] of Object.entries(tracks)) { const sub = { [id]: tr.filter(k => k[0] >= off[id]) }; c.ground(sub, DUR); }
c.trees(tracks, DUR); c.spacing(Object.fromEntries(Object.entries(tracks).map(([id, tr]) => [id, tr])), DUR, 0.9);
process.exit(c.report("act1") ? 1 : 0);
