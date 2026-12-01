---
name: bodycam-production
description: >-
  End-to-end production workflow for Anomaly Travel Co. first-person Bodycam shots.
  Covers visual-bible reference locking, first+last keyframe generation, dual-model
  video routing (APIMart MAGI-2 vs Gemini Omni 1.2 Flash), prompt anti-patterns,
  mandatory 5-gate native video review, and minimal ATC HUD compositing.
---

# First-Person Bodycam Production & Review Workflow

Use this skill whenever generating, iterating, or reviewing first-person Bodycam clips for Anomaly Travel Co. episodes.

---

## Step 1: Lock References from `atc-visual-bible`
Before writing any image prompt, read `.agents/skills/atc-visual-bible/SKILL.md` and select:
1. **Atmosphere Master**: Stage A (`ep01_v2_skunk_A_rawcam.png` / `ep01_v2_squad_A_rawcam.png`) for cold dead fog, or Stage B (`ep01_v2_skunk_B_lapse.png`) for sulfur spore haze.
2. **Subject Master(s)**: Character/creature reference(s) for `refs`.

Never generate a Bodycam frame without anchoring its lighting and lens characteristics to an approved Lapse atmosphere master.

---

## Step 2: Decide Single-Frame vs. First+Last Frame Lock

| Shot Motion Type | Keyframe Strategy | Recommended Video Model |
| :--- | :--- | :--- |
| **Ambient patrol / steady walk / subtle look-around** (e.g., wading squad, scanning fog) | **First frame only** (`5s`) | `magi-2` (1080p) or `gemini-omni-1.2-flash` |
| **Large state transition** (creature sinking into mud, camera tilt from ground to horizon, door opening, sudden reveal) | **First + Last frame lock** (`5–10s`) | `gemini-omni-1.2-flash` (strongest end-frame adherence) or `magi-2` with strict end-frame |
| **Iterative video edit / extension** (fixing a small artifact on an otherwise good clip, extending a 5s clip to 10s) | **Video-to-video edit / extend** | `gemini-omni-1.2-flash` (see `gemini-omni-flash-api` skill) |

### How to Generate a Matched End Frame
When generating `end.png` for a locked transition:
- Pass `start.png` as `refs[0]` to `gpt-image-2`.
- State explicitly: `"EXACT same camera position, lens vignette, lighting, trees, and mud bank as Image 1. Only <specific state change> has happened."`
- Inspect `start.png` and `end.png` side-by-side with `read_file` before spending video credits.

---

## Step 3: Prompting Rules & Verified Anti-Patterns

### Always Include (Bodycam DNA)
- `"One continuous raw helmet-mounted body camera take matching the first frame: 90-degree wide-angle lens with dark corner vignette, high-ISO digital grain, natural shaky breathing sway, no cuts, no text, no HUD."`
- Explicitly state what stays **solid and fixed** (`trees, mud bank, cypress stumps stay fixed in place; only the camera and ripples move`).

### Verified Pitfalls to Avoid (from MAGI-2 & Omni Tests)
1. **Never write `"mist drifting past its shoulders"` or `"fog swirling around the creature"`** -> MAGI-2 interprets this as symmetrical white smoke jets puffing out behind the creature. Use `"still, damp overcast haze"` instead.
2. **Never leave creature behavior open-ended on single-frame creature shots** -> Models default to making the creature step forward, stand taller, brighten its face, or roar. Explicitly forbid: `"the creature NEVER steps forward, NEVER rises higher, NEVER brightens; its face remains dark and deep in brow shadow; no roaring."`
3. **Never put the monster sharp, full-view, and dead-center** -> Sharp centered creatures read immediately as "game CG" / AI art. Always place the creature **off-center (left/right third)**, **15–25 m deep in thick fog**, **half-obscured by cypress trunks/moss/reeds**, slightly **soft/out-of-focus** (camera focused on foreground weapon/reeds), so only its hulking dark silhouette and dim blood-red eyes read through the gloom.
4. **Never ask AI to animate big slow creature physics (e.g., vertical "elevator" sinking into mud)** -> First+last frame interpolation makes big creature motions look floaty and AI-morphed. Instead, **drive the clip with human/camera motion** (flashlight sweep across dark reeds -> beam catches half-hidden red-eyed silhouette -> startled recoil/dip/motion blur) while the creature barely moves or slips laterally behind cover; trim final insert to **1.5–2.5 s** on the jolt.
5. **Never ask for artificial round black lens masks (`dark corner vignette`)** -> Generates fake binocular borders. Use natural mild wide-angle edge falloff.
6. **Never ask for AI-baked HUD / timestamps / crosshairs** -> AI garbles text and breaks temporal stability. Composite the minimal ATC HUD in post via `tools/bodycam_pipeline.py --stage hud`.
7. **Never use bright / golden glamour / cinematic DSLR language** -> Triggers "sunny park tour" drift. Use `"bleak overcast dead-fog gloom, crushed darks, muddy shadow compression, wet lens edges"`.

