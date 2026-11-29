"""Exports library characters from the Blender character builder as glb files for Godot: one glb per action, each with the
   body, the kit that action is seen with, and the baked action. The cast and options are read from library/build_characters.py.
     python engine_spike/export_chars.py knox prisoner            every action of these characters
     python engine_spike/export_chars.py --timeline <timeline.json>   only what that renderer timeline uses
   Already exported actions are skipped unless --force is given."""
import subprocess, sys, os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLENDER = os.environ.get("BLENDER", r"C:\Tools\Blender\blender-5.2.2-windows-x64\blender.exe")
OUT = os.path.join(ROOT, "engine_spike", "godot", "chars")

def cast():                                               # the CHARS table of build_characters.py, without running its render loop
    p = os.path.join(ROOT, "library", "build_characters.py"); ns = {"__file__": p}
    exec(open(p, encoding="utf8").read().split("\nfor name in (sys.argv")[0], ns); return ns["CHARS"]

FALLS = ("down", "down2")          # for the engine these end with the knees up and the arms in (RP_CURL=2 in render_sprites.py)
def export(pairs, force=False):
    CHARS = cast(); made = 0
    for name, act in sorted(pairs):
        glb, src, o = CHARS[name]["actions"][act]; out = os.path.join(OUT, name, act + ".glb")
        if os.path.exists(out) and not force: continue
        env = dict(os.environ, RP_VARIANT="v1", RP_SHIELD=o.get("shield", "arm"), RP_CARRY=str(o.get("carry", 0)), RP_NOWEAPON=str(o.get("noweapon", 0)), RP_TAC=str(o.get("tac", 0)), RP_PROC=o.get("proc", ""),
                   RP_BOLT=o.get("bolt", ""), RP_FOLLOW=str(o.get("follow", 0)), RP_LOAD=o.get("load", ""), RP_NOHAT=str(o.get("nohat", 0)), RP_CURL="2" if act in FALLS and name.startswith("resident") else str(o.get("curl", 0)), RP_EXPORT_GLB=out, RP_EXPORT_NAME=act)
        r = subprocess.run([BLENDER, "-b", "--python", os.path.join(ROOT, "library", "blender", "render_sprites.py"), "--", glb, src, o["build"], os.path.join(ROOT, "engine_spike", "_tmp"), "384", "2.6"],
                           capture_output=True, text=True, env=env)
        if "EXPORTED" not in r.stdout: print(r.stdout[-2500:], r.stderr[-1500:]); sys.exit(1)
        side = out[:-4] + ".json"; meta = json.load(open(side)); meta.update(follow=int(o.get("follow", 0)), tint=CHARS[name]["tint"]); json.dump(meta, open(side, "w"))
        print("exported", name, act); made += 1
    return made

if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x != "--force"]
    if a and a[0] == "--timeline":
        tl = json.load(open(a[1], encoding="utf8")); pairs = {(os.path.basename(c.get("dir", v["dir"])), c["action"]) for v in tl.get("sprites", {}).values() for c in v["clips"]}
    else: C = cast(); pairs = {(n, act) for n in (a or C) for act in C[n]["actions"]}
    print(export(pairs, "--force" in sys.argv), "exported,", len(pairs), "needed")
