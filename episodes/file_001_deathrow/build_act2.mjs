// FILE 001 · DEATH ROW — ACT 2: the general block. Three things happen, and then the walk to death row.
//   node episodes/file_001_deathrow/build_act2.mjs        (run from C:\Sam)
// Metres on scene/greyrock_block.json: hall x 2..35, y 4.5..10.5; cells above (T1..T11, doors at y 5) and below (B1..B9, doors at y 10);
// way in at x = 2, way on to death row at x = 35; tables x 7-8.9, 13-14.8, 25-26.8, 30-31.8 (y 7..8); the officers' station x 18.2..19.8, y 4.9..6.
//
// The plot in plain words:
//   1. THE COUNT.  The squad comes in through the west door in single file (KNOX, REYES, COLE in the middle, FUSE, MILLER). The block
//      is still doing its job after nine years: a man stands at every cell door, an officer in a cap walks the top row counting
//      them, another stands at the station by the door lever. One cell is open and empty, and a man of Team 04 lies in it. KNOX
//      sends COLE to confirm him with REYES covering. COLE confirms and pulls back first, so when the officer gets to the open
//      cell the nearest person to it is REYES.
//   2. THE GRAB.  The count is one short. This is seen through the helmet camera of REYES, because the overhead feed cannot show it:
//      the officer stops at the open cell, looks in, and his pencil stops. Then only his head turns, too far, to her. KNOX tells
//      her to back away slowly; it is too late. He takes her by the arm, puts her in the cell with the dead man and slides the door
//      shut himself. The count is right; the block is content, and he walks on with his round. (There is no lever and no second officer.)
//   3. THE DOOR.  MILLER puts his hands on the cell door and pulls. Every head in the block turns to him at once (overhead: every man
//      turns and brightens; then his helmet camera). KNOX tells him to let go; they turn away again. So the place will not let her out,
//      and there is one way left: FUSE can cut the lock with a charge, and it will not be quiet. KNOX says do it.
//   4. THE WAY OUT.  The lock goes. REYES steps out, and the count is one short again: every door on the block opens by itself and every
//      man in it comes to put the number right. The squad closes up back to back with KNOX at the front, facing the way on. KNOX opens
//      the light shield (the picture holds while its card is read) and lets the men from the east end bunch against it, the officer
//      among them, then throws them all back with one blow; the guns finish it. They go on east past two more of Team 04, which makes
//      three of four, and out by the east door. (2026-11-27, after the user's notes: the fight is in three parts with one man getting
//      hold of COLE; the shield's card is the held picture of the blow; nobody marches out in a file.)
//   THE WALK.  Seen from above again: five blips through the covered passage to the isolation block, and its sealed door.
import fs from "node:fs";
import { addSound } from "./sound_cues.mjs";
import { EQUIP, markClient } from "./cast_ui.mjs";
const M = 56, L = "../library/characters/", SCALE = 1.12, HOT = L + "resident", DIM = L + "resident_dim";
const P = (x, y) => [8 + M * x, 20 + M * y];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), lerp = (a, b, u) => a + (b - a) * u;
const face = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
let seed = 23; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const NAME = { A: "KNOX", B: "FUSE", C: "REYES", D: "MILLER", E: "COLE" }, SQUAD = ["A", "B", "C", "D", "E"];

// ---- times
// the officer reaches the open cell at T5A, stands at it, turns his head at TURN, takes her at GRAB; she is in the cell at IN_CELL
// Z: the way in and the watching that now come first (2026-11-28, long version): the squad comes in by bounds and holds at the west door while the
// officer finishes the south row and walks through them to start the north row. Everything that used to start at 0 starts at Z.
const O = 40.25, Z = 21.6 + O,      /* O (2026-11-28): the watching at the door is longer by six more doors of the officer's south row, while KNOX tells REYES what residents are */ T5A = Z + 12.0, TURN = T5A + 3.2, GRAB = T5A + 8.3, IN_CELL = T5A + 11.4, SHUT = IN_CELL + 1.5;
// The helmet shots are approved as they are (user, 2026-11-27: "bodycam 做好了就别碰了"): MILLER's is 1.8 s from clip 0.5 with KNOX's line 0.2 s in. Pauses go on the overhead feed, never into a helmet shot.
// MILLER pulls at the door at PULL; every head turns at TA and turns away again at REL; FUSE goes to the lock at RUN_F and has the charge on it at PLANT.
// The lock goes at BLAST; REYES is out of the cell at OUT, which makes the count short again, and the block wakes at WAKE. R0 is the old "blast" for everything that reacts to the waking.
const PULL = SHUT + 11.0,       /* they watch him go on with his round first: with the count right, nothing happens */  TA = PULL + 0.5, CAM_M = TA + 1.7, REL = TA + 3.6, RUN_F = REL + 0.9, PLANT = RUN_F + 2.6, BLAST = PLANT + 12.6, OUT = BLAST + 1.6, WAKE = OUT + 0.6, R0 = WAKE - 0.6;
// The fight: the whole block comes on at once. KNOX opens the shield as he reaches his place and holds the east end on it by himself while the
// others fight the rest and cannot keep up; when the east end is all on the shield,
// on the blow itself the picture holds for the shield's card (CARD_T, for HOLD seconds), then the blow lands and the guns finish it.
const T_SHIELD = R0 + 2.3, REPEL = R0 + 9.0, CARD_T = REPEL - 0.1, HOLD = 2.4;
// ---- places
const T5_DOOR = [15.5, 5.0], LOCK = [16.1, 4.68], PULL_AT = [15.2, 5.25], BACK_WALL = [16.3, 2.5], IN_AT = [16.4, 3.55],      /* IN_AT: where she is put, out of the sweep of the door leaf (hinged at x 14.79, 1.43 long) */ G1_ON = [21.5, 5.18], BODY = [15.3, 3.0];
const LANE = 8.9, STOP = { A: 13.4, C: 12.0, E: 10.6, B: 9.2, D: 7.8 };              // where each halts on the south lane, in marching order
const WEDGE = { A: [18.4, 7.5], B: [16.7, 9.0], D: [14.3, 5.9], E: [15.5, 8.65], C: [15.7, 6.0] };      /* COLE clear of the stools at the table end */   // backs together between the tables, KNOX in front facing east, MILLER watching the way they came
const COLE_AT = [15.3, 5.75], REYES_AT = [13.9, 6.19];      // she covers from the entrance side of the door, so in her camera the cells stay on the left as they were when she came in

// ---- the squad: [t, x, y, heading]. In by the west door in single file, down the south lane.
const ORDER = ["A", "C", "E", "B", "D"], V_IN = 2.0, tracks = {};
// Furniture nobody walks through: each mess table with the stools round it (there is no officers' station on the plate). A rect is where a person's
// CENTRE may not be. Every walk goes round them: if the straight line is blocked, it goes by the best corner of what blocks it.
const OBST = [7.0, 13.0, 25.0, 30.0].map(x => [x - 0.35, 6.2, x + 1.79 + 0.35, 8.8]);
const inside = (p, r, e = 0.02) => p[0] > r[0] + e && p[0] < r[2] - e && p[1] > r[1] + e && p[1] < r[3] - e;
const blocker = (a, b) => { const n = Math.max(2, Math.ceil(dist(a, b) / 0.08)); for (let i = 0; i <= n; i++) { const q = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], r = OBST.find(r => inside(q, r)); if (r) return r; } return null; };
function route(a, b, depth = 0) { const r = blocker(a, b); if (!r || depth > 4) return [b]; const g = 0.06, cs = [[r[0] - g, r[1] - g], [r[2] + g, r[1] - g], [r[0] - g, r[3] + g], [r[2] + g, r[3] + g]].filter(c => !blocker(a, c) && dist(a, c) > 0.05);
  if (!cs.length) return [b]; const c = cs.sort((p, q) => dist(a, p) + dist(p, b) - dist(a, q) - dist(q, b))[0]; return [c, ...route(c, b, depth + 1)]; }
