// Episode 1 (the Skunk Ape hunt) overlays, drawn over the figures. They are timeline props with one of these kinds; a prop that should follow
// someone carries that person's track ({track: [[t, x, y, heading]]}, plate pixels), so it is placed exactly where the figure is.
//   haze    the spore cloud: a slow bank of dull red murk. {x, y, r, from, to, drift?: [vx, vy] px/s, seed?}
//   breath  an infected person's breath: a red puff ahead of the face every breath. {from, to, period?: s}
//   tag     HOUND's tracking bolt in the creature: a reticle the feed keeps on it even when its heat is gone. {from, to, label?}
//   client  the ring that marks the paying client. {from, to}
import type { SKRSContext2D } from "@napi-rs/canvas";
const TAU = Math.PI * 2;
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const SWAMP_KINDS = new Set(["haze", "breath", "tag", "client", "splash", "water", "bubbles", "rings", "boat", "line", "hat"]);
export const SWAMP_UNDER = new Set(["water", "bubbles", "rings", "boat", "hat"]);        // these lie on the ground and water, under the figures
// the map itself moving. Colours come in two sets: the thermal feed (cold, cyan) and the colour feed (pal: "color")
const TONE = (p: any) => p.pal === "color"
  ? { mud: [66, 52, 36], mudHi: [124, 106, 80], water: [214, 222, 210], ring: [236, 240, 230] }
  : { mud: [30, 44, 48], mudHi: [120, 190, 200], water: [130, 200, 215], ring: [140, 210, 225] };
const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

//   splash  something heavy coming out of (or going into) mud or water: a burst, clods thrown out that fall and lie, rings. {t, x, y, size?: px, tone?: "mud"|"water", pal?}
function splash(ctx: SKRSContext2D, p: any, t: number) {
  const age = t - p.t; if (age < 0 || age > 6) return;
  const C = TONE(p), S = p.size ?? 70, r = rng(p.seed ?? Math.floor(p.x * 3 + p.y)), mud = (p.tone ?? "mud") === "mud";
  ctx.save();
  for (let k = 0; k < 2; k++) { const ra = age - k * 0.25; if (ra < 0 || ra > 1.8) continue; const u = ra / 1.8;       // a wave pushed out through the mud: uneven, soft, slow
    const R0 = S * (0.5 + (mud ? 1.1 : 1.6) * u); ctx.strokeStyle = rgba(C.ring, (mud ? 0.3 : 0.45) * (1 - u)); ctx.lineWidth = (mud ? 5 : 3) * (1 - u) + 1;
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const an = i / 40 * TAU, w = 1 + 0.12 * Math.sin(an * 3 + k + p.x) + 0.07 * Math.sin(an * 7 + p.y); ctx.lineTo(p.x + Math.cos(an) * R0 * w, p.y + Math.sin(an) * R0 * 0.9 * w); } ctx.stroke(); }
  if (age < 0.35) { const u = age / 0.35, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, S * (0.6 + 0.6 * u));     // the burst itself
    g.addColorStop(0, rgba(mud ? C.mudHi : C.water, 0.8 * (1 - u))); g.addColorStop(1, rgba(mud ? C.mud : C.water, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, S * 1.2, 0, TAU); ctx.fill(); }
  const nClods = Math.round(46 * Math.min(1, S / 80) ** 1.5);
  for (let i = 0; i < nClods; i++) {                                     // clods and drops: out on an arc (seen from above: outward, slowing), then they lie where they fell
    const an = r() * TAU, dist = S * (0.6 + 1.6 * r() * r()), fly = 0.25 + 0.35 * r(), sz = (mud ? 2.2 : 1.6) + 3.2 * r(), hi = r() < 0.45, u = Math.min(1, age / fly), d = dist * (1 - (1 - u) * (1 - u));
    const lie = age > fly, fade = lie ? Math.max(0, 1 - (age - fly) / (mud ? (S > 50 ? 4.0 : 1.2) : 0.6)) : 1; if (fade <= 0) continue;
    const x = p.x + Math.cos(an) * d, y = p.y + Math.sin(an) * d, lift = lie ? 1 : 1 + 0.8 * Math.sin(u * Math.PI);     // bigger while up in the air
    ctx.fillStyle = rgba(mud ? (hi ? C.mudHi : C.mud) : C.water, (mud ? 0.95 : 0.7) * fade); ctx.beginPath(); ctx.ellipse(x, y, sz * lift * (lie ? 1.3 : 1), sz * lift, an, 0, TAU); ctx.fill();
    if (!lie && hi) { ctx.fillStyle = rgba(C.ring, 0.55 * fade); ctx.beginPath(); ctx.arc(x - sz * 0.3, y - sz * 0.3, Math.max(0.7, sz * 0.22), 0, TAU); ctx.fill(); }      // the wet glint on each clod
  }
  ctx.restore();
}

