# Little Farm

A Three.js fantasy/VR interaction prototype: a visible adventurer, farmer and customer dialogue, a chicken shop, manual chicken catching, and a commandable sheepdog. Downloaded CC0 assets throughout.

## Run locally

Requires Node.js 22+ (tested with Node 24). No npm installation is needed for the game or its proxy backend.

```sh
npm run dev
```

Open http://127.0.0.1:5173. The backend serves `web/` and `/api/*` together. Without secrets, typed commands and scripted preview dialogue work; the microphone is disabled and the interface explicitly labels the preview.

## Play

WASD/arrows move the adventurer; drag to orbit, scroll/pinch to zoom. Click a character to approach; E or the action button interacts nearby. The cream ring identifies your player. Touch has movement buttons.

Approach Theo, then type a sentence or use a dialogue suggestion:

- **“Do you need any help?”** — Theo offers chicken catching or sheep gathering.
- **“I will catch chickens”** — select the manual chicken job; walk up to Clover, Pip and Pearl and catch them. Moss cannot catch chickens.
- **“I will gather sheep”** — select the sheep job and borrow Moss. Change **Speak to** to **Moss the dog**, or click his name label. Tell him **“gather sheep”**, **“stay”**, or **“follow me.”** The dog moves behind sheep and drives them into the meadow pen. Gathering shifts the camera toward the meadow so you can see it.
- **“Can I buy chickens here?”** — Theo quotes the price and available stock.
- **“I want two chickens”** — buy that quantity immediately, if affordable and in stock. Purchases add to your inventory count.
- **“Can I get a chicken for free?”** — Theo refuses angrily. Live mode asks Muse to phrase the refusal in character; preview mode uses a labeled scripted reply.

Prototype economy: 50 starting coins, 10 coins per chicken, 8 sale chickens. These are editable demo values in `web/quest.js`. Balance, inventory and quests are browser-session state, reset on reload/restart. This is not a multiplayer economy or real-money shop.

Jobs can be switched without losing their individual progress. The shop is independent of jobs. Selecting the sheep job unlocks Moss; he only starts gathering after an instruction. “Stay” interrupts gathering; “follow me” makes him follow the player. After all sheep are penned he stays automatically.

## Enable Meta transcription and Muse

For local development, copy `.env.example` to an untracked `.env`, then set:

```text
MODEL_API_KEY=<your Meta Model API key>
MUSE_MODEL=muse-spark-1.3
```

Restart the dev server. For the published Site, set the same names as **runtime secrets** in its environment settings. Never place keys in `web/`, Git, or `.openai/hosting.json`. The UI reads only boolean availability from `/api/status`.

Hold **Hold to speak**, say your sentence, then release. Allow microphone access when prompted. Speech is recorded only while held, up to 15 seconds. The browser produces mono 24 kHz 16-bit PCM WAV and posts it to our backend; the backend calls Muse Voice Transcribe. The transcript goes through the same action handlers as typed text.

Theo's messages call Muse Spark through the server. Requests include a bounded dialogue history and current job/economy facts. Core game code enforces purchases and progress; Muse only returns dialogue and emotion. If Muse fails, a clearly labeled scripted fallback preserves the game result and does not replay a purchase. Live Meta behavior requires credentials and has not been validated against a real account yet.

## Optional Meta MMS speech output

Set `TTS_URL` to a privately hosted synthesis endpoint accepting `POST {"text":"..."}` and returning WAV bytes. Set `TTS_TOKEN` if that endpoint needs a bearer token. The bundled `services/mms_tts.py` is a starting endpoint for Meta's `facebook/mms-tts-eng` checkpoint; it needs a separate Python inference host. The Worker cannot run PyTorch.

With this endpoint configured, live Muse replies are sent for synthesis and played aloud. A **Hear Theo · Meta MMS** button lets the player replay a response if autoplay is blocked. Without it, subtitles remain available; browser/third-party TTS is not silently substituted. MMS weights are CC-BY-NC 4.0; check the applicable terms before use. See `docs/META-RESEARCH.md`.

## Structure and deployment

- `web/`: browser source, downloaded assets, styles, quest/command rules, PCM microphone capture.
- `worker/api.js`: secret-backed Meta transcription, Muse dialogue, optional TTS proxy.
- `scripts/dev.mjs`: local server using the same API handler.
- `scripts/build.mjs`: build the Worker ESM deployment, embedding essential local assets.
- `dist/server/index.js`: generated Worker; do not edit or commit it.
- `.openai/hosting.json`: preserved Site identity. Static-only hosting was migrated to Worker ESM so `/api/*` can run securely.
- `tests/`: quest, shop, command routing and API boundary checks.
- `docs/ASSETS.md`: asset credits and licenses.

```sh
npm run check
npm run build
node scripts/validate-artifact.mjs
```

The generated artifact contains the Worker and hosting manifest, with locally bundled assets. Use the Sites source workflow to package and deploy the exact pushed commit. Existing private access is preserved.

## Mira, a fellow customer

Mira stands on the farm path. Click her model/name to approach, or select **Mira the customer** in the speech panel once nearby. Ask **“Where can I buy chicken?”** or **“Is there any free job I can do?”** She refers both questions to Theo beside the barn. Theo's name and ground marker are highlighted, and **Walk to Farmer Theo** takes the player to him and opens his conversation.

Mira is a shopper, not a vendor or quest giver: talking to her never spends coins, purchases chickens, or starts a job. Her Muse persona and history are separate from Theo's. Typed preview replies work without credentials; voice, live Muse and optional MMS use the same server configuration as the other NPC.
