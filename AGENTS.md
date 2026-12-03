# Roblox Remotion Factory (`roblox-remotion`)

This repository is a modular **9:16 (`1080x1920 @ 30fps`, `30–60s`) 3D Roblox Storytelling Shorts Factory** built with Remotion, Three.js (`@remotion/three`), rigged Roblox Toolbox assets, procedural noise PBR materials, 360° painted cloud skyboxes, and local Kokoro TTS (`am_adam` helium voice).

## Agent Instructions
- Whenever asked to create, edit, or render a Roblox Short video, **always load and follow the project-local skill**:
  `.agents/skills/roblox-short-factory/SKILL.md`
- **Hard Production Rules**:
  - **NO floating cards, head badges, UI popups, or Unicode emojis** — render ONLY clean word-by-word captions (`<ShortsHUD />`).
  - **Fast ADHD editing**: cut shots every **3–5 seconds** (`90–150` frames) with constant visual action/motion.
  - **Active-speaker camera**: whenever a character speaks, cut directly to frame that speaking character.
  - **Zero character clipping**: keep characters spaced **`>= 2.6` units** apart (`>= 3.2` when moving/gesturing) so bodies/arms never clip through each other.
  - **Always `am_adam` helium slightly fast voice** (`base_speed=1.02`, `pitch_factor=1.35`).
- Consult `public/assets/catalog-index.json` and `src/assets/catalog.ts` for available outfits, hairstyles, faces, hats, and skyboxes.
- If a script requires a setting beyond `RobloxTown`, build a new reusable 3D location inside `src/locations/` using `<RobloxSkybox />` (for exteriors) and `<NoiseMaterial />` (never flat untextured boxes or flat solid-color skies).
- Always use `npx.cmd` / `npm.cmd` on Windows PowerShell.
