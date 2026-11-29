r"""What was said in a recording, and when: word times from a local Whisper model (faster-whisper, CPU). Nothing is uploaded, nothing is paid for.
   py -3.12 tools/hear.py <a.wav> [b.wav ...]     -> <a>.words.json  [{"w": "word", "a": start, "b": end, "p": probability}] ; prints the text
Needs Python 3.12 (faster-whisper is installed there). The result is kept beside the recording, so each one is only ever heard once.
Add --again to hear a recording again."""
import json, os, sys
MODEL = None
def words(path, again=False):
    global MODEL
    out = path[:-4] + ".words.json"
    if os.path.exists(out) and not again: return json.load(open(out, encoding="utf8"))
    if MODEL is None:
        from faster_whisper import WhisperModel
        MODEL = WhisperModel("small.en", device="cpu", compute_type="int8")
    import numpy as np                                               # read the wav here (16-bit mono) and bring it to 16 kHz: the library's own file reader does not work with the installed decoder
    b = open(path, "rb").read(); sr = int.from_bytes(b[24:28], "little"); i = b.find(b"data") + 8
    x = np.frombuffer(b[i:i + (len(b) - i) // 2 * 2], dtype=np.int16).astype(np.float32) / 32768
    x = np.interp(np.arange(0, len(x), sr / 16000), np.arange(len(x)), x).astype(np.float32)
    segs, _ = MODEL.transcribe(x,language="en", word_timestamps=True, beam_size=5, condition_on_previous_text=False, vad_filter=False)
    ws = [{"w": w.word.strip(), "a": round(w.start, 3), "b": round(w.end, 3), "p": round(w.probability, 2)} for s in segs for w in s.words]
    json.dump(ws, open(out, "w", encoding="utf8")); return ws
if __name__ == "__main__":
    again = "--again" in sys.argv
    for p in [a for a in sys.argv[1:] if not a.startswith("--")]:
        ws = words(p, again); print(os.path.basename(p), len(ws), "words:", " ".join(w["w"] for w in ws))
