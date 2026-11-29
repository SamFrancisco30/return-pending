// Brand-card design stills (style A and B) for FILE 001 of Anomaly Travel Co. (Skunk Ape hunt, ATC-0719).
//   cd C:\Sam\renderer; node src/render_brand_stills.ts      -> concepts/brand/brand_{A,B}_*.png + brand_contact_sheet.png
// Card copy is draft (ANOMALY_TRAVEL_V5.md §4.5 / §4.7).
import fs from "node:fs";
import { loadImage, type Canvas } from "@napi-rs/canvas";
import { loadBrandFonts, THEME_A, THEME_B, renderLogo, renderBooking, renderSummary, renderReview, renderReviewNA, contactSheet,
  type BookingData, type SummaryData, type ReviewData, type Theme } from "./brand_cards.ts";

loadBrandFonts();
const OUT = "../concepts/brand";
fs.mkdirSync(OUT, { recursive: true });
const photo = fs.existsSync(`${OUT}/client_harlan_pike.png`) ? await loadImage(`${OUT}/client_harlan_pike.png`) : null;

const FINE = "Guide may refuse any request that endangers the party.   Trophy not guaranteed.   Lapse entry subject to licence conditions.";
const booking: BookingData = {
  id: "ATC-0719", client: "Harlan Pike", photo, finePrint: FINE,
  fields: [
    { label: "DESTINATION", value: "Mercy Slough Lapse" },
    { label: "SERVICE", value: "Private Hunt — Skunk Ape (Full Mount)" },
    { label: "PRICE", value: "$1,250,000", mono: true },
    { label: "ADD-ON", value: "Live Trip Feed (Wrist)" },
    { label: "SPECIAL REQUEST", value: "“I take the shot. Guides stay 30 m back.”", highlight: true },
  ],
};
const summary: SummaryData = {
  ...booking,
  fields: [
    { label: "DESTINATION", value: "Mercy Slough Lapse", actual: "+ 400 m off route" },
    { label: "SERVICE", value: "Private Hunt — Skunk Ape", actual: "Emergency Recovery", struck: true },
    { label: "PRICE", value: "$1,250,000", actual: "$1,443,900", mono: true },
    { label: "ADD-ON", value: "Live Trip Feed (Wrist)", actual: "Used · 1 priority alert" },
    { label: "SPECIAL REQUEST", value: "“I take the shot. Guides stay 30 m back.”", actual: "Honored until 02:14:33" },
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

const save = (name: string, cv: Canvas) => { fs.writeFileSync(`${OUT}/${name}.png`, cv.toBuffer("image/png")); console.log("wrote", `concepts/brand/${name}.png`); return cv; };
const set = (T: Theme) => ({
  logo: save(`brand_${T.id}_logo`, renderLogo(T)),
  booking: save(`brand_${T.id}_booking`, renderBooking(T, booking)),
  summary: save(`brand_${T.id}_summary`, renderSummary(T, summary)),
  review: save(`brand_${T.id}_review`, renderReview(T, review)),
  na: save(`brand_${T.id}_review_na`, renderReviewNA(T)),
});
const a = set(THEME_A), b = set(THEME_B);
save("brand_contact_sheet", contactSheet([
  ["LOGO", a.logo, b.logo], ["BOOKING", a.booking, b.booking], ["TRIP SUMMARY", a.summary, b.summary],
  ["CUSTOMER REVIEW", a.review, b.review], ["REVIEW — SERIOUS EPISODE", a.na, b.na],
]));
