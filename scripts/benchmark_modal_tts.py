"""Call deployed test classes; save raw timings and one sample per GPU."""
import json
from pathlib import Path
import statistics
import subprocess
import sys
import time
import modal

TEXTS = ["Hello, welcome to the farm.",
         "Yes, I sell chickens for ten coins each. How many would you like?",
         "I could really use your help today. Catch the chickens by hand, or ask my dog to gather the sheep near the barn."]


def main():
    output = Path("docs/benchmarks")
    output.mkdir(exist_ok=True)
    results = {}
    for label in ["H100", "L40S"]:
        service = modal.Cls.from_name("little-farm-tts-benchmark", label + "Speech")()
        started = time.perf_counter()
        first = service.synthesize.remote(TEXTS[0])
        initial_ms = (time.perf_counter() - started) * 1000
        print(f"{label}: initial call {initial_ms:.1f}ms; GPU {first['gpu']}", flush=True)
        (output / (label.lower() + "-sample.wav")).write_bytes(first.pop("wav"))
        rows = []
        for index, text in enumerate(TEXTS):
            for repeat in range(10):
                started = time.perf_counter()
                response = service.synthesize.remote(text)
                elapsed = (time.perf_counter() - started) * 1000
                response.pop("wav")
                rows.append({"text_index": index, "repeat": repeat, "client_roundtrip_ms": elapsed, **response})
            matching = [r for r in rows if r["text_index"] == index]
            print(f"{label} text {index}: synthesis median {statistics.median(r['synthesis_ms'] for r in matching):.1f}ms; roundtrip median {statistics.median(r['client_roundtrip_ms'] for r in matching):.1f}ms", flush=True)
        results[label] = {"initial_call_ms": initial_ms, "initial": first, "rows": rows}
        (output / "modal-tts-results.json").write_text(json.dumps(results, indent=2))
    print("Saved timings and sample WAVs in docs/benchmarks", flush=True)


if __name__ == "__main__":
    try:
        main()
    finally:
        # Always stop our own test app, including after failed inference.
        subprocess.run([str(Path(sys.executable).parent / "modal"), "app", "stop",
                        "little-farm-tts-benchmark", "--yes"], check=True)
