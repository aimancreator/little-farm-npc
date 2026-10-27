# Product
<!-- impeccable:product-schema 1 -->
## Platform
web
## Stack
Three.js browser game with a Worker ESM backend. Framework-free ES modules; local Node server for preview.
## Users
Meta hackathon demo players; longer-term target is a fantasy VR game.
## Product Purpose
Explore how natural speech supports both NPC dialogue and game actions. The farm is a fantasy prototype setting: Theo offers work, sells chickens, and lends Moss for sheep herding.
## Capabilities and Constraints
- Visible downloaded adventurer, animated farmer, female customer Mira, sheepdog, chickens and sheep.
- Mira is another chicken customer. She directs requests for chicken sellers or available work to Theo; she cannot sell birds or assign jobs.
- Ask Theo for help, choose manual chicken catching or dog-assisted sheep gathering.
- Give Moss gather sheep, follow me and stay instructions.
- Buy chickens by spoken/typed quantity; Theo quotes prices and refuses free requests angrily.
- Download free-to-use models; do not create custom character/scenery meshes.
- Prefer Meta models throughout. Meta Voice Transcribe and Muse are integrated behind server secrets, unverified with a real account until the user configures MODEL_API_KEY. MMS TTS requires a separate inference service.
- Preview mode uses labeled scripted replies and typed commands. No silent non-Meta speech substitutions.
- Demo economy assumption: 10 coins/chicken, 50 initial coins, stock of 8. These values were chosen for an editable prototype, not provided as product requirements.
## Product Principles
- Spoken and typed input use the same action rules.
- NPC replies reflect actual game state; model text cannot grant inventory.
- Manual chicken catching and dog sheep gathering remain distinct activities.
- Keep secret values out of browser code and source control.
- Track downloaded asset licenses and distinguish preview from live AI.
