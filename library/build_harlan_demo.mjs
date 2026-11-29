// HARLAN (the client) audition: every library action in turn on the swamp test map, KNOX standing by for scale. Not story.
//   node library/build_harlan_demo.mjs        (run from C:\Sam)    then: python tools/render_demo.py harlan library/tests/HARLAN_demo_v1.mp4
import fs from "node:fs";
import { addSound } from "../episodes/file_001_deathrow/sound_cues.mjs";
const M = 64, X0 = 96, YC = 576, P = (x, y) => [X0 + x * M, YC + y * M], L = "../library/characters/", SCALE = 1.15, DUR = 23.0;
const A0 = [8.0, 1.0], W1 = [11.0, 1.0], R1 = [7.2, 1.0], D1 = [4.4, 1.0], KNOX = [7.0, -1.1];
const RIFLE = [10.9, 11.9], PISTOL = [14.8, 15.6], DRAG = [18.8, 22.3];
const Hk = [[0, ...A0, 0], [2.0, ...A0, 0], [5.0, ...W1, 0], [5.3, ...W1, 180], [6.9, ...R1, 180], [7.3, ...R1, 0], [DRAG[0], ...R1, 0], [DRAG[0] + 0.01, ...R1, 180], [DRAG[1], ...D1, 180], [DUR, ...D1, 180]];
const clips = [{ from: 0, action: "idle", loop: true }, { from: 2.0, action: "walk", loop: true }, { from: 5.0, action: "idle", loop: true }, { from: 5.3, action: "run", loop: true },
  { from: 6.9, action: "idle", loop: true }, { from: 7.4, action: "crouch", loop: true }, { from: 9.4, action: "aim", loop: true },
  ...RIFLE.flatMap(t => [{ from: t - 0.05, action: "shoot" }, { from: t + 0.45, action: "aim", loop: true }]),
  { from: 12.8, action: "hit" }, { from: 13.15, action: "aim_pistol", loop: true }, ...PISTOL.flatMap(t => [{ from: t - 0.05, action: "shoot_pistol" }, { from: t + 0.5, action: "aim_pistol", loop: true }]),
  { from: 16.5, action: "sit", loop: true }, { from: DRAG[0], action: "dragged", loop: true }];
// the creature comes only for the drag: his raised foot in its trailing hand (1.0 m behind its centre, 0.5 m to its right; his foot is 1.0 m ahead of his centre)
const ape = q => [q[0] - 1.98, q[1] + 0.73];
const Ek = [[0, -40, -40, 180, 0], [DRAG[0] - 0.01, -40, -40, 180, 0], [DRAG[0], ...ape(R1), 180, 1], [DRAG[1], ...ape(D1), 180, 1], [DUR, ...ape(D1), 180, 1]];
const track = keys => ({ interp: "linear", keys: keys.map(([t, x, y, h]) => [t, ...P(x, y), h]) });
const tl = {
  scene: "../scene/swamp_test.json", plates: { xray: "../concepts/swamp_test_plate_a.png", fit: { sx: 1, sy: 1, dx: 0, dy: 0 } },
  feedLabel: "SPRITE LIBRARY // CLIENT AUDITION // SRS", entityId: "UNK-SA", species: "skunk",
  duration: DUR, fps: 30, clockStart: "00:00:00", shots: [{ from: 0, to: DUR, type: "map" }], static: [], doors: {}, explored: [],
  operators: { A: track([[0, ...KNOX, 60], [DUR, ...KNOX, 60]]), K: track(Hk) }, operatorIds: { A: "KNOX", K: "HARLAN" },
  entity: { interp: "linear", keys: Ek.map(([t, x, y, h, heat]) => [t, ...P(x, y), h, heat, 0, 1, 0, 0, 0]) },
  sprites: { A: { dir: L + "knox", pxPerM: M, scale: SCALE, clips: [{ from: 0, action: "idle", loop: true }] }, K: { dir: L + "harlan", pxPerM: M, scale: SCALE, clips },
    ENTITY: { dir: L + "skunk", pxPerM: M, scale: SCALE, clips: [{ from: 0, action: "drag", loop: true }, { from: DRAG[1], action: "idle", loop: true }] } },
  fire: [...RIFLE.map(t => ({ t, who: "HARLAN", kind: "sniper", at: P(17.5, 1.0) })), ...PISTOL.map(t => ({ t, who: "HARLAN", kind: "pistol", sample: "pistol", at: P(15.5, 1.0) }))],
  impacts: [{ t: 12.8, x: P(R1[0] + 0.1, R1[1])[0], y: P(R1[0] + 0.1, R1[1])[1], r: 18, kind: "body" }],
  camera: [[0, ...P(8.0, 0.6), 2.3], [DUR, ...P(8.0, 0.6), 2.3]],
  subtitles: [[0.2, 2.0, "idle, rifle carried  (Idle_Loop)"], [2.0, 5.0, "walk  (Walk_Loop)"], [5.3, 6.9, "run  (Jog_Fwd_Loop)"], [7.4, 9.3, "crouch  (Crouch_Idle_Loop)"],
    [9.4, 12.7, "aim / shoot x2: scoped rifle shouldered  (Idle_Loop + recoil)"], [12.8, 13.15, "hit  (Hit_Chest)  - the rifle is gone"], [13.15, 16.4, "aim_pistol / shoot_pistol x2: the revolver  (Pistol_Idle_Loop, Pistol_Shoot)"],
    [16.5, 18.7, "sit: on the ground, dazed, revolver in hand  (Sitting_Idle_Loop, legs out)"], [18.8, DUR - 0.1, "dragged: on his back, by one ankle  (LayToIdle, first frame held)"]]
    .map(([from, to, text]) => ({ from, to, who: "HARLAN", text })),
};
addSound(tl, { ambience: "garage" });
fs.writeFileSync("library/timeline_harlan_demo.json", JSON.stringify(tl)); console.log("wrote library/timeline_harlan_demo.json");
