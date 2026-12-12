"""Voice-over for the MIMO spot, generated locally with Kokoro-82M (Apache-2.0, ONNX, no GPU).

The clips are committed in video/assets/vo/, so rendering never needs this script.
Re-run it only to change the wording or the voice. It needs a throwaway venv, outside the repo:

    python3 -m venv /tmp/kvenv && /tmp/kvenv/bin/pip install kokoro-onnx soundfile
    curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
    curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
    /tmp/kvenv/bin/python video/scripts/voiceover.py path/to/kokoro-v1.0.onnx path/to/voices-v1.0.bin

Each line is its own clip. timeline.js decides when each clip plays (window.VO), so retiming
never needs a new take.
"""
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# Warm and friendly, with a playful lift. Mostly af_heart, with a little af_bella for brightness.
VOICE = {"af_heart": 0.75, "af_bella": 0.25}
SPEED = 1.06

LINES = {
    "meet": "Meet your new favourite AI.",
    "one": "One AI.",
    "lot": "A lot of personality.",
    "focus": "Need to focus?",
    "focusA": "There's a Mimo for that.",
    "creative": "Feeling creative?",
    "creativeA": "There's one for that too.",
    "ask": "Ask anything.",
    "vibe": "Pick a vibe.",
    "mimo": "Mimo.",
    "your": "Your AI,",
    "way": "your way.",
}

out = Path(__file__).resolve().parent.parent / "assets" / "vo"
out.mkdir(parents=True, exist_ok=True)
k = Kokoro(sys.argv[1], sys.argv[2])
style = sum(k.get_voice_style(v) * w for v, w in VOICE.items())

for key, text in LINES.items():
    audio, sr = k.create(text, voice=style, speed=SPEED, lang="en-us")
    # Trim the model's leading and trailing silence, so a clip starts on its first syllable.
    loud = np.flatnonzero(np.abs(audio) > 0.01)
    a, b = max(0, loud[0] - int(0.01 * sr)), min(len(audio), loud[-1] + int(0.08 * sr))
    clip = audio[a:b]
    sf.write(out / f"{key}.wav", clip, sr, subtype="PCM_16")
    print(f"{key:9s} {len(clip) / sr:5.2f}s  {text}")
