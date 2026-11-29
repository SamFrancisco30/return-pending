// Anomaly Travel Co. brand cards: logo, booking, trip summary, customer review (+ "not applicable" variant).
// Style directions share one data shape: A = cream paper outfitter, B = dark expedition-pass app (round 1);
// R1 = mid-century screen-print travel poster, R2 = 1950s magazine print / typed reservation form (round 2, retro section at the end).
// Final-state stills for now; every card is a pure function of (theme, data) so a reveal time can be added later.
// Fonts: OFL files in renderer/fonts (Inter, EB Garamond, JetBrains Mono); the retro themes use Windows/Office system fonts
// (Gill Sans MT Condensed, Tw Cen MT Condensed, Rockwell, Brush Script MT, Courier New, Century) for concept stills only: swap for OFL equivalents before release.
import { createCanvas, GlobalFonts, type SKRSContext2D, type Image, type Canvas } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const W = 1920, H = 1080;
const FONT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fonts");
let fontsReady = false;
const SYS_FONTS = ["GIL_____.TTF", "GILB____.TTF", "GILC____.TTF", "GILLUBCD.TTF", "ROCK.TTF", "ROCKB.TTF", "ROCKEB.TTF", "BRUSHSCI.TTF", "TCCM____.TTF", "TCCB____.TTF", "cour.ttf", "courbd.ttf", "CENTURY.TTF"];
export function loadBrandFonts() {
  if (fontsReady) return;
  for (const f of fs.readdirSync(FONT_DIR)) if (/\.(ttf|otf|woff2?)$/i.test(f)) GlobalFonts.registerFromPath(path.join(FONT_DIR, f));
  for (const f of SYS_FONTS) { const p = `C:/Windows/Fonts/${f}`; if (fs.existsSync(p)) GlobalFonts.registerFromPath(p); }
  fontsReady = true;
}

// ---------------------------------------------------------------- themes
export type Theme = {
  id: "A" | "B" | "R1" | "R2"; dark: boolean;
  bg: string; panel: string; ink: string; soft: string; faint: string; rule: string;
  accent: string; accentTint: string; ok: string; warn: string; lost: string; green: string;
  display: string; sans: string; mono: string;
};
const SANS = "Inter", SERIF = "EB Garamond", MONO = "JetBrains Mono";
export const THEME_A: Theme = {
  id: "A", dark: false,
  bg: "#F2ECE1", panel: "#EAE2D4", ink: "#18222E", soft: "rgba(24,34,46,0.62)", faint: "rgba(24,34,46,0.38)", rule: "rgba(24,34,46,0.16)",
  accent: "#FF6A2B", accentTint: "rgba(255,106,43,0.10)", ok: "#2E6B45", warn: "#B9770E", lost: "#7C8189", green: "#2F4A3A",
  display: SERIF, sans: SANS, mono: MONO,
};
export const THEME_B: Theme = {
  id: "B", dark: true,
  bg: "#0E151D", panel: "#18222E", ink: "#F2ECE1", soft: "rgba(242,236,225,0.62)", faint: "rgba(242,236,225,0.36)", rule: "rgba(242,236,225,0.13)",
  accent: "#FF6A2B", accentTint: "rgba(255,106,43,0.10)", ok: "#6FCF97", warn: "#F2B33D", lost: "#8D97A3", green: "#6FCF97",
  display: SANS, sans: SANS, mono: MONO,
};

// ---------------------------------------------------------------- data
export type Field = { label: string; value: string; actual?: string; struck?: boolean; highlight?: boolean; mono?: boolean };
export type Outcome = { label: string; status: string; kind: "ok" | "pending" | "lost" | "deceased"; detail: string };
export type BookingData = { id: string; client: string; photo?: Image | null; fields: Field[]; finePrint: string };
export type SummaryData = BookingData & { outcomes: Outcome[]; extras: [string, string][]; contract: string; contractNote: string };
export type ReviewData = { id: string; stars: number; quote: string; author: string; detail: string; photo?: Image | null; request?: [string, string] };

// ---------------------------------------------------------------- helpers
const rng = (seed: number) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
type TOpt = { color?: string; track?: number; align?: "left" | "center" | "right"; maxW?: number };

function setFont(ctx: SKRSContext2D, weight: number, size: number, fam: string) { ctx.font = `${weight} ${size}px "${fam}"`; }
// draws one line; shrinks the font until it fits maxW. Returns the drawn width.
function text(ctx: SKRSContext2D, s: string, x: number, y: number, weight: number, size: number, fam: string, o: TOpt = {}) {
  let sz = size;
  ctx.letterSpacing = `${o.track ?? 0}px`;
  setFont(ctx, weight, sz, fam);
  while (o.maxW && ctx.measureText(s).width > o.maxW && sz > 8) { sz -= 1; setFont(ctx, weight, sz, fam); }
  const w = ctx.measureText(s).width - (o.track ?? 0);
  const dx = o.align === "center" ? -w / 2 : o.align === "right" ? -w : 0;
  ctx.fillStyle = o.color ?? "#000"; ctx.fillText(s, x + dx, y);
  ctx.letterSpacing = "0px";
  return w;
}
function measure(ctx: SKRSContext2D, s: string, weight: number, size: number, fam: string, track = 0) {
  ctx.letterSpacing = `${track}px`; setFont(ctx, weight, size, fam); const w = ctx.measureText(s).width - track; ctx.letterSpacing = "0px"; return w;
}
function wrap(ctx: SKRSContext2D, s: string, maxW: number, weight: number, size: number, fam: string) {
  setFont(ctx, weight, size, fam);
  const out: string[] = []; let line = "";
  for (const word of s.split(" ")) {
    const t = line ? line + " " + word : word;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function rr(ctx: SKRSContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function hline(ctx: SKRSContext2D, x0: number, x1: number, y: number, color: string, lw = 1) { ctx.fillStyle = color; ctx.fillRect(x0, Math.round(y), x1 - x0, lw); }
function label(ctx: SKRSContext2D, T: Theme, s: string, x: number, y: number, o: TOpt = {}) {
  return T.dark ? text(ctx, s, x, y, 400, 17, T.mono, { track: 2.5, color: T.soft, ...o })
                : text(ctx, s, x, y, 600, 16, T.sans, { track: 3.2, color: T.green, ...o });
}
const statusColor = (T: Theme, k: Outcome["kind"]) => k === "ok" ? T.ok : k === "pending" ? T.warn : k === "lost" ? T.lost : T.ink;

// The mark: a ring with a gap at upper right; an arrow leaves the centre through the gap.
export function drawMark(ctx: SKRSContext2D, cx: number, cy: number, r: number, ring: string, arrow: string) {
  const lw = r * 0.2, gapC = -Math.PI / 4, gapHalf = 0.42;
  ctx.save(); ctx.lineCap = "butt";
  ctx.strokeStyle = ring; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(cx, cy, r, gapC + gapHalf, gapC - gapHalf + Math.PI * 2); ctx.stroke();
  const ux = Math.cos(gapC), uy = Math.sin(gapC);
  const t0 = -r * 0.42, t1 = r * 1.42, head = r * 0.46, aw = lw * 0.82;
  ctx.strokeStyle = arrow; ctx.lineWidth = aw; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx + ux * t0, cy + uy * t0); ctx.lineTo(cx + ux * (t1 - aw * 0.6), cy + uy * (t1 - aw * 0.6)); ctx.stroke();
  ctx.fillStyle = arrow; ctx.beginPath();
  const tx = cx + ux * t1, ty = cy + uy * t1, px = -uy, py = ux;
  ctx.moveTo(tx + ux * aw * 0.5, ty + uy * aw * 0.5);
  ctx.lineTo(tx - ux * head + px * head * 0.62, ty - uy * head + py * head * 0.62);
  ctx.lineTo(tx - ux * head - px * head * 0.62, ty - uy * head - py * head * 0.62);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function star(ctx: SKRSContext2D, cx: number, cy: number, r: number, fill: string | null, stroke: string | null, lw = 3) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    i ? ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad) : ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.lineJoin = "round";
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
// cover-crop a photo into a rect (or a circle when circle=true). Without a photo: a neutral silhouette.
function photo(ctx: SKRSContext2D, T: Theme, img: Image | null | undefined, x: number, y: number, w: number, h: number, r: number, circle = false, focusY = 0.36) {
  ctx.save();
  if (circle) { ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); } else rr(ctx, x, y, w, h, r);
  ctx.clip();
  if (img) {
    const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
    const sx = (img.width - sw) / 2, sy = Math.max(0, Math.min(img.height - sh, img.height * focusY - sh / 2.6));
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  } else {
    ctx.fillStyle = T.dark ? "#2A3646" : "#D9CFBF"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = T.dark ? "#4A5869" : "#B9AD99";
    ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.4, w * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 1.02, w * 0.42, h * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
let grainCache: Canvas | null = null;
function grain(ctx: SKRSContext2D, alpha: number) {
  if (!grainCache) {
    grainCache = createCanvas(W, H); const g = grainCache.getContext("2d"), id = g.createImageData(W, H), r = rng(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0);
  }
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = "overlay"; ctx.drawImage(grainCache, 0, 0); ctx.restore();
}
// rubber stamp: double border, text, worn edges. Drawn offscreen then rotated in.
function stamp(ctx: SKRSContext2D, T: Theme, big: string, small: string, cx: number, cy: number, color: string, rot: number, size = 52, seed = 3) {
  const bw = measure(ctx, big, 700, size, T.sans, size * 0.12) + size * 1.3, bh = size * (small ? 2.35 : 1.75);
  const pad = 20, cv = createCanvas(Math.ceil(bw + pad * 2), Math.ceil(bh + pad * 2)), c = cv.getContext("2d");
  c.strokeStyle = color; c.lineWidth = 5; rr(c, pad, pad, bw, bh, 10); c.stroke();
  c.lineWidth = 1.6; rr(c, pad + 9, pad + 9, bw - 18, bh - 18, 6); c.stroke();
  const by = small ? pad + bh * 0.56 : pad + bh * 0.5 + size * 0.36;
  text(c, big, pad + bw / 2, by, 700, size, T.sans, { color, align: "center", track: size * 0.12 });
  if (small) text(c, small, pad + bw / 2, pad + bh * 0.83, 600, size * 0.3, T.mono, { color, align: "center", track: 3 });
  const r = rng(seed); c.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) { c.globalAlpha = 0.25 + r() * 0.75; c.beginPath(); c.arc(r() * cv.width, r() * cv.height, 0.4 + r() * 1.8, 0, Math.PI * 2); c.fill(); }
  for (let i = 0; i < 14; i++) { c.globalAlpha = 0.18; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * cv.height; c.moveTo(0, y); c.lineTo(cv.width, y + (r() - 0.5) * 30); c.stroke(); }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.globalAlpha = 0.9;
  if (!T.dark) ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(cv, -cv.width / 2, -cv.height / 2); ctx.restore();
}
// boarding-pass body with a perforation at stubX (notches top and bottom, dashed line)
function ticket(ctx: SKRSContext2D, T: Theme, x: number, y: number, w: number, h: number, stubX: number) {
  const r = 26, nr = 22;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(stubX - nr, y); ctx.arc(stubX, y, nr, Math.PI, 0, true);
  ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(stubX + nr, y + h); ctx.arc(stubX, y + h, nr, 0, Math.PI, true); ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, "#1D2835"); g.addColorStop(1, "#17202B");
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.save(); ctx.strokeStyle = "rgba(242,236,225,0.07)"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  ctx.save(); ctx.strokeStyle = T.faint; ctx.lineWidth = 2; ctx.setLineDash([2, 12]); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(stubX, y + nr + 14); ctx.lineTo(stubX, y + h - nr - 14); ctx.stroke(); ctx.restore();
}
function barcode(ctx: SKRSContext2D, x: number, y: number, w: number, h: number, color: string, seed: number) {
  const r = rng(seed); let cx = x; ctx.fillStyle = color;
  while (cx < x + w) { const bw = 2 + Math.floor(r() * 4) * 2; if (r() > 0.35) ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h); cx += bw + 2 + Math.floor(r() * 3) * 2; }
}
function base(T: Theme, serious = false) {
  const cv = createCanvas(W, H), ctx = cv.getContext("2d");
  if (T.dark) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.35, 100, W * 0.5, H * 0.5, W * 0.75);
    g.addColorStop(0, serious ? "#151B22" : "#16212C"); g.addColorStop(1, serious ? "#0A0D11" : "#0A1016");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = serious ? "#E8E5DF" : T.bg; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 300, W * 0.5, H * 0.5, W * 0.8);
    g.addColorStop(0, "rgba(255,255,255,0.0)"); g.addColorStop(1, "rgba(90,70,40,0.10)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  return { cv, ctx };
}
function finish(ctx: SKRSContext2D, T: Theme) { grain(ctx, T.dark ? 0.035 : 0.06); }

