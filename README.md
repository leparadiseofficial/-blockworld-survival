# BLOCKWORLD: SURVIVAL

A first-person voxel building and survival prototype for Android and PC.

## Version 0.2
- Small voxel world with grass, dirt, stone, wood and leaves
- First-person movement, looking, jumping and running
- Break blocks to collect them
- Place blocks using your collected inventory
- Five selectable block types with live item counts
- Save and load your world on the same device/browser
- PC keyboard and mouse controls
- Android touch controls

## Play online
https://leparadiseofficial.github.io/-blockworld-survival/

## Controls
**PC:** WASD or arrow keys to move, Space to jump, Shift to run, mouse to look, left click to break, right click to place, keys 1–7 to select blocks, F to eat food.

**Android:** Use the directional buttons to move, drag the middle of the screen to look, and use Jump, Break, Place and Eat. Select blocks from the hotbar.

## Saving
Tap **SAVE** to store the current world in this browser on this device. Tap **LOAD** to restore it, including the selected mode and survival stats. Browser storage is local to the device/browser; clearing site data or using another browser/device may remove or hide the save.

## Run / publish with GitHub Pages
The repository uses GitHub Pages from the `main` branch and root folder. Three.js is loaded from a CDN, so an internet connection is required.

## Project files
- `index.html` — game page and interface
- `style.css` — HUD and mobile layout
- `game.js` — Three.js world and gameplay

This is an early prototype. Crafting, enemies, health, hunger, audio and expanded world generation are planned for future versions.


## Version 0.3
- Procedural pixel textures for grass, dirt, stone, wood, leaves, sand, snow and bedrock.
- Four terrain regions: grassland, forest, desert and snowy tundra.
- Sand and snow can be selected, collected and placed from the expanded hotbar.
- Biome name is shown in the HUD.


## Version 0.4
- Select Survival or Creative before entering the world.
- Creative mode provides unlimited blocks and disables health and hunger damage.
- Survival mode includes health, hunger, zombie attacks and respawning.
- Original voxel-style cows, sheep, pigs and zombies roam the world.
- Aim at a creature and use BREAK to remove it.
- SAVE/LOAD also stores the selected mode and player stats.

Survival animals can be defeated with **Break** to collect meat. Eat with **F** on PC or the **EAT** button on mobile. Zombies chase and damage the player in Survival mode. Creative mode gives unlimited block placement and prevents health/hunger damage.


## Version 0.5 — stability and basic hardening
- Fixed a startup-order bug where creature registries were referenced before initialization.
- Reuses a block-mesh registry during aiming instead of allocating a new array every frame.
- Validates saved-world data and limits block count and coordinates before loading.
- Adds a browser Content Security Policy and a no-referrer policy.
- Adds a GitHub Actions JavaScript syntax check.

## Security notes
This is a static GitHub Pages game. It has no server-side accounts, multiplayer service, or central player database. Save files are stored in local browser storage and are not encrypted or protected from someone who can access the same browser profile. Do not store passwords, payment details, private personal information, or API keys in this game or its repository. A browser Content Security Policy is a useful defence-in-depth measure, not a firewall and not a guarantee against hacking. Repository owners should enable two-factor authentication, keep access limited to trusted collaborators, and protect the main branch with pull-request review where available.
