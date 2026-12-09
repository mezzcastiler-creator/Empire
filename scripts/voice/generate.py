#!/usr/bin/env python3
"""Makes the natural voice clips in public/voice/ (a developer tool; the site never runs it).

The clips are made offline with the open-source Kokoro-82M voice model (Apache-2.0,
https://huggingface.co/hexgrad/Kokoro-82M), through kokoro-onnx and the ONNX export at
https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX. No AI service is called by the site.

Steps (from the repository root):
  1. python3 -m venv .voice-venv && .voice-venv/bin/pip install kokoro-onnx soundfile
  2. Download onnx/model.onnx and voices/{af_heart,am_michael,af_bella}.bin from the ONNX repo
     above into one folder (MODEL_DIR).
  3. npx vite build --ssr scripts/voice/dump-lines.ts --outDir .voice-build
     node .voice-build/dump-lines.js > .voice-build/lines.json
  4. .voice-venv/bin/python scripts/voice/generate.py .voice-build/lines.json MODEL_DIR
Needs ffmpeg with libmp3lame. Existing clips whose text has not changed are kept.
"""

import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# voice id in the app -> (Kokoro voice, speed). Maya and Jordan ask the questions; "coach" reads
# the suggested answer lines a little slower, for learners.
VOICES = {
    "maya": ("af_heart", 0.95),
    "jordan": ("am_michael", 0.95),
    "coach": ("af_bella", 0.9),
}
ROLE = {"maya": "interviewer", "jordan": "interviewer", "coach": "coach"}


def main(lines_path: str, model_dir: str) -> None:
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    out_dir = os.path.join(root, "public", "voice")
    lines = json.load(open(lines_path, encoding="utf-8"))

    packed = os.path.join(tempfile.gettempdir(), "kokoro-voices.npz")
    np.savez(packed, **{
        k: np.fromfile(os.path.join(model_dir, f"{k}.bin"), dtype=np.float32).reshape(-1, 1, 256)
        for k, _ in VOICES.values()
    })
    tts = Kokoro(os.path.join(model_dir, "model.onnx"), packed)

    old_path = os.path.join(out_dir, "manifest.json")
    old = json.load(open(old_path, encoding="utf-8")) if os.path.exists(old_path) else {"voices": {}}
    manifest = {
        "v": 1,
        "model": "Kokoro-82M v1.0 (Apache-2.0), voices af_heart, am_michael, af_bella",
        "voices": {},
    }
    texts = {}
    for voice_id, (kokoro_voice, speed) in VOICES.items():
        os.makedirs(os.path.join(out_dir, voice_id), exist_ok=True)
        clips = {}
        for row in lines[ROLE[voice_id]]:
            key, text = row["key"], row["text"]
            rel = f"{voice_id}/{key}.mp3"
            path = os.path.join(out_dir, rel)
            prev = old["voices"].get(voice_id, {}).get(key)
            if prev and os.path.exists(path):
                clips[key] = prev
                continue
            audio, rate = tts.create(text, voice=kokoro_voice, speed=speed, lang="en-us")
            with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
                sf.write(wav.name, audio, rate)
                subprocess.run([
                    "ffmpeg", "-v", "error", "-y", "-i", wav.name,
                    "-af", "adelay=60,apad=pad_dur=0.12,loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ac", "1", "-ar", "24000", "-codec:a", "libmp3lame", "-b:a", "48k", path,
                ], check=True)
            seconds = round(len(audio) / rate + 0.18, 2)
            clips[key] = [rel, seconds]
            texts[rel] = text
            print(f"{voice_id:7} {key} {seconds:5.2f}s  {text}")
        manifest["voices"][voice_id] = dict(sorted(clips.items()))

    # Remove clips no longer listed.
    keep = {v[0] for clips in manifest["voices"].values() for v in clips.values()}
    for voice_id in VOICES:
        folder = os.path.join(out_dir, voice_id)
        for name in os.listdir(folder):
            if f"{voice_id}/{name}" not in keep:
                os.remove(os.path.join(folder, name))
                print("removed", voice_id, name)

    with open(old_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, separators=(",", ":"))
    print(f"{len(keep)} clips in {out_dir}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
