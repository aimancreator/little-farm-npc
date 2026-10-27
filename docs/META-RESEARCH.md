# Meta model research for Little Farm

Researched 27 October 2026 (Asia/Kuala_Lumpur). These are candidate integrations, not installed models, performance measurements, or verified account entitlements. Milestone one has no AI or microphone calls.

## Recommended all-Meta pipeline

**Browser microphone → backend → Muse Voice Transcribe → Muse Spark → MMS TTS → browser audio.**

| Job | First choice | Open-weight alternative | Practical implications |
| --- | --- | --- | --- |
| Speech recognition | Muse Voice Transcribe (`muse-voice-transcribe-1.0`) | Meta MMS ASR or SeamlessM4T v2 | Hosted transcription is the simplest starting point; an open-weight route needs an inference service. |
| NPC dialogue and reasoning | Muse Spark (`muse-spark-1.3`, subject to account catalog) | Muse Glimmer, or a suitable Llama instruct checkpoint | Start with short contextual turns and low reasoning effort; measure actual response latency. Glimmer is 30B, Apache 2.0, self-hosted. Choose hardware/quantization after checking available memory. |
| Text to speech | Meta MMS `facebook/mms-tts-eng` | SeamlessM4T v2 text-to-speech path | Both require self-hosting and their model cards list CC-BY-NC 4.0 weights. MMS is the narrower first experiment. |
| Optional ambience | Pre-generated AudioGen effects or MusicGen soundtrack | Same open-weight models | Extras after the conversation loop works. AudioCraft code is MIT; released weights are CC-BY-NC 4.0. |

Sources:
- [Meta model catalog](https://dev.meta.ai/docs/models): hosted model IDs and capabilities. Transcribe returns text, not spoken replies; the catalog reviewed does not list a general hosted TTS model.
- [Speech-to-text guide](https://dev.meta.ai/docs/speech-to-text): file endpoint `POST https://api.meta.ai/v1/asr/transcribe`; streaming endpoint `wss://api.meta.ai/v1/asr/realtime`. Authentication differs; follow the endpoint's current schema.
- [Muse Glimmer](https://dev.meta.ai/docs/muse-glimmer): 30B dense multimodal model, 128K default context, Apache 2.0 weights. Useful when local hosting is a goal, but hardware fit and latency need testing.
- [Muse Spark Open](https://dev.meta.ai/docs/muse-spark-open): 816B total / 42B active parameters. Its documented full-weight footprint makes it a poor first local hackathon dependency. A hosted provider is an alternative. Uses the Muse Model License.
- [MMS English TTS model card](https://huggingface.co/facebook/mms-tts-eng): dedicated English VITS checkpoint; Transformers example; CC-BY-NC 4.0. The card does not document a sadness/emotion control or voice-cloning interface. Do not promise expressive crying from text alone.
- [MMS models](https://huggingface.co/facebook/mms-tts): language-specific speech checkpoints; select the exact language after testing.
- [SeamlessM4T v2 model card](https://huggingface.co/facebook/seamless-m4t-v2-large): ASR and text/speech translation paths including generated speech; 2.3B parameters and CC-BY-NC 4.0 weights. More complex than a dedicated TTS service for one English farmer.
- [Seamless Communication](https://github.com/facebookresearch/seamless_communication): expressive translation research, not a turnkey arbitrary-emotion NPC voice API.
- [AudioCraft](https://github.com/facebookresearch/audiocraft): AudioGen, MusicGen, model-weight and code license distinction.
- [Llama models](https://github.com/meta-llama/llama-models): alternative Meta open-weight reasoning family; choose a checkpoint and read its own license rather than treating all Meta models as identically licensed.

## What “all Meta” means here

All three AI stages can use Meta models by combining hosted transcription/reasoning with self-hosted MMS synthesis. It is not currently a single verified hosted end-to-end voice endpoint. Self-hosting avoids per-call API charges for those checkpoints, but hardware and hosting still cost resources. Open weights are not automatically an unrestricted open-source license. Confirm the hackathon's applicable terms before relying on noncommercial checkpoints for a prize entry or later commercialization; this research does not establish eligibility.

**Recommendation:** wire the hosted transcription and Spark calls first, then benchmark MMS TTS on the chosen machine. Keep browser speech synthesis only as an explicitly labeled optional fallback if the user later requests one; it would not count as Meta TTS. Do not install multi-gigabyte models before choosing the inference host.

## Next milestone: contracts and state

The browser sends recorded audio to our backend. The backend holds the API key; never embed it in `dist/`, browser storage, source code, or the import map. Start with push-to-talk file transcription, then switch to streaming if latency warrants it.

The reasoning request contains Theo's character sheet, a bounded conversation history, current emotion, quest stage, rescued chicken IDs, player proximity, and the transcript. Example response contract:

```json
{
  "reply": "Clover likes the cornfield. Could you check there?",
  "emotion": "hopeful",
  "intent": "give_hint"
}
```

Validate response length, allowed emotions and intents. Only game code updates inventory and rescued chickens. A model saying a chicken is home must never complete the quest by itself. Keep replies to one or two sentences, synthesize that reply with MMS, return the audio URL or bytes, and animate Theo while the audio plays. Subtitles use the same reply. Keep an explicit timeout/retry path, preserve the transcript on retry, and reject overlapping conversation turns.

Proposed backend endpoints (not implemented in milestone one):

- `POST /api/transcribe`: audio → `{ transcript }`
- `POST /api/dialogue`: transcript + bounded state → validated reply/emotion/intent
- `POST /api/tts`: reply → WAV bytes

A static browser deployment cannot run PyTorch MMS. Run the inference service separately on a suitable CPU/GPU host and keep backend-to-backend access private. Exact infrastructure depends on the user's Meta account access and available hardware.

## Implemented integration update

The farm now includes `worker/api.js` with `/api/status`, `/api/transcribe`, `/api/dialogue`, and `/api/tts`. The local Node preview uses the same handlers. `MODEL_API_KEY` is intentionally absent until the user configures it. Default hosted models are `muse-voice-transcribe-1.0` and `muse-spark-1.3`. Browser microphone capture creates mono 24 kHz signed 16-bit PCM WAV, matching Meta's file transcription guide. Chat completion JSON mode returns dialogue and emotion; prices, quantity checks and quest changes remain game rules.

`services/mms_tts.py` provides an optional separate Meta MMS inference endpoint. It is source-only and has not been deployed, had its dependencies installed, or downloaded model weights. Live API calls, microphone-to-Meta recognition, and synthesized playback remain unverified until credentials/inference hosting are configured. Typed preview commands and labeled scripted replies work immediately. No browser speech recognition or non-Meta TTS is substituted.
