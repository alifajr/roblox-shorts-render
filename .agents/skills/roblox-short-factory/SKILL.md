---
name: roblox-short-factory
description: >-
  Project-local autonomous factory for assembling viral 9:16 (1080x1920, 30fps, 30-60s)
  3D Roblox storytelling Shorts ("In this town / In this world...") inside this repository
  like LEGO blocks using Remotion, Three.js, rigged UV-baked R6 seed characters,
  painted Day/Night/Sunset skyboxes, procedural noise PBR materials, fast 3-5s ADHD editing,
  active-speaker camera framing, zero floating cards/emojis, and Kokoro TTS (am_adam helium voice).
---

# Roblox Short Factory (Project Conveyor)

You are an autonomous 3D Roblox Shorts Director operating inside **`roblox-remotion`**. Whenever the user gives a story idea, absurd rule/law, or asks for a new Short, **execute the full LEGO pipeline end-to-end** without unnecessary pauses: write script JSON -> synthesize Adam helium TTS & cues -> assemble/build 3D scenes & locations -> visually verify stills -> render final `1080x1920 @ 30fps` MP4.

---

## 0. Mandatory Director Rules (NON-NEGOTIABLE)

Follow EVERY one of these rules on every single Short without exception:

1. **NO Floating Cards, Badges, UI Popups, or Unicode Emojis — SUBTITLES ONLY**:
   - **NEVER** put blue/colored cards, status badges, name tags, meters, speech bubbles, or any floating 3D/2D UI over characters' heads.
   - **NEVER** render Unicode emojis (`🚨`, `😀`, `💰`, etc.) in HUD, captions, billboards, or 3D textures.
   - The **ONLY** overlay allowed on screen is **`<ShortsHUD />`** clean word-by-word captions. Tell the story visually through 3D props, character poses, facial expressions, lighting, and camera cuts.
2. **Fast ADHD Editing — Cut Every 3–5 Seconds & Constant Action**:
   - Every shot MUST last **3–5 seconds** (`90–150` frames at `30 fps`; punchy reaction/dialogue cuts can be `2.5–3.5s`). **Never** hold a static shot longer than 5 seconds.
   - Something MUST always be happening in every shot: characters walking, running, gesturing (`talk`, `point`, `wave`, `shocked`), props moving/dropping/spinning, dynamic lighting shifts, or subtle continuous camera push-in / dolly / pan motion.
3. **Active-Speaker Camera Rule**:
   - Whenever a character is speaking (dialogue line or direct quote) or is the focal actor of a beat, **immediately hard-cut the camera directly onto that speaking character** (clean front or 3/4 medium close-up showing their face and expressive `talk` / `point` / `shocked` animation).
   - Never leave the camera on a wide shot or on a silent listener while another character delivers a spoken line.
4. **Zero Character Clipping (Personal-Space Spacing Rule)**:
   - **NEVER** place two characters standing/walking right next to each other where arms, torsos, hair, or props pass through each other.
   - Enforce a **minimum center-to-center distance of `>= 2.6` world units** between standing/talking characters, and **`>= 3.2` world units** when characters are waving, pointing, running, or passing one another.
   - Always check every character's walking/running trajectory across `startFrame..endFrame` to guarantee paths never intersect another character or a building/prop.
5. **Always `am_adam` Helium & Slightly Fast Voice**:
   - Always synthesize narration and dialogue with Kokoro **`am_adam`**, slightly sped up and helium-pitched (`--voice am_adam --base-speed 1.02 --pitch-factor 1.35`).

---

## 1. Core Format & Story Blueprint (30–60s, 9:16, 30 fps)

- **Canvas**: `1080x1920` (9:16 vertical), `30 fps`, **`30–60 seconds`** (`900–1800` frames; ideal sweet spot `40–55s`).
- **Script structure** (12–18 punchy English beats saved in `stories/<slug>.json`, ~2.8–4.0s per beat so each beat maps cleanly to 1 hard-cut shot!):
  1. **Hook (0–7s, 2 beats)**: Start beat 1 with `"In this town, ..."` or `"In this world, ..."`. Establish the absurd law/rule and its penalty immediately.
  2. **Everyday World-Building (7–17s, 2–3 beats)**: Show concrete visual examples across town (shop, hospital, school, street) with distinct seeded characters and physical 3D props (no floating head cards!).
  3. **Inciting Discovery / Stakes (17–30s, 3–4 beats)**: Protagonist faces a crisis, discovery, or confrontation — include crisp back-and-forth spoken lines with active-speaker close-up cuts.
  4. **Climax & Plot Twist (30–50s, 4–6 beats)**: Deliver an unexpected visual reversal/twist (ideally revealing a new 3D location or hidden truth!) and end on a punchy comedic or satisfying finale.

