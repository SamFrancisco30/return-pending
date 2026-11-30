// Episode 1 branded segments, animated in brand style R1: the ad, booking card, trip summary, customer review, and the two
// device inserts (guides' Field Band, tourist Trip Band). Frames are drawn with @napi-rs/canvas and piped straight into ffmpeg.
//   cd C:\Sam\renderer
//   node src/ep01_segments.ts render [ad booking summary review fieldband tripband]   -> episodes/ep01_skunk/segments/*.mp4
//   node src/ep01_segments.ts check <dir> [names]                                    -> full-size PNG check frames + glare table
// Sound: this script owns the timeline. It writes audio/sfx/ep01/brand/cues.json and runs tools/ep01_brand_audio.py, which
// builds the sound logo (audio/sfx/ep01/sound_logo.wav) and one stereo track per segment (audio/sfx/ep01/brand/seg_*.wav).
// The ad has no voice: the announcer lines are mixed in later at 0.8 s and 3.6 s (the music ducks under both windows).
// DEATH ROW (FILE 001) re-frame: add --ep f001 to either command. Four segments (ad booking summary review) go to
// episodes/file_001_deathrow/segments/, their sound to audio/sfx/f001/brand/ (same audio tool; the ad's announcer is mixed in here).
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage, type Canvas, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { loadBrandFonts, THEME_R1, drawMarkThrough, text, measure, wrap, rr, hline, star, grain, rng, swamp, retroBase, headerR1,
  roundStamp, printText, rlabel, dtext, posterPhoto, clipShape, notifyR, statusColor, type Outcome } from "./brand_cards.ts";
import { luma } from "./brand_luma.ts";

const FFMPEG: string = createRequire(import.meta.url)("ffmpeg-static");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const EP = (() => { const i = process.argv.indexOf("--ep"); return i > 0 ? process.argv.splice(i, 2)[1] : "ep01"; })();
if (EP !== "ep01" && EP !== "f001") throw new Error(`unknown --ep ${EP} (ep01 | f001)`);
const F001 = EP === "f001";
const BRAND = path.join(ROOT, "concepts", "brand"), OUT = path.join(ROOT, "episodes", F001 ? "file_001_deathrow" : "ep01_skunk", "segments");
const AUD = path.join(ROOT, "audio", "sfx", F001 ? "f001" : "ep01", "brand");
const W = 1920, H = 1080, FPS = 30, T = THEME_R1;

// ---------------------------------------------------------------- timing helpers
const cl = (x: number) => Math.max(0, Math.min(1, x));
const lin = (t: number, a: number, b: number) => cl((t - a) / (b - a));
const sm = (x: number) => x * x * (3 - 2 * x);
const eOut = (x: number) => 1 - (1 - x) ** 3;
const eIn = (x: number) => x ** 3;
const eBack = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
const typed = (s: string, t: number, a: number, b: number) => s.slice(0, Math.round(s.length * lin(t, a, b)));
const typing = (t: number, a: number, b: number) => t >= a && t < b;
function fit(ctx: SKRSContext2D, s: string, weight: number, size: number, fam: string, maxW: number, track = 0) {
  let sz = size; while (measure(ctx, s, weight, sz, fam, track) > maxW && sz > 8) sz--; return sz;
}
function cursor(ctx: SKRSContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = T.mustard; ctx.fillRect(x + size * 0.08, y - size * 0.74, Math.max(3, size * 0.07), size * 0.82);
}
function layer() { const cv = createCanvas(W, H); return { cv, ctx: cv.getContext("2d") }; }

type Cue = { t: number; s: string; g?: number; [k: string]: unknown };
type Seg = { name: string; dur: number; frame: (t: number) => Canvas; cues: Cue[]; checks: number[] };

const work = layer(), out = layer();
// draws the finished card (work canvas) onto black with a transform and opacity; returns the output canvas
function present(alpha: number, s = 1, tx = 0, ty = 0, border = 0) {
  const o = out.ctx; o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.fillStyle = "#000"; o.fillRect(0, 0, W, H);
  o.setTransform(s, 0, 0, s, tx, ty); o.globalAlpha = alpha; o.drawImage(work.cv, 0, 0);
  if (border > 0) { o.strokeStyle = T.mustard; o.lineWidth = 6 / s; o.globalAlpha = alpha * border; o.strokeRect(0, 0, W, H); }
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1;
  return out.cv;
}
const shake = (t: number, t0: number, amp = 4) => { const k = lin(t, t0, t0 + 0.22); return k > 0 && k < 1 ? Math.sin(k * 40) * amp * (1 - k) : 0; };

// ================================================================ B · booking (10 s)
function bookingSeg(photo: Image | null): Seg {
  const { cv: bg, ctx: b } = retroBase(T); swamp(b, T.panel, T.night, 975); headerR1(b, T, "BOOKING CONFIRMATION", "ATC-0719");
  const ax = 1360, ay = 222, aw = 440, ah = 560;
  const ph = layer(); posterPhoto(ph.ctx, photo, ax, ay, aw, ah, [T.night, "#2E5E63", T.accent, T.ink], "arch", 0.36, 1.15);
  ph.ctx.strokeStyle = T.ink; ph.ctx.lineWidth = 4; clipShape(ph.ctx, "arch", ax, ay, aw, ah); ph.ctx.stroke();
  const st = layer(); roundStamp(st.ctx, T, "CONFIRMED", "BOOKING ATC-0719", "ANOMALY TRAVEL CO.", 1222, 548, 96, T.accent, -0.2);
  const c = work.ctx;
  const L1 = "MERCY SLOUGH", L2 = "LAPSE", s1 = fit(c, L1, 400, 232, T.cond, 1160);
  const share = [0.40, 0.22, 0.38];
  const cols = [
    { label: "SERVICE", value: "PRIVATE HUNT — SKUNK APE (FULL MOUNT)", mono: false, a: 2.65, b: 3.5 },
    { label: "PRICE", value: "$1,250,000", mono: true, a: 3.7, b: 4.05 },
    { label: "ADD-ON", value: "TRIP BAND (LIVE MAP + TRIP CAM)", mono: false, a: 4.25, b: 5.0 },
  ].map((f, i) => {
    const x = 120 + 1150 * share.slice(0, i).reduce((p, q) => p + q, 0), cw = 1150 * share[i];
    const lines = f.mono ? [f.value] : wrap(c, f.value, cw - 30, 700, 42, T.sans);
    return { ...f, x, cw, lines, size: lines.map(l => fit(c, l, 700, f.mono ? 48 : 42, T.sans, cw - 24)) };
  });
  const REQ = "“I take the shot. Guides stay 30 m back.”", rx1 = 1280, sReq = fit(c, REQ, 400, 56, T.cond, rx1 - 200, 1);
  const FINE = "Guide may refuse any request that endangers the party.   Trophy not guaranteed.   Lapse entry subject to licence conditions.";
  const t1 = { ribbon: 5.3, reqA: 5.75, reqB: 6.85, stamp: 7.2, hit: 7.36, out: 8.8 };

  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(bg, 0, 0);
    const fade = (a: number, d = 0.15) => { c.globalAlpha = sm(lin(t, a, a + d)); };
    // destination
    if (t >= 0.5) { fade(0.5); rlabel(c, T, "DESTINATION", 120, 250); c.globalAlpha = 1; }
    if (t >= 0.6) {
      const s = typed(L1, t, 0.6, 1.3), w = printText(c, s, 116, 452, s1, T.cond, T.ink, T.accent, {});
      if (typing(t, 0.6, 1.3)) cursor(c, 116 + w, 452, s1 * 0.8);
    }
    if (t >= 1.3) {
      const s = typed(L2, t, 1.3, 1.6), w = text(c, s, 122, 552, 400, 92, T.cond, { color: T.mustard, track: 30 });
      if (typing(t, 1.3, 1.6)) cursor(c, 122 + w, 552, 92);
    }
    // client photo wipes up, then the name types
    if (t >= 1.7) {
      const k = eOut(lin(t, 1.7, 2.15)); c.save(); c.beginPath(); c.rect(0, ay + ah - ah * k - 4, W, ah * k + 8); c.clip();
      c.globalAlpha = sm(lin(t, 1.7, 1.9)); c.drawImage(ph.cv, 0, 0); c.restore(); c.globalAlpha = 1;
    }
    if (t >= 1.9) { fade(1.9); rlabel(c, T, "CLIENT", ax, 846); c.globalAlpha = 1; }
    if (t >= 2.0) {
      const s = typed("HARLAN PIKE", t, 2.0, 2.45), w = text(c, s, ax, 920, 400, 72, T.cond, { color: T.ink, track: 2 });
      if (typing(t, 2.0, 2.45)) cursor(c, ax + w, 920, 72);
    }
    // service / price / add-on, typed line by line
    for (const f of cols) {
      if (t < f.a - 0.05) continue;
      fade(f.a - 0.05); rlabel(c, T, f.label, f.x, 628); c.globalAlpha = 1;
      let left = Math.round(f.value.length * lin(t, f.a, f.b));   // characters revealed, counting the spaces lost in wrapping
      f.lines.forEach((l, j) => {
        if (left <= 0) return;
        const s = l.slice(0, left); left -= l.length + 1;
        const w = text(c, s, f.x, 680 + j * 46, 700, f.size[j], T.sans, { color: T.ink });
        if (typing(t, f.a, f.b) && (left <= 0 || j === f.lines.length - 1)) cursor(c, f.x + w, 680 + j * 46, f.size[j]);
      });
    }
    // special request: the ribbon lands, then the quote types
    if (t >= t1.ribbon) {
      const dx = -1400 * (1 - eBack(lin(t, t1.ribbon, t1.ribbon + 0.38))), y = 786, h = 116, x0 = 96;
      c.save(); c.translate(dx, 0);
      c.fillStyle = T.mustard; c.beginPath(); c.moveTo(x0, y); c.lineTo(rx1, y); c.lineTo(rx1 - 26, y + h / 2); c.lineTo(rx1, y + h);
      c.lineTo(x0, y + h); c.lineTo(x0 + 26, y + h / 2); c.closePath(); c.fill();
      text(c, "SPECIAL REQUEST", 150, y + 38, 700, 24, T.sans, { color: T.night, track: 3.5 });
      const s = typed(REQ, t, t1.reqA, t1.reqB), w = text(c, s, 150, y + 94, 400, sReq, T.cond, { color: T.night, track: 1 });
      if (typing(t, t1.reqA, t1.reqB)) { c.fillStyle = T.night; c.fillRect(150 + w + 5, y + 94 - sReq * 0.72, 4, sReq * 0.8); }
      c.restore();
    }
    // CONFIRMED stamp slams in
    if (t >= t1.stamp) {
      const k = lin(t, t1.stamp, t1.hit), s = 1 + 0.9 * (1 - eIn(k)) ** 1;
      c.save(); c.globalAlpha = 0.25 + 0.75 * k; c.translate(1222, 548); c.scale(s, s); c.translate(-1222, -548); c.drawImage(st.cv, 0, 0); c.restore();
    }
    if (t >= 7.6) { c.globalAlpha = sm(lin(t, 7.6, 7.9)); text(c, FINE, 120, 1062, 400, 18, T.sans, { color: T.soft, track: 0.8 }); c.globalAlpha = 1; }
    grain(c, 0.09);
    // card in: fade up from black with a slight settle. Card out: shrinks into the top-left corner (the HUD booking tag) and fades.
    const sIn = 1.035 - 0.035 * eOut(lin(t, 0, 0.6)), q = sm(lin(t, t1.out, 9.9));
    const s = sIn * (1 - 0.92 * q), sx = shake(t, t1.hit, 5), sy = shake(t, t1.hit + 0.03, 4);
    const tx = (W / 2) * (1 - sIn) * (1 - q) + 36 * q + sx, ty = (H / 2) * (1 - sIn) * (1 - q) + 28 * q + sy;
    return present(sm(lin(t, 0, 0.5)) * (1 - sm(lin(t, 9.3, 9.97))), s, tx, ty, lin(t, t1.out, t1.out + 0.2));
  };
  const cues: Cue[] = [
    { t: 0.0, s: "whoosh", g: 0.7 },
    { t: 0.6, s: "typing", len: 1.0, off: 0.0, g: 0.6 }, { t: 2.0, s: "typing", len: 0.45, off: 1.1, g: 0.6 },
    { t: 2.65, s: "typing", len: 0.85, off: 1.6, g: 0.6 }, { t: 3.7, s: "typing", len: 0.35, off: 0.4, g: 0.6 },
    { t: 4.25, s: "typing", len: 0.75, off: 2.1, g: 0.6 }, { t: 5.27, s: "whoosh", g: 0.45, p: -0.3 },
    { t: 5.75, s: "typing", len: 1.1, off: 0.7, g: 0.6 }, { t: t1.hit - 0.02, s: "stamp", g: 0.8 },
    { t: t1.out, s: "whoosh", g: 0.5, p: -0.4 },
  ];
  return { name: "booking", dur: 10.0, frame, cues, checks: [0.3, 1.0, 3.2, 5.45, 6.4, 7.3, 8.5, 9.3, 9.8] };
}

