r"""Listens to every cut line of FILE 001 on its own and says which ones do not hold exactly their words (extra words from a neighbour, a lost ending).
   py -3.12 tools/vo_check_f001.py [--all]     (--all prints every line, not only the doubtful ones)"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import hear
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); IDX = json.load(open(os.path.join(ROOT, "audio", "vo", "f001", "index.json"), encoding="utf8"))
NUM = {"20": "twenty", "16": "sixteen", "8": "eight", "5": "five", "4": "four"}
def toks(s): return [NUM.get(w, w) for w in re.sub(r"[^a-z0-9' ]", " ", re.sub(r"\[[^\]]*\]", " ", s).lower().replace("-", " ")).split() if w.strip("'")]
bad = 0
for key, rec in IDX.items():
    p = os.path.join(ROOT, "renderer", rec["file"]); ws = hear.words(p, again=True); os.remove(p[:-4] + ".words.json")
    want = toks(key.split("|", 1)[1]); got = [t for w in ws for t in toks(w["w"])]; ok = len(want) == len(got)
    lead = ws[0]["a"] if ws else 0; tail = rec["dur"] - ws[-1]["b"] if ws else 0
    if not ok: bad += 1
    if not ok or "--all" in sys.argv: print(f'{"ok " if ok else "?? "} {rec["dur"]:4.1f}s  lead {lead:.1f} tail {tail:.1f}  want "{key}"  heard "{" ".join(w["w"] for w in ws)}"')
print(bad, "of", len(IDX), "lines to look at")
