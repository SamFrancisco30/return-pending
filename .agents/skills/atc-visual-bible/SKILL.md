---
name: atc-visual-bible
description: >-
  Master visual reference registry for Anomaly Travel Co. (EP01 Skunk Ape and core squad).
  Use before generating any new first-person Bodycam frame, character/creature still, or
  video shot so every prompt mounts the approved reference images in refs/ep01_masters/
  and enforces consistent wardrobe, equipment placement, creature anatomy, and Lapse lighting.
---

# Anomaly Travel Co. — Visual Bible & Master Reference Registry

All 9 approved EP01 production masters live in `refs/ep01_masters/`.
Always pass the relevant master image(s) below as `refs` when generating new frames with `tools/apimart_gen.py` (`gpt-image-2`) or `tools/gemini_image.py`: typically `[location_master, character_master(s), creature_master]`.

---

## 1. Locked Location & Atmosphere Masters (EP01: Mercy Slough Lapse)

| Stage / Map | Locked Master File | Visual Markers & Usage |
| :--- | :--- | :--- |
| **Map A · Fog Boardwalk & Ticket Booth** | `refs/ep01_masters/loc_A_booth.png` | Cold dead overcast grey fog, wet dark boardwalk, peeling sign `GUARANTEED SKUNK APE SIGHTING — $2`, moldering ape dummy in dark booth window, 90° bodycam vignette. |
| **Map B · Bubbling Mud Flat (Stage A Fog)** | `refs/ep01_masters/loc_B_mudflat_fog.png` | Desolate black liquid mud flat with subtle rising gas bubbles, jagged bleached cypress knees, heavy cold grey mist. Use for Acts 2–3 before spore burst. |
| **Map B · Spore Cloud (Stage B Haze)** | `refs/ep01_masters/loc_B_mudflat_spore.png` | Sickly sulfur-ochre / bruised-olive stagnant spore cloud choking the swamp, ~10m visibility, black mirror water, corner chromatic aberration. Use for Acts 3–4 after spore pods rupture. |
| **Map C · Sunken Shack & Trophy Wall** | `refs/ep01_masters/loc_C_shack_wall.png` | Half-sunken rotting wooden shack, black floor water, cold grey dusk light through broken roof, neat trophy wall (2 caps, rusted rifle, camera, `WAYFARER` vest, Harlan's clean cream-tan hat on far right). |
| **Squad Patrol Action Reference** | `concepts/ep01_v2_squad_A_rawcam.png` | Approved benchmark for raw bodycam lens feel, wet dark textures, wading water ripples, and foreground Field Band framing. |

---

## 2. Locked Creature Master: Skunk Ape (`UNK-SA`)

- **Locked Master**: `refs/ep01_masters/creature_skunk_ape.png`
- **Design Rules**:
  - **Hulking feral swamp humanoid (~2.15 m)** — massively burly, broad-shouldered human-like giant (NOT a zoo gorilla, NOT a cartoon monster).
  - Wet mud-caked scarred bare skin, long filthy matted dark hair & beard tangled with moss, **dense pale rotting-bark shelf-fungus spore crusts** growing directly across hunched shoulders, nape, and upper back, tattered mud-soaked remnants of ancient overalls fused to waist and legs.
  - **Signature Unnatural Detail**: Deep-set **dim blood-red eyes** (subtle dark-crimson nocturnal reflection piercing the shadowed brow — NEVER bright neon laser beams, NEVER roaring).

---

## 3. Locked Cast Masters (High-Contrast Silhouette & Color Coding)

Every character is designed to read in **0.3 seconds** in dark fog by silhouette + signature color accent:

| Character | Locked Master File | Signature Silhouette & Kit Lock |
| :--- | :--- | :--- |
| **KNOX** (Rank A, Lead) | `refs/ep01_masters/char_knox.png` | Heavy broad late-40s salt-and-pepper veteran. Wet **deep petrol-teal** rubberized expedition parka + **faded mustard-yellow** shoulder stripe & ATC patch, matte helmet + side bodycam, yellow-rimmed industrial respirator, battered black curved ballistic shield with stenciled mustard **`01`** (left arm), cyan **Field Band on RIGHT forearm** (clear of shield), short pump shotgun (right hand). NO axe. |
| **HOUND** (Rank B, Tracker) | `refs/ep01_masters/char_hound.png` | Lean, gaunt late-30s lone woodsman. **NO military helmet** — wears a dark olive-brown **hooded waxed-oilskin swamp anorak**, collar-mounted bodycam, gas mask at neck, diagonal chest bandolier of crossbow bolts with **dull burnt-orange tracking fletching**, cyan **Field Band on LEFT forearm**, compact black crossbow, forged tomahawk on right hip, muddy rubber boots. |
| **REYES** (Rank D, Apprentice) | `refs/ep01_masters/char_reyes.png` | Slim mid-20s rookie (low ponytail, natural cinematic leading-actress look). Weathered **muted dusty-plum/burgundy** waterproof expedition jacket, high-contrast **white-and-amber `ATC-D` apprentice armband** on right upper sleeve, chest gas mask, cyan **Field Band on LEFT forearm**, compact suppressed pistol. |
| **HARLAN PIKE** (EP01 Client) | `refs/ep01_masters/char_harlan.png` | Late-50s silver-haired mustachioed big-game hunter. **Clean cream-tan wide-brimmed felt hunting hat** (stolen by Skunk Ape), brown waxed-canvas jacket over plaid shirt, leather cartridge bandolier, scoped wood-stock bolt-action rifle, 6-shot revolver on right hip, rectangular black **Trip Band on LEFT wrist**. |

---

## 4. Post-Production HUD Standard
- Never bake HUD text into AI image/video prompts.
- Always composite via `tools/bodycam_pipeline.py --stage hud` (Consolas monospace: top-left `NAME` + `HCAM-0X // ATC FIELD`, top-right red `REC` square + running `HH:MM:SS` timecode).