// ================================================================ D · trip summary (12 s), copy per script v2 (2026-11-29: no taxidermy line; ADD-ON actual is just "Used")
function summarySeg(): Seg {
  const { cv: bg, ctx: b } = retroBase(T); swamp(b, T.panel, T.night, 990); headerR1(b, T, "TRIP SUMMARY", "ATC-0719");
  const c = work.ctx;
  const outcomes: (Outcome & { at: number })[] = [
    { label: "CLIENT", status: "RETURNED", kind: "ok", detail: "Harlan Pike · minor injuries", at: 0.6 },
    { label: "GUIDES", status: "RETURNED", kind: "ok", detail: "Knox · Hound (minor injuries) · Reyes", at: 1.2 },
    { label: "OBJECTIVE", status: "NOT ACQUIRED", kind: "lost", detail: "Skunk Ape, full mount", at: 1.8 },
  ];
  const rows = [
    { label: "SERVICE", booked: "Private Hunt — Skunk Ape", actual: "Emergency Recovery", struck: true, a: 2.6, b: 3.5 },
    { label: "PRICE", booked: "$1,250,000", actual: "$1,443,900", roll: true, a: 4.0, b: 4.35 },
    { label: "ADD-ON", booked: "Trip Band", actual: "Used", a: 5.1, b: 5.45 },
    { label: "SPECIAL REQUEST", booked: "“Guides stay 30 m back”", actual: "Honored until 17:15:55", a: 6.0, b: 6.4 },
  ];
  const extras: [string, string, number][] = [["Emergency recovery surcharge", "$180,000", 7.2], ["Respirators (1 filter, 1 mask lost)", "$1,400", 7.5], ["Shield refinish (5 impacts)", "$12,500", 7.8]];
  const BX = 740, AX = 1300, RX = 1800, X0 = 120, STEP = 200, Y0 = 226, SX = 1645, STAMP_R = 112;
  // extras: amounts right-aligned in a column that must stay clear of the stamp
  let ez = 36; const amtW = () => Math.max(...extras.map(e => measure(c, e[1], 700, ez, T.sans)));
  const labW = () => Math.max(...extras.map(e => measure(c, e[0], 700, ez, T.sans)));
  while (BX + labW() + 36 + amtW() > SX - STAMP_R - 24 && ez > 26) ez--;
  const amtX = BX + labW() + 36 + amtW();
  const t1 = { stamp: 9.6, hit: 9.76 };
  const fade = (t: number, a: number, d = 0.15) => { c.globalAlpha = sm(lin(t, a, a + d)); };
  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(bg, 0, 0);
    // divider grows down
    const dk = eOut(lin(t, 0.3, 0.9)); c.globalAlpha = 0.5; c.fillStyle = T.mustard; c.fillRect(690, 222, 2, 690 * dk); c.globalAlpha = 1;
    // outcomes: label, then the big status prints in, then the detail
    outcomes.forEach((o, i) => {
      const y = Y0 + i * STEP, col = statusColor(T, o.kind);
      if (t >= o.at) { fade(t, o.at); rlabel(c, T, o.label, X0, y); }
      if (t >= o.at + 0.1) {
        const k = lin(t, o.at + 0.1, o.at + 0.28); c.globalAlpha = sm(k);
        text(c, o.status, X0 - 2, y + 12 + 96 + (1 - eOut(k)) * 10, 400, 112, T.cond, { color: col, maxW: 540, track: 2 });
      }
      if (t >= o.at + 0.25) { fade(t, o.at + 0.25); dtext(c, o.detail, X0, y + 12 + 96 + 46, 700, 34, T.sans, { color: T.soft, maxW: 548 }); }
      c.globalAlpha = 1;
    });
    // client property: the hat (left column, under the outcomes)
    if (t >= 8.4) { fade(t, 8.4); rlabel(c, T, "CLIENT PROPERTY", X0, Y0 + 3 * STEP + 20); }
    if (t >= 8.55) { fade(t, 8.55); text(c, "1 hat — retained on site", X0, Y0 + 3 * STEP + 66, 700, 34, T.sans, { color: T.ink, maxW: 548 }); }
    c.globalAlpha = 1;
    // booked vs actual
    if (t >= 2.35) {
      fade(t, 2.35); rlabel(c, T, "BOOKED", BX, 246); rlabel(c, T, "ACTUAL", AX, 246);
      hline(c, BX, BX + (RX - BX) * eOut(lin(t, 2.35, 2.75)), 262, T.mustard, 2); c.globalAlpha = 1;
    }
    let y = 262;
    rows.forEach((f, idx) => {
      const vy = y + 82;
      if (t >= f.a) {
        fade(t, f.a); rlabel(c, T, f.label, BX, y + 36, { color: T.soft });
        const w = dtext(c, f.booked, BX, vy, 400, 38, T.sans, { color: T.soft, maxW: AX - BX - 40 });
        c.globalAlpha = 1;
        if (f.struck && t >= f.a + 0.45) {   // pen line drawn left to right
          const k = eOut(lin(t, f.a + 0.45, f.a + 0.7)), r = rng(idx + 3), pts: [number, number][] = [];
          for (let j = 0; j <= 6; j++) pts.push([BX - 6 + (w + 12) * j / 6, vy - 12 + (r() - 0.5) * (j ? 5 : 4) - j * 0.6]);
          c.save(); c.strokeStyle = T.accent; c.lineWidth = 4.5; c.lineCap = "round"; c.beginPath(); c.moveTo(...pts[0]);
          const end = BX - 6 + (w + 12) * k;
          for (let j = 1; j <= 6; j++) {
            const [px, py] = pts[j], [qx, qy] = pts[j - 1];
            if (px <= end) c.lineTo(px, py); else { const u = (end - qx) / (px - qx); c.lineTo(qx + (px - qx) * u, qy + (py - qy) * u); break; }
          }
          c.stroke(); c.restore();
        }
      }
      if (t >= f.b) {
        fade(t, f.b, 0.12);
        let s = f.actual;
        if (f.roll) { const k = eOut(lin(t, f.b, f.b + 0.6)), v = Math.round(1250000 + (1443900 - 1250000) * k); s = "$" + v.toLocaleString("en-US"); }
        dtext(c, s, AX, vy, 700, 42, T.sans, { color: T.ink, maxW: RX - AX });
        c.globalAlpha = 1;
      }
      y = vy + 20;
      if (t >= f.a) { c.globalAlpha = sm(lin(t, f.a, f.a + 0.3)); hline(c, BX, RX, y, T.rule); c.globalAlpha = 1; }
    });
    // extra charges
    const ey0 = y + 48;
    if (t >= 7.0) { fade(t, 7.0); rlabel(c, T, "EXTRA CHARGES", BX, ey0); c.globalAlpha = 1; }
    extras.forEach(([k, v, at], i) => {
      if (t < at) return;
      const yy = ey0 + ez + 12 + i * (ez + 12); fade(t, at, 0.12);
      text(c, k, BX, yy, 700, ez, T.sans, { color: T.ink }); text(c, v, amtX, yy, 700, ez, T.sans, { color: T.ink, align: "right" });
      c.globalAlpha = 1;
    });
    // PARTIAL stamp
    if (t >= t1.stamp) {
      const k = lin(t, t1.stamp, t1.hit), s = 1 + 0.9 * (1 - eIn(k)), cy = y + 168;
      c.save(); c.globalAlpha = 0.25 + 0.75 * k; c.translate(SX, cy); c.scale(s, s); c.translate(-SX, -cy);
      roundStamp(c, T, "PARTIAL", "CONTRACT", "ATC-0719", SX, cy, STAMP_R, T.warn, -0.14, 21); c.restore();
    }
    c.globalAlpha = 1; grain(c, 0.09);
    return present(sm(lin(t, 0, 0.5)), 1, shake(t, t1.hit, 5), shake(t, t1.hit + 0.03, 4));
  };
  const tick = (t: number, len = 0.18, off = 0.3): Cue => ({ t, s: "typing", len, off, g: 0.42 });
  const cues: Cue[] = [
    { t: 0.0, s: "whoosh", g: 0.55 },
    ...outcomes.map((o, i) => tick(o.at + 0.1, 0.2, 0.2 + i * 0.5)),
    ...rows.flatMap((f, i) => [tick(f.a, 0.18, 1.0 + i * 0.3), tick(f.b, f.roll ? 0.6 : 0.2, 1.8 + i * 0.2)]),
    { t: 3.05, s: "pen", g: 0.6 },
    ...extras.map(([, , at], i) => tick(at, 0.18, 0.5 + i * 0.4)), tick(8.55, 0.25, 2.2),
    { t: t1.hit - 0.02, s: "stamp", g: 0.8 }, { t: t1.hit, s: "logo_muted", g: 1.0 },
  ];
  return { name: "summary", dur: 12.0, frame, cues, checks: [0.4, 2.0, 3.2, 4.6, 6.6, 8.2, 9.7, 11.9] };
}

