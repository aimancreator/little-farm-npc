# Meta MMS TTS: H100 vs L40S

Measured 2026-10-27 using `facebook/mms-tts-eng` from the existing Modal Volume. Temporary app `ap-y5PUamW2w1uErp1uFcyf5W` was stopped after testing; subsequent container listing returned `[]`. No serving endpoint was exposed and no warm deployment remains.

Both classes enabled `enable_memory_snapshot=True` and `experimental_options={"enable_gpu_snapshot": True}`. CUDA model loading plus two forward-pass warmups were in `@modal.enter(snap=True)`. Modal logs reported GPU snapshot creation for both functions. An independent post-idle snapshot restoration timing was not measured; do not interpret the initial-call figures as established snapshot-restore latency.

Same image: Python 3.11, Torch 2.8.0, Transformers 4.57.1, float32, batch size one, two CPU threads, two requested CPUs. No compilation, quantization or batching. Hardware identified itself as NVIDIA H100 80GB HBM3 and NVIDIA L40S. Region was left to Modal scheduling; this is a small sequential sample, not a controlled region/network benchmark.

Three prompts, ten warm requests per prompt per GPU, returning a complete PCM16 WAV to the local client:

| Prompt | H100 synthesis median | L40S synthesis median | H100 round trip median | L40S round trip median |
|---|---:|---:|---:|---:|
| Hello, welcome to the farm. | 83.8 ms | 56.8 ms | 571.9 ms | 508.2 ms |
| Yes, I sell chickens for ten coins each. How many would you like? | 85.0 ms | 58.0 ms | 721.2 ms | 564.7 ms |
| I could really use your help today. Catch the chickens by hand, or ask my dog to gather the sheep near the barn. | 83.8 ms | 56.2 ms | 736.1 ms | 743.9 ms |

Across all 30 warm requests: synthesis medians **84.5 ms H100 / 57.0 ms L40S**; round-trip medians **720.4 ms H100 / 598.6 ms L40S**. L40S used approximately 33% less synthesis time in this run, an absolute saving of about 27.5 ms. Network/RPC transfer dominated overall latency. Long-prompt round-trip medians were effectively similar, with L40S slightly slower.

First call after deployment: **19.03 s H100 / 12.61 s L40S**. These include scheduling, initialization/snapshot preparation, synthesis and RPC. Exclude the shared image build (~95 s), which happened before calls. They are single observations and are not steady-state synthesis or repeatable cold-start estimates.

Synthesis timing includes tokenization, host-to-device inputs, inference and device-to-host waveform copy, with CUDA synchronized around timing. Server-total timing additionally includes WAV encoding. Local round trip includes remote invocation, server execution and the returned full WAV; it does not include browser decoding/playback, Muse reasoning, recording or transcription. MMS is stochastic; durations vary and audio was not seeded. Valid mono WAV samples were saved, but no listening-quality evaluation was performed.

Recommendation: use **L40S as the next deployment baseline** for this model and implementation. This result does not establish the fastest possible TTS configuration or a GPU family ranking for other models. To improve game response time, prioritize short sentence pipelining and the measured full network path, then retest concurrency and P95 latency.

Raw measurements: `modal-tts-results.json`. Samples: `h100-sample.wav`, `l40s-sample.wav`. Reproduction: deploy `services/modal_tts_benchmark.py`, then run `scripts/benchmark_modal_tts.py`; the client script stops its test app in a `finally` block. Deployment/test invocations allocate billable cloud resources. Both classes have zero minimum containers.
