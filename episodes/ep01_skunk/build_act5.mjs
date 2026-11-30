// Episode 1 · 5 The nest (95 s) · map C · THERMAL · 17:38:28 (dusk; the trip there is cut)
// The team comes along the south bank by bounds. The shack on the islet; inside it a client mark, sitting still, no hat on the map now.
// HOUND crosses the ford and creeps to the shack's west wall, looks through the planks (helmet shot at assembly, 24.0-26.0 s: the trophy
// wall, the client's hat on a new nail). The tag lies still on the roof. HARLAN shouts into the dark: it's a blind, he's the goat.
// KNOX: whoever walks in gets shot, so he walks in; HOUND goes round by the water, REYES up the old observation boardwalk. KNOX crosses the
// ford with the shield up; HARLAN stands and fires five rounds into it; KNOX never raises his gun. HOUND comes out of the east shallows; the mud
// beside the shack bursts and it is on HOUND, close: hatchet against arms. REYES has no shot. To HARLAN three bodies are three apes; the revolver
// swings from one to the next. REYES: push it to his wrist (Trip Band insert at assembly, 83.6-85.6 s). He reads it, turns, fires the last round
// into the red. It lets go of HOUND and goes into the east channel, hurt.
import { map, at, say, waterLife, checker, soundFor, frame, pxTrack, entityKeys, guardKeys, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("C"), P = m.P, DUR = 95, pal = undefined;
const SEAT = [24.0, -3.3], STAND = [24.0, -2.6], BLIND = [31.0, -3.0], HIGH = [9.3, 4.1], KSTOP = [24.0, 0.9];
const SHOTS = [55.0, 57.5, 60.0, 62.5, 65.0], LAST = 86.1;
// ---- the creature: in the blind (cold, under the mud) until it goes for HOUND
const HF = [31.6, 0.9];                     // where HOUND fights it
const Ek = [[0, ...BLIND, 90, 0], [73.0, ...BLIND, 90, 0], [73.7, ...BLIND, face(BLIND, HF), 1], [74.4, 30.9, -0.3, face(BLIND, HF), 1], [78.0, 30.7, -0.4, face([30.7, -0.4], HF), 1], [82.0, 30.5, -0.6, face([30.5, -0.6], HF), 1],
  [LAST, 30.4, -0.7, face([30.4, -0.7], HF), 1], [LAST + 0.45, 32.0, -1.9, face([30.4, -0.7], STAND), 1], [87.0, 32.2, -2.1, -40, 1], [89.5, 37.6, -5.2, -40, 1], [90.2, 38.4, -5.8, -40, 0], [DUR, 44.0, -8.0, -40, 0]];
const apeAt = t => at(Ek, t);
const tracks = {
  A: [[0, 1.0, 9.6, 0], [4.0, 5.5, 9.4, 0], [7.0, 5.5, 9.4, 0], [11.0, 13.5, 9.0, 0], [14.0, 14.5, 8.8, -30], [46.0, 14.5, 8.8, -30], [50.0, 22.5, 8.2, -60], [52.0, 24.0, 6.8, -90], [68.0, ...KSTOP, -90], [87.5, ...KSTOP, -90], [89.0, 24.0, -0.9, -90], [DUR, 24.0, -0.9, -90]],
  C: [[0, 2.0, 10.6, 0], [7.0, 2.0, 10.6, 0], [11.0, 10.5, 10.4, 0], [14.0, 12.3, 10.2, -20], [46.0, 12.3, 10.2, -20], [48.5, 9.3, 8.0, -90], [51.5, 9.3, 4.6, -90], [52.5, ...HIGH, face(HIGH, STAND)], [DUR, ...HIGH, face(HIGH, STAND)]],
  B: [[0, 3.0, 7.9, 0], [3.5, 3.0, 7.9, 0], [7.5, 11.5, 8.0, 0], [13.0, 18.5, 7.9, 0], [14.6, 21.2, 7.4, -60], [17.0, 21.4, 4.6, -100], [19.5, 18.2, 1.0, -120], [22.0, 18.8, -3.4, -60], [23.0, 20.0, -4.4, 0], [40.0, 20.0, -4.4, 0],
      [43.5, 18.6, 0.6, 90], [46.0, 21.4, 4.6, 80], [47.5, 21.6, 7.4, 0], [49.0, 24.0, 8.2, 0], [56.0, 33.5, 8.0, 0], [62.0, 35.0, 4.5, -100], [68.0, 33.6, 2.0, -120], [72.0, ...HF, face(HF, BLIND)], [75.2, ...HF, face(HF, apeAt(75))], [75.6, 32.1, 1.3, face(HF, apeAt(75))], [DUR, 32.1, 1.3, face([32.1, 1.3], [30.4, -0.7])]],
  K: [[0, ...SEAT, 90], [52.5, ...SEAT, 90], [53.5, ...STAND, 90], [54.0, ...STAND, face(STAND, KSTOP)], [66.0, ...STAND, face(STAND, KSTOP)], [75.5, ...STAND, face(STAND, KSTOP)], [77.0, ...STAND, face(STAND, apeAt(77))], [79.0, ...STAND, face(STAND, HF)],
      [81.0, ...STAND, face(STAND, KSTOP)], [83.0, ...STAND, face(STAND, apeAt(83))], [84.0, ...STAND, 100], [85.6, ...STAND, 100], [85.9, ...STAND, face(STAND, apeAt(LAST))], [DUR, ...STAND, face(STAND, apeAt(LAST))]],
};
const sh = (t, len = 0.45) => ({ from: t, action: "shoot_pistol", len });
const sprites = {
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "walk", loop: true }, { from: 4.0, action: "idle", loop: true }, { from: 7.0, action: "walk", loop: true }, { from: 14.0, action: "idle", loop: true }, { from: 46.0, action: "walk", loop: true }, { from: 52.0, action: "guard", loop: true }, { from: 87.5, action: "run", loop: true }, { from: 89.0, action: "idle", loop: true }] },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 7.0, action: "walk", loop: true }, { from: 14.0, action: "idle", loop: true }, { from: 46.0, action: "run", loop: true }, { from: 52.5, action: "snipe_aim", loop: true }] },
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 3.5, action: "walk", loop: true }, { from: 14.0, action: "crouch", loop: true }, { from: 23.0, action: "crouch", loop: true }, { from: 40.0, action: "walk", loop: true },
    { from: 68.0, action: "crouch", loop: true }, { from: 74.0, action: "chop" }, { from: 75.2, action: "hit" }, { from: 75.8, action: "idle", loop: true }, { from: 77.0, action: "chop" }, { from: 78.2, action: "idle", loop: true }, { from: 80.4, action: "chop" }, { from: 81.6, action: "idle", loop: true }] },
  K: { dir: L + "harlan_nohat", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "sit", loop: true }, { from: 53.0, action: "aim_pistol", loop: true }, ...SHOTS.flatMap(t => [{ from: t, action: "shoot_pistol" }, { from: t + 0.5, action: "aim_pistol", loop: true }]), { from: LAST, action: "shoot_pistol" }, { from: LAST + 0.5, action: "idle", loop: true }] },
  ENTITY: { dir: L + "skunk", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "sink" }, { from: 73.0, action: "rise" }, { from: 73.7, action: "charge", loop: true }, { from: 74.4, action: "swipe" }, { from: 75.6, action: "idle", loop: true }, { from: 78.2, action: "swipe" }, { from: 79.4, action: "idle", loop: true },
    { from: 82.0, action: "swipe" }, { from: 83.2, action: "idle", loop: true }, { from: LAST, action: "hit" }, { from: LAST + 0.35, action: "knockback" }, { from: 87.0, action: "flee", loop: true }] },
};
const kp = KSTOP, shieldAt = t => { const [x, y] = at(tracks.A, t); return [x, y - 0.55]; };
const fire = [...SHOTS.map(t => ({ t, who: "HARLAN", kind: "pistol", sample: "revolver", target: "KNOX", at: P(...shieldAt(t)) })),
  { t: 74.3, who: "HOUND", kind: "melee", target: "ENTITY", at: P(...apeAt(74.3)) }, { t: 77.5, who: "HOUND", kind: "melee", target: "ENTITY", at: P(...apeAt(77.5)) }, { t: 80.9, who: "HOUND", kind: "melee", target: "ENTITY", at: P(...apeAt(80.9)) },
  { t: LAST, who: "HARLAN", kind: "pistol", sample: "revolver", target: "ENTITY", at: P(...apeAt(LAST)) }];
