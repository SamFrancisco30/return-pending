r"""What a rendered part was made from, as one hash, so a part is rendered again exactly when something it uses has changed.
   fingerprint(t, ROOT, extra) -> (hex digest, list of the files it covered)
The hash covers:
 - the timeline as it is rendered (after the builder, the helmet cuts and the voices are applied)
 - every file or folder the timeline names (scene map, plates, sprite folders, voice takes, samples, helmet clips), followed one level
   into JSON files it names (a scene map names its door pictures)
 - the code that turns a timeline into a picture and a mix: renderer/src, engine_spike/*.py and its Godot project, tools/sound_design.py
 - anything passed in `extra` (environment switches, options)
A file is hashed by its content, so a fresh checkout or a copy does not count as a change; a missing file counts as "missing"."""
import hashlib, json, os

CODE = [("renderer/src", (".ts", ".mjs", ".js", ".json")), ("engine_spike", (".py",)), ("engine_spike/godot", (".gd", ".gdshader", ".tscn", ".godot")),
        ("tools", ("sound_design.py",))]

def _file_digest(p, cache={}):
    st = os.stat(p); key = (p, st.st_size, st.st_mtime_ns)
    if key not in cache:
        h = hashlib.sha256()
        with open(p, "rb") as f:
            for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
        cache[key] = h.hexdigest()
    return cache[key]

def _strings(x):
    if isinstance(x, str): yield x
    elif isinstance(x, dict):
        for v in x.values(): yield from _strings(v)
    elif isinstance(x, list):
        for v in x: yield from _strings(v)

def _resolve(s, bases):
    if len(s) > 400 or "\n" in s or not ("/" in s or "\\" in s or "." in s): return None
    for b in bases:
        p = os.path.normpath(os.path.join(b, s))
        if os.path.exists(p): return p
    return None

def fingerprint(t, ROOT, extra=None):
    R = os.path.join(ROOT, "renderer"); bases = [R, ROOT]; h = hashlib.sha256(); seen = set(); files = []
    h.update(json.dumps(t, sort_keys=True).encode()); h.update(json.dumps(extra or {}, sort_keys=True).encode())
    def add(p, follow):
        if p in seen: return
        seen.add(p)
        if os.path.isdir(p):
            for d, _, fs in sorted(os.walk(p)):
                for f in sorted(fs): add(os.path.join(d, f), False)
            return
        rel = os.path.relpath(p, ROOT).replace("\\", "/"); h.update(rel.encode()); h.update(_file_digest(p).encode()); files.append(rel)
        if follow and p.endswith(".json"):
            try: inner = json.load(open(p, encoding="utf8"))
            except (OSError, ValueError): return
            for s in _strings(inner):
                q = _resolve(s, bases + [os.path.dirname(p)])
                if q and q != p: add(q, False)
    for s in sorted(set(_strings(t))):
        p = _resolve(s, bases)
        if p and os.path.normpath(p) not in (os.path.normpath(R), os.path.normpath(ROOT)): add(p, True)
    for d, exts in CODE:
        base = os.path.join(ROOT, d)
        if not os.path.isdir(base): h.update(f"missing {d}".encode()); continue
        if d in ("engine_spike", "tools"):            # top level only: engine_spike/_tmp and godot/chars are outputs, not code
            for f in sorted(os.listdir(base)):
                if f.endswith(exts) and os.path.isfile(os.path.join(base, f)): add(os.path.join(base, f), False)
        else:
            for dd, sub, fs in sorted(os.walk(base)):
                sub[:] = sorted(x for x in sub if not x.startswith((".", "_")) and x != "chars")
                for f in sorted(fs):
                    if f.endswith(exts): add(os.path.join(dd, f), False)
    return h.hexdigest(), files

def stamp_path(out): return out + ".inputs.json"

def unchanged(out, digest):
    """True when `out` exists and was made from inputs with this digest."""
    try: return os.path.exists(out) and json.load(open(stamp_path(out), encoding="utf8")).get("digest") == digest
    except (OSError, ValueError): return False

def write_stamp(out, digest, files):
    tmp = stamp_path(out) + ".tmp"
    json.dump({"digest": digest, "files": files}, open(tmp, "w", encoding="utf8"), indent=0); os.replace(tmp, stamp_path(out))

def clear_stamp(out):
    try: os.remove(stamp_path(out))
    except OSError: pass
