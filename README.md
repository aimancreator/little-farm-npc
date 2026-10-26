# Little Farm

A Three.js farm prototype for a Meta hackathon NPC game. This first milestone is playable without credentials: downloaded farm models, an animated player, an animated farmer, wandering chickens, movement, scripted dialogue, a three-hen rescue quest, and reset.

## Run locally

From this directory:

```sh
npm run dev
```

Open http://localhost:5173. Python 3 serves the static project; no npm install or build is required. Three.js is pinned to 0.180.0 and vendored with its license. All runtime model/font files are local.

## Play

- WASD / arrow keys: walk your adventurer relative to the camera.
- Click Theo or a chicken: approach and interact; click open ground to walk there.
- Drag: orbit. Scroll / pinch: zoom.
- E or the bottom action button: interact nearby.
- Talk to Theo, find Clover near the corn, Pip near the well, and Pearl by the back trees. Bring each home, then return to Theo.
- Touch devices have directional buttons. Controls, asset credits and restart are available on screen.

The miniature barn in the fenced yard marks the hens' home. Theo's animations come from the downloaded farmer model. Emotion changes are currently text/quest cues; crying facial animation, AI dialogue, STT and TTS are not implemented yet. Quest state resets on reload or restart.

## Project map

- `dist/game.js`: Three.js rendering, model loading, movement and interactions.
- `dist/quest.js`: quest state and scripted conversation preview.
- `dist/assets/`: credited third-party models, engine and font.
- `docs/ASSETS.md`: sources, license evidence and download notes.
- `docs/META-RESEARCH.md`: Meta model options and integration plan.
- `scripts/download-assets.py`: provenance URLs / repeatable downloads for engine, farmer and main farm props. Kenney subset came from the linked Nature Kit ZIP; see asset notes.
- `tests/quest.test.mjs`: quest rules, duplicate/invalid rescue protection and completion.

Run `npm run check` for JavaScript syntax and quest checks. `dist/` is ready to host as static files. It must be served over HTTP(S), because model fetching and JavaScript modules do not work reliably from `file://`.

## Next milestone

Connect microphone transcription → Muse dialogue with real game state → self-hosted Meta MMS TTS. No API keys or model weights are included. Read the research notes before selecting a host or TTS checkpoint.

## Verification performed

- Browser loaded all runtime models without console errors or warnings.
- Approached Theo and exercised conversation choices.
- Completed the three-hen rescue loop through the visible scene controls, including navigation around farm buildings.
- Checked quest completion and farmer mood, restart, credits and a narrow viewport.
- Automated quest rules and JavaScript syntax checks pass.