// header used by every A card: mark + wordmark left, doc type + id right, double rule
function headerA(ctx: SKRSContext2D, T: Theme, kind: string, id: string) {
  drawMark(ctx, 146, 108, 24, T.ink, T.accent);
  text(ctx, "ANOMALY TRAVEL CO.", 196, 118, 700, 25, T.display, { color: T.ink, track: 4 });
  label(ctx, T, kind, 1800, 96, { align: "right" });
  text(ctx, id, 1800, 136, 700, 30, T.mono, { color: T.ink, align: "right" });
  hline(ctx, 120, 1800, 170, T.ink, 2); hline(ctx, 120, 1800, 176, T.ink, 1);
}
function footerA(ctx: SKRSContext2D, T: Theme, s: string) {
  hline(ctx, 120, 1800, 990, T.rule);
  text(ctx, s, 120, 1024, 400, 16, T.sans, { color: T.faint, track: 0.3 });
}
function brandRowB(ctx: SKRSContext2D, T: Theme, x: number, y: number) {
  drawMark(ctx, x + 18, y - 9, 17, T.ink, T.accent);
  text(ctx, "ANOMALY TRAVEL CO.", x + 54, y, 700, 22, T.sans, { color: T.ink, track: 3 });
}

// ================================================================ 1. logo
export function renderLogo(T: Theme) {
  if (isRetro(T)) return retroLogo(T);
  const { cv, ctx } = base(T);
  if (T.id === "A") {
    drawMark(ctx, W / 2, 390, 118, T.ink, T.accent);
    text(ctx, "ANOMALY TRAVEL CO.", W / 2, 680, 700, 84, T.display, { color: T.ink, align: "center", track: 14 });
    const tag = "LICENSED LAPSE OUTFITTERS", tw = measure(ctx, tag, 600, 20, T.sans, 9);
    text(ctx, tag, W / 2, 752, 600, 20, T.sans, { color: T.green, align: "center", track: 9 });
    hline(ctx, W / 2 - tw / 2 - 150, W / 2 - tw / 2 - 30, 745, T.green, 1.5);
    hline(ctx, W / 2 + tw / 2 + 30, W / 2 + tw / 2 + 150, 745, T.green, 1.5);
  } else {
    const word = "ANOMALY TRAVEL CO.", ww = measure(ctx, word, 700, 92, T.sans, -1.5), total = 190 + 56 + ww, x0 = W / 2 - total / 2;
    drawMark(ctx, x0 + 95, H / 2 - 4, 82, T.ink, T.accent);
    text(ctx, word, x0 + 246, H / 2 + 22, 700, 92, T.sans, { color: T.ink, track: -1.5 });
    text(ctx, "LICENSED LAPSE OUTFITTERS", x0 + 250, H / 2 + 82, 400, 22, T.mono, { color: T.soft, track: 6 });
  }
  finish(ctx, T); return cv;
}

// ================================================================ 2. booking
export function renderBooking(T: Theme, d: BookingData) {
  if (isRetro(T)) return retroBooking(T, d);
  const { cv, ctx } = base(T);
  const req = d.fields.find(f => f.highlight), rows = d.fields.filter(f => !f.highlight);
  if (T.id === "A") {
    headerA(ctx, T, "BOOKING CONFIRMATION", d.id);
    photo(ctx, T, d.photo, 120, 226, 450, 520, 4);
    ctx.strokeStyle = T.rule; ctx.lineWidth = 1; rr(ctx, 120.5, 226.5, 450, 520, 4); ctx.stroke();
    label(ctx, T, "CLIENT", 120, 806);
    text(ctx, d.client, 120, 872, 700, 66, T.display, { color: T.ink, maxW: 470 });
    const LX = 680, VX = 960;
    rows.forEach((f, i) => {
      const y = 272 + i * 96;
      label(ctx, T, f.label, LX, y - 4);
      text(ctx, f.value, VX, y, f.mono ? 700 : 600, f.mono ? 38 : 36, f.mono ? T.mono : T.sans, { color: T.ink, maxW: 840 });
      hline(ctx, LX, 1800, y + 40, T.rule);
    });
    if (req) {
      const y = 272 + rows.length * 96 - 30;
      ctx.fillStyle = T.accentTint; ctx.fillRect(LX - 24, y, 1800 - LX + 24, 176);
      ctx.fillStyle = T.accent; ctx.fillRect(LX - 24, y, 6, 176);
      text(ctx, req.label, LX, y + 50, 700, 16, T.sans, { color: T.accent, track: 3.2 });
      text(ctx, req.value, LX, y + 128, 700, 54, T.display, { color: T.ink, maxW: 1080 });
    }
    stamp(ctx, T, "CONFIRMED", `BOOKING ${d.id}`, 1590, 888, T.ok, -0.09, 46, 11);
    footerA(ctx, T, d.finePrint);
  } else {
    const X = 120, Y = 150, TW = 1680, TH = 790, SX = 1390;
    ticket(ctx, T, X, Y, TW, TH, SX);
    brandRowB(ctx, T, X + 60, Y + 72);
    label(ctx, T, "BOOKING CONFIRMATION", SX - 60, Y + 72, { align: "right" });
    hline(ctx, X + 60, SX - 60, Y + 110, T.rule);
    photo(ctx, T, d.photo, X + 60, Y + 145, 132, 132, 0, true, 0.34);
    label(ctx, T, "CLIENT", X + 222, Y + 186);
    text(ctx, d.client.toUpperCase(), X + 222, Y + 250, 700, 58, T.sans, { color: T.ink, track: -0.5, maxW: 1000 });
    const dest = rows.find(f => f.label === "DESTINATION"), rest = rows.filter(f => f !== dest);
    if (dest) {
      label(ctx, T, "DESTINATION", X + 60, Y + 340);
      text(ctx, dest.value.toUpperCase(), X + 56, Y + 438, 700, 104, T.sans, { color: T.ink, track: -2.5, maxW: SX - X - 120 });
    }
    const share = [0.45, 0.24, 0.31], gridW = SX - X - 120;
    let cx = X + 60;
    rest.forEach((f, i) => {
      const colW = gridW * (share[i] ?? 1 / rest.length);
      label(ctx, T, f.label, cx, Y + 498);
      const lines = f.mono ? [f.value] : wrap(ctx, f.value.toUpperCase(), colW - 30, 600, 30, T.sans);
      lines.forEach((l, j) => text(ctx, l, cx, Y + 544 + j * 38, f.mono ? 700 : 600, f.mono ? 34 : 30, f.mono ? T.mono : T.sans, { color: T.ink, maxW: colW - 30 }));
      cx += colW;
    });
    if (req) {
      const by = Y + 636;
      ctx.fillStyle = T.accentTint; rr(ctx, X + 44, by, SX - X - 88, 116, 16); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.lineWidth = 2.5; ctx.stroke();
      text(ctx, req.label, X + 76, by + 42, 700, 17, T.mono, { color: T.accent, track: 2.5 });
      text(ctx, req.value, X + 76, by + 92, 700, 40, T.sans, { color: T.ink, maxW: SX - X - 160 });
    }
    // stub
    const sx = SX + 50, sw = X + TW - 50 - sx;
    label(ctx, T, "BOOKING", sx, Y + 72);
    text(ctx, d.id, sx, Y + 140, 700, 56, T.mono, { color: T.ink, maxW: sw });
    barcode(ctx, sx, Y + 180, sw, 250, T.ink, 719);
    text(ctx, d.id.replace("-", "") + "  0000  1250000", sx + sw / 2, Y + 462, 400, 15, T.mono, { color: T.faint, align: "center", track: 2 });
    // confirmed badge
    const cy = Y + 560, bh = 100;
    ctx.fillStyle = "rgba(111,207,151,0.12)"; rr(ctx, sx, cy, sw, bh, 18); ctx.fill();
    ctx.strokeStyle = T.ok; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = T.ok; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(sx + 38, cy + 52); ctx.lineTo(sx + 54, cy + 68); ctx.lineTo(sx + 84, cy + 34); ctx.stroke();
    text(ctx, "CONFIRMED", sx + 106, cy + 64, 700, 36, T.sans, { color: T.ok, track: 3, maxW: sw - 120 });
    label(ctx, T, "STATUS", sx, cy - 20);
    text(ctx, d.finePrint, X, 1010, 400, 16, T.sans, { color: T.faint, track: 0.3 });
  }
  finish(ctx, T); return cv;
}

