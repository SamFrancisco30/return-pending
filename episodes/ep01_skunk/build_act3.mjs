// Episode 1 · 3 First contact (30 s) · map B · VISUAL · 17:14:30
// Eight metres from HARLAN the pool bursts and the ape rises out of the mud, only to the shoulders (2026-11-29: never seen whole here). HARLAN fires and
// misses (into the reeds past its shoulder). HOUND, 25 m back, already has a bolt in the air: the tag locks on. It does not charge. It looks
// at them, lies back down into the mud and is gone from the picture; only the tag stays, sliding slowly under the mud toward the north shore.
import { map, at, clipsFor, hold, once, BASE, say, waterLife, checker, soundFor, frame, pxTrack, entityKeys, write, face, cam, L, SCALE } from "./common.mjs";
const m = map("B"), P = m.P, DUR = 30, pal = "color", POOL = m.scene.places.pool, STOP = m.scene.places.harlan_stop;
const tracks = {
  B: [[0, 13.0, 1.0, 5], [DUR, 13.0, 1.0, 5]],
  K: [[0, ...STOP, face(STOP, POOL)], [9.5, ...STOP, face(STOP, POOL)], [10.5, ...STOP, 170], [14.0, ...STOP, 175], [16.0, ...STOP, face(STOP, POOL)], [DUR, ...STOP, face(STOP, POOL)]],
  A: [[0, 10.5, 0.0, 10], [DUR, 10.5, 0.0, 10]],
  C: [[0, 8.8, -1.4, 8], [DUR, 8.8, -1.4, 8]],
};
const LOOK = face(POOL, STOP);
const Ek = [[0, ...POOL, LOOK, 0], [0.25, ...POOL, LOOK, 0], [1.2, ...POOL, LOOK, 0.5], [3.5, POOL[0] - 0.2, POOL[1] - 0.1, LOOK - 10, 0.5], [5.5, POOL[0] - 0.2, POOL[1] - 0.1, LOOK + 15, 0.5], [6.5, POOL[0], POOL[1], LOOK, 0.5],
  [8.6, POOL[0], POOL[1], LOOK, 0], [18.0, 46.4, 1.6, -60, 0], [DUR, 47.4, -3.0, -80, 0]];
const ape = [{ from: 0, action: "sink" }, { from: 0.25, action: "rise" }, { from: 1.2, action: "idle", loop: true }, { from: 6.5, action: "sink" }];
const sprites = {
  B: { dir: L + "hound", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "aim", loop: true }, { from: 1.9, action: "shoot" }, { from: 2.5, action: "aim", loop: true }] },
  K: { dir: L + "harlan", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "aim", loop: true }, { from: 1.3, action: "shoot" }, { from: 1.9, action: "aim", loop: true }, { from: 9.5, action: "idle", loop: true }, { from: 16.0, action: "aim", loop: true }] },
  A: { dir: L + "knox", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "idle", loop: true }, { from: 1.0, action: "guard", loop: true }, { from: 12.0, action: "idle", loop: true }] },
  C: { dir: L + "reyes", pxPerM: m.M, scale: m.S, clips: [{ from: 0, action: "snipe_aim", loop: true }] },
  ENTITY: { dir: L + "skunk", pxPerM: m.M, scale: m.S, clips: ape },
};
const apeAt = t => at(Ek, t), TAG_T = 2.25;
const fire = [{ t: 1.3, who: "HARLAN", kind: "rifle", target: "ENTITY", at: P(apeAt(1.3)[0] + 0.9, apeAt(1.3)[1] - 1.4) },
  { t: 1.9, who: "HOUND", kind: "bolt", target: "ENTITY", at: P(...apeAt(TAG_T)) }];
const subtitles = [say(0.5, "HARLAN", "THERE"), say(3.0, "HOUND", "Tag's in"), say(10.2, "HARLAN", "You touched my trophy"), say(12.6, "KNOX", "Contract says no kill shot"), say(17.6, "DISPATCH", "Visual lost")];
const tl = {
  ...frame(m, { mode: "VISUAL", dur: DUR, clock: "17:14:30" }),
  operators: Object.fromEntries(Object.entries(tracks).map(([id, k]) => [id, pxTrack(m, k)])),
  operatorIds: { A: "KNOX", B: "HOUND", C: "REYES", K: "HARLAN" },
  entity: entityKeys(m, Ek), sprites, fire, impacts: [], flashes: [], repels: [],
  props: [
    waterLife(m, pal, DUR),
    { kind: "client", from: 0, to: DUR, track: pxTrack(m, tracks.K) },
    { kind: "tag", from: TAG_T, to: DUR + 1, label: "TAG 01 // UNK-SA", track: pxTrack(m, Ek.filter(q => q[0] >= TAG_T - 0.3)) },
    { kind: "splash", from: 0.2, to: 7, t: 0.25, x: P(...POOL)[0], y: P(...POOL)[1], size: 66, pal }, { kind: "splash", from: 0.6, to: 7, t: 0.65, x: P(POOL[0] - 0.5, POOL[1] + 0.4)[0], y: P(POOL[0] - 0.5, POOL[1] + 0.4)[1], size: 40, pal, seed: 9 },
    { kind: "splash", from: 6.9, to: 13, t: 6.95, x: P(...POOL)[0], y: P(...POOL)[1], size: 44, pal, seed: 6 },
    { kind: "bubbles", from: 9.0, to: 17.0, x: P(...POOL)[0], y: P(...POOL)[1], r: 18, every: 1.0, pal, seed: 4 },
  ],
  events: [{ from: 18.5, to: 24.0, x: P(46.4, 1.6)[0], y: P(46.4, 1.6)[1] - 26, text: "VISUAL LOST // TAG 01 ACTIVE" }],
  camera: [cam(m, 0, 42.4, 2.3, 2.0), cam(m, 1.0, 42.0, 2.2, 2.05), cam(m, 2.0, 40.0, 2.0, 1.85), cam(m, 3.2, 41.0, 2.2, 1.9), cam(m, 8.6, 41.5, 2.4, 1.9), cam(m, 10.0, 38.5, 1.2, 1.9), cam(m, 12.3, 38.5, 1.2, 1.9), cam(m, 12.8, 11.0, 0.2, 1.9), cam(m, 17.0, 11.0, 0.2, 1.9), cam(m, 18.0, 45.0, 1.5, 1.9), cam(m, DUR, 46.5, -1.5, 1.9)],
  subtitles,
};
soundFor(tl, { ambience: "amb_swamp_day", extra: [{ type: "hush", from: 0, to: 0.22, level: 0.05, ramp: 0.5 }, { type: "drone", t: 1.0, gain: 0.6 }, { type: "oneshot", t: 0.9, sample: "ape_huff", gain: 0.9 }, { type: "oneshot", t: 7.0, sample: "mud_sink", gain: 0.9 }] });
write("act3", tl);
const c = checker(m);
c.ground(tracks, DUR); c.spacing(tracks, DUR, 1.0);
c.lane("B", 1.9, apeAt(TAG_T), tracks); c.lane("K", 1.3, [apeAt(1.3)[0] + 0.9, apeAt(1.3)[1] - 1.4], tracks);
c.check(Math.hypot(STOP[0] - POOL[0], STOP[1] - POOL[1]) > 7, "it rises eight metres from the client");
process.exit(c.report("act3") ? 1 : 0);