//   rings   ripples left by something moving through mud or water: a list of [t, x, y, size] the builder works out from the track. {list, pal?}
function rings(ctx: SKRSContext2D, p: any, t: number) {
  const C = TONE(p); ctx.save();
  for (const [t0, x, y, S] of p.list as number[][]) { const age = t - t0; if (age < 0 || age > 1.4) continue; const u = age / 1.4;
    ctx.strokeStyle = rgba(C.ring, 0.38 * (1 - u)); ctx.lineWidth = 3 * (1 - u) + 0.8; ctx.beginPath(); ctx.ellipse(x, y, S * (0.4 + 1.2 * u), S * (0.35 + 1.0 * u), 0, 0, TAU); ctx.stroke(); }
  ctx.restore();
}

//   bubbles something breathing under the mud: a bubble swells and breaks every so often, with a small ring. {from, to, x, y, r?: spread px, every?: s, pal?}
function bubbles(ctx: SKRSContext2D, p: any, t: number) {
  if (t < p.from || t > p.to + 1) return; const C = TONE(p), every = p.every ?? 0.7, R = p.r ?? 30; ctx.save();
  for (let n = Math.max(0, Math.floor((t - p.from) / every) - 2); n <= Math.floor((t - p.from) / every); n++) {
    const r = rng(n * 131 + (p.seed ?? 5)), t0 = p.from + n * every + r() * every * 0.8, age = t - t0; if (age < 0 || age > 1.3 || t0 > p.to) continue;
    const x = p.x + (r() - 0.5) * 2 * R, y = p.y + (r() - 0.5) * 2 * R, sz = 3 + 5 * r();
    if (age < 0.5) { const g = age / 0.5; ctx.fillStyle = rgba(C.mudHi, 0.5); ctx.beginPath(); ctx.arc(x, y, sz * g, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ring, 0.7); ctx.lineWidth = 1; ctx.stroke(); }
    else { const u = (age - 0.5) / 0.8; ctx.strokeStyle = rgba(C.ring, 0.5 * (1 - u)); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, sz + 22 * u, 0, TAU); ctx.stroke(); }
  }
  ctx.restore();
}

