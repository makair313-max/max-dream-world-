# MAX: LOST IN DREAMS

A 2D pixel-art platformer in plain HTML5 Canvas and JavaScript. No image or audio files: every sprite is pixel data in
code and all music is made with Web Audio.

## Where things are

| Folder | What it holds |
| --- | --- |
| `sprite-check.html` | Sprite check page: every animation at normal size and 4x zoom |
| `src/sprites/` | Palette, sprite decoder and baked pixel data the game loads |
| `src/sheet/` | Code and style of the sprite check page |
| `tools/rig/` | The drawing workshop: hand-drawn head, hands, feet, body painter, props, poses |

Open `sprite-check.html` in a browser. It needs no build step and no server.

## Changing Max

1. Edit a drawing in `tools/rig/head.mjs`, `body.mjs`, `props.mjs`, or a pose in `tools/rig/anims/`.
2. Look at it: `node tools/rig/sheet.mjs out.png ./anims/ground.mjs 8 both walk --wrap=5`
3. Check and bake: `node tools/rig/bake.mjs`

`bake.mjs` refuses nothing silently. It lists any frame with an open outline, stray pixels, loose pieces, stretched limbs,
feet above or below the ground, or feet that slide while planted.

## Build order

- [ ] 1. Max's sprite sheet (waiting for approval)
- [ ] 2. World 1 enemies, boss and tiles sprite sheet
- [ ] 3. Title, saves, options, engine, touch controls, Pillow Slam, level 1-1
- [ ] 4. World 1 overworld, shop, bonus house, levels 1-2 to 1-10
- [ ] 5. Levels 1-11 to 1-20, boss, cutscenes, Dream Map
- [ ] 6. Worlds 2 to 10, one at a time
- [ ] 7. Endings, credits, unlockable modes