// ================================================================ 3. trip summary
export function renderSummary(T: Theme, d: SummaryData) {
  if (isRetro(T)) return retroSummary(T, d);
  const { cv, ctx } = base(T);
  const outcomesAt = (x: number, y0: number, step: number, w: number, big: number) => d.outcomes.forEach((o, i) => {
    const y = y0 + i * step, col = statusColor(T, o.kind);
    label(ctx, T, o.label, x, y);
    if (o.kind === "deceased") {
      const tw = measure(ctx, o.status, 700, big, T.sans, 1);
      ctx.fillStyle = "#0B0B0B"; ctx.fillRect(x - 8, y + 14, tw + 28, big + 14);
      text(ctx, o.status, x + 6, y + 12 + big, 700, big, T.sans, { color: "#FFFFFF", track: 1 });
    } else {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 12, y + 14 + big * 0.62, 10, 0, Math.PI * 2); ctx.fill();
      text(ctx, o.status, x + 36, y + 14 + big, 700, big, T.sans, { color: col, track: 0.5, maxW: w - 36 });
    }
    text(ctx, o.detail, x, y + 14 + big + 42, 400, 24, T.sans, { color: T.soft, maxW: w });
  });
  // promised vs actual table; returns y after the last row
  const table = (LX: number, BX: number, AX0: number, RX: number, y0: number, sz: number) => {
    const aw = Math.max(...d.fields.map(f => measure(ctx, f.actual ?? f.value, 700, sz, f.mono ? T.mono : T.sans)));
    const AX = Math.max(AX0, Math.min(RX - aw - 10, BX + 560));
    label(ctx, T, "BOOKED", BX, y0); label(ctx, T, "ACTUAL", AX, y0, { color: T.dark ? T.ink : T.ink });
    let y = y0 + 22;
    hline(ctx, LX, RX, y, T.dark ? T.rule : T.ink, T.dark ? 1 : 1.5);
    for (const f of d.fields) {
      const bl = wrap(ctx, f.value, AX - BX - 36, 400, sz, T.sans), al = wrap(ctx, f.actual ?? f.value, RX - AX, 700, sz, T.sans);
      const n = Math.max(bl.length, al.length), top = y + sz + 18;
      label(ctx, T, f.label, LX, top - 2, { maxW: BX - LX - 20 });
      bl.forEach((l, j) => {
        const w = text(ctx, l, BX, top + j * (sz + 10), 400, sz, f.mono ? T.mono : T.sans, { color: T.soft });
        if (f.struck) { ctx.fillStyle = T.soft; ctx.fillRect(BX - 2, top + j * (sz + 10) - sz * 0.34, w + 4, 2); }
      });
      al.forEach((l, j) => text(ctx, l, AX, top + j * (sz + 10), 700, sz, f.mono ? T.mono : T.sans, { color: T.ink }));
      y = top + (n - 1) * (sz + 10) + 22;
      hline(ctx, LX, RX, y, T.rule);
    }
    return y;
  };
  const extrasAt = (x: number, y: number, rx: number, sz: number) => {
    label(ctx, T, "EXTRA CHARGES", x, y);
    d.extras.forEach(([k, v], i) => {
      const yy = y + 40 + i * (sz + 12);
      text(ctx, k, x, yy, 400, sz, T.sans, { color: T.ink });
      text(ctx, v, rx, yy, 400, sz, T.mono, { color: T.ink, align: "right" });
    });
    return y + 40 + d.extras.length * (sz + 12);
  };
  if (T.id === "A") {
    headerA(ctx, T, "TRIP SUMMARY", d.id);
    outcomesAt(120, 250, 210, 500, 58);
    ctx.fillStyle = T.rule; ctx.fillRect(640, 226, 1, 730);
    const y = table(690, 930, 1380, 1800, 250, 25);
    const ey = extrasAt(690, y + 58, 1290, 22);
    text(ctx, d.contractNote, 690, ey + 18, 400, 20, T.sans, { color: T.soft });
    label(ctx, T, "CONTRACT", 1580, y + 58, { align: "center" });
    stamp(ctx, T, d.contract, "", 1580, y + 150, T.warn, -0.07, 54, 5);
    footerA(ctx, T, d.finePrint);
  } else {
    const X = 120, Y = 150, TW = 1680, TH = 800, SX = 600;
    ticket(ctx, T, X, Y, TW, TH, SX);
    label(ctx, T, "TRIP SUMMARY", X + 50, Y + 72);
    text(ctx, d.id, X + 50, Y + 128, 700, 44, T.mono, { color: T.ink });
    outcomesAt(X + 50, Y + 200, 186, SX - X - 90, 48);
    brandRowB(ctx, T, SX + 50, Y + 72);
    hline(ctx, SX + 50, X + TW - 50, Y + 110, T.rule);
    const y = table(SX + 50, SX + 300, SX + 720, X + TW - 50, Y + 160, 24);
    const ey = extrasAt(SX + 50, y + 50, SX + 690, 21);
    text(ctx, d.contractNote, SX + 50, ey + 14, 400, 19, T.sans, { color: T.soft });
    // contract badge
    const bx = SX + 760, bw = X + TW - 50 - bx, by = y + 34, bh = 160;
    ctx.fillStyle = "rgba(242,179,61,0.10)"; rr(ctx, bx, by, bw, bh, 18); ctx.fill();
    ctx.strokeStyle = T.warn; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, "CONTRACT", bx + bw / 2, by + 50, 400, 17, T.mono, { color: T.warn, align: "center", track: 3 });
    text(ctx, d.contract, bx + bw / 2, by + 122, 700, 62, T.sans, { color: T.warn, align: "center", track: 4 });
    text(ctx, d.finePrint, X, 1012, 400, 16, T.sans, { color: T.faint, track: 0.3 });
  }
  finish(ctx, T); return cv;
}

// ================================================================ 4. customer review
export function renderReview(T: Theme, d: ReviewData) {
  if (isRetro(T)) return retroReview(T, d);
  const { cv, ctx } = base(T);
  if (T.id === "A") {
    headerA(ctx, T, "CUSTOMER REVIEW", d.id);
    for (let i = 0; i < 5; i++) star(ctx, W / 2 + (i - 2) * 84, 290, 34, i < d.stars ? T.accent : null, i < d.stars ? null : T.faint);
    const lines = wrap(ctx, `“${d.quote}”`, 1340, 700, 66, T.display);
    lines.forEach((l, i) => text(ctx, l, W / 2, 430 + i * 84, 700, 66, T.display, { color: T.ink, align: "center" }));
    const ay = 430 + lines.length * 84 + 30;
    const nw = Math.max(measure(ctx, d.author, 700, 30, T.sans), measure(ctx, d.detail, 400, 21, T.sans)), gx = W / 2 - (100 + 26 + nw) / 2;
    photo(ctx, T, d.photo, gx, ay, 100, 100, 0, true, 0.34);
    text(ctx, d.author, gx + 126, ay + 44, 700, 30, T.sans, { color: T.ink });
    text(ctx, d.detail, gx + 126, ay + 80, 400, 21, T.sans, { color: T.soft });
    if (d.request) {
      const by = 868, s1 = d.request[0], s2 = d.request[1];
      const w1 = measure(ctx, s1, 700, 24, T.sans, 3), w2 = measure(ctx, s2, 400, 24, T.sans), bw = w1 + w2 + 150, bx = W / 2 - bw / 2;
      ctx.fillStyle = T.green; rr(ctx, bx, by, bw, 76, 38); ctx.fill();
      ctx.fillStyle = T.accent; ctx.beginPath(); ctx.arc(bx + 46, by + 38, 9, 0, Math.PI * 2); ctx.fill();
      text(ctx, s1, bx + 76, by + 47, 700, 24, T.sans, { color: "#F2ECE1", track: 3 });
      text(ctx, s2, bx + 76 + w1 + 30, by + 47, 400, 24, T.sans, { color: "rgba(242,236,225,0.82)" });
    }
    footerA(ctx, T, "Reviews are published as received. Anomaly Travel Co. does not edit client feedback.");
  } else {
    // push notification at the top, review card below
    if (d.request) {
      const nw = 1000, nx = W / 2 - nw / 2, ny = 70;
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
      ctx.fillStyle = "#243142"; rr(ctx, nx, ny, nw, 132, 30); ctx.fill(); ctx.restore();
      ctx.fillStyle = "#F2ECE1"; rr(ctx, nx + 26, ny + 30, 72, 72, 18); ctx.fill();
      drawMark(ctx, nx + 62, ny + 66, 20, "#18222E", T.accent);
      text(ctx, "ANOMALY TRAVEL CO.", nx + 122, ny + 56, 600, 19, T.sans, { color: T.soft, track: 2 });
      text(ctx, "now", nx + nw - 30, ny + 56, 400, 19, T.sans, { color: T.faint, align: "right" });
      text(ctx, d.request[0], nx + 122, ny + 96, 700, 27, T.sans, { color: T.ink, track: 0.5 });
      const w0 = measure(ctx, d.request[0], 700, 27, T.sans, 0.5);
      text(ctx, d.request[1], nx + 122 + w0 + 16, ny + 96, 400, 27, T.sans, { color: T.soft, maxW: nw - 160 - w0 });
    }
    const X = 260, Y = 270, CW = 1400, CH = 700;
    ctx.fillStyle = T.panel; rr(ctx, X, Y, CW, CH, 28); ctx.fill();
    ctx.strokeStyle = "rgba(242,236,225,0.07)"; ctx.lineWidth = 1.5; ctx.stroke();
    photo(ctx, T, d.photo, X + 70, Y + 70, 120, 120, 0, true, 0.34);
    text(ctx, d.author, X + 222, Y + 120, 700, 36, T.sans, { color: T.ink });
    text(ctx, d.detail, X + 222, Y + 162, 400, 22, T.sans, { color: T.soft });
    label(ctx, T, d.id, X + CW - 70, Y + 120, { align: "right" });
    for (let i = 0; i < 5; i++) star(ctx, X + 100 + i * 78, Y + 280, 31, i < d.stars ? T.accent : null, i < d.stars ? null : T.faint);
    const lines = wrap(ctx, `“${d.quote}”`, CW - 140, 700, 58, T.sans);
    lines.forEach((l, i) => text(ctx, l, X + 70, Y + 400 + i * 72, 700, 58, T.sans, { color: T.ink, track: -1 }));
    label(ctx, T, "REVIEWS ARE PUBLISHED AS RECEIVED", X + 70, Y + CH - 50);
  }
  finish(ctx, T); return cv;
}