---

## Step 4: Run the Pipeline (`tools/bodycam_pipeline.py`)

Create a shot manifest JSON (e.g. `episodes/ep01_skunk/shots_bodycam.json`):
```json
[
  {
    "id": "ep01_a1_sink_v2",
    "start": "concepts/ep01_v2_skunk_A_rawcam.png",
    "end_job": {
      "name": "ep01_v2_skunk_A_end",
      "model": "gpt-image-2",
      "size": "16:9",
      "resolution": "2k",
      "refs": ["concepts/ep01_v2_skunk_A_rawcam.png"],
      "prompt": "EXACT same raw bodycam frame, trees, mud bank, weapon flashlight, and vignette as Image 1, except the creature has sunk completely beneath the black liquid mud leaving only dark spreading ripples and empty murky water..."
    },
    "model": "magi-2",
    "duration": 5,
    "out": "renders/ep01_magi_test/a1_skunk_sink_v2.mp4",
    "prompt": "One continuous raw helmet-mounted body camera take matching the first frame...",
    "hud": {
      "who": "HOUND",
      "cam": "HCAM-02 // ATC FIELD",
      "clock": "17:14:32"
    }
  }
]
```

Run stages:
```powershell
python tools/bodycam_pipeline.py episodes/ep01_skunk/shots_bodycam.json --stage frames
python tools/bodycam_pipeline.py episodes/ep01_skunk/shots_bodycam.json --stage video
python tools/bodycam_pipeline.py episodes/ep01_skunk/shots_bodycam.json --stage hud
```

Notes:
- `magi-2` automatically receives `{"size": null, "aspect_ratio": "16:9", "resolution": "1080p"}`.
- `gemini-omni-1.2-flash` routes through `tools/gemini_video.py` (or the `gemini-omni-flash-api` skill when video editing/extension is needed).
- Network calls require running outside the sandbox if blocked.

---

## Step 5: Mandatory 5-Gate Native Video Review

After every video finishes, **ALWAYS inspect the `.mp4` natively with `read_file`** and score all 5 gates before handing it to the user:

1. **Lapse Atmosphere (异常氛围)**: Does it stay dark, damp, cold/sickly, and oppressive throughout—no sudden brightening into "park tour" daylight?
2. **Subject Consistency (角色/怪物一致性)**: Do creatures and guides keep consistent silhouette, gear, and shadowed uncanny presence—no cartoon CG face brightening or limb melting?
3. **Camera & Physics (运镜与物理)**: Natural bodycam sway, grounded water/mud ripples, solid background parallax—no warping trees or sliding ground?
4. **Artifact Check (穿帮检查)**: Zero fake symmetrical smoke clouds, zero mid-clip jump cuts, zero random light flashes?
5. **Beat Alignment (剧本节拍)**: Does the exact action match the script beat and timing?

If any gate fails: report the **exact timestamp (`00:0X`)**, root cause, and concrete fix (prompt edit, end-frame lock, or model switch) before re-running.
