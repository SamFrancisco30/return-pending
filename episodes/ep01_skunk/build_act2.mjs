// Episode 1 · 2 Tracking (70 s) · map B · VISUAL · 17:13:20
// The team comes off the boardwalk onto the hammock. KNOX lets the client go out to thirty metres (the contract) but keeps HOUND at
// twenty-five. HOUND finds the knuckle print (helmet shot at assembly, 10.6-12.4 s). HARLAN, out in front, stops and reads the wind before
// anyone else: it's working the wind. KNOX: masks round necks. HARLAN goes on to the edge of the mud flat and stops; the team holds 25-30 m
// back. The pool begins to bubble (the audience sees it first, close); REYES, on her scope, says the mud's breathing. HARLAN brings his rifle up.
import { map, at, clipsFor, hold, once, BASE, say, waterLife, checker, soundFor, frame, pxTrack, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("B"), P = m.P, DUR = 70, pal = "color", POOL = m.scene.places.pool, STOP = m.scene.places.harlan_stop, PRINT = m.scene.places.print;
const tracks = {
  B: [[0, 2.4, -1.5, 0], [2.0, 4.8, -1.4, 0], [9.0, 12.6, -0.6, 0], [9.6, 13.1, -0.5, -10], [16.5, 13.1, -0.5, -10], [24.0, 13.0, 0.6, 0], [45.0, 13.0, 1.0, 0], [DUR, 13.0, 1.0, 5]],          // HOUND: point, the print, then holds at 25 m
  K: [[0, 1.0, -1.5, 0], [1.4, 2.4, -1.5, 0], [3.0, 4.4, -1.3, 0], [9.5, 9.6, -0.4, 10], [12.8, 13.2, 1.2, 0], [16.5, 17.5, 0.6, 0], [27.5, 29.5, 0.5, 0], [33.0, 29.5, 0.5, 10], [36.0, 31.0, 0.6, 5], [45.0, STOP[0], STOP[1], 15], [DUR, STOP[0], STOP[1], face(STOP, POOL)]],     // HARLAN
  A: [[0, -0.4, -1.5, 0], [3.0, 2.0, -1.5, 0], [5.0, 4.6, -1.2, 0], [9.0, 7.4, -0.9, 0], [16.5, 7.8, -0.4, 0], [24.0, 9.6, -0.2, 0], [45.0, 10.5, 0.0, 5], [DUR, 10.5, 0.0, 10]],       // KNOX
  C: [[0, -1.8, -1.5, 0], [3.6, 0.6, -1.5, 0], [6.5, 4.6, -1.5, 0], [9.5, 5.6, -1.6, 0], [16.5, 6.0, -1.5, 0], [24.0, 7.6, -1.2, 0], [45.0, 8.8, -1.4, 10], [DUR, 8.8, -1.4, 8]],      // REYES: on her scope at the end
};
const sprites = {
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.B, BASE, [hold(9.6, 16.5, "crouch"), hold(50, DUR, "aim")]) },
  K: { dir: L + "harlan", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.K, BASE, [hold(62.0, DUR, "aim")]) },
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.A, BASE, []) },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: clipsFor(tracks.C, BASE, [hold(48.0, DUR, "snipe_aim")]) },
};
const subtitles = [
  say(4.2, "KNOX", "Contract says thirty"), say(13.0, "HOUND", "Knuckles"), say(15.6, "REYES", "What is that smell"), say(17.6, "HOUND", "Him"),
  say(28.4, "HARLAN", "Wind's turned"), say(32.0, "HOUND", "...He's right"), say(35.0, "KNOX", "Masks round"),
  say(57.5, "REYES", "Knox. The mud's breathing"),
];
const tl = {
  ...frame(m, { mode: "VISUAL", dur: DUR, clock: "17:13:20" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: { interp: "linear", keys: [[0, -900, -900, 0, 0, 0, 1, 0, 0, 0], [DUR, -900, -900, 0, 0, 0, 1, 0, 0, 0]] },
  sprites, fire: [], impacts: [], flashes: [], repels: [],
  props: [
    waterLife(m, pal, DUR),
    { kind: "client", from: 0, to: DUR, track: pxTrack(m, tracks.K) },
    { kind: "bubbles", from: 49.0, to: DUR + 1, x: P(...POOL)[0], y: P(...POOL)[1], r: 22, every: 0.9, pal },
  ],
  events: [{ from: 10.0, to: 14.5, x: P(...PRINT)[0], y: P(...PRINT)[1] - 16, text: "TRACKS // FRESH" }, { from: 40.0, to: 46.0, x: P(...STOP)[0], y: P(...STOP)[1] - 30, text: "CLIENT // 30 M AHEAD" }],
  camera: [cam(m, 0, 3.0, -1.0, 1.9), cam(m, 8.0, 10.0, -0.6, 2.0), cam(m, 16.0, 12.5, -0.2, 2.0), cam(m, 22.0, 20.0, 0.2, 1.8), cam(m, 28.0, 28.5, 0.5, 2.0), cam(m, 36.0, 31.0, 0.5, 1.8),
    cam(m, 41.0, 24.0, 0.5, 1.05), cam(m, 47.0, 24.0, 0.5, 1.05), cam(m, 50.0, 44.5, 3.3, 2.4), cam(m, 56.0, 44.5, 3.3, 2.4), cam(m, 57.4, 9.5, -1.0, 2.0), cam(m, 62.0, 9.5, -1.0, 2.0), cam(m, 66.0, 38.0, 1.2, 1.9), cam(m, DUR, 39.5, 1.8, 1.9)],
  subtitles,
};
soundFor(tl, { ambience: "amb_swamp_day", extra: [{ type: "hush", from: 60.5, to: 71, level: 0.05, ramp: 1.8 }] });      // the insects stop; only the bubbles (fx) are left
write("act2", tl);
const c = checker(m);
c.ground(tracks, DUR); c.trees(tracks, DUR); c.spacing(tracks, DUR, 1.0);
c.check(Math.abs(at(tracks.K, 50)[0] - at(tracks.B, 50)[0] - 25) < 1.0, `HOUND holds 25 m behind the client (${(at(tracks.K, 50)[0] - at(tracks.B, 50)[0]).toFixed(1)} m)`);
c.check(Math.abs(Math.hypot(STOP[0] - POOL[0], STOP[1] - POOL[1]) - 8) < 0.6, `the client stops about 8 m from the pool (${Math.hypot(STOP[0] - POOL[0], STOP[1] - POOL[1]).toFixed(1)} m)`);
process.exit(c.report("act2") ? 1 : 0);