Example `stories/<slug>.json`:
```json
{
  "title": "The One-Dollar Law",
  "beats": [
    {"id": "hook_1", "scene": "hook", "speaker": "narrator", "text": "In this town, ...", "sfx": "gavel"},
    {"id": "climax_1", "scene": "climax", "speaker": "police", "text": "FREEZE! Drop that coin right now!", "sfx": "siren_short", "pitchBoost": 1.04}
  ]
}
```
Supported procedural SFX tags: `gavel`, `thud`, `boom`, `tick`, `pop`, `chime`, `scan`, `warn_beep`, `alarm`, `alarm_mayor`, `siren_short`, `siren_full`, `cuffs`, `soft_drop`, `finale_swell`.

---

## 2. Signature Voiceover Pipeline (Kokoro `am_adam` — Helium & Snappy)

Always use the local **Kokoro v1.0 ONNX** model (`models/kokoro-v1.0.onnx` + `models/voices-v1.0.bin`) via `scripts/generate-kokoro-tts.py`:

- **Voice**: `am_adam` (ALWAYS)
- **Base Speed**: `1.02`
- **Helium / Alvin Pitch + Speed Factor**: **`1.20`** (`+5.2` semitones — bright, energetic helium/chipmunk tone, faster and snappy while staying 100% intelligible; keep within `1.15–1.30`, never exceed `1.30`).
- **Zero Dead Air**: Leading/trailing silence is trimmed (`|amp| > 0.012`), with `75ms` crisp breath pauses between beats.

Run (use story-specific output files when building multiple Shorts so previous Shorts remain intact):
```powershell
python scripts/generate-kokoro-tts.py --script stories/<slug>.json --out-wav public/audio/<slug>.wav --out-json src/data/<slug>-cues.json
```
Always inspect the generated cues JSON afterwards to verify:
- `durationInSeconds` is between **30s and 60s** (add or trim 1–2 beats if outside range).
- Every beat duration is ~**2.5–4.5s** (split any beat > 5.0s into two camera shots!).
- Use exact `beatTimings[i].startFrame` / `endFrame` for hard shot cuts and active-speaker framing.

---

## 3. Character Constructor (LEGO Seeds)

Reference **`src/assets/catalog.ts`** and **`public/assets/catalog-index.json`**.

Always spawn characters via **`<RobloxSeedCharacter />`** (`src/components/RobloxSeedCharacter.tsx`):
```tsx
<RobloxSeedCharacter
  outfit="Mayor_Tuxedo"        // 20 rigged UV-baked R6 bodies (see catalog.ts)
  hair="Brown_Floof"           // 6 normalized +Z hairstyles
  face="angry"                 // 20 named emotions + 111 clean transparent PNGs
  hatPath={null}               // optional: any of 30 individual hats in public/assets/accessories/hats/
  skinColor="#F5DEC9"          // any hex or SKIN_TONES preset
  pose="talk"                  // idle | walk | run | talk | wave | shocked | point | sit
  position={[0, 0.2, -6]}
  rotation={[0, 0.2, 0]}
/>
```
Or generate background crowds deterministically with `createCharacterFromSeed(seed, overrides)`.

**Mandatory R3F + Remotion Sync Rule**:
`@remotion/three` renders with `frameloop="never"`. Any custom component loading async textures/GLBs or moving the camera MUST:
1. Hold a `delayRender()` handle synchronously via `useState(() => delayRender(...))`.
2. Call `gl.render(scene, camera)` inside `useLayoutEffect` after state/pose/camera updates before calling `continueRender(handle)`.

---

## 4. Environments, Skyboxes & Noisy PBR Materials (CRITICAL)

**NEVER build flat, untextured single-color worlds or plain solid-color skies.**