// ================================================================ 5. review, serious episode: no orange, no stars lit
export function renderReviewNA(T: Theme) {
  if (isRetro(T)) return retroReviewNA(T);
  const { cv, ctx } = base(T, true);
  const ink = T.dark ? "rgba(232,230,226,0.88)" : "#1E242B", soft = T.dark ? "rgba(232,230,226,0.30)" : "rgba(30,36,43,0.36)";
  const msg = "CUSTOMER REVIEW — NOT APPLICABLE";
  if (T.id === "A") {
    // same letterhead as the review card, drained of colour; the review space is left empty
    drawMark(ctx, 146, 108, 24, soft, soft);
    text(ctx, "ANOMALY TRAVEL CO.", 196, 118, 700, 25, T.display, { color: soft, track: 4 });
    hline(ctx, 120, 1800, 170, soft, 2); hline(ctx, 120, 1800, 176, soft, 1);
    for (let i = 0; i < 5; i++) star(ctx, W / 2 + (i - 2) * 84, 400, 32, null, soft, 2.5);
    text(ctx, msg, W / 2, 560, 700, 58, T.display, { color: ink, align: "center", track: 7 });
    hline(ctx, W / 2 - 60, W / 2 + 60, 630, soft, 1.5);
    hline(ctx, 120, 1800, 990, soft);
  } else {
    // the review card with nothing in it: grey avatar slot, unlit stars, placeholder lines
    const X = 260, Y = 220, CW = 1400, CH = 640;
    ctx.fillStyle = "#161C23"; rr(ctx, X, Y, CW, CH, 28); ctx.fill();
    ctx.strokeStyle = "rgba(232,230,226,0.06)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "rgba(232,230,226,0.08)"; ctx.beginPath(); ctx.arc(X + 130, Y + 130, 60, 0, Math.PI * 2); ctx.fill();
    rr(ctx, X + 222, Y + 96, 300, 26, 13); ctx.fill(); rr(ctx, X + 222, Y + 144, 460, 18, 9); ctx.fill();
    for (let i = 0; i < 5; i++) star(ctx, X + 100 + i * 78, Y + 290, 30, null, soft, 2.5);
    text(ctx, msg, X + 70, Y + 440, 700, 52, T.sans, { color: ink, track: 3, maxW: CW - 140 });
    text(ctx, "NO REVIEW REQUESTED", X + 70, Y + CH - 60, 400, 17, T.mono, { color: soft, track: 2.5 });
  }
  finish(ctx, T); return cv;
}

// side-by-side sheet: one row per card, A left, B right
export function contactSheet(rows: [string, Canvas, Canvas][]) {
  const tw = 912, th = 513, g = 32, head = 96, rowH = 52 + th + 28;
  const cv = createCanvas(W, head + rows.length * rowH + 20), ctx = cv.getContext("2d");
  ctx.fillStyle = "#3A3D42"; ctx.fillRect(0, 0, cv.width, cv.height);
  text(ctx, "ANOMALY TRAVEL CO. — BRAND CARDS", g, 62, 700, 30, SANS, { color: "#F2F2F2", track: 3 });
  text(ctx, "A = CREAM PAPER OUTFITTER      B = DARK EXPEDITION PASS", W - g, 62, 400, 18, MONO, { color: "#C9CCD1", align: "right", track: 2 });
  rows.forEach(([name, a, b], i) => {
    const y = head + i * rowH;
    text(ctx, name, g, y + 34, 700, 22, MONO, { color: "#F2F2F2", track: 2 });
    text(ctx, "A", g + tw - 4, y + 34, 700, 22, MONO, { color: "#C9CCD1", align: "right" });
    text(ctx, "B", g * 2 + tw * 2 - 4, y + 34, 700, 22, MONO, { color: "#C9CCD1", align: "right" });
    ctx.drawImage(a, g, y + 52, tw, th); ctx.drawImage(b, g * 2 + tw, y + 52, tw, th);
  });
  return cv;
}

// ================================================================================================
// ROUND 2 · RETRO. R1 = mid-century screen-print travel poster on deep teal; R2 = 1950s magazine page / typed reservation form
// on aged paper, laid on a dark surround. Both keep mean frame luma well under 45% (glare rule; check with brand_luma.ts).
// ================================================================================================
export type Retro = Theme & { id: "R1" | "R2"; cond: string; slab: string; script: string; serif: string; type: string; mustard: string; night: string; paper: string };
export const THEME_R1: Retro = {
  id: "R1", dark: true,
  bg: "#183338", panel: "#21454B", ink: "#E2CFA5", soft: "rgba(226,207,165,0.80)", faint: "rgba(226,207,165,0.40)", rule: "rgba(226,207,165,0.20)",
  accent: "#D65A2B", accentTint: "rgba(214,90,43,0.12)", ok: "#A9C89A", warn: "#E0A238", lost: "#8FA1A5", green: "#E0A238",
  display: "Gill Sans MT Condensed", sans: "Tw Cen MT Condensed", mono: "Tw Cen MT Condensed",
  cond: "Gill Sans MT Condensed", slab: "Gill Sans MT Condensed", script: "Tw Cen MT Condensed", serif: "Tw Cen MT Condensed", type: "Tw Cen MT Condensed",
  mustard: "#E0A238", night: "#0F2226", paper: "#183338",
};
export const THEME_R2: Retro = {
  id: "R2", dark: false,
  bg: "#1B1713", panel: "#C3B18D", ink: "#2A211B", soft: "rgba(42,33,27,0.70)", faint: "rgba(42,33,27,0.42)", rule: "rgba(42,33,27,0.28)",
  accent: "#A8382A", accentTint: "rgba(168,56,42,0.07)", ok: "#2D6763", warn: "#8E600C", lost: "#6F6A62", green: "#2D6763",
  display: "Rockwell Extra Bold", sans: "Rockwell", mono: "Courier New",
  cond: "Rockwell", slab: "Rockwell Extra Bold", script: "Brush Script MT", serif: "Century", type: "Courier New",
  mustard: "#8E600C", night: "#1B1713", paper: "#B4A17D",
};
function isRetro(T: Theme): T is Retro { return T.id === "R1" || T.id === "R2"; }
const SOBER_R1 = { bg: "#202629", far: "#2A3236", night: "#15191B", ink: "#BDBAB2", soft: "rgba(189,186,178,0.45)" };
const SOBER_R2 = { paper: "#A39F96", ink: "#26272A", soft: "rgba(38,39,42,0.45)" };

