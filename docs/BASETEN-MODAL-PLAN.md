# Baseten audio + Meta TTS on Modal: preparation plan

Prepared 2026-10-27. No game changes, cloud deployment, GPU allocation, model download, or authenticated inference test have been performed for this plan.

## Verified capabilities and remaining check

[Baseten audio documentation](https://docs.baseten.co/inference/model-apis/audio) documents direct recorded-audio input for public `meta-models/muse-spark-open`. Supply a chat content block with `type: audio_url` and either an HTTPS URL or base64 data URL. WAV is supported, so the game's existing WAV recording is suitable. Do not substitute the generic OpenAI `input_audio` payload.

Your screenshot specifies the hackathon alias **`meta-models/muse-spark-open-1026`**. Keep that exact name: the public model documentation does not establish that this alias has identical capabilities or that your key is enabled for audio. Run the included authenticated probe to confirm it. No credentials are needed in chat.

The [Baseten model page](https://www.baseten.co/library/muse-spark-open/) lists text output. Direct audio input does not imply generated speech or a realtime audio-to-audio connection. We still need TTS. Skipping a separate transcription request could save latency; measure it rather than assuming.

The [Baseten API overview](https://docs.baseten.co/inference/model-apis/overview) excludes Muse Spark Open from JSON mode/structured outputs. Our existing `response_format: json_object` request must change when integrating Baseten. Use streamed text for speech; evaluate supported tool calls for game actions and validate every action against game state. Never execute arbitrary model text.

## Proposed flow

1. Player holds the microphone button; browser records WAV. Stop/cancel any old NPC speech when a new turn begins.
2. Game backend sends the recording and the selected NPC's persona/history to Baseten. Keep the API key server-side. This is uploaded recorded audio, not continuous live audio streaming.
3. Receive streamed response text. As soon as a short complete sentence arrives, send that sentence to the warm Modal TTS endpoint; prepare later sentences while the first plays.
4. Modal runs Meta MMS and returns PCM16 WAV. Browser plays sentence chunks in order. Tag requests with a turn ID so stale replies cannot play after an interruption.
5. Retain an authoritative game-action layer for dog commands, purchases and quests. If exact speech text is needed, explicitly request a transcript/tool action or retain transcription for that path; audio understanding alone does not automatically return a transcript.

Existing `/api/tts` already accepts a `{text}` payload and a server-side bearer token. Future integration can preserve that contract. Sentence scheduling/playback and streaming the Baseten response require changes: the current browser waits for a complete response/audio buffer.

## TTS choice and access

Use [Meta `facebook/mms-tts-eng`](https://huggingface.co/facebook/mms-tts-eng) as the first English baseline. It is a small VITS model (36.3M parameters). The public Hub metadata reports `gated: false` and `private: false`; no Hugging Face login or Meta access-consent step is required to download it. The weights are **CC-BY-NC 4.0**, with attribution and noncommercial restrictions; public access is not a commercial license.

The checkpoint has no documented emotional-style controls or voice cloning. Do not promise an angry farmer voice or a separate female customer voice. The dialogue can express anger, but expressive multi-character speech needs a separate model evaluation. MMS synthesizes a whole supplied text chunk; sentence pipelining is an application technique, not native audio streaming from the model.

Pin revision `c71de0fe7204c83f1c10820a7d696d0b450048ba`. Store weights on a [Modal Volume](https://modal.com/docs/guide/model-weights), download once on CPU, then mount read-only by convention in the inference service. Load from the local directory with `local_files_only=True` so inference never downloads weights.

## GPU and latency plan

Start with one **H100** as the latency-first benchmark candidate, not an unmeasured claim that it is fastest. Compare warm H100, L40S and a suitable CPU at batch size one. MMS is small; CPU preprocessing, kernel launches, network routing and queue time can dominate. A larger B200/B300 is not automatically faster. [Modal's GPU guide](https://modal.com/docs/guide/gpu) documents the supported hardware and H100 upgrades; use `gpu="H100!"` for a controlled exact-H100 comparison, or `"H100"` if accepting upgrades.

Proposed initial service settings:

```python
@app.cls(
    gpu="H100",
    min_containers=1,
    max_containers=2,
    buffer_containers=1,
    scaledown_window=1200,
    volumes={"/models": volume},
)
class Speech:
    # @modal.enter(): load tokenizer + float32 model onto CUDA;
    # synthesize representative text, synchronize CUDA, then report ready.
    # One active synthesis per container initially; benchmark before concurrency.
    ...
```

This is a design example, not a deployed service. Use a remote Python 3.11 image with tested Torch/Transformers dependencies, independently of the local CLI's Python version. Load/eval/warm up in [`@modal.enter()`](https://modal.com/docs/guide/lifecycle-functions) once per container, not per request. Validate text length and return WAV with its actual sample rate. Protect the endpoint with [Modal proxy authentication](https://modal.com/docs/guide/webhook-proxy-auth); keep credentials in backend secrets. Combined bearer proxy tokens can fit the current `TTS_TOKEN` contract.

[`min_containers=1`](https://modal.com/docs/guide/scale) keeps a warm minimum even when idle. Deploy and wait for readiness **before** players arrive. Starting a GPU only when the game opens still exposes that first player to boot/model loading. On game startup, check readiness while assets load and enable voice after readiness; it should normally contact the already warm service. A spare buffer helps bursts but can itself take time to start. Keep distinct NPC voices/personas out of Modal class parameters to avoid accidental per-player container pools.

Warm capacity removes avoidable idle cold starts; it cannot guarantee zero restarts or queues. See [cold-start guidance](https://modal.com/docs/guide/cold-start). If reliability measurements justify it, increase the minimum to two warm replicas.

Benchmark the full browser-to-audio path from Malaysia. Compare execution near the player with execution near the game backend/Baseten. [Modal execution region and HTTP routing region are separate](https://modal.com/docs/guide/region-selection): `ap-southeast` execution does not imply an `ap-southeast` HTTP routing option. Confirm GPU capacity and measure actual routing before fixing a region.

Record P50/P95 for upload, Baseten first token/first sentence, TTS queue and synthesis, download, and browser first playback. Compare short and long sentences and two simultaneous players. Choose hardware by P95 time-to-first-audio; no latency figures have been measured yet.

## Local setup completed

Created ignored `.venv-modal/` with Modal 1.6.2 and huggingface_hub 2.3.0. Model downloads under `models/` are also ignored. No account login has been performed.

Activate and authenticate interactively:

```sh
cd /Users/aiman/Documents/ChatGPT/meta-api/little-farm
source .venv-modal/bin/activate
modal setup
```

Optional local download (no GPU, no Hugging Face token needed):

```sh
hf download facebook/mms-tts-eng \
  --revision c71de0fe7204c83f1c10820a7d696d0b450048ba \
  --include '*.json' --include '*.safetensors' --include '*.txt' --include README.md \
  --local-dir models/mms-tts-eng
```

Download directly into the Modal Volume instead (after Modal authentication; starts a cloud CPU job and storage, no GPU):

```sh
modal run services/modal_download_mms.py
```

The downloader is locally syntax/import checked but has not been executed on Modal. It pins the revision, downloads inference assets and commits the Volume. Downloading locally is optional if using the Modal downloader.

Confirm the hackathon alias with a short WAV. Export `BASETEN_API_KEY` securely in your terminal environment first; this command makes an inference API call:

```sh
python scripts/probe_baseten_audio.py /absolute/path/to/question.wav
```

A successful answer about the recording confirms audio input for your account/alias. A failure needs status/response investigation and does not justify silently replacing the restricted alias. This simple probe is not a streaming latency benchmark.

## Next implementation stage

After the audio probe, implement and benchmark the warm GPU service, then add the Baseten adapter and sentence playback to the game. The service is intentionally not implemented/deployed in this planning stage. Authentication, cloud download, GPU deployment and game migration remain unperformed. Keep an explicit user-controlled way to stop warm capacity after the demo.
