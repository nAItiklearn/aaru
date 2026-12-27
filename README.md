# Aaru

[Play in your browser](https://naitiklearn.github.io/aaru/) · [World design](DESIGN.md) · [Checklist](PLAN.md)

Aaru is an original voxel adventure built with Three.js, TypeScript and Vite. Start with **Rescue the passenger**. A skiff comes back without its pilot. Ask Oru about the child on board, run the floodway and decide who gets to read a letter from tomorrow.

Five connected regions take you from the rising bridge to a windmill brake, linked mirrors, ice arches and the final choice at Sunreturn. Earn marks through missions and spend them on gear. Open the map to set a waypoint. The pilot’s chart unlocks travel to open regions. **Explore all five regions** lets you travel freely without changing the story.

The [screenplay](SCRIPT.md) and [mission sheets](MISSIONS.md) describe the wider design. This playable adaptation tells the story through short dialogue and in-world animations. It starts in a separate save slot from the old bell prototype.

## Story workshop

The next proposal is [Leave the Light On](LEAVE-THE-LIGHT-ON.md). Read the [indie research notes](STORY-RESEARCH.md) and [encounter plan](CROSSINGS.md), or open [shop-study.html](shop-study.html) locally to inspect the illustrated inventory. These drafts are separate from the published game.

## Desktop controls

| Input | Action |
| --- | --- |
| WASD, Shift, Space | Move, run, jump |
| Mouse or arrow keys | Look |
| E | Interact, trigger a challenge or read a clue |
| 1, 2, 3 | Ring bells or turn mirror pairs |
| F | Hold through an ice arch and release between arches |
| M, X | Map, clear waypoint |
| J, B | Journal and rescue replay, shop |
| Z, T | Hold to zoom or toggle golden hour with purchased lenses |
| R | Return to checkpoint or current exploration ridge |
| Esc or P | Pause, resume, switch mode, mute or restart |
| Q | Cycle graphics quality |

Use a keyboard and a WebGL2 browser. If the mouse is released, click the scene to recapture it. Progress is local to the browser and site. Clearing site data removes it.

## Development

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Run `npm test` for the movement, world, mesh and campaign checks. Run `npm run build` for TypeScript and the production bundle, then `npm run preview` to serve it locally.

The 192 × 640 block landscape uses a deterministic height field. Collision uses the same field as the worker mesh. Each worker merges coplanar rectangles and cliff faces, then transfers indexed geometry. Water reflections use a separate camera on Medium and Ultra. Medium caps the internal resolution at 1.44 million pixels. Low scales down the drawing buffer and uses sky reflections. Art, textures and sound effects are generated in code.

For the browser playthrough, install Chrome, start the development server with `npm run dev -- --host 127.0.0.1 --port 5188`, then run `node tests/playthrough.mjs`. The script uses a fresh browser context and writes screenshots to `artifacts/`.

GitHub Actions runs tests and builds on pushes to main. Pages publishes only the contents of `dist`. For forks, select GitHub Actions as the Pages source.

## License

[MIT](LICENSE).