const walk = (keys, to, v, h) => { for (const q of route([keys.at(-1)[1], keys.at(-1)[2]], to)) { const a = keys.at(-1); keys.push([a[0] + dist([a[1], a[2]], q) / v, ...q, face([a[1], a[2]], q)]); } if (h != null) keys.at(-1)[3] = h; return keys; };
const wait = (keys, t, h) => { const a = keys.at(-1); if (t > a[0]) keys.push([t, a[1], a[2], h ?? a[3]]); return keys; };
function posOf(k, t) { if (t <= k[0][0]) return [k[0][1], k[0][2]]; for (let i = 1; i < k.length; i++) if (k[i][0] >= t) { const a = k[i - 1], b = k[i], u = (t - a[0]) / (b[0] - a[0] || 1); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; } return [k.at(-1)[1], k.at(-1)[2]]; }
const HOLD_AT = { A: [5.2, 7.9, 0], C: [4.5, 6.8, -30], E: [4.2, 9.1, 35], B: [3.0, 6.9, -20], D: [2.8, 8.6, -10] };      /* the plate has a closed corner north of the door (x under 3.7, y under 6.3): everyone stays south of it */      // inside the west door: KNOX in front, a pair either side, MILLER watching the way they came
ORDER.forEach((id, i) => { const q = [0.6 - 1.25 * i, 7.3], k = [[0, ...q, 0], [0.5 + i * 0.35, ...q, 0]];      /* (user, 2026-11-28) they were all standing on one spot outside the door and came out of each other: now a file in the passage, 1.25 m apart, each stepping off a moment after the one in front */ walk(k, [2.0, 7.3], V_IN); walk(k, HOLD_AT[id].slice(0, 2), V_IN, HOLD_AT[id][2]); wait(k, Z + i * 1.2); if (id === "B") walk(k, [4.8, 7.6], V_IN); walk(k, [5.8, LANE], V_IN); walk(k, [STOP[id], LANE], V_IN, 0); tracks[id] = k; });
// COLE goes to the open cell to confirm the man in it; REYES covers him from the far side of the door
{ const e = tracks.E, c = tracks.C, tGo = Z + 5.6, cut = (k, t) => { const p = posOf(k, t); while (k.at(-1)[0] > t) k.pop(); k.push([t, ...p, 0]); };
  cut(e, tGo); walk(e, [10.9, 6.2], 2.6); walk(e, COLE_AT, 2.6, -90); e.kneel = [e.at(-1)[0], Z + 10.4]; wait(e, Z + 10.4, -90); walk(e, [15.6, 6.1], 2.4); walk(e, [15.6, 9.2], 2.4); walk(e, [15.6, 9.8], 2.4, -80); wait(e, R0 + 0.3, -60);
  cut(c, tGo + 1.5); walk(c, [11.6, 6.3], 2.6); walk(c, REYES_AT, 2.6, -35); wait(c, GRAB - 0.9, -35); walk(c, [13.6, 6.0], 0.5, -35); wait(c, GRAB, -35);   // she follows COLE up and covers him from behind; when the officer turns she starts to back off, too late
  c.push([GRAB + 1.6, 15.7, 5.0, -80], [IN_CELL, ...IN_AT, -90], [IN_CELL + 0.6, ...IN_AT, 90], [PLANT + 3.2, ...IN_AT, 90], [PLANT + 4.4, ...BACK_WALL, 60], [BLAST + 0.5, ...BACK_WALL, 60], [BLAST + 1.05, 16.45, 3.8, 100], [OUT, 15.55, 5.2, 110]); walk(c, WEDGE.C, 2.4, 150); c.out = c.at(-1)[0]; }      // told to get to the back wall; out through the blown door at OUT
// FUSE to the lock of her cell door, plants, comes back to cover
{ const b = tracks.B; wait(b, RUN_F, 0); walk(b, [10.4, 6.6], 3.2); walk(b, [15.95, 5.45], 3.2, -80); b.plant = [b.at(-1)[0], PLANT + 9.0]; wait(b, b.plant[1], -80); walk(b, [17.3, 9.6], 1.7, -60);      /* he looks the lock over, is told to do it, lays the charge, and backs off to cover */ b.back = b.at(-1)[0]; wait(b, R0 + 0.3, -40); }
// MILLER goes to the cell door when she is taken, puts his hands on it and pulls; lets go when he is told, and steps back where he can see it
{ const d = tracks.D; wait(d, GRAB + 0.6, 0); walk(d, [6.3, 8.95], 2.8); walk(d, [6.3, 5.9], 2.8); walk(d, [12.6, 5.9], 2.8, face([12.6, 5.9], T5_DOOR));       /* round the west end of the first table, so he passes nobody on the lane */ wait(d, PULL - 1.9); walk(d, PULL_AT, 2.4, face(PULL_AT, T5_DOOR)); d.pull = [d.at(-1)[0], REL]; wait(d, REL + 0.3, face(PULL_AT, T5_DOOR)); walk(d, [11.8, 5.2], 2.6, face([11.8, 5.2], T5_DOOR)); wait(d, R0 + 1.4, face([11.8, 5.2], [16.1, 4.85])); }      /* back along the cell fronts, out of the way FUSE comes */
wait(tracks.A, PLANT + 5.4, 0); wait(tracks.A, PLANT + 5.9, -52); wait(tracks.A, R0 + 0.3, -52);      // KNOX turns to the door when the charge goes on
// the wedge, as soon as the doors are open
for (const id of ["A", "B", "D", "E"]) { const k = tracks[id]; wait(k, R0 + (id === "A" ? 0.3 : id === "E" ? 1.7 : 1.4)); walk(k, WEDGE[id], 3.0, id === "A" ? 0 : id === "B" ? 150 : id === "D" ? 200 : 180); k.set = k.at(-1)[0]; }
const at = (id, t) => posOf(tracks[id], t);

// ---- the block's people. Three bodies and the officers, every loop out of step, nobody standing quite square.
const mobs = [], sprites = {}, fire = [], impacts = [], flashes = [], repels = [];
const mob = (id, keys) => mobs.push({ id, species: "inmate", track: { interp: "linear", keys: keys.map(([t, x, y, h, v = 1]) => [t, ...P(x, y), h, v, 0, 1, 0, 0, 0]) } });
const spr = (id, clips, sfx = "") => { sprites[id] = { dir: DIM + sfx, pxPerM: M, scale: SCALE * (sfx === "_g" ? 1.0 : 0.94 + 0.12 * rnd()), phase: rnd(), clips: clips.sort((a, b) => a.from - b.from) }; };
const dim = (from, action, sfx) => ({ from, dir: DIM + sfx, action, loop: true }), hot = (from, action, sfx, loop = true) => ({ from, dir: HOT + sfx, action, ...(loop ? { loop } : {}) });
// G1 walks the count along the top row: a stop at every door, T1 to the open one
// before that he finishes the south row (a stop and a nod at each door), crosses the hall at the west end, an arm's length from KNOX, and starts the north row
const g1 = [[0, 33.5, 9.82, 90], [1.0, 33.5, 9.82, 90], [1.2, 33.5, 9.82, 180]];
for (let x = 30.5, t = 4.95; x >= 6.5; x -= 3, t += 5.75) g1.push([t, x, 9.82, 180], [t + 0.2, x, 9.82, 90], [t + 1.85, x, 9.82, 90], [t + 2.05, x, 9.82, 180]);      // a stop and a nod at every door of the south row, nine of them, the last three in front of the squad
g1.push([13.1 + O, 6.3, 9.82, 180], [13.3 + O, 6.3, 9.82, -90], [19.1 + O, 6.3, 5.18, -90], [19.3 + O, 6.3, 5.18, 0], [19.6 + O, 6.5, 5.18, 0], [21.2 + O, 6.5, 5.18, -90], [Z, 6.5, 5.0, -90]);
for (let i = 2; i <= 4; i++) { const x = 3.5 + 3 * i, t = Z + 3 * i; g1.push([t - 2.5, x - 3, 5.0, -90], [t - 2.3, x - 3, 5.0, 0], [t - 0.3, x, 5.0, 0], [t - 0.1, x, 5.0, -90]); }       // arrives at T5 at 11.7
g1.push([T5A, ...T5_DOOR, -90], [TURN, ...T5_DOOR, -90], [TURN + 1.4, ...T5_DOOR, face(T5_DOOR, REYES_AT)], [GRAB - 1.0, ...T5_DOOR, face(T5_DOOR, REYES_AT)], [GRAB, 14.45, 5.65, face(T5_DOOR, REYES_AT)], [GRAB + 0.3, 14.45, 5.65, -60], [GRAB + 1.6, 15.5, 5.1, -80], [IN_CELL, 15.55, 4.05, -80], [IN_CELL + 0.2, 15.55, 4.05, 80],
  [IN_CELL + 0.7, 16.5, 5.18, 90], [IN_CELL + 0.8, 16.5, 5.18, 180], [SHUT + 0.3, 16.5, 5.18, 180], [SHUT + 0.5, 16.5, 5.18, 0]);      // out of the cell, slides the door shut with his own hand, and on with his round
const g1c = [];
{ for (let i = 0; i + 1 < g1.length; i++) { const a = g1[i], b = g1[i + 1]; const act = dist([a[1], a[2]], [b[1], b[2]]) / (b[0] - a[0] || 1) > 0.25 ? "walk" : "stand"; if (!g1c.length || g1c.at(-1).action !== act) g1c.push(dim(a[0], act, "_g")); }
  g1c.push(hot(TURN, "turn", "_g", false), dim(TURN + 1.3, "stand", "_g"), dim(GRAB - 1.0, "walk", "_g"), dim(IN_CELL + 1.0, "stand", "_g"), dim(SHUT + 0.5, "walk", "_g")); }