// ================================================================ E · customer review (8 s). 2026-11-29: sincere quote, no booking-request push; the block sits OY lower to stay centred.
function reviewSeg(photo: Image | null): Seg {
  const { cv: bg, ctx: b } = retroBase(T); swamp(b, T.panel, T.night, 985); headerR1(b, T, "CUSTOMER REVIEW", "ATC-0719");
  const c = work.ctx;
  const quote = "My father paid two dollars to see a man in a suit. I saw the real thing.";
  // one sentence per line; the type comes down a little (from 92 px) until the longer sentence fits
  const q = `“${quote.toUpperCase()}”`, cut = q.indexOf(". ") + 1, lines = [q.slice(0, cut), q.slice(cut + 1)];
  const QS = Math.min(...lines.map(l => fit(c, l, 400, 92, T.cond, 1560, 1))), QL = QS + 4;
  const author = "HARLAN P.", detail = "Verified client · Private Hunt, Mercy Slough", OY = 80, SY = 262 + OY, QY = 410 + OY;
  const ay = QY + lines.length * QL - 30;
  const nw = Math.max(measure(c, author, 700, 38, T.sans, 3), measure(c, detail, 700, 34, T.sans) + 30), gx = W / 2 - (120 + 30 + nw) / 2;
  const ph = layer(); posterPhoto(ph.ctx, photo, gx, ay - 6, 120, 120, [T.night, "#2E5E63", T.accent, T.ink], "circle", 0.34, 1.5);
  const starT = [0.6, 0.9, 1.2, 1.5, 2.15];
  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(bg, 0, 0);
    for (let i = 0; i < 5; i++) {
      const x = W / 2 + (i - 2) * 92, k = lin(t, starT[i], starT[i] + 0.2);
      c.globalAlpha = sm(lin(t, 0.25, 0.5)); star(c, x, SY, 38, null, T.faint); c.globalAlpha = 1;
      if (k <= 0) continue;
      const big = i === 4 ? 0.75 : 0.5, s = 1 + big * Math.sin(Math.PI * Math.min(1, k * 1.25)) * (1 - k * 0.4);
      c.save(); c.translate(x, SY); c.scale(s, s); c.globalAlpha = cl(k * 3); star(c, 0, 0, 38, T.mustard, null); c.restore();
      if (i === 4 && k < 1) {   // a ring flicks out from the fifth star
        c.save(); c.globalAlpha = (1 - k) * 0.8; c.strokeStyle = T.mustard; c.lineWidth = 3; c.beginPath(); c.arc(x, SY, 40 + 50 * eOut(k), 0, Math.PI * 2); c.stroke(); c.restore();
      }
    }
    lines.forEach((l, i) => {
      const a = 2.55 + i * 0.35; if (t < a) return;
      const k = lin(t, a, a + 0.3); c.globalAlpha = sm(k);
      printText(c, l, W / 2, QY + i * QL + (1 - eOut(k)) * 16, QS, T.cond, T.ink, T.accent, { align: "center", track: 1 });
      c.globalAlpha = 1;
    });
    if (t >= 3.5) {
      c.globalAlpha = sm(lin(t, 3.5, 3.75)); c.drawImage(ph.cv, 0, 0);
      text(c, author, gx + 150, ay + 42, 700, 38, T.sans, { color: T.ink, track: 3 });
      dtext(c, detail, gx + 150, ay + 88, 700, 34, T.sans, { color: T.soft }); c.globalAlpha = 1;
    }
    grain(c, 0.09);
    return present(sm(lin(t, 0, 0.4)));
  };
  const notes = [523.25, 587.33, 698.46, 783.99, 1046.5];
  const cues: Cue[] = [
    { t: 0.0, s: "whoosh", g: 0.4 },
    ...starT.map((st, i): Cue => ({ t: st, s: "note", f: notes[i], g: i === 4 ? 0.26 : 0.18, p: (i - 2) * 0.2, bright: i === 4 ? 1.2 : 0.8, bell: i === 4 })),
  ];
  return { name: "review", dur: 8.0, frame, cues, checks: [0.7, 1.7, 2.3, 3.3, 4.5, 7.9] };
}

// ================================================================ A · ad (8 s)
const FINE_PRINT = [
  "Anomaly Travel Co. is a licensed lapse outfitter. Lapse entry is subject to licence conditions and may be withdrawn without notice.",
  "Client assumes all risk of injury, illness, abduction, disorientation, alteration, or loss of personal property while inside a lapse.",
  "Trophy not guaranteed. Sightings not guaranteed. Return guaranteed only as set out in the Recovery Schedule (see clause 14, Recovery).",
  "Guides may refuse any request that endangers the party. Client requests are honored until they are not.",
  "Respirators are provided and remain the property of Anomaly Travel Co. Lost or damaged equipment is billed at replacement cost.",
  "Emergency recovery is provided at the discretion of the lead guide and billed per the published surcharge table.",
  "Taxidermy deposits are non-refundable. Full mount requires an acquired specimen. Partial specimens are not mounted.",
  "Trip Band alerts are informational. Anomaly Travel Co. is not responsible for decisions made with or without a Trip Band.",
  "Spore exposure may cause misidentification of persons. Clients are advised not to discharge firearms at guides.",
  "Prices exclude recovery surcharges, respirator filters, shield refinishing, and acts of fauna. Prices in US dollars.",
  "Anomaly Travel Co. does not edit client reviews. Past results do not guarantee future returns. Some trips end early.",
  "Licensed lapse outfitter since 1957. Not affiliated with any roadside attraction, gift shop, or man in a suit.",
  "A work of fiction.",
];
// the mark, drawn in parts: ring arcs sweep in on the three notes, the arrow flies through on the ding
function markAnim(c: SKRSContext2D, cx: number, cy: number, r: number, ringK: number, arrowK: number) {
  const lw = r * 0.17, a = -Math.PI / 4, gap = 0.34, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux, span = Math.PI - 2 * gap;
  c.save(); c.lineCap = "butt"; c.strokeStyle = T.ink; c.lineWidth = lw;
  if (ringK > 0) {
    c.beginPath(); c.arc(cx, cy, r, a + gap, a + gap + span * ringK); c.stroke();
    c.beginPath(); c.arc(cx, cy, r, a + Math.PI + gap, a + Math.PI + gap + span * ringK); c.stroke();
  }
  if (arrowK > 0) {
    const off = -r * 3.4 * (1 - eOut(arrowK));
    const P = (t: number, s = 0): [number, number] => [cx + ux * (t + off) + px * s, cy + uy * (t + off) + py * s];
    const aw = r * 0.13, t0 = -r * 1.62, t1 = r * 1.6, head = r * 0.46;
    c.globalAlpha = cl(arrowK * 4); c.strokeStyle = T.accent; c.lineWidth = aw;
    c.beginPath(); c.moveTo(...P(t0)); c.lineTo(...P(t1 - head * 0.6)); c.stroke();
    c.fillStyle = T.accent; c.beginPath(); c.moveTo(...P(t1)); c.lineTo(...P(t1 - head, head * 0.34)); c.lineTo(...P(t1 - head * 0.78)); c.lineTo(...P(t1 - head, -head * 0.34)); c.closePath(); c.fill();
    c.lineWidth = aw * 0.62; c.lineCap = "round";
    for (let k = 0; k < 3; k++) { const tt = t0 + r * 0.06 + k * r * 0.16; for (const sg of [1, -1]) { c.beginPath(); c.moveTo(...P(tt + r * 0.16)); c.lineTo(...P(tt, sg * r * 0.2)); c.stroke(); } }
  }
  c.restore();
}
function adSeg(img1: Image, img2: Image): Seg {
  const c = work.ctx;
  const vig = layer(); { const v = vig.ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, "rgba(10,25,28,0)"); v.addColorStop(1, "rgba(10,25,28,0.55)"); vig.ctx.fillStyle = v; vig.ctx.fillRect(0, 0, W, H); }
  const logo = retroBase(T); swamp(logo.ctx, T.panel, T.night, 960, T.mustard, 4, true);
  // fine print: wrapped lines on a strip; scrolls past a soft-edged window
  const FS = 21, LH = 27, WX = 360, WW = 1200, WY = 700, WH = 150;
  const fl: string[] = []; for (const p of FINE_PRINT) fl.push(...wrap(c, p, WW - 40, 700, FS, T.sans));
  const strip = createCanvas(WW, fl.length * LH + 20), sc = strip.getContext("2d");
  fl.forEach((l, i) => text(sc, l, WW / 2, 20 + i * LH, 700, FS, T.sans, { color: T.soft, align: "center" }));
  const win = createCanvas(WW, WH), wc = win.getContext("2d");
  const lastY = 20 + (fl.length - 1) * LH, fp = { a: 6.45, b: 7.6 };
  const pic = (img: Image, s: number, fx: number, fy: number, dx: number) => {
    c.save(); c.translate(fx + dx, fy); c.scale(s, s); c.translate(-fx, -fy); c.drawImage(img, 0, 0, W, H); c.restore(); c.drawImage(vig.cv, 0, 0);
  };
  const rise = (t: number, a: number) => { const k = lin(t, a, a + 0.32); c.globalAlpha = sm(k); return (1 - eOut(k)) * 14; };
  const mark = (cx: number, cy: number, r: number, ringK: number, arrowK: number) => markAnim(c, cx, cy, r, ringK, arrowK);
  const LOGO = 5.55;   // sound logo starts: notes at +0, +0.14, +0.28, ding at +0.5
  const frame = (t: number) => {
    c.globalAlpha = 1; c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    // keyframe 1: slow push-in on the airboat
    if (t < 3.8) {
      pic(img1, 1 + 0.021 * t, 820, 620, 0);
      let d = rise(t, 0.65); printText(c, "SOME TROPHIES", 1840, 170 + d, 150, T.cond, T.ink, T.night, { align: "right", track: 3 });
      d = rise(t, 1.35); printText(c, "CAN’T BE BOUGHT.", 1840, 320 + d, 150, T.cond, T.ink, T.night, { align: "right", track: 3 });
      c.globalAlpha = 1;
    }
    // keyframe 2 dissolves in and pans slowly
    const k2 = sm(lin(t, 3.25, 3.75));
    if (k2 > 0 && t < 5.7) {
      c.globalAlpha = k2; pic(img2, 1.08, 960, 560, 60 - 120 * lin(t, 3.25, 5.7));
      const base = k2;
      let d = rise(t, 3.62); c.globalAlpha *= base; printText(c, "BUT THE", 96, 200 + d, 128, T.cond, T.night, T.accent, { track: 3 });
      d = rise(t, 4.0); c.globalAlpha *= base; printText(c, "EXPERIENCE CAN.", 96, 330 + d, 128, T.cond, T.night, T.accent, { track: 3, maxW: 690 });
      c.globalAlpha = sm(lin(t, 4.55, 4.85)) * base;
      drawMarkThrough(c, 136, 470, 34, T.night, T.accent);
      text(c, "ANOMALY TRAVEL CO.", 196, 484, 700, 40, T.sans, { color: T.night, track: 5 });
      text(c, "EST. 1957", 198, 522, 700, 26, T.sans, { color: T.night, track: 6 });
      c.globalAlpha = 1;
    }
    // logo lockup
    const kl = sm(lin(t, 5.3, 5.6));
    if (kl > 0) {
      c.globalAlpha = kl; c.drawImage(logo.cv, 0, 0); c.globalAlpha = 1;
      mark(W / 2, 300, 110, eOut(lin(t, LOGO - 0.05, LOGO + 0.4)), lin(t, LOGO + 0.36, LOGO + 0.52));
      let d = rise(t, LOGO + 0.25); printText(c, "ANOMALY TRAVEL CO.", W / 2, 560 + d, 150, T.cond, T.ink, T.accent, { align: "center", track: 6 });
      c.globalAlpha = sm(lin(t, LOGO + 0.5, LOGO + 0.75));
      const tag = "EST. 1957", tw = measure(c, tag, 700, 30, T.sans, 8), rl = 140 * eOut(lin(t, LOGO + 0.5, LOGO + 0.85));
      text(c, tag, W / 2, 626, 700, 30, T.sans, { color: T.mustard, align: "center", track: 8 });
      hline(c, W / 2 - tw / 2 - 30 - rl, W / 2 - tw / 2 - 30, 615, T.mustard, 2); hline(c, W / 2 + tw / 2 + 30, W / 2 + tw / 2 + 30 + rl, 615, T.mustard, 2);
      c.globalAlpha = sm(lin(t, LOGO + 0.6, LOGO + 0.85)) * 0.85;
      text(c, "LICENSED LAPSE OUTFITTERS", W / 2, 668, 700, 24, T.sans, { color: T.soft, align: "center", track: 9 });
      c.globalAlpha = 1;
      // fine print: first line enters at the bottom of the window, the last one stops in its middle
      if (t >= fp.a) {
        const k = lin(t, fp.a, fp.b), oy = (WH + 10) - k * (lastY + WH + 10 - WH / 2 - 8);
        wc.globalCompositeOperation = "source-over"; wc.clearRect(0, 0, WW, WH); wc.drawImage(strip, 0, oy - 20);
        const m = wc.createLinearGradient(0, 0, 0, WH); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(0.22, "rgba(0,0,0,1)"); m.addColorStop(0.78, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
        wc.globalCompositeOperation = "destination-in"; wc.fillStyle = m; wc.fillRect(0, 0, WW, WH); wc.globalCompositeOperation = "source-over";
        c.globalAlpha = sm(lin(t, fp.a, fp.a + 0.1)); c.drawImage(win, WX, WY); c.globalAlpha = 1;
      }
    }
    grain(c, 0.09);
    return present(sm(lin(t, 0, 0.25)));
  };
  const cues: Cue[] = [
    { t: 0.0, s: "music", duck: [[0.75, 2.95], [3.55, 5.3]], fade: [5.2, 5.75], rms_db: -26 },
    { t: LOGO, s: "logo", g: 0.55 },
  ];
  return { name: "ad", dur: 8.0, frame, cues, checks: [0.2, 1.2, 2.2, 3.5, 4.3, 5.2, 5.75, 5.95, 6.3, 6.9, 7.9] };
}

