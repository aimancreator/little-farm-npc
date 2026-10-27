"""Measure scale-from-zero calls, preserve every WAV, always stop test app."""
import json
from pathlib import Path
import subprocess
import sys
import time
import modal

APP = "little-farm-tts-restore-test"
CLI = str(Path(sys.executable).parent / "modal")
OUT = Path("docs/benchmarks/l40s-snapshot-restore")
TEXTS = ["Hello, welcome to the farm.",
         "Yes, I sell chickens for ten coins each. How many would you like?",
         "My dog can help you gather the sheep. Just tell him where to go."]


def cli(*args):
    return subprocess.check_output([CLI, *args], text=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    apps = json.loads(cli("app", "list", "--json"))
    app_id = next(a["app_id"] for a in apps if a["description"] == APP and a["state"] == "deployed")
    service = modal.Cls.from_name(APP, "L40SSpeech")()
    rows = []
    for cycle in range(6):
        # Container listing is control-plane only; it does not warm the model.
        deadline = time.monotonic() + 180
        while json.loads(cli("container", "list", "--app-id", app_id, "--json")):
            if time.monotonic() > deadline:
                raise TimeoutError("Container did not scale to zero")
            time.sleep(10)
        print(f"Cycle {cycle}: confirmed zero containers; invoking speech", flush=True)
        text = TEXTS[cycle % len(TEXTS)]
        for kind in ["from-zero", "warm"]:
            started = time.perf_counter()
            response = service.synthesize.remote(text)
            elapsed = (time.perf_counter() - started) * 1000
            filename = f"cycle-{cycle:02d}-{kind}.wav"
            (OUT / filename).write_bytes(response.pop("wav"))
            previous = [r for r in rows if r["snapshot_id"] == response["snapshot_id"] and r["boot_id"] != response["boot_id"]]
            row = {"cycle": cycle, "kind": kind, "text": text, "file": filename,
                   "client_roundtrip_ms": elapsed, "snapshot_reuse_proven": bool(previous), **response}
            rows.append(row)
            (OUT / "results.json").write_text(json.dumps({"app_id": app_id, "rows": rows}, indent=2))
            print(f"{filename}: {elapsed:.1f}ms roundtrip, {response['synthesis_ms']:.1f}ms synthesis, reused snapshot={bool(previous)}", flush=True)
        restored = [r for r in rows if r["kind"] == "from-zero" and r["snapshot_reuse_proven"]]
        if len(restored) >= 3:
            break
    (OUT / "snapshot-logs.txt").write_text(cli("app", "logs", app_id, "--tail", "100", "--timestamps"))
    print(f"Saved all {len(rows)} output WAVs and timings to {OUT}", flush=True)


if __name__ == "__main__":
    try:
        main()
    finally:
        subprocess.run([CLI, "app", "stop", APP, "--yes"], check=True)