walk(g1, [18.5, 5.18], 0.8, -90); wait(g1, g1.at(-1)[0] + 1.6, -90); walk(g1, G1_ON, 0.8, -90);
for (const k of g1) if (k[2] > 4.9 && k[2] < 5.2) k[2] = 5.18;                                        // his round runs clear of the cell fronts, not along the bars                                               // round the station to the next door (he is stopped on the way when the heads turn)
// the inmates: one to a cell on the hall, standing at his door. T5 is the empty one.
const BODIES = ["", "_b", "", "_c", "", "", "_b", "_c", ""], inmates = [];
inmates.push({ id: "G1", officer: true, home: [...G1_ON], door: [G1_ON[0], 4.95], h: -90 });
// Nobody stands the same way: some have their hands on the bars (right at the door), some stand with folded arms or just stand, further back and not square to the door.
const STANCES = ["stand_rail", "stand", "stand_fold", "stand", "stand_rail", "stand_fold", "stand"], stanceOf = i => STANCES[(i * 3 + 1) % STANCES.length];
const place = (x, wall, sgn, st) => st === "stand_rail" ? [x + 0.3 * (rnd() - 0.5), wall - sgn * 0.42] : [x + 0.8 * (rnd() - 0.5), wall - sgn * (0.75 + 0.75 * rnd())];
for (let i = 1; i < 11; i++) if (i !== 4) { const st = stanceOf(i); inmates.push({ id: `T${i + 1}`, stance: st, home: place(3.5 + 3 * i, 4.5, 1, st), door: [3.5 + 3 * i, 4.95], h: 90 + (st === "stand_rail" ? 12 : 50) * (rnd() - 0.5) }); }
[2, 5, 8, 11, 14, 21, 24, 27, 30].forEach((x, i) => { const st = stanceOf(i + 12); inmates.push({ id: `B${i + 1}`, stance: st, home: place(x + 1.5, 10.5, -1, st), door: [x + 1.5, 10.05], h: -90 + (st === "stand_rail" ? 12 : 50) * (rnd() - 0.5) }); });
// The count is 28 men and the hall holds 18. The other ten are down the passage that opens in the bottom wall (x 17..21): four in the cells either side of it,
// which the feed shows when it looks that way, and six further down, beyond what it covers. When the block wakes they come up the passage into the hall.
const MOUTH = x => [x, 9.95];
[[16.3, 14.9, 17.7], [16.3, 17.9, 17.7], [21.7, 14.9, 20.3], [21.7, 17.9, 20.3]].forEach(([x, y, cx], i) => inmates.push({ id: `S${i + 1}`, south: true, stance: stanceOf(i + 30), home: [x, y], via: [[cx, y], MOUTH(cx + (cx < 19 ? 0.5 : -0.5))], door: MOUTH(cx), h: cx < 19 ? 0 : 180 }));
for (let i = 0; i < 6; i++) { const x = 17.9 + 0.44 * i; inmates.push({ id: `S${i + 5}`, south: true, stance: "stand", home: [x, 20.9 + 0.6 * (i % 3) + 0.5 * rnd()], via: [MOUTH(x)], door: MOUTH(x), h: -90 }); }
inmates.forEach((m, i) => { m.sfx = m.officer ? "_g" : BODIES[(i * 5 + 2) % BODIES.length]; m.east = !m.south && m.door[0] > 18.5 && m.door[0] < 30; m.go = WAKE + (m.south ? 1.0 + 2.5 * rnd() : m.east ? 0.6 + 1.4 * rnd() : 0.5 + 2.4 * rnd()); m.v = m.south ? 1.9 : m.east ? 1.65 : 1.45;      /* both ends wake together; KNOX has the shield open as he gets there and holds the east end on it alone while the rest fight */
  m.pos = [...m.home]; m.hd = m.h; m.path = [[0, ...m.home, m.h], [m.go, ...m.home, m.h]]; m.alive = true; m.ev = []; m.state = "wait"; });
// the fight: each comes out of his door and goes for whoever is nearest, stopping at arm's length. The men from the east end are let
// come on until KNOX's blow; everyone else is shot as soon as someone has a clear line to him.
const SHOOTERS = [{ id: "B", from: R0 + 2.8, cad: 0.95, kind: "rifle", n: 5, dt: 1 / 12 }, { id: "D", from: R0 + 2.5, cad: 1.15, kind: "rifle", n: 3, dt: 0.125 }, { id: "C", from: 0, cad: 0.9, kind: "pistol_s", n: 2, dt: 0.22 }, { id: "A", from: REPEL + 0.55, cad: 1.0, kind: "shotgun", n: 1, dt: 0 }];
SHOOTERS[2].from = tracks.C.out + 0.3;
const clearLane = (id, from, to, t) => SQUAD.every(o => { if (o === id) return true; const p = at(o, t), L0 = dist(from, to), far = [from[0] + (to[0] - from[0]) * (L0 + 5) / L0, from[1] + (to[1] - from[1]) * (L0 + 5) / L0], u = ((p[0] - from[0]) * (far[0] - from[0]) + (p[1] - from[1]) * (far[1] - from[1])) / dist(from, far) ** 2;
  return u <= 0 || u >= 1 || Math.abs((p[0] - from[0]) * (far[1] - from[1]) - (p[1] - from[1]) * (far[0] - from[0])) / dist(from, far) >= 0.8; });
{ const g = inmates.filter(m => !m.east && !m.officer).sort((a, b) => dist(a.door, WEDGE.E) - dist(b.door, WEDGE.E))[0]; g.grab = true; g.go = WAKE + 2.6; }
const KNOCK = { shotgun: 2.6, rifle: 0.7, pistol: 0.35, pistol_s: 0.35 }, thrown = [];      // metres a body goes back when it is put down, by what hit it
{ const e = inmates.filter(m => m.east).sort((a, b) => face(WEDGE.A, a.door) - face(WEDGE.A, b.door)); e.forEach((m, i) => { m.slotA = (-44 + 88 * i / Math.max(1, e.length - 1)) * Math.PI / 180; m.slotR = i % 2 ? 1.95 : 1.3; }); }
let closest = [99], CLEAR = REPEL + 3, pushed = [], CAUGHT = null, FIRST_E = null;
const REACH = 1.3, DT = 0.05;
for (let t = WAKE; t < R0 + 26; t += DT) {
  if (Math.abs(t - REPEL) < DT / 2) {                                           // the blow: everything in front of the shield goes back three metres, on its feet
    const k = at("A", t);
    for (const m of inmates) { if (!m.alive || t < m.go) continue; const d = dist(m.pos, k), ang = Math.abs(face(k, m.pos)); if (m.pos[0] <= k[0] || d > 3.9 || ang > 72) continue;
      const to = [m.pos[0] + (m.pos[0] - k[0]) / d * 3.0, Math.min(9.7, Math.max(5.3, m.pos[1] + (m.pos[1] - k[1]) / d * 3.0))];
      m.path.push([t, ...m.pos, m.hd], [t + 0.35, ...to, m.hd]); pushed.push({ id: m.id, d, moved: dist(m.pos, to) }); m.pos = to; m.stun = t + 1.15; m.ev.push([t, "hit"], [t + 1.15, "walk"]); m.state = "walk"; }
  }
  for (const m of inmates) { if (!m.alive || t < m.go || t < (m.stun ?? 0)) continue;
    const inHall = m.pos[1] > 4.9 && m.pos[1] < 10.1, slot = m.slotA != null && t < REPEL, kA = at("A", t), near = m.grab ? at("E", t) : slot ? [kA[0] + m.slotR * Math.cos(m.slotA), kA[1] + m.slotR * Math.sin(m.slotA)] : SQUAD.map(o => at(o, t)).sort((a, b) => dist(a, m.pos) - dist(b, m.pos))[0],
      tgt = inHall ? near : (m.via?.length ? m.via[0] : m.door), d = dist(m.pos, tgt), stop = inHall ? (m.grab ? 0.75 : slot ? 0.05 : REACH) : 0.05;
    if (!inHall && m.via?.length && d < 0.12) m.via.shift();
    if (m.state === "wait") { m.state = "walk"; m.ev.push([t, "walk"]); }
    if (d > stop + 0.02) { const via = inHall ? route(m.pos, tgt)[0] : tgt, dv = dist(m.pos, via) || 1, s = Math.min(via === tgt ? d - stop : dv, m.v * DT); m.pos = [m.pos[0] + (via[0] - m.pos[0]) / dv * s, m.pos[1] + (via[1] - m.pos[1]) / dv * s]; m.hd = face(m.pos, via); if (slot && d < 0.4) m.hd = face(m.pos, kA); if (m.state === "claw") { m.state = "walk"; m.ev.push([t, "walk"]); } }
    else if (inHall && m.state !== "claw") { m.state = "claw"; m.ev.push([t, "attack"]); if (slot) m.hd = face(m.pos, kA);
      if (m.east && FIRST_E == null) FIRST_E = t;
      if (m.grab && CAUGHT == null) { CAUGHT = t; { const sE = SHOOTERS.find(q => q.id === "E"); if (sE) sE.free = t + 1.6; } m.claimed = true; m.td = t + 1.0; m.by = "B"; const sB = SHOOTERS[0]; sB.free = t + 1.5; (sB.clips ??= []).push([t + 0.55, 0.3]);
        for (let k = 0; k < 3; k++) fire.push({ t: t + 0.6 + k / 12, who: "FUSE", kind: "rifle", at: P(...m.pos), save: true }); } }
    if (Math.round(t / DT) % 4 === 0) m.path.push([t, ...m.pos, m.hd]);
    if (!m.grab) for (const o of SQUAD) { const g = dist(m.pos, at(o, t)); if (g < closest[0]) closest = [g, m.id, NAME[o], t]; } }
  for (const s of SHOOTERS) { if (t < s.from || t < (s.free ?? 0)) continue; const me = at(s.id, t);
    const c = inmates.filter(m => m.alive && !m.claimed && !m.grab && t >= m.go && !(m.east && t < REPEL + 0.5) && m.pos[1] > 4.85 && m.pos[1] < 10.15 && clearLane(s.id, me, m.pos, t)).sort((a, b) => Math.min(...SQUAD.map(o => dist(at(o, t), a.pos))) - Math.min(...SQUAD.map(o => dist(at(o, t), b.pos))))[0];
    if (!c) continue; c.claimed = true; s.free = t + s.cad; c.td = t + (s.n - 1) * s.dt * 0.6 + 0.08; c.by = s.id;
    for (let k = 0; k < s.n; k++) fire.push({ t: t + k * s.dt, who: NAME[s.id], kind: s.kind, at: P(...c.pos) }); (s.clips ??= []).push([t, s.n * s.dt]); }
  for (const m of inmates) if (m.alive && m.td != null && t >= m.td) { m.alive = false; const kind = SHOOTERS.find(q => q.id === m.by)?.kind ?? "rifle", from = at(m.by ?? "A", m.td), d0 = dist(from, m.pos) || 1, K = KNOCK[kind] ?? 0.4, hd = face(m.pos, from);
    let to = [Math.min(34.3, Math.max(2.7, m.pos[0] + (m.pos[0] - from[0]) / d0 * K)), Math.min(9.9, Math.max(5.1, m.pos[1] + (m.pos[1] - from[1]) / d0 * K))]; if (blocker(m.pos, to)) to = [...m.pos];
    m.path.push([m.td, ...m.pos, hd, 1], [m.td + (K > 1 ? 0.3 : 0.16), ...to, hd, 1], [m.td + 1.2, ...to, hd, 1], [m.td + 2.4, ...to, hd, 0]);      /* the body cools and is gone from the feed (user, 2026-11-28: no bodies left lying) */ thrown.push({ id: m.id, kind, d: dist(m.pos, to) }); m.pos = to;
    flashes.push({ t: m.td, who: m.id }); CLEAR = Math.max(CLEAR, m.td); }
  if (t > REPEL + 2 && inmates.every(m => !m.alive)) break;
}
// Every head turns: at TA each man (and the officer, wherever his round has got him) turns to MILLER and brightens; at REL they turn away.
const LOOKS = [];                                                               // how far each turned, for the checks
for (const m of inmates) {
  const rest = m.path.slice(2), here = m.officer ? posOf(g1, TA) : m.home, hNow = m.officer ? 0 : m.h, hM = face(here, PULL_AT); LOOKS.push(Math.abs(((hM - hNow + 540) % 360) - 180));
  const look = [[TA, ...here, hNow], [TA + 0.25, ...here, hM], [REL, ...here, hM], [REL + 0.5, ...here, hNow]];
  let pre = [m.path[0]], after = [];
  if (m.officer) { pre = g1.filter(k => k[0] < TA); const k = [[REL + 0.5, ...here, 0]]; walk(k, G1_ON, 0.8, -90); after = k.slice(1); m.there = k.at(-1)[0]; }
  mob(m.id, [...pre, ...look, ...after, [Math.max(m.go, (m.there ?? 0) + 0.05), ...m.home, m.h], ...rest]);
  const c = m.officer ? g1c.filter(q => q.from < TA) : [dim(0, m.stance, m.sfx)];
  c.push(hot(TA, "idle", m.sfx), dim(REL + 0.4, m.officer ? "walk" : m.stance, m.sfx)); if (m.officer) c.push(dim(m.there, "stand", m.sfx));
  c.push(hot(WAKE + 0.5 * rnd(), "turn", m.sfx, false), hot(WAKE + 0.7, "idle", m.sfx));
  for (const [t, a] of m.ev) if (m.td == null || t < m.td) c.push(hot(t, a, m.sfx, a !== "hit")); if (m.td != null) c.push(hot(m.td, rnd() < 0.5 ? "down" : "down2", m.sfx, false)); spr(m.id, c, m.sfx); }
