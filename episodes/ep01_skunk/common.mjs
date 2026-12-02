// Episode 1 (Skunk Ape hunt): what every part's builder shares. A builder states its people in metres on one of the three maps
// (scene/ep01_A|B|C.json, episodes/ep01_skunk/make_maps.py) and gets back a renderer timeline, its sound cues and its checks.
//   VISUAL parts are rendered with RP_REAL=1 (the colour feed), THERMAL parts without it. A part is one or the other, never both:
//   the feed switches only at a cut between two parts (episodes/ep01_skunk/render_ep01.py puts the interference on that cut).
import fs from "node:fs";
export const L = "../library/characters/", SCALE = 1.15;
export const LINES = JSON.parse(fs.readFileSync("episodes/ep01_skunk/lines.json", "utf8")).lines;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const face = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;

export function map(key) {
  const scene = JSON.parse(fs.readFileSync(`scene/ep01_${key}.json`, "utf8")), { x: X0, y: YC, pxPerM: M } = scene.origin;
  return { key, scene, M, X0, YC, S: { A: 1.15, B: 1.6, C: 1.35 }[key], P: (x, y) => [X0 + x * M, YC + y * M] };      // S: how much larger than life the figures are drawn on this map (B and C are drawn at fewer pixels a metre)
}
export const PLATES = { A: { VISUAL: "ep01_A_visual_4k" }, B: { VISUAL: "ep01_B_visual_4k", THERMAL: "ep01_B_thermal2" }, C: { VISUAL: "ep01_C_visual_4k", THERMAL: "ep01_C_thermal" } };