//   water   the open water is alive: glints that drift and wink, and now and then an insect's ring. Only where there is water: points inside any of
//           the "dry" polygons (land, mud, boardwalk; plate pixels) are skipped. {dry: number[][][], w, h, pal?, seed?}
const waterPts = new Map<string, number[][]>();
const inPoly = (x: number, y: number, poly: number[][]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
function water(ctx: SKRSContext2D, p: any, t: number) {
  const key = `${p.seed ?? 21}:${p.w}:${p.h}`; let pts = waterPts.get(key);
  if (!pts) { const r = rng(p.seed ?? 21); pts = []; for (let i = 0; i < 1400 && pts.length < 420; i++) { const x = r() * p.w, y = r() * p.h; if (!(p.dry ?? []).some((q: number[][]) => inPoly(x, y, q))) pts.push([x, y, r(), r()]); } waterPts.set(key, pts); }
  const C = TONE(p); ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const [x0, y0, a, b] of pts) {
    const x = x0 + Math.sin(t * 0.15 + a * 9) * 6 + t * 3 * (b - 0.3), y = y0 + Math.cos(t * 0.12 + b * 7) * 4;             // drifting with a slow current
    const tw = Math.max(0, Math.sin(t * (0.8 + a * 1.6) + b * 20)); if (tw < 0.55) continue;
    ctx.fillStyle = rgba(C.water, 0.32 * (tw - 0.55) / 0.45); ctx.fillRect(x, y, 2 + 2 * a, 1.2);
  }
  ctx.globalCompositeOperation = "source-over";
  for (let n = Math.floor(t / 0.5) - 3; n <= Math.floor(t / 0.5); n++) {   // a ring somewhere on the water every half second or so
    if (n < 0 || !pts.length) continue; const q = pts[(n * 977) % pts.length], age = t - n * 0.5 - q[2] * 0.4; if (age < 0 || age > 1.6) continue; const u = age / 1.6;
    ctx.strokeStyle = rgba(C.ring, 0.3 * (1 - u)); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(q[0], q[1], 3 + 18 * u, 2.5 + 15 * u, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

//   boat    the tour airboat seen from above: a flat aluminium hull, the driver's high seat, the big fan in its round cage at the stern; the fan turns
//           while it runs and a wake spreads behind it. Follows a track (x, y, rot = heading). {ppm, run?: [[from, to]], pal?}
function boat(ctx: SKRSContext2D, p: any, t: number) {
  const k = p.ppm ?? 64, L = 5.2 * k, Wd = 2.3 * k, col = p.pal === "color", running = (p.run ?? []).some(([a, b]: number[]) => t >= a && t < b);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(((p.rot ?? 0) * Math.PI) / 180);
  if (running) { const C = TONE(p); for (let i = 0; i < 6; i++) { const u = ((t * 1.3 + i / 6) % 1); ctx.strokeStyle = rgba(C.ring, 0.35 * (1 - u)); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-L / 2 - u * L * 1.4, -Wd * (0.5 + u)); ctx.lineTo(-L / 2, 0); ctx.lineTo(-L / 2 - u * L * 1.4, Wd * (0.5 + u)); ctx.stroke(); } }
  const hull = () => { ctx.beginPath(); ctx.moveTo(-L / 2, -Wd / 2); ctx.lineTo(L / 2 - 0.16 * L, -Wd / 2); ctx.lineTo(L / 2, 0); ctx.lineTo(L / 2 - 0.16 * L, Wd / 2); ctx.lineTo(-L / 2, Wd / 2); ctx.closePath(); };
  if (col) { ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.save(); ctx.translate(0.25 * k, 0.1 * k); hull(); ctx.fill(); ctx.restore(); }
  hull(); ctx.fillStyle = col ? "#9a9f9c" : "rgba(30,60,68,0.95)"; ctx.fill(); ctx.lineWidth = col ? 3 : 2.5; ctx.strokeStyle = col ? "#5d625f" : "rgba(170,228,238,0.95)"; ctx.stroke();
  ctx.fillStyle = col ? "#7d8380" : "rgba(52,92,102,1)"; ctx.fillRect(-L / 2 + 0.12 * L, -Wd / 2 + 0.1 * Wd, 0.72 * L, 0.8 * Wd);              // the deck
  ctx.fillStyle = col ? "#3b3f3d" : "rgba(14,28,33,1)"; ctx.fillRect(-0.18 * L, -0.18 * Wd, 0.14 * L, 0.36 * Wd);                       // the driver's seat
  const fx = -L / 2 + 0.06 * L, R = 0.42 * Wd; ctx.strokeStyle = col ? "#c9cdca" : "rgba(200,240,248,0.95)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fx, 0, R, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) { const an = i * Math.PI / 4; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(fx + Math.cos(an) * R, Math.sin(an) * R); ctx.lineTo(fx - Math.cos(an) * R, -Math.sin(an) * R); ctx.stroke(); }
  const spin = running ? t * 40 : 0.4; ctx.fillStyle = col ? "rgba(40,40,40,0.55)" : "rgba(160,220,232,0.5)";
  for (let b = 0; b < 2; b++) { ctx.save(); ctx.translate(fx, 0); ctx.rotate(spin + b * Math.PI); ctx.beginPath(); ctx.ellipse(R * 0.45, 0, R * 0.45, R * (running ? 0.5 : 0.12), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
//   line    a taut line from a fixed point to a moving one (HOUND's tether bolt). {ax, ay, track -> x, y, from, to, pal?}
function line(ctx: SKRSContext2D, p: any, t: number) {
  if (t < p.from || t > p.to) return; const u = Math.min(1, (t - p.from) / 0.25), x = p.ax + (p.x - p.ax) * u, y = p.ay + (p.y - p.ay) * u;
  ctx.save(); ctx.strokeStyle = p.pal === "color" ? "rgba(230,224,200,0.9)" : "rgba(210,245,250,0.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.ax, p.ay); ctx.lineTo(x, y); ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(p.ax, p.ay, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
//   hat     the client's hat lying where it fell (a cream disc, cold in the thermal feed). {x, y, from, to, ppm, pal?}
function hat(ctx: SKRSContext2D, p: any, t: number) {
  if (t < p.from || t > p.to) return; const r = 0.27 * (p.ppm ?? 64);
  ctx.save(); ctx.fillStyle = p.pal === "color" ? "#cdbf98" : "rgba(120,170,180,0.85)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.95, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.pal === "color" ? "#a9996f" : "rgba(160,210,220,0.9)"; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.48, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

export function drawSwampUnder(ctx: SKRSContext2D, props: any[], t: number) {
  for (const p of props) if (p.kind === "boat") boat(ctx, p, t);
  for (const p of props) if (p.kind === "hat") hat(ctx, p, t);
  for (const p of props) if (p.kind === "water") water(ctx, p, t);
  for (const p of props) if (p.kind === "rings") rings(ctx, p, t);
  for (const p of props) if (p.kind === "bubbles") bubbles(ctx, p, t);
}
const win = (t: number, a: number, b: number, fin = 0.8, fout = 0.8) => Math.max(0, Math.min(1, (t - a) / fin, (b - t) / fout));

function haze(ctx: SKRSContext2D, p: any, t: number) {
  const k = win(t, p.from, p.to, p.fadeIn ?? 2.5, p.fadeOut ?? 2.5); if (k <= 0) return;
  const r = rng(p.seed ?? 7), R = p.r ?? 400, age = t - p.from, [vx, vy] = p.drift ?? [0, 0];
  ctx.save(); ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU, d = R * Math.sqrt(r()), s = R * (0.22 + 0.3 * r()), w = 0.25 + 0.5 * r(), ph = r() * TAU;
    const x = p.x + Math.cos(a) * d + vx * age + Math.sin(age * w + ph) * 22, y = p.y + Math.sin(a) * d * 0.8 + vy * age + Math.cos(age * w * 0.8 + ph) * 16;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s); const al = (0.10 + 0.08 * r()) * k * (p.density ?? 1);
    const [c0, c1] = p.rgb ? [p.rgb, p.rgb] : ["190,62,48", "150,46,40"]; g.addColorStop(0, `rgba(${c0},${al})`); g.addColorStop(0.6, `rgba(${c1},${al * 0.55})`); g.addColorStop(1, `rgba(${c1},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
  for (let i = 0; i < 260; i++) {                       // the spores themselves: specks that drift and flicker
    const a = r() * TAU, d = R * Math.sqrt(r()), sp = 6 + 10 * r(), x = p.x + Math.cos(a) * d + vx * age + Math.sin(age * 0.6 + i) * sp, y = p.y + Math.sin(a) * d * 0.8 + vy * age + Math.cos(age * 0.5 + i * 1.7) * sp;
    const fl = 0.5 + 0.5 * Math.sin(age * (1.5 + r() * 2) + i); ctx.fillStyle = `rgba(${p.speck ?? "255,128,100"},${0.55 * fl * k})`; ctx.fillRect(x, y, 3, 3);
  }
  ctx.restore();
}

function breath(ctx: SKRSContext2D, p: any, t: number) {
  if (t < p.from || t > p.to + 1.2) return;
  const per = p.period ?? 1.1, h = ((p.rot ?? 0) * Math.PI) / 180, fx = Math.cos(h), fy = Math.sin(h);
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let n = Math.floor((t - p.from) / per); n >= Math.max(0, Math.floor((t - p.from) / per) - 1); n--) {
    const t0 = p.from + n * per, age = t - t0; if (age < 0 || age > 1.1 || t0 > p.to) continue;
    const u = age / 1.1, dist = 30 + 46 * u, x = p.x + fx * dist, y = p.y + fy * dist, s = 16 + 34 * u, a = 0.85 * (1 - u) * Math.min(1, age / 0.12);
    const g = ctx.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, `rgba(255,70,52,${a})`); g.addColorStop(1, "rgba(255,40,30,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function tag(ctx: SKRSContext2D, p: any, t: number) {
  const k = win(t, p.from, p.to, 0.15, 0.4); if (k <= 0) return;
  const age = t - p.from, pop = age < 0.35 ? 1 + 1.4 * (1 - age / 0.35) : 1, s = 26 * pop, rot = age * 0.9, beat = 0.6 + 0.4 * Math.sin(age * 6.5);
  ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = k;
  ctx.save(); ctx.rotate(rot); ctx.strokeStyle = `rgba(255,90,74,${0.95})`; ctx.lineWidth = 3; ctx.shadowColor = "rgba(255,60,40,1)"; ctx.shadowBlur = 10;
  for (let q = 0; q < 4; q++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.moveTo(s, -s + 9); ctx.lineTo(s, -s); ctx.lineTo(s - 9, -s); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = `rgba(255,${150 + 80 * beat},${130 + 60 * beat},1)`; ctx.beginPath(); ctx.arc(0, 0, 4 + 2 * beat, 0, TAU); ctx.fill();
  ctx.font = "bold 18px Consolas"; ctx.fillStyle = "rgba(255,150,130,0.95)"; ctx.fillText(p.label ?? "TAG 01", s + 10, -s + 4);
  ctx.restore();
}

function client(ctx: SKRSContext2D, p: any, t: number) {
  const k = win(t, p.from, p.to, 0.4, 0.4); if (k <= 0) return;
  ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = k; ctx.strokeStyle = "rgba(244,226,184,0.9)"; ctx.lineWidth = 2.2; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 14;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  for (let q = 0; q < 4; q++) { const a = (q * TAU) / 4 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 52); ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60); ctx.stroke(); }
  ctx.restore();
}

export function drawSwampFx(ctx: SKRSContext2D, props: any[], t: number) {
  for (const p of props) if (p.kind === "splash") splash(ctx, p, t);      // thrown up over the figures
  for (const p of props) if (p.kind === "line") line(ctx, p, t);
  for (const p of props) if (p.kind === "haze") haze(ctx, p, t);        // the cloud first, so the marks below read through it
  for (const p of props) if (p.kind === "client") client(ctx, p, t);
  for (const p of props) if (p.kind === "breath") breath(ctx, p, t);
  for (const p of props) if (p.kind === "tag") tag(ctx, p, t);
}
