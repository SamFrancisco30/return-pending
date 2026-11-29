// Episode 1 feasibility test (not a scene of the episode): can the swamp, the Skunk Ape and its two tricks be read on the overhead feed?
//   node episodes/ep01_skunk/build_test.mjs        (run from C:\Sam)  ->  episodes/ep01_skunk/timeline_test.json
//   python engine_spike/render_act.py test --ep ep01_skunk [--review 1.0]
// Map: scene/swamp_test.json (episodes/ep01_skunk/make_swamp_test.py). Metres: x east from the left edge of the boardwalk, y south.
//
// What happens (18 s):
//   0-3    HARLAN (the client) walks out along the hammock toward the mud flat, rifle ready; KNOX, HOUND and REYES a few metres behind.
//   3-4.2  The mud pool warms: something red RISES out of it where the feed showed nothing (its heat comes back as the mud falls off).
//   4.2    HARLAN fires and misses. 4.6 HOUND puts a tracking bolt in it: a red reticle locks on and stays.
//   5.2    It CHARGES the nearest man, HARLAN. KNOX steps across in front of him, shield set; 6.6 the shield throws it back 2.5 m.
//   7.2-10 It turns, lumbers back into the pool and SINKS: its heat goes out, the figure is gone, but the tag reticle stays on it.
//   9.5-18 The spore cloud rolls in from the east. 12-18 REYES's breath shows red: she has breathed it.
import fs from "node:fs";
const M = 64, X0 = 96, YC = 576, L = "../library/characters/", SCALE = 1.15, DUR = 18;
const P = (x, y) => [X0 + x * M, YC + y * M], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const face = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
const COLOR = !!process.env.RP_REAL;                          // RP_REAL=1: the colour feed (daylight drone picture, figures in their own clothes)
const scene = JSON.parse(fs.readFileSync("scene/swamp_test.json", "utf8"));
const have = c => fs.existsSync(`library/characters/${c}`);
// until the creature and the client are in the library, stand-ins keep the test running
const APE = have("skunk") ? "skunk" : "prisoner", CLIENT = have("harlan") ? "harlan" : "miller";
const A = APE === "skunk" ? { rise: "rise", idle: "idle", charge: "charge", knock: "knockback", walk: "walk", sink: "sink" } : { rise: "idle", idle: "idle", charge: "run", knock: "knockback", walk: "walk", sink: "idle" };
const H = CLIENT === "harlan" ? { aim: "aim", shoot: "shoot" } : { aim: "aim", shoot: "shoot" };