// --- the heritage mark: an arrow (with fletching) passes through the whole ring, entering and leaving through two gaps
export function drawMarkThrough(ctx: SKRSContext2D, cx: number, cy: number, r: number, ring: string, arrow: string) {
  const lw = r * 0.17, a = -Math.PI / 4, gap = 0.34, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
  ctx.save(); ctx.lineCap = "butt"; ctx.strokeStyle = ring; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(cx, cy, r, a + gap, a + Math.PI - gap); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r, a + Math.PI + gap, a + 2 * Math.PI - gap); ctx.stroke();
  const P = (t: number, s = 0): [number, number] => [cx + ux * t + px * s, cy + uy * t + py * s];
  const aw = r * 0.13, t0 = -r * 1.62, t1 = r * 1.6, head = r * 0.46;
  ctx.strokeStyle = arrow; ctx.lineWidth = aw;
  ctx.beginPath(); ctx.moveTo(...P(t0)); ctx.lineTo(...P(t1 - head * 0.6)); ctx.stroke();
  ctx.fillStyle = arrow; ctx.beginPath(); ctx.moveTo(...P(t1)); ctx.lineTo(...P(t1 - head, head * 0.34)); ctx.lineTo(...P(t1 - head * 0.78)); ctx.lineTo(...P(t1 - head, -head * 0.34)); ctx.closePath(); ctx.fill();
  ctx.lineWidth = aw * 0.62; ctx.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const t = t0 + r * 0.06 + k * r * 0.16;
    for (const sgn of [1, -1]) { ctx.beginPath(); ctx.moveTo(...P(t + r * 0.16)); ctx.lineTo(...P(t, sgn * r * 0.2)); ctx.stroke(); }
  }
  ctx.restore();
}
// text set along a circle: top arcs read clockwise, bottom arcs read left-to-right underneath
function arcText(ctx: SKRSContext2D, s: string, cx: number, cy: number, R: number, bottom: boolean, weight: number, size: number, fam: string, color: string, track = 0) {
  setFont(ctx, weight, size, fam); ctx.fillStyle = color;
  const chars = [...s], ws = chars.map(ch => ctx.measureText(ch).width + track), total = ws.reduce((a, b) => a + b, 0) - track;
  let acc = 0;
  chars.forEach((ch, i) => {
    const mid = (acc + ws[i] / 2 - total / 2) / R; acc += ws[i];
    const th = bottom ? Math.PI / 2 - mid : -Math.PI / 2 + mid;
    ctx.save(); ctx.translate(cx + R * Math.cos(th), cy + R * Math.sin(th)); ctx.rotate(bottom ? th - Math.PI / 2 : th + Math.PI / 2);
    ctx.fillText(ch, -(ws[i] - track) / 2, bottom ? size * 0.72 : 0); ctx.restore();
  });
}
// Century and Courier set U+00B7 with odd spacing: draw the separating dot by hand
function dtext(ctx: SKRSContext2D, s: string, x: number, y: number, weight: number, size: number, fam: string, o: TOpt = {}) {
  if (!s.includes(" · ")) return text(ctx, s, x, y, weight, size, fam, o);
  const parts = s.split(" · ");
  let gap = 0, ws: number[] = [], total = 0;
  for (;;) {
    gap = size * 0.9; ws = parts.map(p => measure(ctx, p, weight, size, fam, o.track ?? 0)); total = ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
    if (!o.maxW || total <= o.maxW || size <= 10) break; size -= 1;
  }
  let cx = o.align === "center" ? x - total / 2 : o.align === "right" ? x - total : x;
  parts.forEach((p, i) => {
    text(ctx, p, cx, y, weight, size, fam, { ...o, align: "left", maxW: undefined }); cx += ws[i];
    if (i < parts.length - 1) { ctx.fillStyle = o.color ?? "#000"; ctx.beginPath(); ctx.arc(cx + gap / 2, y - size * 0.3, Math.max(1.6, size * 0.075), 0, Math.PI * 2); ctx.fill(); cx += gap; }
  });
  return total;
}
function hexRgb(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function cover(img: Image, w: number, h: number, focusY: number, zoom = 1) {
  const c = createCanvas(w, h), g = c.getContext("2d");
  const s = Math.max(w / img.width, h / img.height) * zoom, sw = w / s, sh = h / s;
  const sx = (img.width - sw) / 2, sy = Math.max(0, Math.min(img.height - sh, img.height * focusY - sh / 2.6));
  g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); return c;
}
function clipShape(ctx: SKRSContext2D, shape: "rect" | "circle" | "arch", x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  if (shape === "circle") ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2);
  else if (shape === "arch") { ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); }
  else ctx.rect(x, y, w, h);
}
// screen-print portrait: luminance quantised to four flat inks (dark -> light)
function posterPhoto(ctx: SKRSContext2D, img: Image | null | undefined, x: number, y: number, w: number, h: number, inks: string[], shape: "rect" | "circle" | "arch", focusY = 0.36, zoom = 1) {
  const src = img ? cover(img, w, h, focusY, zoom) : createCanvas(w, h), c = createCanvas(w, h), g = c.getContext("2d");
  g.filter = `blur(${Math.max(1, w / 260)}px)`; g.drawImage(src, 0, 0); g.filter = "none";
  const id = g.getImageData(0, 0, w, h), d = id.data, pal = inks.map(hexRgb), r = rng(5), cut = [0.24, 0.40, 0.57];
  for (let i = 0; i < d.length; i += 4) {
    const L = img ? (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255 + (r() - 0.5) * 0.03 : 0.35;
    const k = L < cut[0] ? 0 : L < cut[1] ? 1 : L < cut[2] ? 2 : 3;
    d[i] = pal[k][0]; d[i + 1] = pal[k][1]; d[i + 2] = pal[k][2]; d[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  ctx.save(); clipShape(ctx, shape, x, y, w, h); ctx.clip(); ctx.drawImage(c, x, y); ctx.restore();
}
// newspaper halftone: ink dots on a 45-degree grid, dot area = darkness
function halftonePhoto(ctx: SKRSContext2D, img: Image | null | undefined, x: number, y: number, w: number, h: number, ink: string, shape: "rect" | "circle", cell = 7, focusY = 0.36, zoom = 1) {
  const c = img ? cover(img, w, h, focusY, zoom) : createCanvas(w, h), d = c.getContext("2d").getImageData(0, 0, w, h).data;
  const lum = (px: number, py: number) => { const i = (Math.min(h - 1, Math.max(0, py | 0)) * w + Math.min(w - 1, Math.max(0, px | 0))) * 4; return img ? (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255 : 0.6; };
  ctx.save(); clipShape(ctx, shape, x, y, w, h); ctx.clip(); ctx.fillStyle = ink;
  const ca = Math.SQRT1_2, n = Math.ceil((w + h) / cell) + 2;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const px = w / 2 + (i * ca - j * ca) * cell, py = h / 2 + (i * ca + j * ca) * cell;
    if (px < -cell || py < -cell || px > w + cell || py > h + cell) continue;
    const L = Math.pow(Math.min(1, Math.max(0, (lum(px, py) - 0.06) / 0.56)), 0.7), rad = cell * 0.62 * Math.sqrt(1 - L);
    if (rad > 0.35) { ctx.beginPath(); ctx.arc(x + px, y + py, rad, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
// round rubber stamp (R1): rings, arched small text, a solid band with the big word knocked out
function roundStamp(ctx: SKRSContext2D, T: Retro, big: string, top: string, bottom: string, cx: number, cy: number, R: number, color: string, rot: number, seed = 9) {
  const S = Math.ceil(R * 2.3 + 40), c = createCanvas(S, S), g = c.getContext("2d"), m = S / 2;
  g.strokeStyle = color; g.lineWidth = R * 0.06; g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.stroke();
  g.lineWidth = R * 0.025; g.beginPath(); g.arc(m, m, R * 0.72, 0, Math.PI * 2); g.stroke();
  arcText(g, top, m, m, R * 0.8, false, 700, R * 0.13, T.sans, color, R * 0.03);
  arcText(g, bottom, m, m, R * 0.8, true, 700, R * 0.13, T.sans, color, R * 0.03);
  const bh = R * 0.46, bw = R * 2.2; g.fillStyle = color; g.fillRect(m - bw / 2, m - bh / 2, bw, bh);
  g.globalCompositeOperation = "destination-out";
  text(g, big, m, m + bh * 0.34, 400, bh * 0.95, T.cond, { color: "#000", align: "center", track: R * 0.03, maxW: bw - 20 });
  const r = rng(seed);
  for (let i = 0; i < 700; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.beginPath(); g.arc(r() * S, r() * S, 0.4 + r() * 1.7, 0, Math.PI * 2); g.fill(); }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.globalAlpha = 0.92; ctx.drawImage(c, -m, -m); ctx.restore();
}
// R1 type with a slight screen-print misregistration (an offset second ink behind)
function printText(ctx: SKRSContext2D, s: string, x: number, y: number, size: number, fam: string, color: string, under: string | null, o: TOpt = {}, weight = 400) {
  const sh = Math.max(2, size * 0.03);
  if (under) text(ctx, s, x + sh, y + sh, weight, size, fam, { ...o, color: under });
  return text(ctx, s, x, y, weight, size, fam, { ...o, color });
}
function rlabel(ctx: SKRSContext2D, T: Retro, s: string, x: number, y: number, o: TOpt = {}) {
  return T.id === "R1" ? text(ctx, s, x, y, 700, 27, T.sans, { track: 3.5, color: T.mustard, ...o })
                       : text(ctx, s, x, y, 700, 15, T.sans, { track: 3, color: T.soft, ...o });
}
// R1 ground: Southern swamp along the bottom edge. Bald cypress (buttressed trunks, flat layered crowns, Spanish moss),
// a far tree line, cypress knees and reeds at the waterline. Tall trees stay near the frame edges so the middle stays calm.
function cypress(ctx: SKRSContext2D, x: number, base: number, h: number, col: string, r: () => number) {
  const tw = Math.max(3, h * 0.035), flare = h * 0.17, lean = (r() - 0.5) * h * 0.06;
  ctx.fillStyle = col; ctx.strokeStyle = col;
  ctx.beginPath(); ctx.moveTo(x - flare, base + 2);
  ctx.quadraticCurveTo(x - tw * 1.2, base - h * 0.04, x - tw * 1.5, base - h * 0.24);
  ctx.lineTo(x - tw * 0.8 + lean, base - h * 0.97); ctx.lineTo(x + tw * 0.8 + lean, base - h * 0.97);
  ctx.lineTo(x + tw * 1.5, base - h * 0.24);
  ctx.quadraticCurveTo(x + tw * 1.2, base - h * 0.04, x + flare, base + 2); ctx.closePath(); ctx.fill();
  // branches end in flat tufts; the crown is wider than tall and flat on top
  const ends: [number, number][] = [[x + lean, base - h * 0.98]];
  const nb = 4 + Math.floor(r() * 3);
  for (let i = 0; i < nb; i++) {
    const t = 0.5 + r() * 0.42, side = i % 2 ? 1 : -1, len = h * (0.16 + r() * 0.2);
    const sx = x + lean * t, sy = base - h * t, ex = sx + side * len, ey = sy - len * (0.25 + r() * 0.35);
    ctx.lineWidth = Math.max(1.5, tw * 0.55); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + side * len * 0.5, sy - len * 0.05, ex, ey); ctx.stroke();
    ends.push([ex, ey]);
  }
  for (const [ex, ey] of ends) {
    const n = 5 + Math.floor(r() * 4), cw = h * 0.13;
    for (let k = 0; k < n; k++) {
      const fx = ex + (r() - 0.5) * cw * 1.6, fy = ey + (r() - 0.3) * cw * 0.5;
      ctx.beginPath(); ctx.ellipse(fx, fy, cw * (0.35 + r() * 0.4), cw * (0.12 + r() * 0.1), (r() - 0.5) * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    // Spanish moss: tapered drapes hanging straight down, swaying slightly
    const m = 4 + Math.floor(r() * 4);
    for (let k = 0; k < m; k++) {
      const mx = ex + (r() - 0.5) * cw * 1.5, my = ey + cw * 0.08, len = h * (0.12 + r() * 0.2), sway = (r() - 0.5) * len * 0.25, wd = 1.6 + r() * 2.6;
      ctx.beginPath(); ctx.moveTo(mx - wd, my);
      ctx.quadraticCurveTo(mx - wd * 0.6 + sway * 0.5, my + len * 0.5, mx + sway, my + len);
      ctx.quadraticCurveTo(mx + wd * 0.6 + sway * 0.5, my + len * 0.5, mx + wd, my); ctx.closePath(); ctx.fill();
    }
  }
}
function swamp(ctx: SKRSContext2D, far: string, near: string, y0: number, sun: string | null = null, seed = 4, tall = false) {
  const r = rng(seed), wl = y0 + 52;
  if (sun) { ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(W * 0.5, wl, 150, Math.PI, 0); ctx.fill(); }
  // far tree line: flat-topped cypress heads on the horizon
  ctx.fillStyle = far; ctx.beginPath(); ctx.moveTo(0, wl);
  for (let x = 0; x <= W; x += 8) {
    const bump = Math.max(0, Math.sin(x / 37) * 0.6 + Math.sin(x / 13 + 2) * 0.4);
    ctx.lineTo(x, wl - 16 - 14 * Math.abs(Math.sin(x / 90)) - 10 * bump);
  }
  ctx.lineTo(W, wl); ctx.closePath(); ctx.fill();
  for (let x = 30; x < W; x += 60 + r() * 80) cypress(ctx, x, wl, 40 + r() * 24, far, r);
  // water
  ctx.fillStyle = near; ctx.fillRect(0, wl, W, H - wl);
  ctx.fillStyle = far;
  for (let i = 0; i < 26; i++) { const yy = wl + 6 + r() * (H - wl - 10), xx = r() * W; ctx.fillRect(xx, yy, 30 + r() * 120, 2); }
  // near trees: tall at the edges, lower toward the middle
  const xs = [-30, 70, 190, 330, 520, 760, 1010, 1240, 1440, 1590, 1720, 1850, 1960];
  for (const bx of xs) {
    const x = bx + (r() - 0.5) * 40, edge = Math.min(x, W - x) / (W / 2);
    const h = tall ? (edge < 0.2 ? 230 : edge < 0.42 ? 150 : 95) + r() * (edge < 0.42 ? 40 : 25) : (edge < 0.2 ? 160 : edge < 0.42 ? 130 : 95) + r() * 25;
    cypress(ctx, x, wl + 4, h, near, r);
    for (let k = 0; k < 2 + Math.floor(r() * 3); k++) {   // cypress knees
      const kx = x + (r() < 0.5 ? -1 : 1) * (h * 0.22 + r() * 40), kh = 7 + r() * 10, kw = 4 + r() * 3;
      ctx.beginPath(); ctx.moveTo(kx - kw, wl + 4); ctx.quadraticCurveTo(kx - kw * 0.3, wl + 4 - kh, kx, wl + 2 - kh); ctx.quadraticCurveTo(kx + kw * 0.3, wl + 4 - kh, kx + kw, wl + 4); ctx.closePath(); ctx.fill();
    }
  }
  // reeds and cattails along the near bank
  ctx.strokeStyle = near; ctx.fillStyle = near; ctx.lineCap = "round";
  for (let c = 0; c < 16; c++) {
    const cx = r() * W, n = 8 + Math.floor(r() * 10);
    for (let k = 0; k < n; k++) {
      const bx = cx + (r() - 0.5) * 50, top = wl - 18 - r() * 46, bend = (r() - 0.5) * 26;
      ctx.lineWidth = 1.5 + r() * 1.5; ctx.beginPath(); ctx.moveTo(bx, H); ctx.quadraticCurveTo(bx + bend * 0.3, (top + H) / 2, bx + bend, top); ctx.stroke();
      if (r() < 0.18) { ctx.beginPath(); ctx.ellipse(bx + bend * 0.95, top + 8, 3, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }
}
function retroBase(T: Retro, sober = false) {
  const cv = createCanvas(W, H), ctx = cv.getContext("2d");
  if (T.id === "R1") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sober ? SOBER_R1.bg : "#1C3B40"); g.addColorStop(1, sober ? "#1A1F22" : T.bg);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, W * 0.75);
    g.addColorStop(0, sober ? "#1D1D1E" : "#241E18"); g.addColorStop(1, sober ? "#0E0E0F" : "#110E0B");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  return { cv, ctx };
}
// R2 page: aged paper, stains, burnt edges, a hair of rotation, shadow on the dark surround. Content is drawn in page space.
const PX = 180, PY = 86, PW = 1560, PH = 908, PROT = -0.006;
function pageBegin(ctx: SKRSContext2D, T: Retro, sober = false) {
  ctx.save(); ctx.translate(PX + PW / 2, PY + PH / 2); ctx.rotate(PROT); ctx.translate(-PW / 2, -PH / 2);
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.fillStyle = sober ? SOBER_R2.paper : T.paper; ctx.fillRect(0, 0, PW, PH); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, PW, PH); ctx.clip();
  const r = rng(sober ? 31 : 17);
  for (let i = 0; i < 9; i++) {
    const x = r() * PW, y = r() * PH, rad = 60 + r() * 220, g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, sober ? "rgba(60,60,60,0.07)" : "rgba(110,70,20,0.10)"); g.addColorStop(1, "rgba(110,70,20,0)");
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const e = ctx.createRadialGradient(PW / 2, PH / 2, PH * 0.35, PW / 2, PH / 2, PW * 0.62);
  e.addColorStop(0, "rgba(70,45,15,0)"); e.addColorStop(1, sober ? "rgba(30,30,30,0.35)" : "rgba(70,40,10,0.42)");
  ctx.fillStyle = e; ctx.fillRect(0, 0, PW, PH);
  ctx.strokeStyle = sober ? "rgba(40,40,40,0.08)" : "rgba(90,60,25,0.08)"; ctx.lineWidth = 1;
  for (let i = 0; i < 160; i++) { const x = r() * PW, y = r() * PH, l = 6 + r() * 26, a = r() * Math.PI; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
  ctx.restore();
}
function pageEnd(ctx: SKRSContext2D) { ctx.restore(); }
function retroFinish(ctx: SKRSContext2D, T: Retro) { grain(ctx, T.id === "R1" ? 0.09 : 0.11); }

function headerR1(ctx: SKRSContext2D, T: Retro, kind: string, id: string, sober = false) {
  const ink = sober ? SOBER_R1.ink : T.ink, acc = sober ? SOBER_R1.soft : T.accent, mus = sober ? SOBER_R1.soft : T.mustard;
  drawMarkThrough(ctx, 150, 108, 24, ink, acc);
  text(ctx, "ANOMALY TRAVEL CO.", 200, 108, 700, 38, T.sans, { color: ink, track: 6 });
  text(ctx, "EST. 1957  ·  LICENSED LAPSE OUTFITTERS", 202, 142, 700, 22, T.sans, { color: mus, track: 4 });
  if (kind) rlabel(ctx, T, kind, 1800, 92, { align: "right", color: mus });
  if (id) text(ctx, id, 1800, 146, 700, 56, T.sans, { color: ink, align: "right", track: 2 });
  hline(ctx, 120, 1800, 170, mus, 3);
}
function headerR2(ctx: SKRSContext2D, T: Retro, kind: string, id: string, sober = false) {
  const ink = sober ? SOBER_R2.ink : T.ink, red = sober ? SOBER_R2.soft : T.accent;
  drawMarkThrough(ctx, 92, 78, 30, ink, red);
  text(ctx, "ANOMALY TRAVEL CO.", 148, 86, 800, 34, T.slab, { color: ink, track: 1 });
  text(ctx, "Licensed Lapse Outfitters · Est. 1957", 150, 122, 400, 30, T.script, { color: red });
  if (kind) text(ctx, kind, PW - 60, 70, 700, 15, T.sans, { color: sober ? SOBER_R2.soft : T.soft, align: "right", track: 3 });
  if (id) text(ctx, id, PW - 60, 112, 700, 38, T.type, { color: red, align: "right" });
  hline(ctx, 60, PW - 60, 146, ink, 3); hline(ctx, 60, PW - 60, 153, ink, 1);
}

// ---------------------------------------------------------------- retro logo
function retroLogo(T: Retro) {
  const { cv, ctx } = retroBase(T);
  if (T.id === "R1") {
    swamp(ctx, T.panel, T.night, 890, T.mustard, 4, true);
    drawMarkThrough(ctx, W / 2, 330, 120, T.ink, T.accent);
    printText(ctx, "ANOMALY TRAVEL CO.", W / 2, 640, 170, T.cond, T.ink, T.accent, { align: "center", track: 6 });
    const tag = "EST. 1957", tw = measure(ctx, tag, 700, 28, T.sans, 8);
    text(ctx, tag, W / 2, 714, 700, 28, T.sans, { color: T.mustard, align: "center", track: 8 });
    hline(ctx, W / 2 - tw / 2 - 160, W / 2 - tw / 2 - 30, 704, T.mustard, 2); hline(ctx, W / 2 + tw / 2 + 30, W / 2 + tw / 2 + 160, 704, T.mustard, 2);
    text(ctx, "LICENSED LAPSE OUTFITTERS", W / 2, 766, 700, 26, T.sans, { color: T.soft, align: "center", track: 9 });
  } else {
    pageBegin(ctx, T);
    const cx = PW / 2, cy = 370, R = 230;
    ctx.strokeStyle = T.ink; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, R * 0.74, 0, Math.PI * 2); ctx.stroke();
    arcText(ctx, "ANOMALY TRAVEL CO.", cx, cy, R * 0.86, false, 800, 29, T.slab, T.ink, 3);
    arcText(ctx, "EST.  1957", cx, cy, R * 0.86, true, 800, 32, T.slab, T.ink, 8);
    star(ctx, cx - R * 0.87, cy, 11, T.accent, null); star(ctx, cx + R * 0.87, cy, 11, T.accent, null);
    drawMarkThrough(ctx, cx, cy, R * 0.4, T.ink, T.accent);
    text(ctx, "Licensed Lapse Outfitters", cx, 720, 400, 76, T.script, { color: T.accent, align: "center" });
    text(ctx, "GUIDED EXPEDITIONS  ·  HUNTS  ·  SIGHTSEEING  ·  RECOVERY", cx, 790, 700, 18, T.sans, { color: T.soft, align: "center", track: 4 });
    pageEnd(ctx);
  }
  retroFinish(ctx, T); return cv;
}

// ---------------------------------------------------------------- retro booking
function retroBooking(T: Retro, d: BookingData) {
  const { cv, ctx } = retroBase(T);
  const req = d.fields.find(f => f.highlight), rows = d.fields.filter(f => !f.highlight);
  const dest = rows.find(f => f.label === "DESTINATION"), rest = rows.filter(f => f !== dest);
  const words = (dest?.value ?? "").toUpperCase().split(" "), l2 = words.pop() ?? "", l1 = words.join(" ");
  if (T.id === "R1") {
    swamp(ctx, T.panel, T.night, 975);
    headerR1(ctx, T, "BOOKING CONFIRMATION", d.id);
    rlabel(ctx, T, "DESTINATION", 120, 250);
    printText(ctx, l1, 116, 452, 232, T.cond, T.ink, T.accent, { maxW: 1160 });
    text(ctx, l2, 122, 552, 400, 92, T.cond, { color: T.mustard, track: 30 });
    const share = [0.40, 0.22, 0.38]; let cx = 120;
    rest.forEach((f, i) => {
      const cw = 1150 * (share[i] ?? 0.33);
      rlabel(ctx, T, f.label, cx, 628);
      const lines = f.mono ? [f.value] : wrap(ctx, f.value.toUpperCase(), cw - 30, 700, 42, T.sans);
      lines.forEach((l, j) => text(ctx, l, cx, 680 + j * 46, 700, f.mono ? 48 : 42, T.sans, { color: T.ink, maxW: cw - 24 }));
      cx += cw;
    });
    if (req) {   // mustard ribbon with notched ends
      const y = 786, h = 116, x0 = 96, x1 = 1280;
      ctx.fillStyle = T.mustard; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1 - 26, y + h / 2); ctx.lineTo(x1, y + h);
      ctx.lineTo(x0, y + h); ctx.lineTo(x0 + 26, y + h / 2); ctx.closePath(); ctx.fill();
      text(ctx, req.label, 150, y + 38, 700, 24, T.sans, { color: T.night, track: 3.5 });
      text(ctx, req.value, 150, y + 94, 400, 56, T.cond, { color: T.night, maxW: x1 - 200, track: 1 });
    }
    const ax = 1360, ay = 222, aw = 440, ah = 560;
    posterPhoto(ctx, d.photo, ax, ay, aw, ah, [T.night, "#2E5E63", T.accent, T.ink], "arch", 0.36, 1.15);
    ctx.strokeStyle = T.ink; ctx.lineWidth = 4; clipShape(ctx, "arch", ax, ay, aw, ah); ctx.stroke();
    rlabel(ctx, T, "CLIENT", ax, 846);
    text(ctx, d.client.toUpperCase(), ax, 920, 400, 72, T.cond, { color: T.ink, track: 2, maxW: aw });
    roundStamp(ctx, T, "CONFIRMED", `BOOKING ${d.id}`, "ANOMALY TRAVEL CO.", 1222, 548, 96, T.accent, -0.2);
    text(ctx, d.finePrint, 120, 1062, 400, 18, T.sans, { color: T.soft, track: 0.8 });
  } else {
    pageBegin(ctx, T);
    headerR2(ctx, T, "RESERVATION No.", d.id);
    halftonePhoto(ctx, d.photo, 60, 186, 380, 470, T.ink, "rect", 6, 0.36, 1.25);
    ctx.strokeStyle = T.ink; ctx.lineWidth = 2; ctx.strokeRect(60, 186, 380, 470);
    rlabel(ctx, T, "CLIENT", 60, 700);
    text(ctx, d.client.toUpperCase(), 60, 748, 700, 40, T.type, { color: T.ink, maxW: 400 });
    text(ctx, "Your reservation is confirmed for", 500, 222, 400, 48, T.script, { color: T.accent });
    text(ctx, l1, 496, 340, 800, 116, T.slab, { color: T.ink, maxW: PW - 560 });
    text(ctx, l2, 496, 452, 800, 116, T.slab, { color: T.ink, maxW: PW - 560 });
    rest.forEach((f, i) => {
      const y = 534 + i * 60;
      rlabel(ctx, T, f.label, 500, y);
      text(ctx, f.value.toUpperCase(), 690, y + 2, 700, 30, T.type, { color: T.ink, maxW: PW - 60 - 690 });
      ctx.save(); ctx.strokeStyle = T.rule; ctx.setLineDash([2, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(690, y + 14); ctx.lineTo(PW - 60, y + 14); ctx.stroke(); ctx.restore();
    });
    if (req) {
      const y = 712, x = 486;
      ctx.strokeStyle = T.accent; ctx.lineWidth = 3; ctx.strokeRect(x, y, PW - 60 - x, 120);
      ctx.lineWidth = 1; ctx.strokeRect(x + 7, y + 7, PW - 60 - x - 14, 106);
      text(ctx, "Special request", x + 30, y + 48, 400, 38, T.script, { color: T.accent });
      text(ctx, req.value, x + 30, y + 96, 700, 31, T.type, { color: T.ink, maxW: PW - 60 - x - 60 });
    }
    stamp(ctx, T, "CONFIRMED", `RESERVATION ${d.id}`, 250, 826, T.accent, -0.08, 40, 11);
    text(ctx, d.finePrint, 486, 874, 400, 15, T.serif, { color: T.soft });
    pageEnd(ctx);
  }
  retroFinish(ctx, T); return cv;
}

// ---------------------------------------------------------------- retro trip summary (trimmed: no destination row, no fine print)
function retroSummary(T: Retro, d: SummaryData) {
  const { cv, ctx } = retroBase(T);
  const fields = d.fields.filter(f => f.label !== "DESTINATION");
  const R1 = T.id === "R1";
  const bookedF = R1 ? T.sans : T.serif, actualF = R1 ? T.sans : T.type, bW = 400, aW = 700;
  const table = (LX: number, BX: number, RX: number, y0: number, sz: number, strikeColor: string) => {
    const aw = Math.max(...fields.map(f => measure(ctx, f.actual ?? f.value, aW, sz, actualF)));
    const AX = Math.max(BX + 300, RX - aw - 6);
    rlabel(ctx, T, "BOOKED", BX, y0); rlabel(ctx, T, "ACTUAL", AX, y0);
    let y = y0 + 20; hline(ctx, LX, RX, y, R1 ? T.mustard : T.ink, 2);
    fields.forEach((f, idx) => {
      const bl = wrap(ctx, f.value, AX - BX - 30, bW, sz - 2, bookedF), al = wrap(ctx, f.actual ?? f.value, RX - AX + 4, aW, sz, actualF);
      const n = Math.max(bl.length, al.length), top = y + sz + 18;
      rlabel(ctx, T, f.label, LX, top - 3, { maxW: BX - LX - 16 });
      bl.forEach((l, j) => {
        const yy = top + j * (sz + 8), w = dtext(ctx, l, BX, yy, bW, sz - 2, bookedF, { color: T.soft });
        if (f.struck) {   // a hand-drawn pen line through the booked value
          const r = rng(idx + 3); ctx.save(); ctx.strokeStyle = strikeColor; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.beginPath();
          ctx.moveTo(BX - 6, yy - sz * 0.24 + (r() - 0.5) * 4);
          for (let k = 1; k <= 6; k++) ctx.lineTo(BX - 6 + (w + 12) * k / 6, yy - sz * 0.24 + (r() - 0.5) * 5 - k * 0.6);
          ctx.stroke(); ctx.restore();
        }
      });
      al.forEach((l, j) => dtext(ctx, l, AX, top + j * (sz + 8), aW, sz, actualF, { color: T.ink }));
      y = top + (n - 1) * (sz + 8) + 20;
      hline(ctx, LX, RX, y, T.rule);
    });
    return y;
  };
  const extras = (x: number, y: number, rx: number, sz: number, fam: string) => {
    rlabel(ctx, T, "EXTRA CHARGES", x, y);
    d.extras.forEach(([k, v], i) => {
      const yy = y + sz + 12 + i * (sz + 12);
      text(ctx, k, x, yy, 700, sz, fam, { color: T.ink });
      text(ctx, v, rx, yy, 700, sz, fam, { color: T.ink, align: "right" });
    });
    return y + sz + 12 + d.extras.length * (sz + 12);
  };
  const outcomes = (x: number, y0: number, step: number, w: number, big: number, fam: string, weight: number, detF: string) => d.outcomes.forEach((o, i) => {
    const y = y0 + i * step, col = statusColor(T, o.kind);
    rlabel(ctx, T, o.label, x, y);
    text(ctx, o.status, x - 2, y + 12 + big * 0.86, weight, big, fam, { color: col, maxW: w, track: R1 ? 2 : 0 });
    dtext(ctx, o.detail, x, y + 12 + big * 0.86 + 46, R1 ? 700 : 400, R1 ? 34 : 24, detF, { color: T.soft });
  });
  if (R1) {
    swamp(ctx, T.panel, T.night, 985);
    headerR1(ctx, T, "TRIP SUMMARY", d.id);
    outcomes(120, 232, 226, 540, 112, T.cond, 400, T.sans);
    ctx.fillStyle = T.mustard; ctx.globalAlpha = 0.5; ctx.fillRect(690, 222, 2, 680); ctx.globalAlpha = 1;
    const BX = 740, AX = 1300, RX = 1800;
    rlabel(ctx, T, "BOOKED", BX, 246); rlabel(ctx, T, "ACTUAL", AX, 246);
    let y = 262; hline(ctx, BX, RX, y, T.mustard, 2);
    fields.forEach((f, idx) => {
      rlabel(ctx, T, f.label, BX, y + 36, { color: T.soft });
      const vy = y + 82, w = dtext(ctx, f.value, BX, vy, 400, 38, T.sans, { color: T.soft, maxW: AX - BX - 40 });
      if (f.struck) {
        const r = rng(idx + 3); ctx.save(); ctx.strokeStyle = T.accent; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.beginPath();
        ctx.moveTo(BX - 6, vy - 12 + (r() - 0.5) * 4);
        for (let k = 1; k <= 6; k++) ctx.lineTo(BX - 6 + (w + 12) * k / 6, vy - 12 + (r() - 0.5) * 5 - k * 0.6);
        ctx.stroke(); ctx.restore();
      }
      dtext(ctx, f.actual ?? f.value, AX, vy, 700, 42, T.sans, { color: T.ink, maxW: RX - AX });
      y = vy + 20; hline(ctx, BX, RX, y, T.rule);
    });
    const ey = extras(BX, y + 48, 1290, 36, T.sans);
    text(ctx, d.contractNote, BX, ey + 8, 700, 32, T.sans, { color: T.soft });
    roundStamp(ctx, T, d.contract, "CONTRACT", d.id, 1590, y + 168, 118, T.warn, -0.14, 21);
  } else {
    pageBegin(ctx, T);
    headerR2(ctx, T, "TRIP SUMMARY", d.id);
    outcomes(60, 206, 210, 440, 64, T.slab, 800, T.serif);
    ctx.fillStyle = T.rule; ctx.fillRect(540, 186, 1.5, 680);
    const y = table(580, 770, PW - 60, 210, 26, T.accent);
    const ey = extras(580, y + 52, 1190, 23, T.type);
    text(ctx, d.contractNote, 580, ey + 12, 400, 21, T.serif, { color: T.soft });
    rlabel(ctx, T, "CONTRACT", 1370, y + 52, { align: "center" });
    stamp(ctx, T, d.contract, "", 1370, y + 140, T.accent, -0.07, 52, 5);
    pageEnd(ctx);
  }
  retroFinish(ctx, T); return cv;
}

// ---------------------------------------------------------------- retro review
function notifyR(ctx: SKRSContext2D, T: Retro, x: number, y: number, w: number, req: [string, string]) {
  const R1 = T.id === "R1", h = 124;
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = R1 ? T.ink : "#CBBB98"; rr(ctx, x, y, w, h, 26); ctx.fill(); ctx.restore();
  if (!R1) { ctx.strokeStyle = T.ink; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, 26); ctx.stroke(); }
  const ink = R1 ? T.night : T.ink;
  ctx.fillStyle = T.accent; rr(ctx, x + 24, y + 26, 72, 72, 16); ctx.fill();
  drawMarkThrough(ctx, x + 60, y + 62, 17, R1 ? T.ink : "#E8D9B8", R1 ? T.night : "#E8D9B8");
  text(ctx, "ANOMALY TRAVEL CO.", x + 120, y + 48, 700, R1 ? 25 : 16, T.sans, { color: ink, track: 3 });
  text(ctx, "now", x + w - 30, y + 48, R1 ? 700 : 400, R1 ? 26 : 18, R1 ? T.sans : T.serif, { color: ink, align: "right" });
  const big = R1 ? 46 : 28, bf = R1 ? T.cond : T.slab, bw = R1 ? 400 : 800, tr = R1 ? 2 : 0.5;
  const w1 = measure(ctx, req[0], bw, big, bf, tr);
  text(ctx, req[0], x + 120, y + 94, bw, big, bf, { color: T.accent, track: tr });
  dtext(ctx, req[1], x + 120 + w1 + 20, y + 94, R1 ? 700 : 400, R1 ? 36 : 24, R1 ? T.sans : T.serif, { color: ink, maxW: w - 150 - w1 });
}
function retroReview(T: Retro, d: ReviewData) {
  const { cv, ctx } = retroBase(T);
  if (T.id === "R1") {
    swamp(ctx, T.panel, T.night, 985);
    headerR1(ctx, T, "CUSTOMER REVIEW", d.id);
    for (let i = 0; i < 5; i++) star(ctx, W / 2 + (i - 2) * 92, 262, 38, i < d.stars ? T.mustard : null, i < d.stars ? null : T.faint);
    const lines = wrap(ctx, `“${d.quote.toUpperCase()}”`, 1560, 400, 92, T.cond);
    lines.forEach((l, i) => printText(ctx, l, W / 2, 410 + i * 96, 92, T.cond, T.ink, T.accent, { align: "center", track: 1 }));
    const ay = 410 + lines.length * 96 - 30;
    const nw = Math.max(measure(ctx, d.author.toUpperCase(), 700, 38, T.sans, 3), measure(ctx, d.detail, 700, 34, T.sans) + 30), gx = W / 2 - (120 + 30 + nw) / 2;
    posterPhoto(ctx, d.photo, gx, ay - 6, 120, 120, [T.night, "#2E5E63", T.accent, T.ink], "circle", 0.34, 1.5);
    text(ctx, d.author.toUpperCase(), gx + 150, ay + 42, 700, 38, T.sans, { color: T.ink, track: 3 });
    dtext(ctx, d.detail, gx + 150, ay + 88, 700, 34, T.sans, { color: T.soft });
    if (d.request) notifyR(ctx, T, W / 2 - 600, 790, 1200, d.request);
  } else {
    pageBegin(ctx, T);
    headerR2(ctx, T, "CUSTOMER REVIEW", d.id);
    halftonePhoto(ctx, d.photo, 70, 205, 320, 320, T.ink, "circle", 5.5, 0.34, 1.45);
    ctx.strokeStyle = T.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(230, 365, 160, 0, Math.PI * 2); ctx.stroke();
    text(ctx, d.author.toUpperCase(), 230, 580, 800, 28, T.slab, { color: T.ink, align: "center" });
    text(ctx, "Verified client", 230, 614, 400, 21, T.serif, { color: T.soft, align: "center" });
    text(ctx, "Private Hunt, Mercy Slough", 230, 642, 400, 21, T.serif, { color: T.soft, align: "center" });
    for (let i = 0; i < 5; i++) star(ctx, 500 + i * 74, 232, 29, i < d.stars ? T.accent : null, i < d.stars ? null : T.faint);
    text(ctx, "“", 452, 452, 800, 190, T.slab, { color: T.accent });
    const lines = wrap(ctx, d.quote + "”", 900, 400, 56, T.serif);
    lines.forEach((l, i) => text(ctx, l, 616, 350 + i * 70, 400, 56, T.serif, { color: T.ink }));
    if (d.request) notifyR(ctx, T, 470, 670, 1030, d.request);
    pageEnd(ctx);
  }
  retroFinish(ctx, T); return cv;
}
function retroReviewNA(T: Retro) {
  const { cv, ctx } = retroBase(T, true);
  const msg = "CUSTOMER REVIEW — NOT APPLICABLE";
  if (T.id === "R1") {
    swamp(ctx, SOBER_R1.far, SOBER_R1.night, 985);
    headerR1(ctx, T, "", "", true);
    for (let i = 0; i < 5; i++) star(ctx, W / 2 + (i - 2) * 92, 420, 36, null, SOBER_R1.soft, 2.5);
    text(ctx, msg, W / 2, 600, 400, 100, T.cond, { color: SOBER_R1.ink, align: "center", track: 4 });
  } else {
    pageBegin(ctx, T, true);
    headerR2(ctx, T, "", "", true);
    for (let i = 0; i < 5; i++) star(ctx, PW / 2 + (i - 2) * 80, 360, 30, null, SOBER_R2.soft, 2.5);
    text(ctx, msg, PW / 2, 500, 800, 56, T.slab, { color: SOBER_R2.ink, align: "center" });
    text(ctx, "No review requested.", PW / 2, 560, 400, 28, T.type, { color: SOBER_R2.soft, align: "center" });
    pageEnd(ctx);
  }
  retroFinish(ctx, T); return cv;
}

// ---------------------------------------------------------------- ad keyframes: illustration + slogan (+ logo)
export function renderAd(T: Retro, img: Image, line: string, which: 1 | 2) {
  const { cv, ctx } = retroBase(T);
  const ws = line.toUpperCase().split(" "), l1 = ws.slice(0, 2).join(" "), l2 = ws.slice(2).join(" ");
  if (T.id === "R1") {
    ctx.drawImage(img, 0, 0, W, H);
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, "rgba(10,25,28,0)"); v.addColorStop(1, "rgba(10,25,28,0.55)"); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    if (which === 1) {
      printText(ctx, l1, 1840, 170, 150, T.cond, T.ink, T.night, { align: "right", track: 3 });
      printText(ctx, l2, 1840, 320, 150, T.cond, T.ink, T.night, { align: "right", track: 3 });
    } else {
      printText(ctx, l1, 96, 200, 128, T.cond, T.night, T.accent, { track: 3 });
      printText(ctx, l2, 96, 330, 128, T.cond, T.night, T.accent, { track: 3, maxW: 690 });
      drawMarkThrough(ctx, 136, 470, 34, T.night, T.accent);
      text(ctx, "ANOMALY TRAVEL CO.", 196, 484, 700, 40, T.sans, { color: T.night, track: 5 });
      text(ctx, "EST. 1957", 198, 522, 700, 26, T.sans, { color: T.night, track: 6 });
    }
  } else {
    // magazine layout: picture on top, copy block on paper below
    const ih = 790, s = W / img.width, sh = ih / s, sy = (img.height - sh) * (which === 1 ? 0.25 : 0.15);
    ctx.drawImage(img, 0, sy, img.width, sh, 0, 0, W, ih);
    if (which === 1) { ctx.fillStyle = "rgba(45,28,10,0.22)"; ctx.fillRect(0, 0, W, ih); }
    const v = ctx.createLinearGradient(0, 0, 0, ih); v.addColorStop(0, "rgba(40,25,10,0.28)"); v.addColorStop(0.6, "rgba(40,25,10,0)"); v.addColorStop(1, "rgba(40,25,10,0.25)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, ih);
    const pg = ctx.createLinearGradient(0, ih, 0, H); pg.addColorStop(0, "#A8956F"); pg.addColorStop(1, "#8E7C5A");
    ctx.fillStyle = pg; ctx.fillRect(0, ih, W, H - ih);
    hline(ctx, 0, W, ih, T.ink, 4);
    if (which === 1) {
      const a1 = measure(ctx, "Some trophies", 400, 96, T.script), a2 = measure(ctx, "CAN’T BE BOUGHT.", 800, 98, T.slab), x0 = W / 2 - (a1 + 40 + a2) / 2;
      text(ctx, "Some trophies", x0, ih + 168, 400, 96, T.script, { color: T.accent });
      text(ctx, "CAN’T BE BOUGHT.", x0 + a1 + 40, ih + 170, 800, 98, T.slab, { color: T.ink });
    } else {
      text(ctx, "But the", 110, ih + 168, 400, 96, T.script, { color: T.accent });
      text(ctx, "EXPERIENCE CAN.", 410, ih + 170, 800, 98, T.slab, { color: T.ink });
      ctx.fillStyle = T.rule; ctx.fillRect(1470, ih + 60, 2, 170);
      drawMarkThrough(ctx, 1560, ih + 140, 44, T.ink, T.accent);
      text(ctx, "ANOMALY", 1630, ih + 128, 800, 34, T.slab, { color: T.ink });
      text(ctx, "TRAVEL CO.", 1630, ih + 164, 800, 34, T.slab, { color: T.ink });
      text(ctx, "Est. 1957", 1632, ih + 206, 400, 30, T.script, { color: T.accent });
    }
  }
  retroFinish(ctx, T); return cv;
}

// sheet with any number of columns; null cells are left blank
export function contactSheetN(title: string, cols: string[], rows: [string, (Canvas | Image | null)[]][]) {
  const g = 24, n = cols.length, tw = Math.floor((W - g * (n + 1)) / n), th = Math.round(tw * 9 / 16), head = 96, rowH = 46 + th + 22;
  const cv = createCanvas(W, head + rows.length * rowH + 10), ctx = cv.getContext("2d");
  ctx.fillStyle = "#3A3D42"; ctx.fillRect(0, 0, cv.width, cv.height);
  text(ctx, title, g, 52, 700, 28, SANS, { color: "#F2F2F2", track: 3 });
  cols.forEach((c, i) => text(ctx, c, g + i * (tw + g), 86, 400, 16, MONO, { color: "#C9CCD1", track: 2 }));
  rows.forEach(([name, cells], r) => {
    const y = head + r * rowH;
    text(ctx, name, g, y + 32, 700, 19, MONO, { color: "#F2F2F2", track: 2 });
    cells.forEach((c, i) => {
      const x = g + i * (tw + g);
      if (c) ctx.drawImage(c as any, x, y + 46, tw, th);
      else {
        ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.setLineDash([6, 6]); ctx.strokeRect(x + 0.5, y + 46.5, tw - 1, th - 1); ctx.setLineDash([]);
        text(ctx, "not in round 1", x + tw / 2, y + 46 + th / 2 + 6, 400, 16, MONO, { color: "rgba(255,255,255,0.35)", align: "center" });
      }
    });
  });
  return cv;
}

// one sheet for handing a style to someone else: title strip, the frames in a 2-column grid, a legend cell
export function styleSheet(T: Retro, title: string, frames: [string, Canvas][]) {
  const g = 40, tw = 1440, th = 810, lab = 70, head = 170, cols = 2, rows = Math.ceil((frames.length + 1) / cols);
  const cv = createCanvas(g + cols * (tw + g), head + rows * (th + lab) + g), ctx = cv.getContext("2d");
  ctx.fillStyle = "#0B1A1D"; ctx.fillRect(0, 0, cv.width, cv.height);
  drawMarkThrough(ctx, g + 50, 88, 40, T.ink, T.accent);
  printText(ctx, title, g + 120, 116, 80, T.sans, T.ink, T.accent, { track: 4 }, 700);
  text(ctx, "EPISODE 1 · SKUNK APE HUNT · BOOKING ATC-0719 · 1920×1080 FRAMES", cv.width - g, 112, 700, 30, T.sans, { color: T.mustard, align: "right", track: 3 });
  frames.forEach(([name, f], i) => {
    const x = g + (i % cols) * (tw + g), y = head + Math.floor(i / cols) * (th + lab);
    ctx.drawImage(f, x, y, tw, th);
    text(ctx, `${i + 1}  ${name}`, x, y + th + 46, 700, 32, T.sans, { color: T.ink, track: 3 });
  });
  // legend
  const i = frames.length, x = g + (i % cols) * (tw + g), y = head + Math.floor(i / cols) * (th + lab);
  ctx.fillStyle = T.bg; ctx.fillRect(x, y, tw, th);
  rlabel(ctx, T, "PALETTE", x + 60, y + 80);
  const sw: [string, string][] = [["#183338", "DEEP TEAL · ground"], ["#0F2226", "NIGHT · swamp, ink"], ["#E2CFA5", "SAND · text"], ["#E0A238", "MUSTARD · labels, ribbon"],
    ["#D65A2B", "BURNT ORANGE · accent, brand only"], ["#A9C89A", "SAGE · RETURNED"], ["#8FA1A5", "SLATE · NOT ACQUIRED / LOST"]];
  sw.forEach(([c, n], k) => {
    const yy = y + 116 + k * 64;
    ctx.fillStyle = c; ctx.fillRect(x + 60, yy, 90, 46); ctx.strokeStyle = "rgba(226,207,165,0.3)"; ctx.lineWidth = 2; ctx.strokeRect(x + 60, yy, 90, 46);
    text(ctx, c, x + 170, yy + 34, 700, 30, T.sans, { color: T.ink, track: 1 });
    text(ctx, n, x + 300, yy + 34, 700, 28, T.sans, { color: T.soft, track: 1 });
  });
  rlabel(ctx, T, "TYPE", x + 800, y + 80);
  printText(ctx, "MERCY SLOUGH", x + 800, y + 190, 110, T.cond, T.ink, T.accent, { track: 2 });
  text(ctx, "Display: Gill Sans MT Condensed", x + 800, y + 236, 700, 28, T.sans, { color: T.soft });
  text(ctx, "TEXT & NUMBERS $1,250,000", x + 800, y + 310, 700, 42, T.sans, { color: T.ink });
  text(ctx, "Text: Tw Cen MT Condensed", x + 800, y + 350, 700, 28, T.sans, { color: T.soft });
  rlabel(ctx, T, "RULES", x + 800, y + 440);
  ["Screen-print look: flat inks, slight misregistration, grain", "Orange appears on brand cards only, never in the SRS feed",
   "Serious episodes: greys only, no warm accent", "Glare: mean frame luma ≤ 45%, no pixels above L* 85"].forEach((t, k) =>
    text(ctx, t, x + 800, y + 490 + k * 46, 700, 27, T.sans, { color: T.ink, maxW: tw - 860 }));
  return cv;
}

// ---------------------------------------------------------------- building blocks for the animated episode segments (ep01_segments.ts)
export { text, measure, wrap, rr, hline, star, grain, rng, swamp, retroBase, headerR1, roundStamp, printText, rlabel, dtext, posterPhoto, clipShape, notifyR, statusColor };
