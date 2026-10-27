"""Test the exact hackathon alias with a short WAV; makes a paid API call.

Set BASETEN_API_KEY in the environment; do not place it in source control.
Usage: python scripts/probe_baseten_audio.py /path/to/question.wav
"""
import argparse
import base64
import json
import os
from pathlib import Path
import sys
import urllib.error
import urllib.request


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wav", type=Path)
    args = parser.parse_args()
    key = os.environ.get("BASETEN_API_KEY")
    if not key:
        parser.error("Set BASETEN_API_KEY before running this probe.")
    audio = args.wav.read_bytes()
    if audio[:4] != b"RIFF" or audio[8:12] != b"WAVE":
        parser.error("Provide a WAV recording.")
    if len(audio) > 25_000_000:
        parser.error("Use a short recording under 25 MB.")
    payload = {
        "model": "meta-models/muse-spark-open-1026",
        "messages": [{"role": "user", "content": [
            {"type": "text", "text": "Listen to my recording and answer what I say in one short sentence."},
            {"type": "audio_url", "audio_url": {
                "url": "data:audio/wav;base64," + base64.b64encode(audio).decode("ascii")
            }},
        ]}],
        "max_tokens": 150,
    }
    request = urllib.request.Request(
        "https://inference.baseten.co/v1/chat/completions",
        data=json.dumps(payload).encode(),
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            result = json.load(response)
        print(result["choices"][0]["message"]["content"])
    except urllib.error.HTTPError as error:
        # Avoid printing request headers or credentials.
        print(f"Baseten returned HTTP {error.code}; audio support for this exact alias is not confirmed.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