const POOL = [15.7, 2.7], HARLAN_STOP = [11.8, 1.5], KNOX_STEP = [12.95, 2.0];
const HIT_AT = 6.6, BACK = [14.6, 2.3];                         // where the shield throws it: back toward the pool
// the map moving with it (renderer/src/swamp_fx.ts): the water is alive; the pool breathes before anything shows; mud bursts when it rises,
// is thrown up where it lands, rings round its legs while it wades; when it has gone under, the pool keeps breathing where the tag is
const pal = COLOR ? "color" : undefined;
function swampLifeFor(Ek) {
  const at = t => { const k = Ek.findIndex(q => q[0] > t); if (k <= 0) return Ek[k < 0 ? Ek.length - 1 : 0].slice(1, 3); const a = Ek[k - 1], b = Ek[k], u = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  const list = [], out = [];
  for (const [t0, t1, every] of [[5.2, 6.55, 0.2], [HIT_AT, HIT_AT + 0.45, 0.15], [8.2, 9.3, 0.28]]) for (let t = t0; t < t1; t += every) list.push([+t.toFixed(2), ...P(...at(t)), 26]);
  for (let t = 5.35; t < 6.55; t += 0.33) out.push({ kind: "splash", t: +t.toFixed(2), ...xy(at(t)), size: 20, pal, seed: Math.round(t * 100) });      // its feet in the mud
  const dry = [...scene.zones.land, ...scene.zones.mud, ...scene.zones.boardwalk];
  return [{ kind: "water", dry, w: scene.canvas.w, h: scene.canvas.h, pal },
    { kind: "bubbles", from: 0.3, to: 3.0, ...xy(POOL), r: 26, every: 0.85, pal },                                  // before anything shows: the pool breathes
    { kind: "splash", t: 3.1, ...xy(POOL), size: 82, pal }, { kind: "splash", t: 3.55, ...xy([POOL[0] - 0.4, POOL[1] + 0.3]), size: 46, pal, seed: 9 },
    { kind: "rings", list, pal }, ...out,
    { kind: "splash", t: HIT_AT + 0.45, ...xy(BACK), size: 64, pal, seed: 4 },                                       // thrown back into the mud
    { kind: "splash", t: 9.55, ...xy(at(9.55)), size: 52, pal, seed: 6 },                                           // going under
    { kind: "bubbles", from: 10.4, to: DUR, ...xy(at(11)), r: 20, every: 1.1, pal, seed: 8 }];                    // and it is still breathing down there
}
const xy = q => { const [x, y] = P(...q); return { x, y }; };
// ---- [t, x, y, heading]
const tracks = {
  K: [[0, 8.0, 0.6, 10], [3.0, ...HARLAN_STOP, 15], [4.0, ...HARLAN_STOP, face(HARLAN_STOP, POOL)], [DUR, ...HARLAN_STOP, face(HARLAN_STOP, POOL)]],
  A: [[0, 6.4, -0.6, 10], [3.0, 9.6, 0.4, 15], [5.4, 10.4, 0.9, 20], [5.75, 12.0, 0.0, 20], [6.05, 13.2, 1.1, 60], [6.25, ...KNOX_STEP, face(KNOX_STEP, POOL)], [DUR, ...KNOX_STEP, face(KNOX_STEP, POOL)]],
  B: [[0, 6.8, 2.4, 0], [3.0, 10.0, 3.2, 0], [4.0, 10.2, 3.3, face([10.2, 3.3], POOL)], [DUR, 10.2, 3.3, face([10.2, 3.3], POOL)]],
  C: [[0, 5.0, 0.2, 5], [3.2, 8.4, -0.2, 10], [4.0, 8.4, -0.2, face([8.4, -0.2], POOL)], [DUR, 8.4, -0.2, face([8.4, -0.2], POOL)]],
};
// ---- the creature: [t, x, y, heading, heat]. Heat 0 = lying in the mud, invisible to the feed.
const Ek = [[0, ...POOL, 180, 0], [3.0, ...POOL, 180, 0], [4.0, ...POOL, 185, 1], [5.2, ...POOL, 185, 1], [6.55, 13.75, 2.1, 200, 1], [HIT_AT + 0.45, ...BACK, 200, 1],
  [7.6, ...BACK, 200, 1], [8.2, ...BACK, 20, 1], [9.2, 15.6, 2.8, 20, 1], [9.4, 15.6, 2.8, 20, 1], [10.6, 15.8, 2.9, 20, 0], [DUR, 16.6, 3.3, 20, 0]];
const ape = [{ from: 0, action: A.rise }, { from: 3.0, action: A.rise }, { from: 4.0, action: A.idle, loop: true }, { from: 5.2, action: A.charge, loop: true },
  { from: HIT_AT, action: A.knock }, { from: 7.6, action: A.walk, loop: true }, { from: 9.3, action: A.sink }];
ape[0] = { from: 0, action: A.sink };                            // before it rises it is lying as it was left: the last frame of going down
const walk = (to, then) => [{ from: 0, action: "walk", loop: true }, { from: to, action: then, loop: true }];
const sprites = {
  K: { dir: L + CLIENT, pxPerM: M, scale: SCALE, clips: [{ from: 0, action: "walk", loop: true }, { from: 3.0, action: "idle", loop: true }, { from: 3.6, action: H.aim, loop: true }, { from: 4.2, action: H.shoot }, { from: 4.8, action: H.aim, loop: true }] },
  A: { dir: L + "knox", pxPerM: M, scale: SCALE, clips: [{ from: 0, action: "walk", loop: true }, { from: 5.4, action: "run", loop: true }, { from: 6.25, action: "guard", loop: true }] },
  B: { dir: L + "hound", pxPerM: M, scale: SCALE, clips: [...walk(3.0, "idle"), { from: 4.1, action: "aim", loop: true }, { from: 4.6, action: "shoot" }, { from: 5.2, action: "aim", loop: true }] },
  C: { dir: L + "reyes", pxPerM: M, scale: SCALE, clips: [...walk(3.2, "idle"), { from: 4.0, action: "snipe_aim", loop: true }] },
  ENTITY: { dir: L + APE, pxPerM: M, scale: SCALE, clips: ape },
};
const apeAt = t => { const k = Ek.findIndex(q => q[0] > t); if (k <= 0) return Ek[k < 0 ? Ek.length - 1 : 0].slice(1, 3); const a = Ek[k - 1], b = Ek[k], u = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
const at = (track, t) => { const k = track.findIndex(q => q[0] > t); if (k <= 0) return track[k < 0 ? track.length - 1 : 0].slice(1, 3); const a = track[k - 1], b = track[k], u = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
const TAG_T = 4.75;
const fire = [{ t: 4.2, who: "HARLAN", kind: "rifle", target: "ENTITY", at: P(apeAt(4.2)[0] + 0.6, apeAt(4.2)[1] - 1.1) },      // the miss: it goes into the reeds past its shoulder
  { t: 4.6, who: "HOUND", kind: "bolt", target: "ENTITY", at: P(...apeAt(TAG_T)) }];
const repels = [{ t: HIT_AT, x: P(KNOX_STEP[0] + 0.5, KNOX_STEP[1] + 0.1)[0], y: P(KNOX_STEP[0] + 0.5, KNOX_STEP[1] + 0.1)[1], heading: face(KNOX_STEP, POOL), power: 0.9 }];
const impacts = [{ t: HIT_AT, x: P(KNOX_STEP[0] + 0.5, KNOX_STEP[1])[0], y: P(KNOX_STEP[0] + 0.5, KNOX_STEP[1])[1], r: COLOR ? 34 : 62, kind: "shield" }];
const swampLife = swampLifeFor(Ek).map(q => ({ from: q.t !== undefined ? q.t - 0.02 : 0, to: q.t !== undefined ? q.t + 6 : DUR + 1, ...q }));      // the compositor only draws a prop inside its window
const pxTrack = tr => ({ interp: "linear", keys: tr.map(([t, x, y, h]) => [t, ...P(x, y), h]) });
const tl = {
  _note: "generated by episodes/ep01_skunk/build_test.mjs", scene: "../scene/swamp_test.json",
  plates: COLOR ? { xray: "../concepts/swamp_test_color_a.png", fit: { sx: 1, sy: 1, dx: 0, dy: 0 }, grade: "none" } : { xray: "../concepts/swamp_test_plate_a.png", fit: { sx: 1, sy: 1, dx: 0, dy: 0 } },
  feedLabel: "ATC-0719 // MERCY SLOUGH LAPSE // TRIP RECORD // SRS", entityId: "UNK-SA", species: "skunk",
  duration: DUR, fps: 30, clockStart: "02:12:40", shots: [{ from: 0, to: DUR, type: "map" }], static: [],
  doors: {}, explored: [],
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: { interp: "linear", keys: Ek.map(([t, x, y, h, heat]) => [t, ...P(x, y), h, heat, t >= HIT_AT && t < HIT_AT + 0.12 ? 0.9 : 0, 1, 0, 0, 0]) },
  sprites, fire, impacts, flashes: [], repels,
  props: [
    { kind: "client", from: 0, to: DUR, track: pxTrack(tracks.K) },
    { kind: "tag", from: TAG_T, to: DUR, label: "TAG 01 // UNK-SA", track: { interp: "linear", keys: Ek.filter(q => q[0] >= TAG_T - 0.2).map(([t, x, y, h]) => [t, ...P(x, y), h]) } },
    { kind: "haze", from: 9.5, to: DUR + 3, x: P(25, 0)[0], y: P(25, 0)[1], r: 520, drift: [-62, 8], seed: 3, fadeIn: 3, ...(COLOR ? { rgb: "196,178,96", speck: "236,222,150" } : {}) },
    { kind: "breath", from: 12.0, to: DUR, period: 1.15, track: pxTrack(tracks.C) },
    ...swampLife,
  ],
  shieldStyle: COLOR ? "daylight" : undefined, repelLook: COLOR ? "dust" : undefined,
  events: [{ from: 3.4, to: 5.6, x: P(...POOL)[0], y: P(...POOL)[1] - 40, text: "HEAT SIGNATURE // NO PRIOR TRACE" }, { from: 9.6, to: 12.4, x: P(...POOL)[0], y: P(...POOL)[1] - 40, text: "HEAT LOST // TAG 01 ACTIVE" },
    { from: 12.2, to: 15.5, x: P(8.4, -0.2)[0], y: P(8.4, -0.2)[1] - 30, text: "REYES // EXHALE ANOMALOUS" }],
  camera: [[0, ...P(11.0, 1.2), 1.25], [5.0, ...P(12.0, 1.6), 1.45], [8.5, ...P(12.4, 1.6), 1.45], [12.0, ...P(13.5, 1.0), 1.05], [DUR, ...P(13.5, 1.0), 1.05]],
  subtitles: [],
};
{ const keys = [];                                              // KNOX's light shield: opens as he sets, flares on the blow, closes once it is back in the mud
  for (let t = 0; t <= DUR + 0.001; t += 0.05) { let g = Math.max(0, Math.min(1, (t - 6.0) / 0.3, (9.6 - t) / 0.4)); if (t >= HIT_AT && t < HIT_AT + 0.6) g += 0.9 * Math.exp(-(t - HIT_AT) / 0.14); keys.push([+t.toFixed(2), +g.toFixed(3)]); }
  tl.guard = { A: { interp: "linear", keys } }; }
fs.writeFileSync("episodes/ep01_skunk/timeline_test.json", JSON.stringify(tl));

// ---- checks: what the test depends on
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
const dry = q => { const px = P(...q); return [...scene.zones.land, ...scene.zones.mud, ...scene.zones.boardwalk].some(poly => inPoly(px, poly)); };
let bad = 0; const check = (ok, what) => { console.log(ok ? "[OK]  " : "[FAIL]", what); if (!ok) bad++; };
for (const [id, tr] of Object.entries(tracks)) { let wet = 0; for (let t = 0; t <= DUR; t += 0.25) if (!dry(at(tr, t))) wet++; check(wet === 0, `${id} stays on dry ground (${wet} wet samples)`); }
const trees = scene.places.trees;
for (const [id, tr] of Object.entries(tracks)) { let m = 9; for (let t = 0; t <= DUR; t += 0.25) for (const [x, y, r] of trees) m = Math.min(m, dist(at(tr, t), [x, y]) - r); check(m > 0.35, `${id} keeps clear of every trunk (closest ${m.toFixed(2)} m)`); }
{ let m = 9; const ids = Object.keys(tracks); for (let t = 0; t <= DUR; t += 0.1) for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) m = Math.min(m, dist(at(tracks[ids[i]], t), at(tracks[ids[j]], t))); check(m >= 1.0, `spacing between people >= 1.0 m (closest ${m.toFixed(2)} m)`); }
check(dist(apeAt(HIT_AT), KNOX_STEP) > 0.7 && dist(apeAt(HIT_AT), KNOX_STEP) < 1.3, `the creature meets the shield, not KNOX's body (${dist(apeAt(HIT_AT), KNOX_STEP).toFixed(2)} m at the blow)`);
check(at(tracks.A, 6.25)[0] > 0 && dist(at(tracks.A, 6.25), KNOX_STEP) < 0.01 && dist(apeAt(6.25), HARLAN_STOP) > dist(KNOX_STEP, HARLAN_STOP), "KNOX is set between it and HARLAN before it arrives");
for (const f of fire) { const who = { HARLAN: "K", HOUND: "B" }[f.who], s = at(tracks[who], f.t), e = [(f.at[0] - X0) / M, (f.at[1] - YC) / M];
  let m = 9; for (const [id, tr] of Object.entries(tracks)) { if (id === who) continue; const p = at(tr, f.t), L2 = dist(s, e) ** 2, u = Math.max(0, Math.min(1.2, ((p[0] - s[0]) * (e[0] - s[0]) + (p[1] - s[1]) * (e[1] - s[1])) / L2)); m = Math.min(m, dist(p, [s[0] + u * (e[0] - s[0]), s[1] + u * (e[1] - s[1])])); }
  check(m > 0.8, `${f.who}'s shot at ${f.t}s passes clear of friends (closest ${m.toFixed(2)} m)`); }
console.log(`stand-ins: creature=${APE}, client=${CLIENT}`); if (bad) process.exit(1);