repels.push({ t: REPEL, x: P(WEDGE.A[0] + 0.5, WEDGE.A[1])[0], y: P(WEDGE.A[0] + 0.5, WEDGE.A[1])[1], heading: 0, power: 0.7 });

// ---- on east: the same marching order down the south lane, past two more of Team 04, to the east door
const T_MOVE = +(CLEAR + 1.0).toFixed(2), T04B = [27.5, 8.25], T04C = [28.5, 7.35], EXIT = { A: [34.2, 7.6], B: [33.6, 6.2], C: [32.4, 5.6], E: [32.8, 8.4], D: [31.4, 9.4] };
// Not a file on parade. A breath first (weapons come down, KNOX asks after REYES), then they go by bounds down both sides of the tables,
// each stopping to cover a different way: KNOX ahead with COLE behind him on the south side, FUSE and REYES on the north, MILLER last and looking back.
// COLE stops at the two men of Team 04 while the others hold; then on to the east door.
const T_GO = +(T_MOVE + 4.8).toFixed(2), LN = 5.55, LS = 9.3;
const bound = (id, t0, to, h, v = 2.4) => { const k = tracks[id]; wait(k, t0); walk(k, to, v, h); return k.at(-1)[0]; };
const H1 = Math.max(bound("A", T_GO, [23.4, 8.0], 0), bound("B", T_GO + 0.5, [21.8, LN], -55), bound("C", T_GO + 0.9, [20.0, LN], -50), bound("E", T_GO + 1.3, [20.4, 8.9], 0), bound("D", T_GO + 1.7, [18.2, 7.4], 180)) + 0.5;
bound("A", H1, [28.9, LS], 0); bound("B", H1 + 0.4, [27.9, LN], -40); const E_AT = bound("E", H1 + 0.7, [27.7, LS], -80); bound("C", H1 + 1.2, [25.6, LN], -60); const H2 = bound("D", H1 + 1.6, [23.4, 7.6], 180);
tracks.E.kneel2 = [E_AT, E_AT + 2.6]; const K2 = Math.max(H2, E_AT + 2.6) + 0.2;
bound("A", K2, EXIT.A, 0); bound("B", K2 + 0.3, EXIT.B, 0); bound("E", K2 + 0.6, EXIT.E, 0); bound("C", K2 + 1.0, EXIT.C, 0); bound("D", K2 + 1.4, EXIT.D, 180);
const T_END = +(Math.max(...SQUAD.map(id => tracks[id].at(-1)[0])) + 1.0).toFixed(2), LINK_DUR = 5.0, DUR = +(T_END + LINK_DUR).toFixed(2);
for (const k of Object.values(tracks)) wait(k, DUR);
// ---- where they look while they stand (user, 2026-11-28: nobody stands frozen through a talk; they turn to what matters and to whoever is speaking)
// look(id, t0, t1, f): between t0 and t1, for as long as the person is standing in one place, the heading is f(t, here) instead of whatever it was;
// it eases in over 0.5 s and is back on the old heading at the end. sway() adds a slow, small, per-person drift so that nobody is a statue.
const hAt = (k, t) => { let h = k[0][3]; for (let i = 1; i < k.length; i++) { if (k[i][0] > t) { const a = k[i - 1], u = (t - a[0]) / (k[i][0] - a[0] || 1); return a[3] + ((((k[i][3] - a[3]) % 360) + 540) % 360 - 180) * u; } h = k[i][3]; } return h; };
const turnTo = (a, b, u) => a + ((((b - a) % 360) + 540) % 360 - 180) * Math.max(0, Math.min(1, u));
const sway = (id, t, deg = 9) => deg * Math.sin(t * (0.55 + 0.07 * SQUAD.indexOf(id)) + 1.7 * SQUAD.indexOf(id));
function look(id, t0, t1, f) { const k = tracks[id], mid = (t0 + t1) / 2, here = posOf(k, mid), still = t => dist(posOf(k, t), here) < 0.03;
  if (!still(mid)) return; while (t0 < mid && !still(t0)) t0 += 0.1; while (t1 > mid && !still(t1)) t1 -= 0.1; if (t1 - t0 < 1.2) return;
  const h0 = hAt(k, t0), h1 = hAt(k, t1), add = [[t0, ...here, h0]];
  for (let t = t0 + 0.25; t < t1 - 0.5; t += 0.25) add.push([+t.toFixed(3), ...here, turnTo(h0, f(t, here), (t - t0) / 0.5)]);
  add.push([t1, ...here, h1]); k.splice(0, k.length, ...k.filter(q => q[0] < t0 - 1e-6 || q[0] > t1 + 1e-6).concat(add).sort((a, b) => a[0] - b[0])); }      /* in place: the track carries its own notes (plant, kneel, set) */
