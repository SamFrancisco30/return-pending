// Final brand stills for the chosen style R1 (mid-century screen-print travel poster), FILE 001 copy.
//   cd C:\Sam\renderer; node src/render_brand_retro.ts [previewDir]
//   -> concepts/brand/brand_R1_{logo,booking,summary,review,review_na,ad_1,ad_2}.png + brand_R1_sheet.png, and a glare table.
//   With previewDir, also writes 640x360 downscales there for the phone-size legibility check.
// Ad keyframe sources (gpt-image-2, already paid): concepts/brand/ad_R1_src_{1,2}.png. THEME_R2 and the round-1 themes stay in
// brand_cards.ts but are not rendered.
import fs from "node:fs";
import { createCanvas, loadImage, type Canvas } from "@napi-rs/canvas";
import { loadBrandFonts, THEME_R1, renderLogo, renderBooking, renderSummary, renderReview, renderReviewNA, renderAd, styleSheet,
  type BookingData, type SummaryData, type ReviewData } from "./brand_cards.ts";
import { luma } from "./brand_luma.ts";

loadBrandFonts();
const OUT = "../concepts/brand", PREVIEW = process.argv[2];
const photo = fs.existsSync(`${OUT}/client_harlan_pike.png`) ? await loadImage(`${OUT}/client_harlan_pike.png`) : null;

const FINE = "Guide may refuse any request that endangers the party.   Trophy not guaranteed.   Lapse entry subject to licence conditions.";
const ADDON = "Trip Band (Live Map + Trip Cam)";
const REQ = "“I take the shot. Guides stay 30 m back.”";
const booking: BookingData = {
  id: "ATC-0719", client: "Harlan Pike", photo, finePrint: FINE,
  fields: [
    { label: "DESTINATION", value: "Mercy Slough Lapse" },
    { label: "SERVICE", value: "Private Hunt — Skunk Ape (Full Mount)" },
    { label: "PRICE", value: "$1,250,000", mono: true },
    { label: "ADD-ON", value: ADDON },
    { label: "SPECIAL REQUEST", value: REQ, highlight: true },
  ],
};
const summary: SummaryData = {
  ...booking, finePrint: "",
  fields: [
    { label: "SERVICE", value: "Private Hunt — Skunk Ape", actual: "Emergency Recovery", struck: true },
    { label: "PRICE", value: "$1,250,000", actual: "$1,443,900", mono: true },
    { label: "ADD-ON", value: "Trip Band", actual: "Used · 1 priority alert" },
    { label: "SPECIAL REQUEST", value: "Guides stay 30 m back", actual: "Honored until 02:14:33" },
  ],
  outcomes: [
    { label: "CLIENT", status: "RETURNED", kind: "ok", detail: "Harlan Pike · minor injuries" },
    { label: "GUIDES", status: "RETURNED", kind: "ok", detail: "Knox · Hound · Reyes" },
    { label: "OBJECTIVE", status: "NOT ACQUIRED", kind: "lost", detail: "Skunk Ape, full mount" },
  ],
  extras: [["Emergency recovery surcharge", "$180,000"], ["Filter cartridges ×2", "$1,400"], ["Shield refinish (5 impacts)", "$12,500"]],
  contract: "PARTIAL", contractNote: "Taxidermy deposit: non-refundable.",
};
const review: ReviewData = {
  id: "ATC-0719", stars: 5, photo, author: "Harlan P.", detail: "Verified client · Private Hunt, Mercy Slough",
  quote: "Didn’t get it. Got grabbed, gassed, and shot my own guide. Best week of my life.",
  request: ["NEW BOOKING REQUEST", "Mercy Slough · Return trip · Same guides"],
};

const T = THEME_R1, written: string[] = [];
const save = (name: string, cv: Canvas) => { const f = `${OUT}/${name}.png`; fs.writeFileSync(f, cv.toBuffer("image/png")); written.push(f); return cv; };
const frames: [string, Canvas][] = [
  ["LOGO", save("brand_R1_logo", renderLogo(T))],
  ["BOOKING", save("brand_R1_booking", renderBooking(T, booking))],
  ["TRIP SUMMARY", save("brand_R1_summary", renderSummary(T, summary))],
  ["CUSTOMER REVIEW", save("brand_R1_review", renderReview(T, review))],
  ["CUSTOMER REVIEW · SERIOUS EPISODE", save("brand_R1_review_na", renderReviewNA(T))],
  ["AD KEYFRAME 1", save("brand_R1_ad_1", renderAd(T, await loadImage(`${OUT}/ad_R1_src_1.png`), "Some trophies can’t be bought.", 1))],
  ["AD KEYFRAME 2", save("brand_R1_ad_2", renderAd(T, await loadImage(`${OUT}/ad_R1_src_2.png`), "But the experience can.", 2))],
];
const sheet = styleSheet(T, "ANOMALY TRAVEL CO. — BRAND STYLE R1", frames);
fs.writeFileSync(`${OUT}/brand_R1_sheet.png`, sheet.toBuffer("image/png"));
console.log("sheet", sheet.width, "x", sheet.height);

if (PREVIEW) {
  fs.mkdirSync(PREVIEW, { recursive: true });
  for (const [name, cv] of frames) {
    const s = createCanvas(640, 360), g = s.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, 640, 360);
    fs.writeFileSync(`${PREVIEW}/small_${name.split(" ")[0].toLowerCase()}_${frames.findIndex(f => f[0] === name)}.png`, s.toBuffer("image/png"));
  }
}
console.log("file".padEnd(26), "luma%   L*   >85%");
for (const f of written) {
  const s = await luma(f);
  console.log(f.split("/").pop()!.padEnd(26), s.luma.toFixed(1).padStart(5), s.L.toFixed(1).padStart(5), s.hi.toFixed(1).padStart(6));
}