const impacts = [...SHOTS.map(t => ({ t, x: P(...shieldAt(t))[0], y: P(...shieldAt(t))[1], r: 50, kind: "shield" })), { t: 75.1, x: P(...HF)[0], y: P(...HF)[1], r: 46, kind: "body" }];
const subtitles = [
  say(27.0, "HOUND", "It pulled the tag"), say(29.0, "DISPATCH", "Client's alive"), say(33.2, "HARLAN", "Don't come straight in"), say(38.6, "HOUND", "He's right again"),
  say(40.4, "KNOX", "He's armed"), say(44.8, "KNOX", "So I walk in"), say(59.8, "REYES", "Three. Four. Five", 3.0), say(66.2, "KNOX", "He's the client"), say(69.4, "HOUND", "He's keeping one"),
  say(74.8, "REYES", "No shot"), say(77.0, "REYES", "He's got a band"), say(82.8, "DISPATCH", "Pushing"),
];
const xy = (x, y) => { const [a, b] = P(x, y); return { x: a, y: b }; };
const tl = {
  ...frame(m, { mode: "THERMAL", dur: DUR, clock: "17:38:28" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: entityKeys(m, Ek, [74.3, 77.5, 80.9, LAST]), sprites, fire, impacts, flashes: [], repels: [],
  guard: { A: guardKeys(DUR, [[52.0, 88.0]], SHOTS) },
  props: [
    waterLife(m, pal, DUR),
    { kind: "haze", from: -5, to: DUR + 5, x: P(24, -2)[0], y: P(24, -2)[1], r: 22 * m.M, drift: [0, 0], seed: 41, fadeIn: 0.01, density: 0.6 },
    { kind: "client", from: 0, to: DUR, track: pxTrack(m, tracks.K) },
    { kind: "breath", from: 0, to: DUR, period: 1.0, track: pxTrack(m, tracks.K) },
    { kind: "tag", from: -1, to: DUR + 1, label: "TAG 01 // NO MOVEMENT", track: { interp: "linear", keys: [[0, ...P(25.4, -5.6), 0], [DUR, ...P(25.4, -5.6), 0]] } },
    { kind: "bubbles", from: 30.0, to: 73.0, ...xy(...BLIND), r: 16, every: 2.2, pal, seed: 12 },
    { kind: "splash", from: 72.9, to: 80, t: 73.0, ...xy(...BLIND), size: 70, pal, seed: 13 }, { kind: "splash", from: 89.4, to: 95, t: 89.5, ...xy(37.6, -5.2), size: 46, pal, seed: 14, tone: "water" },
  ],
  events: [{ from: 16.0, to: 22.0, x: P(...SEAT)[0], y: P(...SEAT)[1] - 30, text: "CLIENT // SEATED // HR 140" }, { from: 26.5, to: 31.0, x: P(25.4, -5.6)[0], y: P(25.4, -5.6)[1], text: "TAG 01 // DETACHED" }],
  camera: [cam(m, 0, 8.0, 7.5, 1.45), cam(m, 12.0, 13.0, 6.0, 1.4), cam(m, 16.0, 19.5, 0.5, 1.7), cam(m, 27.0, 21.0, -2.0, 1.8), cam(m, 32.0, 20.0, 1.0, 1.2), cam(m, 46.0, 18.0, 2.0, 1.2),
    cam(m, 50.0, 14.0, 4.0, 1.35), cam(m, 54.0, 23.0, 1.5, 1.55), cam(m, 70.0, 26.0, 0.0, 1.5), cam(m, 73.5, 28.0, -0.6, 1.75), cam(m, 84.0, 27.5, -0.8, 1.75), cam(m, 90.0, 29.0, -2.0, 1.5), cam(m, DUR, 26.0, -1.5, 1.5)],
  subtitles,
};
soundFor(tl, { ambience: "amb_swamp_dusk", extra: [{ type: "drone", t: 0, gain: 0.7 }, { type: "hush", from: 70.4, to: 73.15, level: 0.06, ramp: 0.8 }, { type: "oneshot", t: 0, sample: "amb_spore", gain: 0.5 }, { type: "oneshot", t: 22.0, sample: "trophy_creak", gain: 0.7 }, { type: "oneshot", t: 73.2, sample: "ape_huff", gain: 1.0 },
  { type: "oneshot", t: 83.4, sample: "tripband_chime", gain: 0.8 }, { type: "oneshot", t: LAST + 0.25, sample: "ape_roar", gain: 1.0 }] });
write("act5", tl);
const c = checker(m);
c.ground({ A: tracks.A, C: tracks.C, K: tracks.K }, DUR); c.ground({ B: tracks.B.filter(k => k[0] <= 50) }, 50);
c.spacing(tracks, DUR, 1.0);
c.lane("K", LAST, apeAt(LAST), tracks);
c.check(Math.hypot(KSTOP[0] - STAND[0], KSTOP[1] - STAND[1]) > 2.5, `KNOX stops short of the client (${Math.hypot(KSTOP[0] - STAND[0], KSTOP[1] - STAND[1]).toFixed(1)} m)`);
{ const d = Math.hypot(HIGH[0] - STAND[0], HIGH[1] - STAND[1]); c.check(d > 12, `REYES's high place is ${d.toFixed(1)} m from the client`); }
process.exit(c.report("act5") ? 1 : 0);
