# Episode 1 (Skunk Ape) sound effects

Generated 2026-11-29 with ElevenLabs `/sound-generation` (model `eleven_text_to_sound_v2`, the same API as `tools/eleven.py sfx`; called from a small script so the beds keep their stereo and use the API's `loop` option). Each prompt generated once. Total **1,201 credits**.

Processing: 48 kHz 16-bit WAV. **Beds** stereo, made seamless with a 0.75 s equal-power crossfade of the tail over the head (so they loop with no seam at any crossfade length), loudness-normalised to -20 LUFS integrated with a -1 dBFS peak ceiling (`amb_swamp_day` stops at -22 LUFS because a bird call hits the ceiling). **One-shots** mono, leading silence trimmed (5 ms pre-roll), trailing silence trimmed below -50 dB of peak, 2 ms / 30 ms fades, peak -3 dBFS.

Reused, not remade: shotgun, crossbow (firing), axe, shield_hit, punch, static, typing, repel ... in `audio/sfx/f001/` and `audio/sfx/f01/`.

## Beds (stereo, loopable)

| file | length | LUFS | prompt |
| --- | --- | --- | --- |
| `amb_swamp_day.wav` | 29.25 s | -22.0 | Late afternoon in a cypress swamp in the American South, late winter. Calm, peaceful outdoor ambience: distant songbirds calling now and then, a soft insect hum, a light breeze rustling dry reeds and Spanish moss, faint gentle water lapping against roots. Natural field recording, spacious, warm, no music, no voices, no engines. |
| `amb_swamp_dusk.wav` | 29.25 s | -20.0 | Dusk in a cypress swamp in the American South: a chorus of frogs and steady crickets, one far-off lonely bird call, very still air, dark water, an uneasy quiet. Natural night field recording, spacious and slightly ominous, no music, no voices, no engines. |
| `amb_spore.wav` | 19.25 s | -20.0 | Muffled ambience inside a thick drifting cloud of spores: a low airy hiss and a soft deep drone, as if the ears are stuffed; outdoor swamp sounds swallowed and barely audible, distant and dulled. Eerie, claustrophobic, dreamlike, steady, no music, no voices. |
| `airboat_run.wav` | 14.25 s | -20.0 | A swamp airboat cruising at steady speed, heard from a little distance: a loud aircraft-style engine with a big caged propeller fan roaring and buzzing, hull skimming over water. Continuous, steady, outdoors, no music, no voices. |

`amb_swamp_dusk` and `amb_spore` came back almost mono (L/R correlation 0.99-1.0); `amb_swamp_day` and `airboat_run` are real stereo.

## One-shots (mono, -3 dBFS peak)

| file | length | prompt |
| --- | --- | --- |
| `airboat_cut.wav` | 4.00 s | A swamp airboat engine and big propeller fan winding down and sputtering to a stop, then the boat hull gently bumping against a wooden dock with a hollow wooden knock and water slosh. Outdoors, no voices. |
| `mud_burst.wav` | 2.00 s | Something huge bursting up out of deep swamp mud: a heavy wet explosive eruption, thick gloopy suction, then chunks of mud spattering and raining back down onto mud and water. Close, outdoors, no voices. |
| `mud_splash_a.wav` | 1.00 s | A very heavy body slamming down into thick wet mud: a deep wet thud and splat with mud spatter. Close, outdoors, no voices. |
| `mud_splash_b.wav` | 0.91 s | A large heavy creature landing hard in deep swamp mud and shallow water: a thick wet slap and splash, heavy and low. Close, outdoors, no voices. |
| `mud_step_a.wav` | 0.48 s | One single heavy footstep sinking into thick wet mud: a deep squelch and suck. Single step only, close, dry, no voices. |
| `mud_step_b.wav` | 0.48 s | One single heavy squelching footstep in deep sticky mud, a wet squish as the foot presses in. Single step only, close, dry, no voices. |
| `mud_sink.wav` | 2.84 s | A large body slowly sinking back down into thick swamp mud: slow wet sucking and squelching, thick mud closing over it, then a few big slow bubbles rising and popping. Close, quiet, outdoors, no voices. |
| `mud_bubble_a.wav` | 0.60 s | A single thick bubble slowly rising and breaking on the surface of thick swamp mud: one wet blurp pop. Close, quiet, no voices. |
| `mud_bubble_b.wav` | 0.57 s | One single gloopy bubble popping on thick boiling-looking mud, a low wet plop. Close, quiet, no voices. |
| `ape_huff.wav` | 1.09 s | A huge great ape exhaling a low heavy snort and huff through its nose and chest, breathy and deep, animal, wary, not a roar, not a growl. Close, outdoors, no human voice. |
| `ape_roar.wav` | 2.67 s | `ape_roar_orig.wav` pitched down 5 semitones (slower, deeper) with ffmpeg; no extra credits. See note. |
| `ape_roar_orig.wav` | 2.00 s | A short deep roar of pain from a huge wild gorilla-like animal: a raw chesty bellow that breaks into a hoarse groan, organic and real, not a monster sound effect, not a lion. Outdoors, no human voice. |
| `revolver.wav` | 1.20 s | One single gunshot from a big .44 magnum revolver fired outdoors: a sharp heavy boom with a short natural echo rolling across open water. Single shot only, no reload, no voices. |
| `hunting_rifle.wav` | 1.13 s | One single gunshot from a scoped bolt-action hunting rifle fired outdoors in a swamp: a sharp powerful crack followed by a long echo rolling away across water and trees. Single shot only, no bolt cycling, no voices. |
| `tether_bolt.wav` | 0.91 s | A crossbow bolt trailing a thin line: a fast whizzing zip as it flies across water, the line hissing out, ending in a solid wooden thunk as it sinks into a tree trunk. No voices. |
| `feed_switch.wav` | 0.60 s | A clean digital video feed switching modes: a very short burst of digital interference crackle and static, then a deep tonal electronic clunk as the new mode locks in. Modern, professional, not cartoonish, dry. |
| `tripband_chime.wav` | 0.73 s | Two-note rising chime built locally from `tripband_chime_one.wav`: the generated note, then the same note 5 semitones higher 0.13 s later. No extra credits. See note. |
| `tripband_chime_one.wav` | 0.80 s | A cheerful two-note consumer gadget notification chime, bright rising pleasant tones like a smartwatch, clean and friendly, dry. |
| `fieldband_beep.wav` | 0.48 s | One short sober professional device beep, a single clean mid-pitch electronic tone from rugged field equipment, neutral and serious, dry. |
| `trophy_creak.wav` | 1.79 s | An old wooden shack creaking in the wind at dusk: slow groaning creaks of weathered timber boards and a loose wooden beam, a faint breeze. No voices. |
| `mask_seal.wav` | 0.69 s | A rubber respirator gas mask being pulled on over the face and sealed: a rubbery stretch and snap, a plastic click of the straps, then one breath in through the filter canister. Close, dry, no speech. |

Requested lengths below the API minimum (0.5 s) were generated at 0.5 s (`mud_step_*`, `fieldband_beep`).

## Notes (not heard by a person; checked by measurement only)

- `ape_roar_orig.wav`: the generated roar sits around 600-1100 Hz and local Whisper heard it as "AHHHH" (p 0.36), i.e. it may read as a scream rather than a deep roar. `ape_roar.wav` is that take 5 semitones lower (2.67 s). Pick by ear.
- `tripband_chime_one.wav`: the generation came back as a single decaying 1040 Hz note, not two notes; `tripband_chime.wav` is the two-note version made from it.
- `fieldband_beep.wav`: one 1040 Hz beep with its 2 kHz harmonic, ~0.25 s audible.
- Local Whisper found no speech in airboat_cut, mask_seal, mud_burst, trophy_creak, ape_huff (only its usual "Thanks for watching" hallucination on non-speech).