const G = t => posOf(g1, t), HEAR = (s, pad = 0.2) => [s.from - pad, s.to + pad];
{ // the way in: they watch the officer finish his row and walk through them. MILLER checks the door behind them once, then has his eyes in the hall like the rest
  const inAt = id => tracks[id].find(q => dist([q[1], q[2]], HOLD_AT[id]) < 0.03)[0], outAt = id => Z + ORDER.indexOf(id) * 1.2;
  const ask = t => (t > 3.4 && t < 5.8) || (t > 8.1 && t < 12.5) || (t > 32.1 && t < 36.5) || (t > 44.6 && t < 48.5), near = O - 6.3;      /* from here he is two doors off and they all watch him */
  const first = { A: t => (t > 5.8 && t < 7.9) || (t > 9.8 && t < 13.2) || (t > 33.8 && t < 37.0) || (t > 46.5 && t < 48.6) ? face(HOLD_AT.A, HOLD_AT.C) : face(HOLD_AT.A, G(t)),
    C: t => ask(t) ? face(HOLD_AT.C, HOLD_AT.A) : t < near ? -62 + sway("C", t, 16) : face(HOLD_AT.C, G(t)), E: t => t < near - 3 ? 48 + sway("E", t, 16) : face(HOLD_AT.E, G(t)),
    B: t => t < near + 2 ? -40 + sway("B", t, 24) : face(HOLD_AT.B, G(t)), D: t => t < 7.6 ? 180 + sway("D", t, 12) : t > 23.0 && t < 28.0 ? face(HOLD_AT.D, HOLD_AT.C) : t < near - 6 ? 20 + sway("D", t, 18) : face(HOLD_AT.D, G(t)) };
  for (const id of SQUAD) look(id, inAt(id) + 0.1, outAt(id) - 0.15, (t, here) => (id === "A" && t > 18.5 + O && t < 20.6 + O ? face(here, HOLD_AT.B) + 25 : first[id](t)) + (id === "A" ? 0 : sway(id, t, 5)));
}
{ // she is shut in and counted: they look at her cell while she speaks, KNOX turns to MILLER to hold him, then all of them watch the officer go on with his round
  const cell = here => face(here, IN_AT);
  look("A", SHUT + 0.4, PULL - 0.2, (t, here) => t < SHUT + 3.9 ? cell(here) : t < SHUT + 6.6 ? face(here, at("D", t)) : face(here, G(t)));
  look("B", SHUT + 0.6, RUN_F - 0.2, (t, here) => (t < SHUT + 4.5 ? cell(here) : t < PULL ? face(here, G(t)) : face(here, PULL_AT)) + sway("B", t, 5));
  look("E", SHUT + 0.5, R0, (t, here) => (t < SHUT + 5.0 ? cell(here) : t < PULL ? face(here, G(t)) : face(here, PULL_AT)) + sway("E", t, 5));
}
{ // after the fight: KNOX turns to REYES to ask, she to him to answer; the others look over what is lying round them
  const tGo = id => tracks[id].find(q => q[0] > T_MOVE + 0.5 && dist([q[1], q[2]], WEDGE[id]) > 0.05)?.[0] ?? T_GO;
  look("A", T_MOVE - 0.25, T_GO - 0.1, (t, here) => face(here, at("C", t)));
  look("C", T_MOVE + 0.2, T_GO + 0.7, (t, here) => face(here, at("A", t)));
  look("B", T_MOVE, T_GO + 0.4, (t, here) => 60 + sway("B", t * 2.2, 35)); look("D", T_MOVE, T_GO + 1.6, (t, here) => (t < T_MOVE + 2.2 ? face(here, at("C", t)) : 185) + sway("D", t, 8)); look("E", T_MOVE, T_GO + 1.2, (t, here) => 120 + sway("E", t * 2.0, 40));
}
// the men of Team 04: one in the open cell, two by the tables at the east end
mob("T04", [[0, ...BODY, 20, 0.95], [DUR, ...BODY, 20, 0.95]]); mob("T04b", [[0, ...T04B, 185, 0.95], [DUR, ...T04B, 185, 0.95]]); mob("T04c", [[0, ...T04C, 40, 0.95], [DUR, ...T04C, 40, 0.95]]);
for (const id of ["T04", "T04b", "T04c"]) sprites[id] = { dir: L + "t04", pxPerM: M, scale: SCALE, clips: [{ from: 9999, action: "lying" }] };
for (const m of mobs) { const k = m.track.keys, a = k.at(-1); if (a[0] < DUR) k.push([DUR, ...a.slice(1)]); }

// ---- squad sprites
function clipsFor(keys, base, extra = []) {
  const segs = [];
  for (let i = 0; i + 1 < keys.length; i++) { const a = keys[i], b = keys[i + 1], dt = b[0] - a[0]; if (dt < 0.02) continue;
    const v = dist([a[1], a[2]], [b[1], b[2]]) / dt, act = v > 2.5 ? base.run : v > 0.25 ? base.walk : base.idle; if (!segs.length || segs.at(-1).action !== act) segs.push({ from: a[0], action: act, loop: true }); }
  const baseAt = t => { let c = segs[0]; for (const s of segs) if (s.from <= t) c = s; return c; };
  const times = [...new Set([...segs.map(s => s.from), ...extra.flatMap(x => [x.from, x.to])])].sort((a, b) => a - b), out = [];
  for (const t of times) { const ov = extra.filter(x => x.from <= t && t < x.to).at(-1); const c = ov ? { action: ov.action, loop: !!ov.loop } : baseAt(t);
    if (!out.length || out.at(-1).action !== c.action || ov?.from === t) out.push({ from: t, action: c.action, ...(c.loop ? { loop: true } : {}) }); }
  return out;
}
const once = (t, action, len) => ({ from: t, to: t + len, action }), hold = (from, to, action) => ({ from, to, action, loop: true });
const B3 = { idle: "idle", walk: "walk", run: "run" }, sp = (dir, clips) => ({ dir: L + dir, pxPerM: M, scale: SCALE, clips });
const shots = id => (SHOOTERS.find(s => s.id === id)?.clips ?? []);      // COLE is the client (2026-11-29): he carries no weapon and never fires
Object.assign(sprites, {
  A: sp("knox", clipsFor(tracks.A, B3, [hold(T_SHIELD, T_MOVE, "guard"), once(REPEL - 0.3, "bash", 0.83), ...shots("A").map(([t]) => once(t - 0.04, "shoot", 0.5))])),
  B: sp("fuse", clipsFor(tracks.B, B3, [hold(...tracks.B.plant, "plant"), hold(tracks.B.set, T_MOVE, "aim"), ...shots("B").map(([t, d]) => hold(t, t + d + 0.1, "fire"))])),
  C: sp("reyes", clipsFor(tracks.C, B3, [hold(tracks.C.out, T_MOVE, "aim"), ...shots("C").flatMap(([t]) => [once(t - 0.04, "shoot", 0.2), once(t + 0.18, "shoot", 0.3)])])),
  D: sp("miller", clipsFor(tracks.D, B3, [hold(REL + 1.4, R0 + 1.3, "aim"), hold(tracks.D.set, T_MOVE, "aim"), ...shots("D").map(([t]) => once(t - 0.04, "shoot", 0.6))])),
  E: sp("cole", clipsFor(tracks.E, B3, [hold(...tracks.E.kneel, "kneel"), hold(tracks.E.set, T_MOVE, "crouch"), ...shots("E").flatMap(([t]) => [once(t - 0.04, "shoot", 0.2), once(t + 0.16, "shoot", 0.3)]), ...(CAUGHT != null ? [once(CAUGHT, "hit", 0.4)] : []), hold(...tracks.E.kneel2, "kneel")])),
});
// the squad faces what it shoots at (KNOX keeps the shield to the east until the blow has landed)
for (const s of SHOOTERS) for (const f of fire.filter(f => f.who === NAME[s.id])) { const me = at(s.id, f.t), k = tracks[s.id], h = Math.atan2(f.at[1] - P(...me)[1], f.at[0] - P(...me)[0]) * 180 / Math.PI; k.push([f.t - 0.05, ...me, h], [f.t + 0.3, ...me, h]); k.sort((a, b) => a[0] - b[0]); }
const headingAt = (id, t) => { const k = tracks[id]; let h = k[0][3]; for (const q of k) if (q[0] <= t) h = q[3]; return h; };