// position on a keyed track [t, x, y, ...] at time t (linear)
export function at(track, t) {
  if (t <= track[0][0]) return track[0].slice(1, 3);
  for (let i = 1; i < track.length; i++) if (track[i][0] >= t) { const a = track[i - 1], b = track[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  return track.at(-1).slice(1, 3);
}
// clips from how fast the track moves (idle / walk / run), with explicit windows laid over it
export function clipsFor(keys, base, extra = []) {
  const segs = [];
  for (let i = 0; i + 1 < keys.length; i++) { const a = keys[i], b = keys[i + 1], dt = b[0] - a[0]; if (dt < 0.01) continue;
    const v = dist([a[1], a[2]], [b[1], b[2]]) / dt, act = v > 2.3 ? base.run : v > 0.25 ? base.walk : base.idle; if (!segs.length || segs.at(-1).action !== act) segs.push({ from: a[0], action: act, loop: true }); }
  if (!segs.length) segs.push({ from: 0, action: base.idle, loop: true });
  const baseAt = t => { let c = segs[0]; for (const s of segs) if (s.from <= t) c = s; return c; };
  const times = [...new Set([0, ...segs.map(s => s.from), ...extra.flatMap(x => [x.from, x.to])])].sort((a, b) => a - b), out = [];
  for (const t of times) { const ov = extra.filter(x => x.from <= t && t < x.to).at(-1); const c = ov ? { action: ov.action, loop: !!ov.loop } : { ...baseAt(t) };
    if (!out.length || out.at(-1).action !== c.action || ov?.from === t) out.push({ from: t, action: c.action, ...(c.loop ? { loop: true } : {}) }); }
  return out;
}
export const hold = (from, to, action) => ({ from, to, action, loop: true }), once = (t, action, len = 0.8) => ({ from: t, to: t + len, action });
export const BASE = { idle: "idle", walk: "walk", run: "run" };

// a line from lines.json by its words (so subtitle text and the recorded take always match)
export function say(from, who, start, extra = 0) {
  const l = LINES.find(q => q.who === who && q.text.startsWith(start)); if (!l) throw new Error(`no line ${who}: ${start}`);
  const dur = Math.max(1.0, l.text.split(/\s+/).length / 2.7 + 0.35) + extra; return { from, to: +(from + dur).toFixed(2), who, text: l.text };
}

// the swamp moving under everything: living water everywhere that is not dry ground
export function waterLife(m, pal, dur) {
  const z = m.scene.zones; return { kind: "water", from: 0, to: dur + 1, dry: [...z.land, ...z.mud, ...z.boardwalk], w: m.scene.canvas.w, h: m.scene.canvas.h, pal };
}

// ---- checks
export function checker(m) {
  let bad = 0; const out = [];
  const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const z = m.scene.zones, dry = q => { const px = m.P(...q); return [...z.land, ...z.mud, ...z.boardwalk].some(poly => inPoly(px, poly)); };
  const check = (ok, what) => { out.push((ok ? "[OK]   " : "[FAIL] ") + what); if (!ok) bad++; };
  return {
    check, dry,
    ground(tracks, dur, except = []) { for (const [id, tr] of Object.entries(tracks)) { if (except.includes(id)) continue; let wet = 0, first = null; for (let t = 0; t <= dur; t += 0.25) if (!dry(at(tr, t))) { wet++; first ??= t; } check(wet === 0, `${id} stays on dry ground or boardwalk (${wet} wet samples${wet ? ", first at " + first + " s" : ""})`); } },
    trees(tracks, dur, except = []) { for (const [id, tr] of Object.entries(tracks)) { if (except.includes(id)) continue; let mn = 9, wt = 0; for (let t = 0; t <= dur; t += 0.25) for (const [x, y, r] of m.scene.places.trees) { const d = dist(at(tr, t), [x, y]) - r; if (d < mn) { mn = d; wt = t; } } check(mn > 0.3, `${id} keeps clear of every trunk (closest ${mn.toFixed(2)} m at ${wt} s)`); } },
    spacing(tracks, dur, min = 1.0, except = []) { const ids = Object.keys(tracks).filter(i => !except.includes(i)); let mn = 99, w = ""; for (let t = 0; t <= dur; t += 0.1) for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const d = dist(at(tracks[ids[i]], t), at(tracks[ids[j]], t)); if (d < mn) { mn = d; w = `${ids[i]}/${ids[j]} at ${t.toFixed(1)} s`; } } check(mn >= min, `people >= ${min} m apart (closest ${mn.toFixed(2)} m, ${w})`); },
    lane(shooter, t, target, tracks, skip = []) { const s = at(tracks[shooter], t); let mn = 9, who = ""; for (const [id, tr] of Object.entries(tracks)) { if (id === shooter || skip.includes(id)) continue; const p = at(tr, t), L2 = dist(s, target) ** 2 || 1, u = Math.max(0, Math.min(1.2, ((p[0] - s[0]) * (target[0] - s[0]) + (p[1] - s[1]) * (target[1] - s[1])) / L2)); const d = dist(p, [s[0] + u * (target[0] - s[0]), s[1] + u * (target[1] - s[1])]); if (d < mn) { mn = d; who = id; } } check(mn > 0.8, `${shooter}'s shot at ${t} s passes clear of friends (closest ${mn.toFixed(2)} m, ${who})`); },
    report(name) { console.log(out.join("\n")); console.log(`${name}: ${bad ? bad + " check(s) FAILED" : "all checks passed"}`); return bad; },
  };
}

// ---- sound: the FILE 001 mixer (tools/sound_design.py) with this episode's samples
const S = "../audio/sfx/";
export function soundFor(tl, { ambience = "amb_swamp_day", extra = [] } = {}) {
  tl.samples = { ambience: S + `ep01/${ambience}.wav`, shotgun: S + "f001/shotgun.wav", crossbow: S + "f001/crossbow.wav", axe: S + "f001/axe.wav", shield_hit: S + "f001/shield_hit.wav", punch: S + "f001/punch.wav",
    repel: S + "f001/repel.wav", static: S + "f001/static.wav", pistol_s: S + "f001/pistol_s.wav",
    hunting_rifle: S + "ep01/hunting_rifle.wav", revolver: S + "ep01/revolver.wav", tether_bolt: S + "ep01/tether_bolt.wav", mud_burst: S + "ep01/mud_burst.wav", mud_splash_a: S + "ep01/mud_splash_a.wav", mud_splash_b: S + "ep01/mud_splash_b.wav",
    mud_step_a: S + "ep01/mud_step_a.wav", mud_step_b: S + "ep01/mud_step_b.wav", mud_sink: S + "ep01/mud_sink.wav", mud_bubble_a: S + "ep01/mud_bubble_a.wav", mud_bubble_b: S + "ep01/mud_bubble_b.wav", ape_huff: S + "ep01/ape_huff.wav", ape_roar: S + "ep01/ape_roar.wav",
    airboat_run: S + "ep01/airboat_run.wav", airboat_cut: S + "ep01/airboat_cut.wav", feed_switch: S + "ep01/feed_switch.wav", tripband_chime: S + "ep01/tripband_chime.wav", fieldband_beep: S + "ep01/fieldband_beep.wav",
    trophy_creak: S + "ep01/trophy_creak.wav", mask_seal: S + "ep01/mask_seal.wav", amb_spore: S + "ep01/amb_spore.wav" };
  const W = tl._w ?? 2048, pan = x => Math.max(-0.8, Math.min(0.8, (x - W / 2) / (W / 2)));
  const GUN = { KNOX: "shotgun", HARLAN: "hunting_rifle", REYES: "pistol_s" }, cues = [{ type: "ambience", kind: "swamp" }];
  for (const f of tl.fire ?? []) cues.push({ type: "oneshot", t: f.t, sample: f.sample ?? (f.kind === "bolt" ? "crossbow" : f.kind === "melee" ? "axe" : GUN[f.who] ?? "hunting_rifle"), vary: 40, gain: f.gain ?? 1, pan: pan(f.at[0]) });
  for (const i of tl.impacts ?? []) cues.push({ type: "oneshot", t: i.t, sample: i.sample ?? (i.kind === "shield" ? "shield_hit" : "punch"), vary: 80, gain: 0.8, pan: pan(i.x) });
  for (const r of tl.repels ?? []) cues.push({ type: "oneshot", t: r.t, sample: "repel", gain: 1.4, pan: pan(r.x) });
  for (const p of tl.props ?? []) {
    if (p.kind === "splash") cues.push({ type: "oneshot", t: p.t, sample: (p.size ?? 70) > 60 ? "mud_burst" : (p.size ?? 70) > 30 ? (Math.round(p.t * 10) % 2 ? "mud_splash_a" : "mud_splash_b") : (Math.round(p.t * 10) % 2 ? "mud_step_a" : "mud_step_b"), gain: (p.size ?? 70) > 30 ? 1 : 0.5, pan: pan(p.x) });
    if (p.kind === "bubbles") for (let t = p.from + 0.4; t < p.to; t += (p.every ?? 0.7) * 1.7) cues.push({ type: "oneshot", t, sample: Math.round(t * 10) % 2 ? "mud_bubble_a" : "mud_bubble_b", gain: 0.35, pan: pan(p.x) });
  }
  for (const c of extra) cues.push(c);
  tl.sfx = cues; delete tl._w; return tl;
}

// the frame of a part: plates, HUD, clock
export function frame(m, { mode, dur, clock, label }) {
  const VIS = mode === "VISUAL";
  return { scene: `../scene/ep01_${m.key}.json`, plates: VIS ? { xray: `../concepts/${PLATES[m.key].VISUAL}.png`, fit: { sx: 1, sy: 1, dx: 0, dy: 0 }, grade: "none" } : { xray: `../concepts/${PLATES[m.key].THERMAL}.png`, fit: { sx: 1, sy: 1, dx: 0, dy: 0 } },
    feedLabel: `BOOKING ATC-0719 // MERCY SLOUGH LAPSE // SRS ${mode}${label ? " // " + label : ""}`, entityId: "UNK-SA", species: "skunk",
    duration: dur, fps: 30, clockStart: clock, shots: [{ from: 0, to: dur, type: "map" }], static: [], doors: {}, explored: [],
    shieldStyle: VIS ? "daylight" : undefined, repelLook: VIS ? "dust" : undefined, _w: m.scene.canvas.w };
}
export const pxTrack = (m, tr) => ({ interp: "linear", keys: tr.map(([t, x, y, h]) => [t, ...m.P(x, y), h]) });
export const entityKeys = (m, Ek, flashAt = []) => ({ interp: "linear", keys: Ek.map(([t, x, y, h, heat = 1]) => [t, ...m.P(x, y), h, heat, flashAt.some(f => t >= f && t < f + 0.12) ? 0.9 : 0, 1, 0, 0, 0]) });
// light shield track for KNOX: open windows and blows
export function guardKeys(dur, open, blows = []) {
  const keys = []; for (let t = 0; t <= dur + 0.001; t += 0.05) { let g = 0; for (const [a, b] of open) g = Math.max(g, Math.min(1, (t - a) / 0.3, (b - t) / 0.4)); g = Math.max(0, g); if (g > 0) for (const tb of blows) if (t >= tb && t < tb + 0.6) g += 0.9 * Math.exp(-(t - tb) / 0.14); keys.push([+t.toFixed(2), +g.toFixed(3)]); }
  return { interp: "linear", keys };
}
export function write(name, tl) { fs.writeFileSync(`episodes/ep01_skunk/timeline_${name}.json`, JSON.stringify(tl)); }
// a camera key that never shows past the plate: the centre is held far enough in that the whole frame stays on the map
export function cam(m, t, x, y, z) {
  const W = m.scene.canvas.w, H = m.scene.canvas.h, hw = W / (2 * z), hh = H / (2 * z); let [px, py] = m.P(x, y);
  px = Math.max(hw, Math.min(W - hw, px)); py = Math.max(hh, Math.min(H - hh, py)); return [t, +px.toFixed(1), +py.toFixed(1), z];
}
