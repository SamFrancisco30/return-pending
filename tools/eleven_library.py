r"""ElevenLabs shared voice library: search it, add a voice to the account.
   python tools/eleven_library.py search "<words>" [gender] [age] [accent]
   python tools/eleven_library.py add <public_owner_id> <voice_id> "<name>"      -> prints the voice id to use in the cast
The key is read like tools/eleven.py and never printed."""
import json, os, sys, urllib.request, urllib.error, urllib.parse
def key():
    k = os.environ.get("ELEVENLABS_API_KEY")
    if not k:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h: k = winreg.QueryValueEx(h, "ELEVENLABS_API_KEY")[0]
    return k
def call(path, body=None):
    req = urllib.request.Request("https://api.elevenlabs.io/v1" + path, method="POST" if body is not None else "GET", data=json.dumps(body).encode() if body is not None else None, headers={"xi-api-key": key(), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: sys.exit(f"HTTP {e.code}: {e.read()[:400].decode(errors='replace')}")
if sys.argv[1] == "search":
    q = {"page_size": 30, "language": "en", "search": sys.argv[2], "sort": "trending"}
    for k, v in zip(("gender", "age", "accent"), sys.argv[3:]):
        if v != "-": q[k] = v
    for v in call("/shared-voices?" + urllib.parse.urlencode(q)).get("voices", []):
        print(f'{v["public_owner_id"]} {v["voice_id"]} | {v["name"]} | {v.get("gender")} {v.get("age")} {v.get("accent")} | {v.get("descriptive")} {v.get("use_case")} | uses {v.get("usage_character_count_1y")} | {(v.get("description") or "")[:140]!r}')
else:
    print(call(f"/voices/add/{sys.argv[2]}/{sys.argv[3]}", {"new_name": sys.argv[4]}))