// ================================================================ device inserts
// Field Band: the guides' professional unit. Neutral greys, white contacts, red target; no brand orange, no green terminal.
const FB = { bg: "#0B0F11", panel: "#10161A", grid: "rgba(190,198,200,0.07)", ring: "rgba(190,198,200,0.24)", ink: "#DCDFDC", soft: "rgba(220,223,220,0.55)",
  faint: "rgba(220,223,220,0.30)", white: "#F1F1EC", red: "#E2483A", amber: "#C9A24A", mono: "JetBrains Mono" };
function fieldbandSeg(): Seg {
  const c = work.ctx, r = rng(31);
  const MX = 460, MY = 116, MW = 1000, MH = 930, CX = 960, CY = 520, PM = 30;   // map rect, self position, px per metre
  // static map: terrain blobs, reed ticks, 5 m grid, range rings
  const map = layer(), m = map.ctx;
  m.fillStyle = FB.bg; m.fillRect(0, 0, W, H);
  m.save(); rr(m, MX, MY, MW, MH, 14); m.clip(); m.fillStyle = FB.panel; m.fillRect(MX, MY, MW, MH);
  for (let i = 0; i < 9; i++) {
    const x = MX + r() * MW, y = MY + r() * MH, rx = 80 + r() * 160, ry = 50 + r() * 110;
    m.fillStyle = "rgba(150,160,160,0.045)"; m.beginPath(); m.ellipse(x, y, rx, ry, r() * Math.PI, 0, Math.PI * 2); m.fill();
  }
  m.strokeStyle = "rgba(190,198,200,0.09)"; m.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    const x = MX + r() * MW, y = MY + r() * MH;
    for (let k = 0; k < 5; k++) { const dx = (r() - 0.5) * 28; m.beginPath(); m.moveTo(x + dx, y); m.lineTo(x + dx + (r() - 0.5) * 6, y - 8 - r() * 8); m.stroke(); }
  }
  m.fillStyle = FB.grid;
  for (let x = CX % (5 * PM); x < W; x += 5 * PM) if (x > MX && x < MX + MW) m.fillRect(x, MY, 1, MH);
  for (let y = CY % (5 * PM); y < H; y += 5 * PM) if (y > MY && y < MY + MH) m.fillRect(MX, y, MW, 1);
  m.strokeStyle = FB.ring; m.lineWidth = 2; m.setLineDash([6, 10]);
  for (const d of [5, 10, 15]) { m.beginPath(); m.arc(CX, CY, d * PM, 0, Math.PI * 2); m.stroke(); }
  m.setLineDash([]);
  for (const d of [5, 10]) text(m, `${d} m`, CX + d * PM * 0.71 + 8, CY - d * PM * 0.71 - 6, 400, 20, FB.mono, { color: FB.soft });
  text(m, "HDG 004°", MX + 24, MY + 40, 400, 20, FB.mono, { color: FB.soft });
  text(m, "SCALE 1 : 600", MX + MW - 24, MY + MH - 22, 400, 18, FB.mono, { color: FB.faint, align: "right" });
  m.restore();
  m.strokeStyle = "rgba(220,223,220,0.18)"; m.lineWidth = 2; rr(m, MX, MY, MW, MH, 14); m.stroke();
  // top bar
  drawMarkThrough(m, 76, 52, 19, FB.soft, FB.soft);
  text(m, "ATC  FIELD BAND", 112, 63, 700, 28, T.sans, { color: FB.soft, track: 5 });
  text(m, "UNIT 3 · REYES", 1860, 63, 700, 28, T.sans, { color: FB.soft, track: 4, align: "right" });
  hline(m, 40, 1880, 92, "rgba(220,223,220,0.14)", 2);
  // side panels
  text(m, "CONTACTS", 60, 160, 700, 24, T.sans, { color: FB.soft, track: 5 });
  text(m, "AIR", 1500, 160, 700, 24, T.sans, { color: FB.soft, track: 5 });
  text(m, "SPORE LOAD", 1500, 216, 700, 30, T.sans, { color: FB.ink, track: 1 });
  text(m, "HIGH", 1860, 216, 400, 30, FB.mono, { color: FB.amber, align: "right" });
  text(m, "MASK SEAL", 1500, 270, 700, 30, T.sans, { color: FB.ink, track: 1 });
  text(m, "SRS LINK  LIVE", 60, 1030, 700, 22, T.sans, { color: FB.faint, track: 4 });
  const dot = (x: number, y: number, rad: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill(); };
  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(map.cv, 0, 0);
    // header (blinks on the beep) and clock
    const blink = t >= 0.03 && t < 0.13;
    if (blink) { c.fillStyle = FB.ink; rr(c, 960 - 290, 26, 580, 52, 6); c.fill(); }
    text(c, "SPORE PROTOCOL // ID CHECK", 960, 66, 700, 38, T.sans, { color: blink ? FB.bg : FB.ink, align: "center", track: 4 });
    text(c, "17:15:32", 1500 - 40, 63, 400, 26, FB.mono, { color: FB.ink, align: "right" });
    // the target closes in from behind
    const d = 12 - 1.9 * (t / 1.2), ty = CY + d * PM, dm = Math.round(d);
    c.save(); rr(c, MX, MY, MW, MH, 14); c.clip();
    for (let k = 3; k >= 1; k--) { c.globalAlpha = 0.5 - k * 0.12; dot(CX + Math.sin(k) * 3, ty + k * 0.9 * PM, 6, FB.red); }
    const ph = (t * 1.5) % 1; c.globalAlpha = (1 - ph) * 0.8; c.strokeStyle = FB.red; c.lineWidth = 3; c.beginPath(); c.arc(CX, ty, 16 + 34 * ph, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 1; dot(CX, ty, 15, FB.red);
    text(c, "TAG 01", CX + 30, ty + 2, 700, 34, T.sans, { color: FB.red, track: 2 });
    text(c, `${dm} m`, CX + 30, ty + 30, 400, 22, FB.mono, { color: FB.red });
    // Knox, 3 m ahead
    const ky = CY - 3 * PM + Math.sin(t * 5) * 1.5;
    dot(CX, ky, 13, FB.white);
    text(c, "KNOX", CX + 28, ky + 2, 700, 34, T.sans, { color: FB.white, track: 2 });
    text(c, "3 m", CX + 28, ky + 30, 400, 22, FB.mono, { color: FB.soft });
    // self: heading chevron
    c.fillStyle = FB.ink; c.beginPath(); c.moveTo(CX, CY - 22); c.lineTo(CX + 18, CY + 18); c.lineTo(CX, CY + 8); c.lineTo(CX - 18, CY + 18); c.closePath(); c.fill();
    text(c, "REYES", CX - 30, CY + 12, 700, 26, T.sans, { color: FB.soft, track: 2, align: "right" });
    c.restore();
    // contact list
    const row = (y: number, col: string, name: string, dist: string, fill = true) => {
      c.fillStyle = col; c.beginPath(); c.arc(72, y - 10, 9, 0, Math.PI * 2); fill ? c.fill() : (c.lineWidth = 2, c.strokeStyle = col, c.stroke());
      text(c, name, 94, y, 700, 32, T.sans, { color: col, track: 1 }); text(c, dist, 420, y, 400, 22, FB.mono, { color: col, align: "right" });
    };
    row(216, FB.white, "KNOX", "3 m AHEAD"); row(270, FB.red, "TAG 01", `${dm} m BEHIND`);
    row(340, FB.faint, "HOUND", "24 m", false); row(388, FB.faint, "PIKE", "30 m AHEAD", false);
    // mask seal: OPEN, flashing
    if (Math.floor(t * 4) % 2 === 0 || t < 0.25) text(c, "OPEN", 1860, 270, 400, 30, FB.mono, { color: FB.red, align: "right" });
    // spore haze over the whole screen: a faint yellow-brown tint with slow drifting patches
    c.fillStyle = "rgba(160,124,52,0.10)"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      const hx = 200 + i * 330 + Math.sin(i * 2.1 + t * 0.6) * 60, hy = 300 + (i % 3) * 260 + Math.cos(i + t * 0.5) * 40, R = 260 + (i % 2) * 120;
      const g = c.createRadialGradient(hx, hy, 0, hx, hy, R); g.addColorStop(0, "rgba(176,138,60,0.10)"); g.addColorStop(1, "rgba(176,138,60,0)");
      c.fillStyle = g; c.fillRect(hx - R, hy - R, R * 2, R * 2);
    }
    return present(1);
  };
  return { name: "fieldband", dur: 1.2, frame, cues: [{ t: 0.03, s: "fb_beep", g: 0.85 }], checks: [0.08, 0.6, 1.17] };
}

