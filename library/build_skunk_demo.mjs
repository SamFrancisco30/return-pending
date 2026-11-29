// SKUNK APE audition: every library action in turn on the swamp test map, KNOX standing by for scale. Not story.
//   node library/build_skunk_demo.mjs        (run from C:\Sam)    then: python tools/render_demo.py skunk library/tests/SKUNK_demo_v1.mp4
import fs from "node:fs";
import { addSound } from "../episodes/file_001_deathrow/sound_cues.mjs";
const M = 64, X0 = 96, YC = 576, P = (x, y) => [X0 + x * M, YC + y * M], L = "../library/characters/", SCALE = 1.15;
const face = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
const P0 = [15.0, 2.4], WALK_TO = [17.6, 2.6], CH_TO = [12.9, 1.4], KB_TO = [15.3, 2.0], FLEE_TO = [19.6, 3.4], DRAG_TO = [16.6, 3.0], KNOX = [11.2, 1.0];
const hCh = face(WALK_TO, CH_TO), hFl = face(KB_TO, FLEE_TO), hDr = face(FLEE_TO, DRAG_TO), DUR = 23.6;
// [t, x, y, heading, heat]: heat 1 throughout, until it has gone down into the mud (then the mud's cold hides it)
const Ek = [[0, ...P0, 180, 1], [2.0, ...P0, 180, 1], [4.5, ...P0, 0, 1], [7.5, ...WALK_TO, 0, 1], [7.8, ...WALK_TO, hCh, 1], [9.5, ...CH_TO, hCh, 1], [10.55, ...KB_TO, hCh, 1],
  [14.3, ...KB_TO, hCh, 1], [14.55, ...KB_TO, hFl, 1], [16.3, ...FLEE_TO, hFl, 1], [16.8, ...FLEE_TO, hDr, 1], [20.3, ...DRAG_TO, hDr, 1], [22.0, ...DRAG_TO, hDr, 1], [23.0, ...DRAG_TO, hDr, 0.15], [DUR, ...DRAG_TO, hDr, 0.15]];
const clips = [{ from: 0.5, action: "rise" }, { from: 2.0, action: "idle", loop: true }, { from: 4.5, action: "walk", loop: true }, { from: 7.5, action: "idle", loop: true },
  { from: 7.8, action: "charge", loop: true }, { from: 9.5, action: "knockback" }, { from: 10.55, action: "idle", loop: true }, { from: 10.9, action: "swipe" },
  { from: 12.7, action: "idle", loop: true }, { from: 13.0, action: "hit" }, { from: 13.35, action: "idle", loop: true }, { from: 13.7, action: "hit" }, { from: 14.05, action: "idle", loop: true },
  { from: 14.55, action: "flee", loop: true }, { from: 16.3, action: "idle", loop: true }, { from: 16.8, action: "drag", loop: true }, { from: 20.3, action: "idle", loop: true }, { from: 20.5, action: "sink" }];
// the client, dragged on his back by one ankle (only during the drag): his raised foot is in its trailing hand, which is 1.0 m behind its centre
// and 0.5 m to its right (measured on the sprites); his foot is 1.0 m ahead of his centre, a little to his left
const behind = (q, h) => { const r = h * Math.PI / 180; return [q[0] - Math.cos(r) * 1.98 - Math.sin(r) * 0.73, q[1] - Math.sin(r) * 1.98 + Math.cos(r) * 0.73]; };
const hasClient = fs.existsSync("library/characters/harlan/dragged");
const K = [[0, -40, -40, 0], [16.75, -40, -40, hDr], [16.8, ...behind(FLEE_TO, hDr), hDr], [20.3, ...behind(DRAG_TO, hDr), hDr], [DUR, ...behind(DRAG_TO, hDr), hDr]];
const track = keys => ({ interp: "linear", keys: keys.map(([t, x, y, h]) => [t, ...P(x, y), h]) });
const tl = {
  scene: "../scene/swamp_test.json", plates: { xray: "../concepts/swamp_test_plate_a.png", fit: { sx: 1, sy: 1, dx: 0, dy: 0 } },
  feedLabel: "SPRITE LIBRARY // SKUNK APE AUDITION // SRS", entityId: "UNK-SA", species: "skunk",
  duration: DUR, fps: 30, clockStart: "00:00:00", shots: [{ from: 0, to: DUR, type: "map" }], static: [], doors: {}, explored: [],
  operators: { A: track([[0, ...KNOX, face(KNOX, P0)], [7.8, ...KNOX, face(KNOX, P0)], [9.5, ...KNOX, face(KNOX, CH_TO)], [DUR, ...KNOX, face(KNOX, CH_TO)]]), ...(hasClient ? { K: track(K) } : {}) },
  operatorIds: { A: "KNOX", ...(hasClient ? { K: "HARLAN" } : {}) },
  entity: { interp: "linear", keys: Ek.map(([t, x, y, h, heat]) => [t, ...P(x, y), h, heat, 0, 1, 0, 0, 0]) },
  sprites: { A: { dir: L + "knox", pxPerM: M, scale: SCALE, clips: [{ from: 0, action: "idle", loop: true }] }, ENTITY: { dir: L + "skunk", pxPerM: M, scale: SCALE, clips },
    ...(hasClient ? { K: { dir: L + "harlan", pxPerM: M, scale: SCALE, clips: [{ from: 0, action: "dragged", loop: true }] } } : {}) },
  impacts: [13.0, 13.7].map(t => { const q = P(KB_TO[0] - 0.1, KB_TO[1] + (t > 13.5 ? 0.2 : -0.15)); return { t, x: q[0], y: q[1], r: 20, kind: "body" }; }),
  camera: [[0, ...P(15.4, 2.0), 2.2], [DUR, ...P(15.4, 2.0), 2.2]],
  subtitles: [[0.2, 2.0, "rise  (LayToIdle)"], [2.0, 4.4, "idle: crouched, waiting  (Crouch_Idle_Loop)"], [4.5, 7.5, "walk: lumbering  (Zombie_Walk_Fwd_Loop)"], [7.8, 9.45, "charge  (Sprint_Loop)"],
    [9.5, 10.8, "knockback: thrown back 2.4 m, on its feet  (Idle_Shield_Break)"], [10.9, 12.7, "swipe  (Zombie_Scratch)"], [12.9, 14.3, "hit x2  (Hit_Chest)"], [14.5, 16.4, "flee  (Sprint_Loop)"],
    [16.8, 20.3, "drag: hauling the client by the ankle  (Zombie_Walk_Fwd_Loop, right arm held back)"], [20.5, DUR - 0.1, "sink into the mud  (LayToIdle reversed); then the mud hides its heat"]]
    .map(([from, to, text]) => ({ from, to, who: "SKUNK", text })),
};
addSound(tl, { ambience: "garage" });
fs.writeFileSync("library/timeline_skunk_demo.json", JSON.stringify(tl)); console.log("wrote library/timeline_skunk_demo.json");