// ---- the walk to death row, seen from above (same plate and places as act 1)
const AIR = { sealed: [1512, 462], cell: [1830, 472], deep: [1517, 373, 1883, 571], pad: [691, 632] };
const dense = (t0, t1, f, step = 0.1) => { const k = []; for (let t = t0; t < t1 - 1e-6; t += step) k.push([+t.toFixed(3), ...f((t - t0) / (t1 - t0))]); k.push([t1, ...f(1)]); return k; };
const airSquad = Object.fromEntries(ORDER.map((id, i) => { const t0 = 0.3 + i * 0.4, a = [1392, 452], b = [AIR.sealed[0] - 8 - i * 15, AIR.sealed[1] + (i % 2 ? 9 : -7)]; return [id, dense(t0, t0 + 2.6, u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]).concat([[LINK_DUR + 1, ...b]])]; }));
const aerial = {
  plate: "../concepts/island3_plate_b.png", sea: "../concepts/sea_tile.png", feather: ["left"], grid: "GREYROCK ISLAND", pxPerM: 5, aboard: true,
  camera: dense(0, LINK_DUR, u => [lerp(1440, 1520, u * u * (3 - 2 * u)), 468, lerp(2.3, 2.55, u)]),
  heli: { keys: [[0, ...AIR.pad], [1, ...AIR.pad]], land: 0, heading: -0.5, pad: AIR.pad, tagIn: "", tagDown: "", tagTo: 0 },
  squad: airSquad, ripple: { times: [1.9], period: 20, speed: 100, life: 3.0, x: AIR.cell[0], y: AIR.cell[1], clip: AIR.deep, outlineFrom: 0.6 },
  labels: [{ x: 1470, y: 440, text: "PASSAGE", from: 0.4, to: 2.4, side: -1 }, { x: AIR.sealed[0] + 4, y: AIR.sealed[1] - 30, text: "DEEP BLOCK  //  DOOR SEALED", from: 2.6, to: LINK_DUR, side: 1, color: "#9fd0ff" }],
};