// Trip Band: the tourist unit, the friendly R1 consumer face. A priority alert slams in, still cheerful.
function tripbandSeg(): Seg {
  const c = work.ctx, r = rng(57);
  const MX = 60, MY = 140, MW = 1800, MH = 900;
  const base = layer(), m = base.ctx;
  { const g = m.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1C3B40"); g.addColorStop(1, T.night); m.fillStyle = g; m.fillRect(0, 0, W, H); }
  // top bar: cream pill with the mark, greeting, clock
  m.fillStyle = T.ink; rr(m, 60, 34, 330, 78, 39); m.fill();
  m.fillStyle = T.accent; m.beginPath(); m.arc(100, 73, 27, 0, Math.PI * 2); m.fill();
  drawMarkThrough(m, 100, 73, 13, T.ink, T.ink);
  text(m, "TRIP BAND", 142, 90, 400, 48, T.cond, { color: T.night, track: 3 });
  text(m, "Hi, Harlan!", 420, 88, 700, 36, T.sans, { color: T.soft, track: 1 });
  text(m, "17:41", 1860, 90, 700, 46, T.sans, { color: T.ink, align: "right", track: 2 });
  m.strokeStyle = T.ink; m.lineWidth = 3; rr(m, 1620, 58, 62, 30, 8); m.stroke(); m.fillStyle = T.ink; rr(m, 1626, 64, 36, 18, 4); m.fill(); m.fillRect(1684, 67, 5, 12);
  text(m, "LIVE MAP", 1590, 84, 700, 26, T.sans, { color: T.mustard, track: 4, align: "right" });
  // map: soft rounded land and water shapes, round trees, a dotted trip path
  m.save(); rr(m, MX, MY, MW, MH, 44); m.clip(); m.fillStyle = "#21454B"; m.fillRect(MX, MY, MW, MH);
  m.strokeStyle = "#173236"; m.lineCap = "round"; m.lineJoin = "round"; m.lineWidth = 130;
  m.beginPath(); m.moveTo(MX - 50, 330); m.bezierCurveTo(500, 260, 760, 520, 1100, 470); m.bezierCurveTo(1450, 420, 1600, 230, 1950, 300); m.stroke();
  m.lineWidth = 90; m.beginPath(); m.moveTo(380, 1100); m.bezierCurveTo(420, 900, 300, 760, 520, 600); m.stroke();
  m.fillStyle = "#2A5157";
  for (const [x, y, rx, ry] of [[980, 760, 300, 170], [1500, 760, 220, 140], [400, 880, 160, 90]]) { m.beginPath(); m.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); m.fill(); }
  m.fillStyle = "#2E5E63";
  for (let i = 0; i < 26; i++) { const x = MX + 40 + r() * (MW - 80), y = MY + 40 + r() * (MH - 80); if (Math.abs(y - 460) < 80) continue; m.beginPath(); m.arc(x, y, 14 + r() * 14, 0, Math.PI * 2); m.fill(); }
  m.fillStyle = "#3B6B6E"; rr(m, 940, 650, 70, 54, 10); m.fill(); m.beginPath(); m.moveTo(930, 652); m.lineTo(975, 616); m.lineTo(1020, 652); m.closePath(); m.fill();   // the little shack
  m.strokeStyle = "rgba(226,207,165,0.35)"; m.lineWidth = 7; m.setLineDash([2, 18]);
  m.beginPath(); m.moveTo(200, 1060); m.bezierCurveTo(420, 980, 700, 1000, 960, 900); m.stroke(); m.setLineDash([]);
  m.restore();
  const pill = (s: string, x: number, y: number, fg: string, bgc: string, size = 30) => {
    const w = measure(c, s, 700, size, T.sans, 3) + 36; c.fillStyle = bgc; rr(c, x - w / 2, y - size * 0.95, w, size * 1.35, size * 0.68); c.fill();
    text(c, s, x, y, 700, size, T.sans, { color: fg, align: "center", track: 3 });
  };
  const dot = (x: number, y: number, rad: number, col: string, ring: string) => {
    c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.arc(x, y + 5, rad + 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = ring; c.beginPath(); c.arc(x, y, rad + 6, 0, Math.PI * 2); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
  };
  const SLAM = 0.55, HIT = 0.74;
  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(base.cv, 0, 0);
    const kA = lin(t, SLAM, HIT);
    if (kA > 0) { c.save(); rr(c, MX, MY, MW, MH, 44); c.clip(); c.fillStyle = `rgba(15,34,38,${0.4 * sm(kA)})`; c.fillRect(MX, MY, MW, MH); c.restore(); }
    const bob = (p: number) => Math.sin(t * 4 + p) * 3;
    // you, two guides (white), and the red one next to Hound
    dot(960, 880 + bob(0), 20, T.mustard, T.ink); pill("YOU", 960, 958 + bob(0), T.night, T.ink, 26);
    dot(700, 720 + bob(1), 20, "#F4EFE4", "rgba(244,239,228,0.35)"); pill("KNOX", 700, 790 + bob(1), T.night, T.ink);
    dot(1240, 770 + bob(2), 20, "#F4EFE4", "rgba(244,239,228,0.35)"); pill("HOUND", 1240, 840 + bob(2), T.night, T.ink);
    const rx = 1335, ry = 700 + bob(3), ph = (t * (kA > 0 ? 2.2 : 1.4)) % 1;
    c.strokeStyle = "#E5483B"; c.lineWidth = 5; c.globalAlpha = (1 - ph) * 0.8; c.beginPath(); c.arc(rx, ry, 26 + 46 * ph, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
    dot(rx, ry, 22, "#E5483B", "rgba(229,72,59,0.35)");
    // the alert card drops in from the top with a bounce
    if (t >= SLAM) {
      const k = eBack(kA), y0 = 170, x0 = 330, cw = 1260, ch = 400, dy = -620 * (1 - k), s = 1 + 0.12 * (1 - sm(kA));
      c.save(); c.translate(W / 2, y0 + ch / 2 + dy); c.scale(s, s); c.translate(-W / 2, -(y0 + ch / 2));
      c.shadowColor = "rgba(0,0,0,0.45)"; c.shadowBlur = 40; c.shadowOffsetY = 16; c.fillStyle = T.accent; rr(c, x0, y0, cw, ch, 44); c.fill();
      c.shadowColor = "transparent"; c.strokeStyle = T.ink; c.lineWidth = 5; rr(c, x0 + 16, y0 + 16, cw - 32, ch - 32, 32); c.stroke();
      // label: a little bell, PRIORITY ALERT
      const lw = measure(c, "PRIORITY ALERT", 700, 30, T.sans, 4) + 90; c.fillStyle = T.ink; rr(c, x0 + 50, y0 + 46, lw, 54, 27); c.fill();
      c.fillStyle = T.accent; c.beginPath(); c.arc(x0 + 84, y0 + 70, 11, Math.PI, 0); c.lineTo(x0 + 98, y0 + 84); c.lineTo(x0 + 70, y0 + 84); c.closePath(); c.fill();
      c.beginPath(); c.arc(x0 + 84, y0 + 88, 4, 0, Math.PI * 2); c.fill();
      text(c, "PRIORITY ALERT", x0 + 112, y0 + 84, 700, 30, T.sans, { color: T.night, track: 4 });
      printText(c, "RED IS IT.", W / 2, y0 + 300, 230, T.cond, T.ink, T.night, { align: "center", track: 6 });
      c.fillStyle = T.ink; rr(c, x0 + cw - 230, y0 + 46, 170, 54, 27); c.fill();
      text(c, "GOT IT!", x0 + cw - 145, y0 + 84, 700, 30, T.sans, { color: T.accent, align: "center", track: 3 });
      c.restore();
    }
    return present(1, 1, shake(t, HIT, 7), shake(t, HIT + 0.03, 5));
  };
  return { name: "tripband", dur: 2.0, frame, cues: [{ t: SLAM - 0.04, s: "whoosh", g: 0.4 }, { t: HIT - 0.01, s: "trip_chime", g: 0.9 }], checks: [0.3, 0.68, 0.9, 1.97] };
}

// ================================================================ DEATH ROW (FILE 001) · --ep f001
// The same R1 templates, re-framed for a serious episode: ATC's own Guide Team 04 went into the Greyrock Island Penitentiary Lapse on an
// artifact retrieval and never came out; the client, Daniel Cole (brother of Team 04's Eli Cole), goes in with the search team.
// No jokes, no prices, no sound logo (a quiet low tone at most). The swamp ground becomes the island at night.
// Ad poster: concepts/brand/ad_f001_src_1.png (gpt-image-2). Announcer: audio/vo/f001/ANNOUNCER_ad_{1,2}.wav (eleven_v3, ANNOUNCER voice),
// mixed into seg_ad at 0.8 s and 3.6 s with the low pad ducked under both lines.
const F001_ID = "ATC-0613-R";
// ground: night sea along the bottom, a far islet on the left, the penitentiary island on the right (ridge, cellhouse, tower), near rocks
function island(ctx: SKRSContext2D, far: string, near: string, y0: number, moon: string | null = null, seed = 4) {
  const r = rng(seed), wl = y0 + 52;
  if (moon) { ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(W * 0.5, wl, 150, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = far;
  ctx.beginPath(); ctx.moveTo(60, wl); ctx.quadraticCurveTo(210, wl - 30, 380, wl); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1180, wl);
  for (const [x, y] of [[1260, 10], [1340, 26], [1420, 48], [1500, 60], [1600, 68], [1700, 66], [1790, 54], [1860, 42], [1920, 36]]) ctx.lineTo(x, wl - y);
  ctx.lineTo(W, wl); ctx.closePath(); ctx.fill();
  ctx.fillRect(1480, wl - 110, 250, 50); ctx.fillRect(1494, wl - 120, 222, 12);   // cellhouse block and its roof step
  ctx.fillRect(1744, wl - 158, 30, 100);                                           // tower
  ctx.beginPath(); ctx.moveTo(1738, wl - 158); ctx.lineTo(1759, wl - 176); ctx.lineTo(1780, wl - 158); ctx.closePath(); ctx.fill();
  ctx.fillStyle = near;
  for (let row = 0; row < 2; row++) for (let x = 1496; x < 1718; x += 17) ctx.fillRect(x, wl - 100 + row * 20, 5, 9);
  ctx.fillRect(1755, wl - 148, 8, 10);
  ctx.fillRect(0, wl, W, H - wl);
  ctx.fillStyle = far;
  for (let i = 0; i < 26; i++) { const yy = wl + 6 + r() * (H - wl - 10), xx = r() * W; ctx.fillRect(xx, yy, 30 + r() * 120, 2); }
  if (moon) {   // moonlight on the water
    ctx.save(); ctx.fillStyle = moon; ctx.globalAlpha = 0.35;
    for (let i = 0; i < 9; i++) { const yy = wl + 8 + i * 7, ww = 220 - i * 18 + r() * 30; ctx.fillRect(W / 2 - ww / 2 + (r() - 0.5) * 30, yy, ww, 2); }
    ctx.restore();
  }
  const rock = (x0: number, x1: number, h: number) => {
    ctx.beginPath(); ctx.moveTo(x0, H); ctx.lineTo(x0, wl + 6);
    for (let k = 1; k < 7; k++) ctx.lineTo(x0 + (x1 - x0) * k / 7, wl + 4 - h * Math.sin(Math.PI * k / 7) * (0.7 + r() * 0.5));
    ctx.lineTo(x1, wl + 6); ctx.lineTo(x1, H); ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = near; rock(-40, 250, 80); rock(170, 400, 34); rock(960, 1100, 12); rock(1660, 1960, 60);
}
const SAND_MOON = "rgba(226,207,165,0.85)";

// ---------------------------------------------------------------- A · ad (8 s): one poster, two framings, then the logo
const FINE_PRINT_F001 = [
  "Anomaly Travel Co. is a licensed lapse outfitter. Lapse entry is subject to licence conditions and may be withdrawn without notice.",
  "Search and recovery is undertaken at the discretion of the lead guide. Recovery of persons, living or deceased, is not guaranteed.",
  "Next of kin may accompany a recovery team only by written request, and at their own risk.",
  "Anomalous objects found during a recovery may be left in place until they are assessed. Do not touch or carry them.",
  "Beacon logs recovered during a search are held by Anomaly Travel Co. and released to next of kin on request.",
  "Licensed lapse outfitter since 1957.",
  "A work of fiction.",
];
function adF001(img: Image): Seg {
  const c = work.ctx;
  const vig = layer(); { const v = vig.ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, "rgba(10,25,28,0)"); v.addColorStop(1, "rgba(10,25,28,0.55)"); vig.ctx.fillStyle = v; vig.ctx.fillRect(0, 0, W, H); }
  const logo = retroBase(T); island(logo.ctx, T.panel, T.night, 960, SAND_MOON);
  const FS = 21, LH = 27, WX = 360, WW = 1200, WY = 700, WH = 150;
  const fl: string[] = []; for (const p of FINE_PRINT_F001) fl.push(...wrap(c, p, WW - 40, 700, FS, T.sans));
  const strip = createCanvas(WW, fl.length * LH + 20), sc = strip.getContext("2d");
  fl.forEach((l, i) => text(sc, l, WW / 2, 20 + i * LH, 700, FS, T.sans, { color: T.soft, align: "center" }));
  const win = createCanvas(WW, WH), wc = win.getContext("2d");
  const lastY = 20 + (fl.length - 1) * LH, fp = { a: 6.45, b: 7.6 };
  const pic = (s: number, fx: number, fy: number, dx: number) => {
    c.save(); c.translate(fx + dx, fy); c.scale(s, s); c.translate(-fx, -fy); c.drawImage(img, 0, 0, W, H); c.restore(); c.drawImage(vig.cv, 0, 0);
  };
  const rise = (t: number, a: number) => { const k = lin(t, a, a + 0.32); c.globalAlpha = sm(k); return (1 - eOut(k)) * 14; };
  const LOGO = 5.55;   // no sound logo here: the mark draws in silently, one low tone under it
  const frame = (t: number) => {
    c.globalAlpha = 1; c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    // framing 1: slow push-in on the column of guides climbing from the shore
    if (t < 3.8) {
      pic(1 + 0.02 * t, 760, 760, 0);
      let d = rise(t, 0.65); printText(c, "WHEN SOMEONE", 96, 190 + d, 140, T.cond, T.ink, T.night, { track: 3, maxW: 960 });
      d = rise(t, 1.35); printText(c, "DOESN’T COME BACK,", 96, 334 + d, 140, T.cond, T.ink, T.night, { track: 3, maxW: 960 });
      c.globalAlpha = 1;
    }
    // framing 2 dissolves in: closer, drifting up the path toward the cellhouse
    const k2 = sm(lin(t, 3.25, 3.75));
    if (k2 > 0 && t < 5.7) {
      c.globalAlpha = k2; pic(1.24 + 0.04 * lin(t, 3.25, 5.7), 1240, 440, 40 - 90 * lin(t, 3.25, 5.7));
      const base = k2;
      let d = rise(t, 3.62); c.globalAlpha *= base; printText(c, "WE GO IN", 96, 200 + d, 140, T.cond, T.ink, T.night, { track: 3 });
      d = rise(t, 4.0); c.globalAlpha *= base; printText(c, "AFTER THEM.", 96, 344 + d, 140, T.cond, T.ink, T.night, { track: 3, maxW: 760 });
      c.globalAlpha = sm(lin(t, 4.55, 4.85)) * base;
      drawMarkThrough(c, 136, 474, 34, T.ink, T.accent);
      text(c, "ANOMALY TRAVEL CO.", 196, 488, 700, 40, T.sans, { color: T.ink, track: 5 });
      text(c, "SEARCH & RECOVERY", 198, 526, 700, 26, T.sans, { color: T.soft, track: 6 });
      c.globalAlpha = 1;
    }
    // logo lockup, as in episode 1, on the night island
    const kl = sm(lin(t, 5.3, 5.6));
    if (kl > 0) {
      c.globalAlpha = kl; c.drawImage(logo.cv, 0, 0); c.globalAlpha = 1;
      markAnim(c, W / 2, 300, 110, eOut(lin(t, LOGO - 0.05, LOGO + 0.4)), lin(t, LOGO + 0.36, LOGO + 0.52));
      let d = rise(t, LOGO + 0.25); printText(c, "ANOMALY TRAVEL CO.", W / 2, 560 + d, 150, T.cond, T.ink, T.night, { align: "center", track: 6 });
      c.globalAlpha = sm(lin(t, LOGO + 0.5, LOGO + 0.75));
      const tag = "EST. 1957", tw = measure(c, tag, 700, 30, T.sans, 8), rl = 140 * eOut(lin(t, LOGO + 0.5, LOGO + 0.85));
      text(c, tag, W / 2, 626, 700, 30, T.sans, { color: T.mustard, align: "center", track: 8 });
      hline(c, W / 2 - tw / 2 - 30 - rl, W / 2 - tw / 2 - 30, 615, T.mustard, 2); hline(c, W / 2 + tw / 2 + 30, W / 2 + tw / 2 + 30 + rl, 615, T.mustard, 2);
      c.globalAlpha = sm(lin(t, LOGO + 0.6, LOGO + 0.85)) * 0.85;
      text(c, "LICENSED LAPSE OUTFITTERS", W / 2, 668, 700, 24, T.sans, { color: T.soft, align: "center", track: 9 });
      c.globalAlpha = 1;
      if (t >= fp.a) {
        const k = lin(t, fp.a, fp.b), oy = (WH + 10) - k * (lastY + WH + 10 - WH / 2 - 8);
        wc.globalCompositeOperation = "source-over"; wc.clearRect(0, 0, WW, WH); wc.drawImage(strip, 0, oy - 20);
        const m = wc.createLinearGradient(0, 0, 0, WH); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(0.22, "rgba(0,0,0,1)"); m.addColorStop(0.78, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
        wc.globalCompositeOperation = "destination-in"; wc.fillStyle = m; wc.fillRect(0, 0, WW, WH); wc.globalCompositeOperation = "source-over";
        c.globalAlpha = sm(lin(t, fp.a, fp.a + 0.1)); c.drawImage(win, WX, WY); c.globalAlpha = 1;
      }
    }
    grain(c, 0.09);
    return present(sm(lin(t, 0, 0.35)));
  };
  const cues: Cue[] = [
    { t: 0.0, s: "pad", duck: [[0.75, 2.75], [3.55, 5.45]], fade: [7.3, 7.97], rms_db: -30, attack: 0.6 },
    { t: 0.0, s: "file", f: "audio/sfx/f001/amb_sea.wav", rms_db: -40, attack: 0.5, fade: [7.3, 7.97] },
    { t: 0.8, s: "vo", f: "audio/vo/f001/ANNOUNCER_ad_1.wav", peak_db: -3 },
    { t: 3.6, s: "vo", f: "audio/vo/f001/ANNOUNCER_ad_2.wav", peak_db: -3 },
    { t: LOGO + 0.5, s: "tone", f: 73.42, g: 0.3 },
  ];
  return { name: "ad", dur: 8.0, frame, cues, checks: [0.2, 1.2, 2.2, 3.5, 4.3, 5.2, 5.95, 6.9, 7.9] };
}

// ---------------------------------------------------------------- B · booking (10 s): episode 1's animation; fades out instead of shrinking
function bookingF001(photo: Image | null): Seg {
  const { cv: bg, ctx: b } = retroBase(T); island(b, T.panel, T.night, 990); headerR1(b, T, "BOOKING CONFIRMATION", F001_ID);
  const ax = 1360, ay = 222, aw = 440, ah = 560;
  // COLE's portrait is a tight head shot: no extra zoom, so the whole head fits the arch
  const ph = layer(); posterPhoto(ph.ctx, photo, ax, ay, aw, ah, [T.night, "#2E5E63", T.accent, T.ink], "arch", 0.36, 1.0);
  ph.ctx.strokeStyle = T.ink; ph.ctx.lineWidth = 4; clipShape(ph.ctx, "arch", ax, ay, aw, ah); ph.ctx.stroke();
  const st = layer(); roundStamp(st.ctx, T, "CONFIRMED", `BOOKING ${F001_ID}`, "ANOMALY TRAVEL CO.", 1222, 548, 96, T.accent, -0.2);
  const c = work.ctx;
  const L1 = "GREYROCK ISLAND", L2 = "PENITENTIARY LAPSE", s1 = fit(c, L1, 400, 232, T.cond, 1160), s2 = fit(c, L2, 400, 92, T.cond, 980, 18);
  const share = [0.56, 0.44];
  const cols = [
    { label: "SERVICE", value: "SEARCH & RECOVERY — GUIDE TEAM 04 (4)", brk: "GUIDE", a: 2.75, b: 3.75 },
    { label: "GUIDES", value: "KNOX · FUSE · REYES · MILLER", brk: "", a: 3.95, b: 4.7 },
  ].map((f, i) => {
    const x = 120 + 1150 * share.slice(0, i).reduce((p, q) => p + q, 0), cw = 1150 * share[i];
    const k = f.brk ? f.value.indexOf(" " + f.brk) : -1;   // break the service line before "GUIDE TEAM", not before "(4)"
    const lines = k > 0 ? [f.value.slice(0, k), f.value.slice(k + 1)] : wrap(c, f.value, cw - 30, 700, 42, T.sans);
    return { ...f, x, cw, lines, size: lines.map(l => fit(c, l, 700, 42, T.sans, cw - 24)) };
  });
  const REQ = "“I go in with you. I’ll know him.”", rx1 = 1280, sReq = fit(c, REQ, 400, 56, T.cond, rx1 - 200, 1);
  const FINE = "Team 04 original trip ATC-0598 · artifact retrieval · client offshore";
  const t1 = { ribbon: 5.3, reqA: 5.75, reqB: 6.95, stamp: 7.3, hit: 7.46, out: 9.2 };
  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(bg, 0, 0);
    const fade = (a: number, d = 0.15) => { c.globalAlpha = sm(lin(t, a, a + d)); };
    if (t >= 0.5) { fade(0.5); rlabel(c, T, "DESTINATION", 120, 250); c.globalAlpha = 1; }
    if (t >= 0.6) {
      const s = typed(L1, t, 0.6, 1.35), w = printText(c, s, 116, 452, s1, T.cond, T.ink, T.accent, {});
      if (typing(t, 0.6, 1.35)) cursor(c, 116 + w, 452, s1 * 0.8);
    }
    if (t >= 1.35) {
      const s = typed(L2, t, 1.35, 1.75), w = text(c, s, 122, 552, 400, s2, T.cond, { color: T.mustard, track: 18 });
      if (typing(t, 1.35, 1.75)) cursor(c, 122 + w, 552, s2);
    }
    if (t >= 1.8) {
      const k = eOut(lin(t, 1.8, 2.25)); c.save(); c.beginPath(); c.rect(0, ay + ah - ah * k - 4, W, ah * k + 8); c.clip();
      c.globalAlpha = sm(lin(t, 1.8, 2.0)); c.drawImage(ph.cv, 0, 0); c.restore(); c.globalAlpha = 1;
    }
    if (t >= 2.0) { fade(2.0); rlabel(c, T, "CLIENT · NEXT OF KIN", ax, 846); c.globalAlpha = 1; }
    if (t >= 2.1) {
      const s = typed("DANIEL COLE", t, 2.1, 2.55), w = text(c, s, ax, 920, 400, 72, T.cond, { color: T.ink, track: 2 });
      if (typing(t, 2.1, 2.55)) cursor(c, ax + w, 920, 72);
    }
    for (const f of cols) {
      if (t < f.a - 0.05) continue;
      fade(f.a - 0.05); rlabel(c, T, f.label, f.x, 628); c.globalAlpha = 1;
      let left = Math.round(f.value.length * lin(t, f.a, f.b));
      f.lines.forEach((l, j) => {
        if (left <= 0) return;
        const s = l.slice(0, left); left -= l.length + 1;
        const w = text(c, s, f.x, 680 + j * 46, 700, f.size[j], T.sans, { color: T.ink });
        if (typing(t, f.a, f.b) && (left <= 0 || j === f.lines.length - 1)) cursor(c, f.x + w, 680 + j * 46, f.size[j]);
      });
    }
    if (t >= t1.ribbon) {
      const dx = -1400 * (1 - eBack(lin(t, t1.ribbon, t1.ribbon + 0.38))), y = 786, h = 116, x0 = 96;
      c.save(); c.translate(dx, 0);
      c.fillStyle = T.mustard; c.beginPath(); c.moveTo(x0, y); c.lineTo(rx1, y); c.lineTo(rx1 - 26, y + h / 2); c.lineTo(rx1, y + h);
      c.lineTo(x0, y + h); c.lineTo(x0 + 26, y + h / 2); c.closePath(); c.fill();
      text(c, "SPECIAL REQUEST", 150, y + 38, 700, 24, T.sans, { color: T.night, track: 3.5 });
      const s = typed(REQ, t, t1.reqA, t1.reqB), w = text(c, s, 150, y + 94, 400, sReq, T.cond, { color: T.night, track: 1 });
      if (typing(t, t1.reqA, t1.reqB)) { c.fillStyle = T.night; c.fillRect(150 + w + 5, y + 94 - sReq * 0.72, 4, sReq * 0.8); }
      c.restore();
    }
    if (t >= t1.stamp) {
      const k = lin(t, t1.stamp, t1.hit), s = 1 + 0.9 * (1 - eIn(k));
      c.save(); c.globalAlpha = 0.25 + 0.75 * k; c.translate(1222, 548); c.scale(s, s); c.translate(-1222, -548); c.drawImage(st.cv, 0, 0); c.restore();
    }
    if (t >= 7.7) { c.globalAlpha = sm(lin(t, 7.7, 8.0)); dtext(c, FINE, 120, 1062, 400, 18, T.sans, { color: T.soft, track: 0.8 }); c.globalAlpha = 1; }
    grain(c, 0.09);
    const sIn = 1.035 - 0.035 * eOut(lin(t, 0, 0.6)), sx = shake(t, t1.hit, 5), sy = shake(t, t1.hit + 0.03, 4);
    return present(sm(lin(t, 0, 0.5)) * (1 - sm(lin(t, t1.out, 9.97))), sIn, (W / 2) * (1 - sIn) + sx, (H / 2) * (1 - sIn) + sy);
  };
  const cues: Cue[] = [
    { t: 0.0, s: "pad", fade: [9.2, 9.97], rms_db: -38, attack: 0.8 },
    { t: 0.0, s: "whoosh", g: 0.45 },
    { t: 0.6, s: "typing", len: 1.15, off: 0.0, g: 0.55 }, { t: 2.1, s: "typing", len: 0.45, off: 1.1, g: 0.55 },
    { t: 2.75, s: "typing", len: 1.0, off: 1.6, g: 0.55 }, { t: 3.95, s: "typing", len: 0.75, off: 0.4, g: 0.55 },
    { t: 5.27, s: "whoosh", g: 0.3, p: -0.3 }, { t: 5.75, s: "typing", len: 1.2, off: 0.7, g: 0.55 },
    { t: t1.hit - 0.02, s: "stamp", g: 0.75 },
  ];
  return { name: "booking", dur: 10.0, frame, cues, checks: [0.3, 1.0, 2.4, 3.4, 4.6, 6.4, 7.3, 8.5, 9.5, 9.95] };
}

// ---------------------------------------------------------------- D · trip summary (12 s): episode 1's template, no prices
function summaryF001(): Seg {
  const { cv: bg, ctx: b } = retroBase(T); island(b, T.panel, T.night, 990); headerR1(b, T, "TRIP SUMMARY", F001_ID);
  const c = work.ctx;
  const outcomes: (Outcome & { at: number })[] = [
    { label: "CLIENT", status: "RETURNED", kind: "ok", detail: "Daniel Cole", at: 0.6 },
    { label: "OBJECTIVE", status: "RECOVERED", kind: "ok", detail: "Guide Team 04 · 4 of 4 · deceased", at: 1.6 },
    { label: "GUIDES", status: "RETURNED", kind: "ok", detail: "Knox · Fuse · Reyes · Miller (wounded)", at: 2.6 },
  ];
  // what came out and what stayed: label in its status colour (sage = recovered, slate = left behind), then the item
  const items: { label: string; kind: Outcome["kind"]; value: string; detail: string; at: number }[] = [
    { label: "RECOVERED", kind: "ok", value: "Team 04 beacon", detail: "Local log intact", at: 4.0 },
    { label: "LEFT IN PLACE", kind: "lost", value: "Transfer shackles", detail: "CLASS unassessed", at: 5.4 },
  ];
  const BX = 740, RX = 1800, X0 = 120, STEP = 200, Y0 = 226, SX = 1090, SY = 816, STAMP_R = 118;
  const t1 = { stamp: 8.2, hit: 8.36 };
  const fade = (t: number, a: number, d = 0.15) => { c.globalAlpha = sm(lin(t, a, a + d)); };
  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(bg, 0, 0);
    const dk = eOut(lin(t, 0.3, 0.9)); c.globalAlpha = 0.5; c.fillStyle = T.mustard; c.fillRect(690, 222, 2, 690 * dk); c.globalAlpha = 1;
    outcomes.forEach((o, i) => {
      const y = Y0 + i * STEP, col = statusColor(T, o.kind);
      if (t >= o.at) { fade(t, o.at); rlabel(c, T, o.label, X0, y); }
      if (t >= o.at + 0.1) {
        const k = lin(t, o.at + 0.1, o.at + 0.28); c.globalAlpha = sm(k);
        text(c, o.status, X0 - 2, y + 12 + 96 + (1 - eOut(k)) * 10, 400, 112, T.cond, { color: col, maxW: 540, track: 2 });
      }
      if (t >= o.at + 0.25) { fade(t, o.at + 0.25); dtext(c, o.detail, X0, y + 12 + 96 + 46, 700, 34, T.sans, { color: T.soft, maxW: 548 }); }
      c.globalAlpha = 1;
    });
    if (t >= 3.6) {
      fade(t, 3.6); rlabel(c, T, "ITEMS", BX, 246);
      hline(c, BX, BX + (RX - BX) * eOut(lin(t, 3.6, 4.0)), 262, T.mustard, 2); c.globalAlpha = 1;
    }
    let y = 262;
    items.forEach(f => {
      if (t >= f.at) {
        fade(t, f.at); rlabel(c, T, f.label, BX, y + 46, { color: statusColor(T, f.kind) }); c.globalAlpha = 1;
      }
      if (t >= f.at + 0.25) {
        fade(t, f.at + 0.25, 0.2); text(c, f.value, BX, y + 108, 700, 52, T.sans, { color: T.ink, maxW: RX - BX });
        c.globalAlpha = 1;
      }
      if (t >= f.at + 0.5) { fade(t, f.at + 0.5, 0.2); text(c, f.detail, BX, y + 156, 700, 36, T.sans, { color: T.soft, maxW: RX - BX }); c.globalAlpha = 1; }
      y += 186;
      if (t >= f.at) { c.globalAlpha = sm(lin(t, f.at, f.at + 0.3)); hline(c, BX, RX, y, T.rule); c.globalAlpha = 1; }
    });
    if (t >= 7.7) { fade(t, 7.7); rlabel(c, T, "CONTRACT", BX, y + 74); c.globalAlpha = 1; }
    if (t >= t1.stamp) {
      const k = lin(t, t1.stamp, t1.hit), s = 1 + 0.9 * (1 - eIn(k));
      c.save(); c.globalAlpha = 0.25 + 0.75 * k; c.translate(SX, SY); c.scale(s, s); c.translate(-SX, -SY);
      roundStamp(c, T, "COMPLETE", "CONTRACT", F001_ID, SX, SY, STAMP_R, T.ok, -0.1, 21); c.restore();
    }
    c.globalAlpha = 1; grain(c, 0.09);
    return present(sm(lin(t, 0, 0.5)), 1, shake(t, t1.hit, 4), shake(t, t1.hit + 0.03, 3));
  };
  const tick = (t: number, len = 0.18, off = 0.3): Cue => ({ t, s: "typing", len, off, g: 0.4 });
  const cues: Cue[] = [
    { t: 0.0, s: "pad", rms_db: -38, attack: 1.0 },
    { t: 0.0, s: "whoosh", g: 0.4 },
    ...outcomes.map((o, i) => tick(o.at + 0.1, 0.2, 0.2 + i * 0.5)),
    ...items.flatMap((f, i) => [tick(f.at + 0.25, 0.22, 1.0 + i * 0.3), tick(f.at + 0.5, 0.2, 1.8 + i * 0.2)]),
    { t: t1.hit - 0.02, s: "stamp", g: 0.7 }, { t: t1.hit + 0.05, s: "tone", f: 73.42, g: 0.3 },
  ];
  return { name: "summary", dur: 12.0, frame, cues, checks: [0.4, 1.9, 2.9, 4.6, 6.2, 8.3, 9.0, 11.9] };
}

// ---------------------------------------------------------------- E · customer review (6 s): no stars, a quiet card
function reviewF001(): Seg {
  const { cv: bg, ctx: b } = retroBase(T); island(b, T.panel, T.night, 985); headerR1(b, T, "CUSTOMER REVIEW", F001_ID);
  const c = work.ctx;
  const quote = "My brother Eli tried twelve times to reach that door. You brought him through it.";      // names Eli: "he" read as the client himself (Gemini review 2026-11-29)
  const lines = ["“MY BROTHER ELI TRIED TWELVE TIMES", "TO REACH THAT DOOR.", "YOU BROUGHT HIM THROUGH IT.”"], LHQ = 100;      // the quote above, as it is laid out
  const QY = 520 - (lines.length - 1) * LHQ / 2, AY = QY + (lines.length - 1) * LHQ + 96;
  const author = "— D. COLE";
  const frame = (t: number) => {
    c.globalAlpha = 1; c.drawImage(bg, 0, 0);
    lines.forEach((l, i) => {
      const a = 0.7 + i * 0.7; if (t < a) return;
      const k = lin(t, a, a + 0.5); c.globalAlpha = sm(k);
      printText(c, l, W / 2, QY + i * LHQ + (1 - eOut(k)) * 10, 92, T.cond, T.ink, T.night, { align: "center", track: 1 });
      c.globalAlpha = 1;
    });
    const aa = 0.7 + lines.length * 0.7 + 0.3;
    if (t >= aa) { c.globalAlpha = sm(lin(t, aa, aa + 0.5)); text(c, author, W / 2, AY, 700, 38, T.sans, { color: T.soft, align: "center", track: 4 }); c.globalAlpha = 1; }
    grain(c, 0.09);
    return present(sm(lin(t, 0, 0.5)) * (1 - sm(lin(t, 5.3, 5.97))));
  };
  const cues: Cue[] = [
    { t: 0.0, s: "pad", rms_db: -36, attack: 1.0, fade: [5.3, 5.97] },
    { t: 0.7, s: "tone", f: 98.0, g: 0.22 },
  ];
  return { name: "review", dur: 6.0, frame, cues, checks: [0.5, 1.2, 2.2, 3.4, 5.0, 5.9] };
}

// ================================================================ run
const FILES: Record<string, string> = { ad: "seg_ad.mp4", booking: "seg_booking.mp4", summary: "seg_summary.mp4", review: "seg_review.mp4", fieldband: "insert_fieldband.mp4", tripband: "insert_tripband.mp4" };

async function build() {
  loadBrandFonts();
  if (F001) {   // client photo: COLE's portrait (episodes/file_001_deathrow/cast_ui.mjs -> scene/portraits/cole.png), treated like Harlan's
    const cole = path.join(ROOT, "scene", "portraits", "cole.png");
    let photo: Image | null = null;
    if (fs.existsSync(cole)) {   // the 264 px head shot sits right of centre: crop it to the head (x 86..264) so the arch centres the face
      const img = await loadImage(cole), cc = createCanvas(178, 264); cc.getContext("2d").drawImage(img, 86, 0, 178, 264, 0, 0, 178, 264);
      photo = cc as unknown as Image;
    }
    return [adF001(await loadImage(path.join(BRAND, "ad_f001_src_1.png"))), bookingF001(photo), summaryF001(), reviewF001()];
  }
  const photo = fs.existsSync(path.join(BRAND, "client_harlan_pike.png")) ? await loadImage(path.join(BRAND, "client_harlan_pike.png")) : null;
  return [adSeg(await loadImage(path.join(BRAND, "ad_R1_src_1.png")), await loadImage(path.join(BRAND, "ad_R1_src_2.png"))),
    bookingSeg(photo), summarySeg(), reviewSeg(photo), fieldbandSeg(), tripbandSeg()];
}

function writeAudio(segs: Seg[]) {
  fs.mkdirSync(AUD, { recursive: true });
  const cues = Object.fromEntries(segs.map(s => [s.name, { dur: s.dur, cues: s.cues }]));
  const f = path.join(AUD, "cues.json"); fs.writeFileSync(f, JSON.stringify(cues, null, 1));
  const r = spawnSync("python", [path.join(ROOT, "tools", "ep01_brand_audio.py"), f], { encoding: "utf8" });
  process.stdout.write(r.stdout); if (r.status !== 0) { process.stderr.write(r.stderr); throw new Error("audio build failed"); }
}

async function encode(seg: Seg) {
  fs.mkdirSync(OUT, { recursive: true });
  const dst = path.join(OUT, FILES[seg.name]), wav = path.join(AUD, `seg_${seg.name}.wav`), n = Math.round(seg.dur * FPS);
  const ff = spawn(FFMPEG, ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-", "-i", wav,
    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", seg.dur.toFixed(3), "-movflags", "+faststart", dst], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise<number>(res => ff.on("close", code => res(code ?? 1)));
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const cv = seg.frame(i / FPS), px = cv.getContext("2d").getImageData(0, 0, W, H).data, buf = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
    if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once("drain", res));
  }
  ff.stdin.end();
  if (await done) throw new Error(`ffmpeg failed for ${seg.name}`);
  console.log(`${FILES[seg.name]}  ${n} frames  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

async function check(segs: Seg[], dir: string) {
  fs.mkdirSync(dir, { recursive: true });
  console.log("frame".padEnd(28), "luma%   L*   >85%");
  for (const s of segs) for (const t of s.checks) {
    const f = path.join(dir, `${s.name}_${t.toFixed(2)}.png`); fs.writeFileSync(f, s.frame(t).toBuffer("image/png"));
    const L = await luma(f); console.log(path.basename(f).padEnd(28), L.luma.toFixed(1).padStart(5), L.L.toFixed(1).padStart(5), L.hi.toFixed(1).padStart(6));
  }
}

const [mode = "render", ...rest] = process.argv.slice(2);
const all = await build();
if (mode === "check") {
  const [dir, ...names] = rest; await check(names.length ? all.filter(s => names.includes(s.name)) : all, dir);
} else {
  const pick = rest.length ? all.filter(s => rest.includes(s.name)) : all;
  writeAudio(all);
  for (const s of pick) await encode(s);
}