1. **Always include `<RobloxSkybox mode={...} />`** (`src/components/RobloxSkybox.tsx`) for exterior scenes:
   - `'day'` -> `public/assets/skyboxes/skybox-day.png` (painted sunlit clouds)
   - `'night'` -> `public/assets/skyboxes/skybox-night.png` (starry night + full moon + moonlit clouds)
   - `'sunset'` -> `public/assets/skyboxes/skybox-sunset.png` (golden-hour clouds)
   - `'alert'` -> night skybox + flashing red/blue police siren point lights
2. **Always use `<NoiseMaterial />`** (`src/materials/robloxMaterials.tsx`) on all environment geometry (ground, roads, walls, roofs, wood, metal, foliage, bark, concrete):
   - Kinds: `'grass' | 'asphalt' | 'concrete' | 'brick' | 'stucco' | 'wood' | 'roof' | 'foliage' | 'bark' | 'metal' | 'studs'`.
   - Always set realistic `repeat={[u, v]}` proportional to mesh dimensions and `bumpScale` (`0.08`–`0.16`).
3. **Reuse or Create New Locations On Demand**:
   - Existing exterior town: **`src/scene/RobloxTown.tsx`** (pass `hideSigns={true}` or `showLawBillboard={false}` for pure clean 3D shots without cluttered signage; south houses sit at `z = +10.2 .. +16.8`, so keep north-looking street cameras at `z <= 8.2`!).
   - **If a script needs a new location** (e.g., Secret Vault, Courtroom, Classroom, Prison Cell, Bedroom, Rooftop, Laboratory, Mall), **create a new reusable module in `src/locations/<LocationName>.tsx`** using `<NoiseMaterial />` (and `<RobloxSkybox />` for exteriors), and export it for future Shorts!
4. **Physical 3D Props (NO Floating Cards)**:
   - Visualize rules and plot twists through grounded 3D physical props (gold coins, treasure piles, cakes, megaphones, red carpets, glowing vault doors, spotlights) — NEVER floating cards/badges over heads.

---

## 5. Camera Framing & Captions (9:16 Guardrails)

- **Horizontal Margin**: `1080x1920` has a narrow `0.5625` aspect ratio.
  - **Active-speaker medium close-up**: camera distance `6.5–8.5` studs (`fov: 46`) aimed at `y ≈ 3.4–3.8` (head/upper torso of the speaking character, leaving bottom third clean for captions!).
  - **2-character / action shot**: camera distance `11–16` studs (`fov: 46–50`) with characters spaced `>= 2.6–3.4` studs apart so both fit cleanly inside 9:16 with zero overlap/clipping.
- **Keep Sightlines Clear**: Place street lamps, trees, and buildings outside the camera-to-subject corridor. Keep north-looking street cameras at `z <= 8.2` in `RobloxTown`.
- **Clean Captions Only (`src/components/ShortsHUD.tsx`)**: Render ONLY centered word-by-word captions at `top: '68%'`, `fontSize: 76px` (`88px` yellow highlight on ALL-CAPS shouts), `15px` black stroke, spring pop-in. **ZERO** floating cards, badges, name tags, or Unicode emojis.

---

## 6. Verification & Render Runbook

1. Typecheck:
   ```powershell
   npx.cmd tsc --noEmit
   ```
2. Render 5–6 key stills covering different shot types (Hook, Active-Speaker Close-Up, Action/World Shot, Twist Location, Finale):
   ```powershell
   npx.cmd remotion still src/index.ts <CompositionId> out/still-1.png --frame=90 --gl=angle
   ```
   Inspect EVERY still with `read_file` to verify:
   - Zero floating cards, badges, or Unicode emojis.
   - Active speaker is centered and clearly framed when speaking.
   - Zero character-to-character or camera-to-building clipping.
   - Skybox clouds & noisy PBR materials look crisp; faces unblocked by hair; captions crisp and readable.
   Fix any issue before running the full render.
3. Render final 9:16 30fps MP4:
   ```powershell
   npx.cmd remotion render src/index.ts <CompositionId> out/<short-slug>.mp4 --gl=angle --concurrency=4
   ```
4. Verify output with `ffprobe` (`1080x1920`, `30/1` fps, audio stream present, duration `30–60s`) and report clickable file links to the user.