const scene = JSON.parse(fs.readFileSync("scene/greyrock_block.json", "utf8")), open = JSON.parse(fs.readFileSync("scene/deathrow_open.json", "utf8"));
const plates = JSON.parse(fs.readFileSync("episodes/file_001_deathrow/plates.json", "utf8")).block;
const cam = (t, x, y, z) => [t, ...P(x, y), z];
const doors = Object.fromEntries(scene.doors.map(d => [d.id, d.id === "IN" || d.id === "OUT" ? [[0, 1]] : d.id === "T5" ? [[0, 1], [IN_CELL + 0.8, 1], [SHUT, 0], [PULL, 0], [PULL + 0.15, 0.09], [PULL + 0.4, 0.02], [PULL + 0.6, 0.09], [TA + 0.3, 0.06], [REL, 0.06], [REL + 0.3, 0], [BLAST, 0], [BLAST + 0.3, 1]] : /^[TB]\d/.test(d.id) ? [[0, 0], [OUT + 0.15, 0], [OUT + 1.1, 1]] : [[0, 0]]]));       // hers: shut by hand, rattled, blown. The rest open by themselves when the count is short again
const subtitles = [
  { from: 1.0, to: 2.3, who: "KNOX", text: "Slow. Eyes up." },
  // (user, 2026-11-28) the first sight of them is where the world is explained: REYES is new and asks, KNOX tells her what every old hand knows. Only what is true of every Lapse; what the rule is HERE they still have to find out.
  { from: 3.6, to: 5.7, who: "REYES", text: "Are they... alive?" },
  { from: 5.9, to: 8.0, who: "KNOX", text: "No. Not dead either." },
  { from: 8.3, to: 9.8, who: "REYES", text: "Then what are they?" },
  { from: 10.0, to: 23.0, who: "KNOX", text: "Residents. When a place lapses, its last day never ends. Whoever was inside stays in it. Same shift. Same round. Over and over." },
  { from: 23.2, to: 28.1, who: "MILLER", text: "They don't eat. Don't sleep. Don't breathe. They just do the job." },
  { from: 28.3, to: 31.8, who: "MILLER", text: "Nine years. Still walking his round." },
  { from: 32.2, to: 33.7, who: "REYES", text: "Can they see us?" },
  { from: 33.9, to: 44.5, who: "KNOX", text: "Only if we get in the way of the work. Every Lapse has rules. Theirs, not ours. Break one, and every head in the room turns at once." },
  { from: 44.7, to: 46.6, who: "REYES", text: "What are the rules here?" },
  { from: 46.8, to: 50.4, who: "KNOX", text: "That's what we find out. Before we touch anything." },
  { from: 11.2 + O + 0.9, to: 12.6 + O + 0.9, who: "REYES", text: "He's counting them." },
  { from: 15.8 + O, to: 18.4 + O, who: "MILLER", text: "Walked right past us. Doesn't see us." },      // the wrong guess: that it is about being seen or heard
  { from: 18.6 + O, to: 21.2 + O, who: "KNOX", text: "Stay quiet. Stay out of his way." },
  { from: Z + 1.2, to: Z + 3.8, who: "REYES", text: "Open cell ahead. One of ours inside." },
  { from: Z + 4.0, to: Z + 6.6, who: "KNOX", text: "Nobody touches them. Cole, confirm. Reyes, cover." },      // the order MILLER breaks later
  { from: Z + 8.6, to: Z + 10.3, who: "COLE", text: "Not him." },
  { from: Z + 10.7, to: Z + 12.2, who: "KNOX", text: "Guard's on you. Out." },
  { from: TURN + 1.6, to: TURN + 3.1, who: "KNOX", text: "Reyes. Back away. Slow." },
  { from: GRAB + 0.1, to: GRAB + 0.9, who: "REYES", text: "Knox!" },
  { from: GRAB + 1.1, to: GRAB + 2.95, who: "REYES", text: "Fuck! He's shoving me in!" },
  { from: IN_CELL + 0.2, to: IN_CELL + 1.7, who: "MILLER", text: "I'm on the door!" },                        // nobody told him to: it is his own idea, and it is why the heads turn
  { from: SHUT + 0.5, to: SHUT + 3.5, who: "REYES", text: "Knox. He's stopped looking at me. I'm counted." },      // she is the one who sees it; nobody outside has to say it
  { from: SHUT + 4.0, to: SHUT + 6.0, who: "KNOX", text: "Hold. Nobody touches that door." },      // and they watch: the count is right, and nothing happens
  { from: PULL - 2.4, to: PULL - 0.2, who: "MILLER", text: "He's gone. I'm getting her out." },
  { from: TA + 1.9, to: TA + 3.4, who: "KNOX", text: "Miller. Let go. Slow." },       // a beat of nothing first
  { from: REL + 1.2, to: REL + 3.1, who: "KNOX", text: "Fuse. Can you open it?" },
  { from: PLANT + 0.2, to: PLANT + 2.1, who: "FUSE", text: "I can try a charge." },      // (they are not asleep, so nobody talks of waking them: user, 2026-11-28)
  { from: PLANT + 3.1, to: PLANT + 5.0, who: "KNOX", text: "Do it. Reyes, back wall." },
  { from: PLANT + 5.9, to: PLANT + 6.6, who: "REYES", text: "Clear." },
  { from: PLANT + 9.2, to: PLANT + 10.4, who: "FUSE", text: "Set. Heads down." },
  { from: WAKE + 0.1, to: WAKE + 2.3, who: "KNOX", text: "They're coming for us. Open fire!" },
  { from: WAKE + 2.5, to: WAKE + 3.8, who: "FUSE", text: "More! South passage!" },
  ...(CAUGHT != null ? [{ from: Math.min(Math.max(CAUGHT, WAKE + 4.0), WAKE + 4.0), to: Math.min(Math.max(CAUGHT, WAKE + 4.0), WAKE + 4.0) + 1.2, who: "COLE", text: "He's got me!" }] : []),
  { from: WAKE + 5.4, to: WAKE + 8.0, who: "KNOX", text: "Hold fire east. I need them close." },       // one blow, so it has to catch all of them
  { from: REPEL + 0.5, to: REPEL + 1.7, who: "KNOX", text: "Now. Drop them." },
  { from: T_MOVE - 0.5, to: T_MOVE + 0.9, who: "KNOX", text: "Reyes. You hurt?" },
  { from: T_MOVE + 1.2, to: T_MOVE + 3.9, who: "REYES", text: "No. He just... counted me." },      // the one line of hers that is given room
  { from: T_MOVE + 4.2, to: T_MOVE + 5.6, who: "KNOX", text: "Not anymore. Move." },
  { from: tracks.E.kneel2[0] + 0.2, to: tracks.E.kneel2[0] + 2.8, who: "COLE", text: "Two more. Not him." },
  { from: tracks.E.kneel2[0] + 3.0, to: tracks.E.kneel2[0] + 4.2, who: "MILLER", text: "Where's the fourth?" },
  { from: tracks.E.kneel2[0] + 4.4, to: tracks.E.kneel2[0] + 5.6, who: "KNOX", text: "Deep block. Move." },
];
// ---- helmet cameras: three short looks at what the overhead feed cannot show. All three are the same hall and the same officer
// (stills made from scene/bodycam_refs/block_hall_master.png and officer_master.png, then animated). The map carries on underneath.
const BC = "../episodes/file_001_deathrow/bodycam/", CAMS = [
  { from: Z + 1.6, to: Z + 4.6, unit: "REYES", clip: BC + "a2_count_r.mp4", clipOffset: 0.4 },                    // coming in: the count, and the open cell
  // the grab: ONE continuous take from where she stands covering the door, trimmed at both ends. One take, so the man, his dust and
  // the hall behind him cannot change between moments (separate clips did). Clip time = timeline time - T5A: he looks into the cell
  // and his pencil stops (0-3), only his head turns to her (3-6), he comes (6-8), takes her arm (8.3) and she goes into the dark.
  // Screen direction as in her first shot: cells on the left, tables on the right.
  { from: T5A + 0.3, to: IN_CELL, unit: "REYES", clip: BC + "a2_grab_r_cut.mp4", clipOffset: 0.3, len: 11.45 },       // a2_grab_r.mp4 re-timed: a stray hand at 9.3-9.75 s cut out, the approach a little faster so he takes her at clip 8.4
  // every head in the block, as the man with his hands on the door sees it (the overhead feed shows them turn and brighten first)
  { from: CAM_M, to: REL - 0.1, unit: "MILLER", clip: BC + "a2_heads_r2.mp4", clipOffset: 0.5 },      // r2: the same frame with the south passage open in the right wall, as on the map
];
const cuts = []; { let t = 0; for (const c of CAMS) { if (c.from > t + 0.01) cuts.push({ from: t, to: c.from, type: "map" }); cuts.push({ ...c, from: Math.max(t, c.from), type: "bodycam", still: c.clip.replace(".mp4", ".png") }); t = c.to; } cuts.push({ from: t, to: T_END, type: "map" }, { from: T_END, to: DUR, type: "aerial" }); }
const tl = {
  _note: "generated by episodes/file_001_deathrow/build_act2.mjs", scene: "../scene/greyrock_block.json", plates, roster: open.roster,
  feedLabel: "BOOKING ATC-0613-R // GREYROCK ISLAND PENITENTIARY LAPSE // GENERAL BLOCK // SRS", entityId: "UNK-01", species: "prisoner",
  duration: DUR, fps: 30, clockStart: "02:17:20", shots: cuts, static: [[T_END - 0.06, 0.25], [GRAB + 0.1, 0.14], ...CAMS.filter(c => c.jolt || !CAMS.some(q => Math.abs(q.to - c.from) < 0.02)).map(c => [c.from - 0.04, c.jolt ? 0.12 : 0.2])],
  doors, explored: [],
  operators: Object.fromEntries(Object.entries(tracks).sort(([a], [b]) => a.localeCompare(b)).map(([id, k]) => [id, { interp: "linear", keys: k.map(([t, x, y, h]) => [t, ...P(x, y), h]) }])),
  operatorIds: { A: "KNOX", B: "FUSE", C: "REYES", D: "MILLER", E: "COLE" },
  entity: { interp: "linear", keys: [[0, -900, -900, 0, 0, 0, 0, 0, 0, 0], [DUR, -900, -900, 0, 0, 0, 0, 0, 0, 0]] },
  mobs, sprites, fire, flashes, impacts, aerial,
  charges: [{ from: PLANT + 5.8, to: BLAST, beepFrom: PLANT + 9.0, x: P(...LOCK)[0], y: P(...LOCK)[1], rot: 0 }], blasts: [{ t: BLAST, x: P(...LOCK)[0], y: P(...LOCK)[1], r: 80 }], repels,
  props: [{ kind: "rubble", from: BLAST + 0.06, to: DUR, x: P(16.0, 5.3)[0], y: P(16.0, 5.3)[1], size: 26 }],
  events: [{ from: 5.2 + O, to: 12.6 + O + 0.9, x: P(8.0, 9.82)[0], y: P(8.0, 9.82)[1] + 40, text: "COUNT // 28 OF 29" }, { from: T5A + 0.1, to: GRAB + 0.3, x: P(...T5_DOOR)[0] + 30, y: P(...T5_DOOR)[1] - 46, text: "COUNT // 28 OF 29" }, { from: SHUT, to: PULL - 0.5, x: P(...T5_DOOR)[0] + 30, y: P(...T5_DOOR)[1] - 46, text: "COUNT // 29 OF 29 // CLEAR" }, { from: OUT, to: OUT + 3.0, x: P(...T5_DOOR)[0] + 30, y: P(...T5_DOOR)[1] - 46, text: "COUNT // 28 OF 29" }],
  unitTags: [{ who: "REYES", from: IN_CELL + 0.3, to: OUT, text: "REYES // HELD // T5" }],
  camera: [cam(0, 12.4, 7.6, 1.3), cam(9.0, 12.4, 7.6, 1.3), cam(34.0, 9.0, 7.8, 1.6), cam(13.0 + O, 6.4, 7.8, 2.0), cam(20.0 + O, 6.4, 7.2, 2.0),      /* wide down the hall while he is far off and KNOX explains, closing on the door as he comes */ cam(Z, 8.6, 7.4, 1.5), cam(Z + 4.5, 9.6, 7.4, 1.5), cam(Z + 8.4, 14.0, 6.6, 1.9), cam(T5A, 15.4, 5.9, 2.2), cam(IN_CELL, 15.7, 5.5, 2.3), cam(SHUT + 0.6, 15.6, 5.8, 2.1), cam(SHUT + 4.6, 17.6, 6.6, 1.5), cam(PULL - 2.6, 17.6, 6.6, 1.5), cam(PULL, 15.4, 5.7, 2.2), cam(TA - 0.1, 15.4, 5.9, 2.2), cam(TA + 0.6, 16.0, 7.7, 1.25), cam(REL + 0.6, 16.0, 7.7, 1.25), cam(RUN_F + 1.2, 15.4, 6.6, 1.7), cam(PLANT + 0.6, 15.6, 5.8, 2.1), cam(PLANT + 6.0, 15.8, 5.5, 2.4), cam(PLANT + 8.8, 15.8, 5.5, 2.4), cam(PLANT + 10.4, 15.0, 7.0, 1.5), cam(BLAST - 1.0, 15.8, 6.6, 1.6), cam(OUT, 15.8, 6.4, 1.7),
    cam(R0 + 1.6, 16.6, 7.4, 1.34), cam(T_SHIELD, 18.6, 7.5, 1.6), cam(REPEL + 1.2, 19.4, 7.5, 1.6), cam(REPEL + 3.0, 17.2, 7.5, 1.34), cam(T_MOVE, 17.4, 7.5, 1.34), cam(T_GO, 18.4, 7.5, 1.34), cam(H1, 21.8, 7.5, 1.4), cam(E_AT, 26.8, 7.6, 1.55), cam(K2, 26.6, 7.6, 1.55), cam(T_END, 27.0, 7.6, 1.5), cam(DUR, 27.0, 7.6, 1.5)],
  warn: [{ from: REL + 0.4, to: REL + 3.4, text: "THE COUNT MUST HOLD" }, { from: WAKE, to: WAKE + 2.0, text: "COUNT SHORT  //  ALL RESPONDING" }, { from: tracks.E.kneel2[0] + 0.4, to: T_END, text: "TEAM 04  //  3 OF 4  //  DECEASED" }],
  subtitles,
  freezes: [{ at: CARD_T, dur: HOLD, card: EQUIP.shieldFreeze(P(WEDGE.A[0] + 0.5, WEDGE.A[1])) }],
  extraCues: [{ type: "oneshot", t: SHUT - 0.1, sample: "door_pound", gain: 0.5 }, { type: "oneshot", t: PULL + 0.15, sample: "door_pound", gain: 0.3 }, { type: "oneshot", t: PULL + 0.6, sample: "door_pound", gain: 0.3 }, { type: "oneshot", t: T_END + 1.9, sample: "pulse" }, ...CAMS.map(c => ({ type: "insert_bed", from: c.from, to: c.to, kind: "bodycam" })), { type: "oneshot", t: GRAB, sample: "punch", gain: 1.0 }],
};
{ const on = [[T_SHIELD, T_MOVE - 0.3]], blows = [REPEL], keys = [];          // the light shield: open only for the fight
  for (let t = 0; t <= DUR + 0.001; t += 0.05) { let g = 0; for (const [a, b] of on) g = Math.max(g, Math.min(1, (t - a) / 0.35, (b - t) / 0.25)); if (g > 0) for (const tb of blows) if (t >= tb - 0.001 && t < tb + 0.6) g += 0.9 * Math.exp(-(t - tb) / 0.14); keys.push([+t.toFixed(2), +Math.max(0, g).toFixed(3)]); }
  tl.guard = { A: { interp: "linear", keys } }; }
markClient(tl); addSound(tl, { ambience: "garage", gangRelease: OUT + 0.2 });

