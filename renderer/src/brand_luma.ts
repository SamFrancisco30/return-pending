// Glare check for brand cards: mean luma and how much of the frame is near-white, compared with SRS footage.
//   node src/brand_luma.ts a.png b.png ...
// luma% = mean Rec.709 Y' of the gamma-encoded pixels; L* = mean CIE lightness; >85 = % of pixels with L* above 85.
import { loadImage, createCanvas } from "@napi-rs/canvas";

export async function luma(file: string) {
  const img = await loadImage(file), w = 480, h = Math.round(480 * img.height / img.width);
  const cv = createCanvas(w, h), ctx = cv.getContext("2d"); ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data, lin = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  let sy = 0, sl = 0, hi = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    sy += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const Y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), L = Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y;
    sl += L; if (L > 85) hi++;
  }
  const n = d.length / 4;
  return { luma: sy / n * 100, L: sl / n, hi: hi / n * 100 };
}

if (process.argv[1]?.endsWith("brand_luma.ts")) {
  console.log("file".padEnd(36), "luma%  L*   >85%");
  for (const f of process.argv.slice(2)) {
    const s = await luma(f);
    console.log(f.split(/[\\/]/).pop()!.padEnd(36), s.luma.toFixed(1).padStart(5), s.L.toFixed(1).padStart(5), s.hi.toFixed(1).padStart(6));
  }
}
