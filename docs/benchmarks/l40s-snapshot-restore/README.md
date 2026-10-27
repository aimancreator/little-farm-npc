# L40S GPU snapshot restoration test

Measured 2026-10-27. **Three confirmed starts from zero using an existing GPU snapshot returned complete speech in 4.476 s, 2.580 s and 3.518 s. Median: 3.518 s.** This includes Modal scheduling/restore, first synthesis, RPC and the complete WAV transfer to the local computer. It excludes microphone capture, Muse reasoning, browser decoding and playback. It is not an isolated GPU restore duration or a production latency guarantee.

Before each cycle, the test verified an empty Modal container listing. Model initialization generated a snapshot ID before snapshot capture; each new container generated a separate boot ID after restore. Reused snapshot IDs with different boot IDs establish reuse without rerunning model initialization. Logs also explicitly show `Restoring Function from memory snapshot.`

The first two cycles created snapshots for different underlying workers; exclude them from restore statistics. The service used the previous float32 MMS baseline, L40S, Python 3.11, Torch 2.8.0, Transformers 4.57.1, two CPU threads, zero minimum containers, and a ten-second configured idle window. Snapshot capture included model loading to CUDA and two warmup forward passes. No compilation was used. Regions were automatically scheduled.

| Cycle | Startup behavior | Complete WAV returned | Server synthesis | Warm follow-up returned |
|---|---|---:|---:|---:|
| 0 | Snapshot creation | 19.047 s | 268.6 ms | 0.508 s |
| 1 | Snapshot creation | 12.734 s | 285.7 ms | 4.589 s |
| 2 | Confirmed reuse | 4.476 s | 505.2 ms | 0.723 s |
| 3 | Confirmed reuse | 2.580 s | 282.3 ms | 0.510 s |
| 4 | Confirmed reuse | 3.518 s | 929.3 ms | 0.725 s |

First-request synthesis after restore was slower than steady-state synthesis; snapshots did not eliminate all first-request work. Network/RPC timing also varied (notably cycle 1's warm call). Three restore measurements with different text lengths are a small descriptive sample, not a P95 benchmark or a hardware comparison.

Every requested synthesis was saved, including setup cycles and warm follow-ups. All ten files were checked as nonempty mono PCM16 WAVs. Internal model warmup tensors were not saved; there was no listening-quality assessment.

| Cycle / spoken text | From-zero audio | Warm audio |
|---|---|---|
| 0: Hello, welcome to the farm. | [WAV](cycle-00-from-zero.wav) | [WAV](cycle-00-warm.wav) |
| 1: Yes, I sell chickens for ten coins each. How many would you like? | [WAV](cycle-01-from-zero.wav) | [WAV](cycle-01-warm.wav) |
| 2: My dog can help you gather the sheep. Just tell him where to go. | [WAV](cycle-02-from-zero.wav) | [WAV](cycle-02-warm.wav) |
| 3: Hello, welcome to the farm. | [WAV](cycle-03-from-zero.wav) | [WAV](cycle-03-warm.wav) |
| 4: Yes, I sell chickens for ten coins each. How many would you like? | [WAV](cycle-04-from-zero.wav) | [WAV](cycle-04-warm.wav) |

Raw timings/identities: `results.json`. Captured platform logs: `snapshot-logs.txt` (logs may lag the most recent invocation). Shutdown verification: `shutdown.json`.

**Cleanup verified: app stopped, zero tasks, no running containers.** Model weights remain on the existing Volume. No permanent endpoint or warm service was created.

Reproduce with `modal deploy -m services.modal_tts_restore`, then `python scripts/benchmark_modal_restore.py` from the project virtual environment. The client stops the temporary test app in a finally block, including after errors. These commands start billable cloud resources while running.
