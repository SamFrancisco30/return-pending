# Anomaly Travel Co. (Return Pending) — Project Rules

## 1. Current Series Baseline
- **Active branch**: `anomaly-travel-v5`
- **World & Tone Bible**: `ANOMALY_TRAVEL_V5.md` (Supernatural Expedition Thriller; fixed licensed guides at **Anomaly Travel Co., EST. 1957** escorting clients into **Lapse** exclusion zones) + adopted **V6 §1–3** (`DIRECTION_V6_PROPOSAL.md`: commission-driven episodes, clients as variables via *Restrictions* & *Keys*, line-by-line Booking vs Trip Summary reconciliation).
- **Dual Visual Medium**:
  1. Top-down SRS feed (Godot engine: VISUAL aerial / THERMAL).
  2. First-person AI-generated Bodycam (helmet cam / Trip Cam).
- **Canon Safety**: Never modify `canon/*.json`, set `approved: true`, or run `--apply` without explicit user approval.

## 2. First-Person Bodycam Visual Red Lines
- **NEVER generate bright, sunny, crisp "state park tour" or posed catalog photos.** Every Lapse shot must feel sealed-off, wet, muted, and subtly *wrong*.
- **Two-Stage Palette for EP01 (Skunk Ape)**:
  - **Acts 1–3 (Approach / Tracking / First Contact)**: Cold dead overcast grey fog, wet black water/mud, harsh narrow cold-white weapon flashlight beam, 90° wide-angle vignette, high-ISO digital grain, crushed shadows (reference: `concepts/ep01_v2_skunk_A_rawcam.png`, `concepts/ep01_v2_squad_A_rawcam.png`).
  - **Acts 3–4 (Spore Cloud Release)**: Sickly sulfur-ochre/olive stagnant haze choking the air, black mirror water, chromatic aberration at lens corners (reference: `concepts/ep01_v2_skunk_B_lapse.png`).
- **Creature Discipline**: No roaring movie monsters, no glowing neon eyes, no clean zoo-gorilla lighting. Keep faces deep in brow shadow, motionless, partially obscured by mist/mud/reeds.
- **No Gore & Silent Readability**: Avoid gore; key beats must read clearly even with sound muted.

## 3. API & Tooling Guardrails
- **APIMart (`tools/apimart_gen.py`, `tools/apimart_video.py`)**:
  - Reads `APIMART-KEY` / `APIMART_API_KEY` from env or Windows HKCU `Environment` registry.
  - **`magi-2` strict schema**: ALWAYS pass `{"size": null, "aspect_ratio": "16:9", "resolution": "1080p"}`. Passing `"720p"` or `"size"` returns HTTP 400.
- **Gemini Video (`tools/gemini_video.py` & `gemini-omni-flash-api` skill)**:
  - Uses `gemini-omni-1.2-flash` (`GEMINI_API_KEY` from env or HKCU).
  - First + last frame supported for `3–10s`; first frame alone up to `15s`.
- **Mandatory Video Review**: After generating any `.mp4`, always inspect the video natively with `read_file` before reporting it ready. Never declare a clip usable from API status alone.
- **Cost & Logging**: All image/video calls must log to `concepts/log.jsonl`.
