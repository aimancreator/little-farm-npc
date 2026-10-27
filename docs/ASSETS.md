# Downloaded asset credits

All character, animal, building, fence, tree, crop and prop meshes in the scene are downloaded assets. Scene code adds flat ground/path surfaces, lights and interaction rings, not custom character or scenery models. Meshes are only normalized in scale and placed; the farmer uses included animations.

## Farmer and player

- Creator: **Quaternius**.
- Pack: [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html), February 2022.
- Files: `Farmer.gltf` (Theo) and `Adventurer.gltf` (visible player), each with embedded geometry and 24 animation clips. The player uses the included Idle and Walk clips.
- License: **CC0 1.0**, confirmed by original pack page and included `web/assets/licenses/quaternius-characters.txt`.
- Download mirror: [agentkaerf/FreeModels](https://github.com/agentkaerf/FreeModels/tree/main/Ultimate%20Modular%20Men-%20Feb%202022). The author's public Drive file was quota-blocked during setup. Exact mirror URL is recorded in the download script.

## Nature and crops

- Creator: **Kenney**.
- Pack: [Nature Kit](https://kenney.nl/assets/nature-kit).
- License: **CC0 1.0**, pack license included at `web/assets/licenses/kenney-nature.txt`.
- [Original ZIP](https://kenney.nl/media/pages/assets/nature-kit/37ac38a37b-1677698939/kenney_nature-kit.zip).
- Selected embedded GLB models from `Models/GLTF format/`: oak and pine trees, grass and flowers, rocks, wooden fences, corn, wheat, dirt rows and pumpkins. The source pack is larger; only a subset is shipped.

## Chicken and farm props

- Creator/source: **Innerscene**, original models in the Free Parts Library.
- License: **CC0** according to each linked original model page; downloadable GLB assets. These pages expressly permit reuse, modification and redistribution, including commercial use.
- [Chicken](https://www.innerscene.com/tools/library/3d-parts/low-poly-farm-chicken-70a45bfa).
- [Barn](https://www.innerscene.com/tools/library/3d-parts/low-poly-farm-barn-4340d593); reused at smaller scale as the hens' home.
- [Hay bale](https://www.innerscene.com/tools/library/3d-parts/low-poly-farm-hay-bale-3cfcf2a9).
- [Silo](https://www.innerscene.com/tools/library/3d-parts/low-poly-farm-silo-0e61ee4b).
- [Well](https://www.innerscene.com/tools/library/3d-parts/low-poly-medieval-well-7f4acee5).
- [Water trough](https://www.innerscene.com/tools/library/3d-parts/low-poly-farm-water-trough-95273a8a).
- [Tractor](https://www.innerscene.com/tools/library/3d-parts/low-poly-farm-tractor-5c3dc680).

The original Quaternius farm-building downloads were also quota-blocked. They are not shipped; the working Innerscene models above replace them. Chickens have scripted wandering/bobbing; their downloaded mesh does not contain skeletal walk/peck animations.

## Engine and font

- [Three.js](https://threejs.org/), pinned **0.180.0**, MIT. Locally vendored from the npm distribution through unpkg; license at `web/assets/vendor/LICENSE-three.txt`.
- [Young Serif](https://fonts.google.com/specimen/Young+Serif), by Bastien Sozeau, SIL Open Font License 1.1; local font and `web/assets/licenses/young-serif-OFL.txt` included.

`ASSET-MANIFEST.json` records SHA-256 hashes of shipped models. Download URLs, not model weights or AI API credentials, are tracked. Asset permissions and AI model permissions are separate: these CC0 game meshes do not remove the noncommercial restrictions of Meta MMS/Seamless/AudioCraft weights.

## Sheepdog and sheep update

Moss uses `Husky.gltf` from Quaternius Ultimate Animated Animals (July 2021), CC0, with its included Idle and Walk clips. Downloaded from the same public FreeModels mirror; the license is saved at `web/assets/licenses/quaternius-animals.txt`. Sheep use [Innerscene’s original CC0 sheep](https://www.innerscene.com/tools/library/3d-parts/low-poly-farm-sheep-91c0e0b5). Herding motion is game code acting on these downloaded meshes.

## Mira, the customer

`web/assets/models/Customer.gltf` is the original `Medieval.gltf` character from [Quaternius Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html), downloaded through the public FreeModels mirror. The original pack page declares CC0. The mirror's included license is preserved verbatim at `web/assets/licenses/quaternius-women.txt` (its header says Males, as supplied; the pack page independently confirms the women's pack license). Mira uses its included Idle and Interact animations. No custom model was generated.
