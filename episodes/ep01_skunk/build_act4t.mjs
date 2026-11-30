// Episode 1 · 4 The cloud, second half (65 s) · map B · THERMAL · 17:15:20
// Thermal now: people white, the cloud red. REYES's breath reads red (her seal is open); she brings her pistol up on KNOX, three metres in
// front of her (her helmet shot at assembly, 5.0-7.0 s: the camera shows KNOX). KNOX runs the spore drill: check your band (Field Band insert
// at assembly, 10.6-11.8 s): the dot in front of her is KNOX, the red is behind her. She lowers, turns: it has come up out of the west shallows
// and is on her. KNOX goes past her on the north side and throws it back three metres; it runs for the water and is gone. KNOX: swap your filter.
// The tag runs south and east under the water, fast, round the island to the client, 30 m out on his own. It comes out of the mud flat and takes
// him (17:15:55: the end of the special request), drags him east off the map; his Trip Band chimes. DISPATCH: four hundred metres, stopped.
// The booking's SERVICE line is struck: EMERGENCY RECOVERY. KNOX: contract's void. The team goes east at a run.
import { map, at, say, waterLife, checker, soundFor, frame, pxTrack, entityKeys, guardKeys, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("B"), P = m.P, DUR = 65, pal = undefined, STOP = m.scene.places.harlan_stop, POOL = m.scene.places.pool;
const KN0 = [11.6, -0.7], RE0 = [8.8, -1.4], KN1 = [9.6, -2.8], KN2 = [7.6, -2.9], GRAB = 35.8;
// ---- the creature: [t, x, y, heading, heat]
const Ek = [[0, 18.0, -12.8, 180, 0], [8.0, 6.0, -12.8, 180, 0], [13.0, -0.5, -7.0, 120, 0], [16.5, 1.2, -4.0, face([1.2, -4.0], RE0), 0], [17.3, 1.2, -4.0, face([1.2, -4.0], RE0), 1],
  [18.6, 1.4, -3.9, face([1.2, -4.0], KN2), 1], [19.95, 6.6, -3.2, face([1.2, -4.0], KN2), 1], [20.45, 4.0, -3.9, face([1.2, -4.0], KN2), 1], [20.8, 3.9, -3.9, 200, 1], [22.0, 0.2, -5.0, 200, 1], [22.6, -0.4, -5.2, 200, 0],
  [26.0, -0.5, 5.0, 90, 0], [28.5, 10.0, 12.8, 0, 0], [33.0, 30.0, 12.8, -20, 0], [34.3, 40.0, 5.2, -110, 0], [35.0, 40.0, 5.0, face([40, 5], STOP), 1], [GRAB, 38.9, 1.9, face([40, 5], STOP), 1],
  [36.3, 39.0, 1.6, 0, 1], [41.5, 52.0, 0.4, -5, 1], [DUR, 60.0, 0.0, 0, 1]];
const apeAt = t => at(Ek, t);
const harlanDrag = [[GRAB + 0.1, ...STOP, 0]]; for (let t = 36.3; t <= 41.6; t += 0.3) { const [x, y] = apeAt(t); harlanDrag.push([+t.toFixed(2), x - 1.5, y + 0.15, 180]); } harlanDrag.push([DUR, 58.5, 0.15, 180]);
const tracks = {
  A: [[0, ...KN0, face(KN0, RE0) + 180], [18.3, ...KN0, face(KN0, RE0) + 180], [18.4, ...KN0, face(KN0, KN1)], [19.0, ...KN1, 200], [19.6, ...KN2, face(KN2, [1.2, -4])], [24.0, ...KN2, face(KN2, [1.2, -4])], [26.0, ...KN2, 0], [55.0, 8.2, -2.4, 0], [65.0, 24.0, -0.4, 0]],
  C: [[0, ...RE0, face(RE0, KN0)], [18.0, ...RE0, face(RE0, KN0)], [18.6, ...RE0, face(RE0, [1.2, -4.0])], [26.5, ...RE0, face(RE0, [1.2, -4.0])], [56.0, 9.0, -1.2, 0], [65.0, 21.5, -1.4, 0]],
  B: [[0, 13.0, 1.0, -80], [17.0, 13.0, 1.0, -100], [18.5, 13.0, 1.0, face([13, 1], [1.2, -4])], [26.0, 13.0, 1.0, 120], [33.0, 13.0, 1.0, 0], [55.5, 13.0, 1.0, 0], [65.0, 26.0, 1.4, 0]],
  K: [[0, ...STOP, -80], [26.5, ...STOP, -80], [29.0, ...STOP, 60], [31.0, ...STOP, 90], [33.5, ...STOP, 30], [GRAB - 0.1, ...STOP, face(STOP, [40, 5])], ...harlanDrag],
};
const sprites = {
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 18.4, action: "run", loop: true }, { from: 19.6, action: "guard", loop: true }, { from: 19.95, action: "bash" }, { from: 20.5, action: "guard", loop: true }, { from: 24.0, action: "idle", loop: true }, { from: 55.0, action: "run", loop: true }] },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 2.6, action: "aim", loop: true }, { from: 21.5, action: "kneel" }, { from: 26.5, action: "idle", loop: true }, { from: 56.0, action: "run", loop: true }] },
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "aim", loop: true }, { from: 55.5, action: "run", loop: true }] },
  K: { dir: L + "harlan", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "aim", loop: true }, { from: 26.5, action: "idle", loop: true }, { from: 30.5, action: "aim", loop: true }, { from: GRAB, action: "hit" }, { from: 36.3, action: "dragged", dir: L + "harlan_nohat" }] },
  ENTITY: { dir: L + "skunk", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "walk", loop: true }, { from: 16.5, action: "rise" }, { from: 17.3, action: "idle", loop: true }, { from: 18.6, action: "charge", loop: true },
    { from: 19.95, action: "knockback" }, { from: 20.8, action: "flee", loop: true }, { from: 22.6, action: "walk", loop: true }, { from: 34.3, action: "rise" }, { from: 35.0, action: "charge", loop: true }, { from: 35.4, action: "swipe" }, { from: 36.3, action: "drag", loop: true }] },
};
const subtitles = [
  say(1.4, "DISPATCH", "Reyes, your breath"), say(5.2, "REYES", "It's here"), say(8.4, "KNOX", "Spore drill"), say(13.9, "KNOX", "Where's the red"), say(15.3, "REYES", "...Behind me"),
  say(16.5, "KNOX", "Then the one in front"), say(20.7, "KNOX", "On me. Swap"), say(26.6, "DISPATCH", "Tag's moving fast"), say(30.6, "HARLAN", "Come on, then"),
  say(37.6, "TRIP BAND", "Warning. Your guide"), say(43.6, "DISPATCH", "Client signal moving"), say(53.4, "KNOX", "Contract's void"),
];
const tl = {
  ...frame(m, { mode: "THERMAL", dur: DUR, clock: "17:15:20" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: entityKeys(m, Ek, [19.95]), sprites, fire: [],
  impacts: [{ t: 19.95, x: P(KN2[0] - 0.5, KN2[1] - 0.2)[0], y: P(KN2[0] - 0.5, KN2[1] - 0.2)[1], r: 62, kind: "shield" }],
  repels: [{ t: 19.95, x: P(KN2[0] - 0.5, KN2[1] - 0.2)[0], y: P(KN2[0] - 0.5, KN2[1] - 0.2)[1], heading: face(KN2, [1.2, -4]), power: 0.8 }], flashes: [],
  guard: { A: guardKeys(DUR, [[19.4, 24.0]], [19.95]) },
  props: [
    waterLife(m, pal, DUR),
    { kind: "haze", from: -5, to: DUR + 5, x: P(22, -4)[0], y: P(22, -4)[1], r: 36 * m.M, drift: [0, 0.25 * m.M], seed: 31, fadeIn: 0.01, density: 0.6 },
    { kind: "haze", from: -5, to: DUR + 5, x: P(40, 4)[0], y: P(40, 4)[1], r: 18 * m.M, drift: [-0.1 * m.M, 0], seed: 32, fadeIn: 0.01, density: 0.6 },
    { kind: "breath", from: 0, to: 24.0, period: 1.0, track: pxTrack(m, tracks.C) },
    { kind: "client", from: 0, to: 41.5, track: pxTrack(m, tracks.K) },
    { kind: "tag", from: -1, to: DUR + 1, label: "TAG 01 // UNK-SA", track: pxTrack(m, Ek) },
    { kind: "splash", from: 16.4, to: 23, t: 16.5, ...xy(1.2, -4.0), size: 54, pal, seed: 3 }, { kind: "splash", from: 20.4, to: 27, t: 20.45, ...xy(4.0, -3.9), size: 44, pal, seed: 5 },
    { kind: "splash", from: 22.5, to: 29, t: 22.6, ...xy(-0.4, -5.2), size: 40, pal, seed: 7, tone: "water" },
    { kind: "splash", from: 34.2, to: 41, t: 34.3, ...xy(40.0, 5.2), size: 70, pal, seed: 8 }, { kind: "splash", from: 35.8, to: 42, t: GRAB, ...xy(38.6, 1.4), size: 36, pal, seed: 10 },
  ],
  events: [{ from: 0.5, to: 5.0, x: P(...RE0)[0], y: P(...RE0)[1] - 30, text: "REYES // EXHALE ANOMALOUS" }, { from: 26.5, to: 33.0, x: P(20, 12.6)[0], y: P(20, 12.6)[1] - 20, text: "TAG 01 // 4.1 M/S" },
    { from: 36.5, to: 42.0, x: P(44, 1)[0], y: P(44, 1)[1] - 30, text: "CLIENT // SIGNAL MOVING" }],
  warn: [{ from: 48.5, to: 53.2, text: "SERVICE  //  PRIVATE HUNT  ->  EMERGENCY RECOVERY" }],
  camera: [cam(m, 0, 10.0, -1.4, 2.0), cam(m, 17.0, 9.0, -2.0, 2.0), cam(m, 18.5, 7.0, -2.6, 1.75), cam(m, 24.0, 7.0, -2.6, 1.75), cam(m, 27.0, 18.0, 4.0, 1.02), cam(m, 32.0, 30.0, 4.0, 1.25), cam(m, 34.0, 38.5, 2.5, 1.8),
    cam(m, 40.0, 42.0, 1.8, 1.8), cam(m, 42.5, 30.0, 1.0, 1.02), cam(m, 53.0, 30.0, 1.0, 1.02), cam(m, 55.0, 14.0, -1.0, 1.45), cam(m, DUR, 20.0, -0.5, 1.4)],
  static: [[0.0, 0.45]],      // the switch: one hit of interference as the feed changes mode
  subtitles,
};
function xy(x, y) { const [a, b] = P(x, y); return { x: a, y: b }; }
soundFor(tl, { ambience: "amb_spore", extra: [{ type: "drone", t: 0.5, gain: 0.8 }, { type: "hush", from: 15.6, to: 17.35, level: 0.05, ramp: 0.7 }, { type: "oneshot", t: 0.0, sample: "feed_switch", gain: 1.0 }, { type: "oneshot", t: 10.5, sample: "fieldband_beep", gain: 0.8 }, { type: "oneshot", t: 17.4, sample: "ape_huff", gain: 1.0 },
  { type: "oneshot", t: 23.0, sample: "mask_seal", gain: 0.8, pan: -0.2 }, { type: "oneshot", t: 37.4, sample: "tripband_chime", gain: 0.8, pan: 0.5 }, { type: "oneshot", t: 35.3, sample: "ape_huff", gain: 1.0, pan: 0.5 }] });
write("act4t", tl);
const c = checker(m);
c.ground({ A: tracks.A, C: tracks.C, B: tracks.B }, DUR); c.ground({ K: tracks.K.filter(k => k[0] <= GRAB) }, GRAB);
c.spacing({ A: tracks.A, C: tracks.C, B: tracks.B }, DUR, 1.0);
c.check(Math.abs(Math.hypot(KN0[0] - RE0[0], KN0[1] - RE0[1]) - 3) < 0.5, `KNOX stands about 3 m in front of REYES when she aims (${Math.hypot(KN0[0] - RE0[0], KN0[1] - RE0[1]).toFixed(1)} m)`);
{ const d = Math.hypot(apeAt(10.6)[0] - RE0[0], apeAt(10.6)[1] - RE0[1]); c.check(d > 8 && d < 14, `the red is behind her at the band check (${d.toFixed(1)} m, west)`); }
{ const d = Math.hypot(apeAt(19.95)[0] - KN2[0], apeAt(19.95)[1] - KN2[1]); c.check(d > 0.6 && d < 1.4, `it meets the shield, not KNOX (${d.toFixed(2)} m at the blow)`); }
{ let mn = 9; for (let t = 18.4; t <= 19.6; t += 0.05) mn = Math.min(mn, dist2(at(tracks.A, t), RE0)); c.check(mn > 1.0, `KNOX passes REYES on the north side (closest ${mn.toFixed(2)} m)`); }
function dist2(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
process.exit(c.report("act4t") ? 1 : 0);
