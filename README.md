# Aaru

[Play in your browser](https://naitiklearn.github.io/aaru/) · [World design](DESIGN.md) · [Checklist](PLAN.md)

Aaru is an original voxel adventure built with Three.js, TypeScript and Vite. In **Begin adventure**, answer the bells of Bellwater Hollow to raise the first crossing. A correct phrase becomes a checkpoint on this browser. The last echo flows backwards.

**Explore all five regions** opens the trail from the start and leaves adventure progress alone. Follow it north through the saffron mill, the observatory and the ice aqueduct to the solar ring. Bellwater is the playable story chapter. The other four landscapes are open for exploration while their adventures await playtesting and approval.

The [five-act screenplay](SCRIPT.md) and [mission sheets](MISSIONS.md) describe future campaign content. The current build adds animated village scenery, a sunset menu, layered forest canopies, water reflections, contact shading, smoother step and landing motion, and a wider view while sprinting. The village characters are scenery for this release.

## Desktop controls

| Input | Action |
| --- | --- |
| WASD, Shift, Space | Move, run, jump |
| Mouse or arrow keys | Look |
| E | Listen or replay at the bell tower |
| 1, 2, 3 or aim and click | Answer with the left, middle or right bell |
| R | Return to checkpoint or current exploration ridge |
| Esc or P | Pause, resume, switch mode, mute or restart |
| Q | Cycle graphics quality |

Use a keyboard and a WebGL2 browser. If the mouse is released, click the scene to recapture it. Progress is local to the browser and site. Clearing site data removes it.

## Development

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Run `npm test` for the movement, world, mesh and echo checks. Run `npm run build` for TypeScript and the production bundle, then `npm run preview` to serve it locally.

The 192 × 640 block landscape uses a deterministic height field. Collision uses the same field as the worker mesh. Each worker merges coplanar rectangles and cliff faces, then transfers indexed geometry. Water reflections use a separate camera on Medium and Ultra. Medium caps the internal resolution at 1.44 million pixels. Low scales down the drawing buffer and uses sky reflections. Art, textures and sound effects are generated in code.

For the browser playthrough, install Chrome, start the preview on port 4188 with `npm run preview -- --port 4188`, then run `node tests/playthrough.mjs`. The script uses a fresh browser context and writes screenshots to `artifacts/`.

GitHub Actions runs tests and builds on pushes to main. Pages publishes only the contents of `dist`. For forks, select GitHub Actions as the Pages source.

## License

[MIT](LICENSE).
