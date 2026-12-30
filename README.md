# Sunrift

A single-player voxel survival game built with HTML, CSS, JavaScript and Three.js. The landscape, textures, creatures, sound effects and optional music are generated locally.

## Start playing

Open **index.html** in a desktop browser with WebGL enabled. If you received a ZIP, extract the entire Sunrift folder first. No account, install, internet connection, build step or local server is required. Keep the src and vendor folders next to index.html.

Choose **Play** to enter Amberfall. Click in the landscape if the browser needs a second gesture to capture the mouse. Use the world button at the lower left of the title screen to create another world by seed or return to an existing one. The same seed always generates the same untouched terrain.

## First expedition

1. Press **E** and drag the stone axe from the first backpack square onto your belt. Close the pack with **E**. Aim at an oak trunk and hold the left mouse button. Wood goes directly into your pack.
2. Select a recipe in the pack, then click its result. Turn a log into four planks, then turn two planks into four sticks.
3. Select the crafting table in slot **8**. Aim at a nearby patch of ground and right-click to place it. Aim at the table and right-click again to open its larger crafting grid.
4. Mine stone for cobblestone. Make a better pickaxe, build shelter, or follow the coast. Gather berries from oak leaves or hunt for roast before nightfall. Health recovers while hunger stays at 15 or higher.
5. At dusk, watch for glowing-eyed scarabs. Fight with a sword or wall yourself in. A full day and night lasts nine minutes of active play. Respawning returns you to the starting area with your inventory and the world intact.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Walk |
| Mouse or arrow keys | Look |
| Space | Jump or swim up. Hold while moving to climb out of water |
| R or Ctrl while moving forward | Sprint while fed |
| Shift | Crouch, guard against walking off edges, or dive |
| Hold left mouse | Mine or attack |
| Right mouse | Place the selected block, eat, or use a table |
| Shift + right mouse | Place against a crafting table |
| 1–9 or wheel | Select belt slot |
| Middle mouse | Select the targeted block if it is on your belt |
| E | Open or close the pack |
| H | Controls |
| Escape | Pause, go back, or close the pack |

In the pack, drag between slots or click a source and destination. Right-click to split a stack or place one item. Shift-click to transfer between the pack and belt. Select a recipe to fill the grid or assemble it manually. Shift-click a recipe to fill multiple sets, then Shift-click the result to craft in bulk. Closing the grid returns unused ingredients.

## Tools and durability

The equipped tool shows its remaining and maximum uses. The bar under each tool goes from green to yellow to red. At five uses you get a warning. Each completed block break or successful hit costs one use, including when using the wrong tool. Missed attacks, canceled mining and placing items are free. A tool disappears at zero. Spare tools have their own condition, which survives inventory moves and world saves.

| Tool | Uses | Best use |
| --- | ---: | --- |
| Wooden pickaxe | 64 | Stone, cobblestone and coal ore |
| Stone pickaxe | 128 | Also mines iron ore |
| Iron pickaxe | 256 | Also mines gold and diamond ore |
| Diamond pickaxe | 1,024 | Fastest mining |
| Stone axe | 128 | Logs, leaves, planks and crafting tables |
| Stone shovel | 128 | Grass blocks, dirt, sand and gravel |
| Sword | 150 | Combat |

New worlds include a stone axe in the backpack. Earlier saves retain their existing items and start any previously untracked tools at full durability. Craft an axe with three cobblestone and two sticks at a table. The stone shovel takes one cobblestone and two sticks. Each pickaxe needs three matching materials and two sticks. The recipe list also covers the sword, glass, planks, sticks and crafting table. Ore blocks are used directly as ingredients. Bedrock cannot be mined.

## Saving and settings

The game saves every nine seconds of play, on pause, on Save & quit and when leaving the page. Each seed stores the edited blocks, clock, player state, selected slot, tool condition and inventory in browser local storage. Creatures repopulate on load. Keep the same browser profile and file location to return to your worlds. Clearing site data, using private browsing or moving the file may make saves unavailable. The game displays a warning if browser storage is unavailable or full.

Settings control render distance, field of view, mouse sensitivity, master volume, sound effects, music, coordinates and the FPS display. Music starts off. For best performance use browser hardware acceleration. On software renderers the game starts at a reduced gameplay resolution and a smaller render distance. Lower the distance in Settings if play feels slow. A desktop keyboard and mouse are required for the full controls.

## Implementation

The world streams horizontally in 16 × 16 chunks, 80 blocks tall. Seeded terrain combines noise, a protected starting bay, ridges, caves, ores and coastal vegetation. Only edits need saving. Indexed chunk meshes omit internal faces, batch the texture atlas, shade corners with vertex ambient occlusion, and cull terrain outside the camera view. The sky, directional lighting, fog and water animate over time. Water occupies fixed cells and does not spread. Wildlife uses local steering and obstacle checks, so complex enclosures can stop a creature.

The scripts are classic browser scripts to support opening the game from disk. The shared SR namespace connects the simulation in engine.js, terrain and materials in world.js and textures.js, visual presentation in sky.js, art.js and view.js, inventory and crafting in inventory.js, creatures in wildlife.js, audio in audio.js and input, saves and game state in main.js. The vendor folder includes Three.js r160 and the Pixelify Sans, Nunito Sans and Silkscreen fonts with their respective licenses.
