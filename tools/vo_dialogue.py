r"""One scene voiced in a single request with ElevenLabs Text to Dialogue (eleven_v3): the voices hear each other, so short lines are
   played off the line before them instead of each being read alone.
   python tools/vo_dialogue.py <scene.json> <out_stem>     scene: {"stability": 0.0, "lines": [{"who", "voice", "say"}]}
   -> <out_stem>.wav (24 kHz mono) and <out_stem>.json (the reply's timing: which stretch of the audio belongs to which line)"""
import json, os, sys, base64, struct, urllib.request, urllib.error
def key():
    k = os.environ.get("ELEVENLABS_API_KEY")
    if not k:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h: k = winreg.QueryValueEx(h, "ELEVENLABS_API_KEY")[0]
    return k
sc = json.load(open(sys.argv[1], encoding="utf8")); stem = sys.argv[2]
body = {"inputs": [{"text": l["say"], "voice_id": l["voice"]} for l in sc["lines"]], "model_id": "eleven_v3", "settings": {"stability": sc.get("stability", 0.0)}}
req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=pcm_24000", method="POST", data=json.dumps(body).encode(), headers={"xi-api-key": key(), "Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=300) as r: d = json.loads(r.read()); cost = r.headers.get("character-cost")
except urllib.error.HTTPError as e: sys.exit(f"HTTP {e.code}: {e.read()[:600].decode(errors='replace')}")
pcm = base64.b64decode(d.pop("audio_base64"))
open(stem + ".wav", "wb").write(b"RIFF" + struct.pack("<I", 36 + len(pcm)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, 24000, 48000, 2, 16) + b"data" + struct.pack("<I", len(pcm)) + pcm)
d.pop("alignment", None); d.pop("normalized_alignment", None); json.dump(d, open(stem + ".json", "w", encoding="utf8"), indent=1)
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
open(os.path.join(root, "concepts", "log.jsonl"), "a", encoding="utf8").write(json.dumps({"name": os.path.basename(stem) + ".wav", "model": "eleven_v3_dialogue", "chars": sum(len(l["say"]) for l in sc["lines"]), "credits": cost}) + "\n")
print(f"{len(pcm) / 48000:.1f} s, credits {cost}, keys {list(d)}"); print(json.dumps(d.get("voice_segments", [])[:3]))