// ---- checks
let bad = 0; const say = (ok, s) => { console.log(`  [${ok ? "OK" : "FAIL"}] ${s}`); if (!ok) bad++; };
{ let worst = 0; for (const s of subtitles) worst = Math.max(worst, s.text.split(/\s+/).length / 2.7 - (s.to - s.from)); say(worst <= 0.05, `every line fits its window at 2.7 words a second (worst ${worst.toFixed(2)} s over)`); }
{ const o = [...subtitles].sort((a, b) => a.from - b.from); say(o.every((s, i) => i === 0 || s.from >= o[i - 1].to + 0.15), "lines do not overlap"); say(subtitles.every(s => !(s.from < CARD_T && s.to > CARD_T)), "no line is on screen when the picture holds for the shield card"); }
{ const d = SQUAD.map(id => [NAME[id], dist(at(id, T5A + 0.4), T5_DOOR)]).sort((a, b) => a[1] - b[1]); say(d[0][0] === "REYES" && d[0][1] < 3 && d[1][1] - d[0][1] >= 1.0, `when the officer finds the cell empty, the nearest person to it is ${d[0][0]} at ${d[0][1].toFixed(1)} m; next is ${d[1][0]} at ${d[1][1].toFixed(1)} m`); }
{ let near = [9]; for (let t = 0; t < GRAB - 0.3; t += 0.05) { const p = posOf(g1, t); for (const id of SQUAD) { const d = dist(p, at(id, t)); if (d < near[0]) near = [d, NAME[id], t]; } } say(near[0] >= 1.0, `before the grab nobody is closer to the counting officer than ${near[0].toFixed(2)} m (${near[1]} at ${near[2]?.toFixed(1)} s)`); }
say(tracks.E.kneel[1] < T5A - 1 && dist(at("E", T5A), T5_DOOR) > 3, "COLE has confirmed the body and is clear of the door before the officer reaches it");
say(SQUAD.filter(id => id !== "C").every(id => dist(at(id, BLAST), LOCK) >= 3.5) && dist(at("C", BLAST), LOCK) >= 2.0, `nobody in the hall is within 3.5 m of the lock charge when it goes (nearest ${Math.min(...SQUAD.filter(id => id !== "C").map(id => dist(at(id, BLAST), LOCK))).toFixed(1)} m); REYES is at the back wall, ${dist(at("C", BLAST), LOCK).toFixed(1)} m from it`);
say(LOOKS.filter(a => a > 12).length >= inmates.filter(m => !m.south).length - 3, `when MILLER pulls at the door, ${LOOKS.filter(a => a > 12).length} of ${inmates.length} turn visibly towards him`);
say(inmates.filter(m => !m.officer).length === 28, `the count says 28 and there are ${inmates.filter(m => !m.officer).length} men: ${inmates.filter(m => !m.officer && !m.south).length} in the hall, ${inmates.filter(m => m.south).length} down the south passage`);
say(pushed.filter(q => inmates.find(m => m.id === q.id).east).every(q => inmates.find(m => m.id === q.id).ev.some(([t, a]) => a === "attack" && t < REPEL)), "every man the blow catches on the shield was clawing at it");
say(dist(at("D", TA), T5_DOOR) < 1.0 && tracks.D.pull[0] <= PULL, "MILLER is at the door with his hands on it when the heads turn");
say(WAKE > OUT && OUT > BLAST + 1, "the block wakes only after REYES is out of the cell");
say([IN_AT, BACK_WALL, BODY].every(q => dist(q, [14.79, 4.5]) > 1.5), "nobody in the cell stands where the door leaf swings");
say(tracks.B.back <= BLAST - 0.3, `FUSE is back in cover ${(BLAST - tracks.B.back).toFixed(1)} s before the blast`);
{ let worst = [9]; for (let t = 0; t <= T_END; t += 0.1) for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { if (t < 5.4 || (t > GRAB - 0.2 && t < tracks.C.out && (SQUAD[i] === "C" || SQUAD[j] === "C"))) continue; const d = dist(at(SQUAD[i], t), at(SQUAD[j], t)); if (d < worst[0]) worst = [d, NAME[SQUAD[i]], NAME[SQUAD[j]], t]; } say(worst[0] >= 1.0, `squad spacing never under 1.0 m once inside (closest ${worst[0].toFixed(2)} m, ${worst[1]} and ${worst[2]} at ${worst[3]?.toFixed(1)} s)`); }
{ let worst = [9]; for (const f of fire) { if (f.save) continue; const id = SQUAD.find(o => NAME[o] === f.who), me = P(...at(id, f.t)); for (const o of SQUAD) { if (o === id) continue; const p = P(...at(o, f.t)), L0 = dist(me, f.at), u = ((p[0] - me[0]) * (f.at[0] - me[0]) + (p[1] - me[1]) * (f.at[1] - me[1])) / L0 ** 2; if (u <= 0 || u >= 1.3) continue; const d = Math.abs((p[0] - me[0]) * (f.at[1] - me[1]) - (p[1] - me[1]) * (f.at[0] - me[0])) / L0 / M; if (d < worst[0]) worst = [d, f.who, NAME[o], f.t]; } }
  say(worst[0] >= 0.8, `no round passes within 0.8 m of a friend (closest ${worst[0].toFixed(2)} m: ${worst[1]} past ${worst[2]} at ${worst[3]?.toFixed(1)} s); ${fire.length} rounds`); }
say(closest[0] >= 1.0, `no inmate gets closer to anyone than ${closest[0].toFixed(2)} m (${closest[1]} to ${closest[2]} at ${closest[3]?.toFixed(1)} s)`);
say(Math.abs(headingAt("A", REPEL) - repels[0].heading) < 5 && Math.abs(headingAt("A", T_SHIELD + 0.1) - repels[0].heading) < 5, `KNOX, his light shield and the blow all face the same way (${headingAt("A", REPEL).toFixed(0)} deg, blow ${repels[0].heading} deg)`);
say(thrown.filter(q => q.kind === "shotgun").length >= 2 && thrown.filter(q => q.kind === "shotgun" && q.d >= 1.5).length >= 2, `the shotgun puts ${thrown.filter(q => q.kind === "shotgun").length} men down and throws them back`);
say(pushed.filter(q => q.moved >= 2.2).length >= 5, `the blow throws ${pushed.length} men back, ${pushed.filter(q => q.moved >= 2.2).length} of them 2.2 m or more, on their feet (${pushed.map(q => q.id).join(" ")})`);
say(CARD_T > WAKE + 5 && CARD_T < REPEL && CARD_T > T_SHIELD + 1.5, `the shield card comes ${(CARD_T - WAKE).toFixed(1)} s into the fight, on the blow itself`);
say(FIRST_E != null && FIRST_E >= T_SHIELD + 0.4, `the light shield is open ${(FIRST_E - T_SHIELD).toFixed(1)} s before the first man reaches it`);
say(!SHOOTERS.some(q => q.id === "E") && !fire.some(f => f.who === "COLE"), "COLE, the client, never fires");
say(CAUGHT != null && CAUGHT < REPEL, `one of them gets hold of COLE at ${CAUGHT?.toFixed(1)} s and is shot off him`);
say(inmates.every(m => m.td != null && m.td < T_MOVE - 0.5), `every man in the hall is down by ${CLEAR.toFixed(1)} s; the squad moves at ${T_MOVE} s`);
{ const kinds = new Set(Object.values(sprites).map(s => s.dir)), ph = inmates.map(m => sprites[m.id].phase.toFixed(2)); say(new Set(inmates.filter(m => !m.officer).map(m => m.sfx)).size === 3 && new Set(ph).size >= inmates.length - 5 && sprites.G1.dir.endsWith("_g"), `three inmate bodies, every loop out of step, officers in their own kit (${kinds.size} sprite sets)`); }
{ let o = true; for (const k of tl.camera) { const z = k[3]; if (k[1] < 960 / z - 260 || k[1] > 2048 - 960 / z + 260 || k[2] < 540 / z - 1 || k[2] > 1152 - 540 / z + 1) { o = false; console.log("     camera key off the plate:", k.map(v => +v.toFixed(1))); } } say(o, "the camera stays on the plate top and bottom, and shows no more than the dark outside the end walls left and right"); }
say(SQUAD.every(id => at(id, T_END)[0] > 31), "everyone is at the east door when the block is left");
{ let hit = null; for (let t = 0; t <= T_END && !hit; t += 0.1) { for (const id of SQUAD) { const q = at(id, t); if (OBST.some(r => inside(q, r, 0.03))) { hit = [NAME[id], t, q]; break; } } }
  for (const m of [...inmates.map(m => [m.id, m.path]), ["G1", g1]]) for (let t = 0; t <= T_END && !hit; t += 0.1) { const q = posOf(m[1], t); if (OBST.some(r => inside(q, r, 0.03))) hit = [m[0], t, q]; }
  say(!hit, hit ? `${hit[0]} walks through furniture at ${hit[1].toFixed(1)} s (${hit[2].map(v => v.toFixed(1))})` : "nobody, squad or inmate, ever walks through a table, a stool or the station"); }
say(CAMS.every(c => fs.existsSync("renderer/" + c.clip) && c.clipOffset + c.to - c.from <= (c.len ?? 4) + 0.02) && CAMS.every(c => !(c.from < CARD_T && c.to > CARD_T)), `${CAMS.length} helmet-camera shots (${CAMS.reduce((q, c) => q + c.to - c.from, 0).toFixed(1)} s in all), each inside its clip, none across the shield card`);
fs.writeFileSync("episodes/file_001_deathrow/timeline_act2.json", JSON.stringify(tl));
console.log(bad ? `${bad} check(s) FAILED` : "all checks pass", `| map ${T_END} s + walk ${LINK_DUR} s + card ${HOLD} s = ${(DUR + HOLD).toFixed(1)} s on screen`);
if (bad) process.exit(1);
