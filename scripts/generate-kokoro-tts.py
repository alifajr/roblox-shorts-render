import argparse
import json
import math
import re
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly

ROOT = Path(__file__).resolve().parent.parent
MODEL_PATH = ROOT / "models" / "kokoro-v1.0.onnx"
VOICES_PATH = ROOT / "models" / "voices-v1.0.bin"
PUBLIC_DIR = ROOT / "public"
PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

SR = 24000
FPS = 30

# Signature Roblox Shorts voice profile:
# Kokoro am_adam + strong tasteful helium/Alvin pitch shift (+5.2 semitones) & snappy pacing!
DEFAULT_VOICE = "am_adam"
DEFAULT_BASE_SPEED = 1.02
DEFAULT_PITCH_SPEED_FACTOR = 1.35  # +5.20 semitones helium/chipmunk vibe, clearly intelligible & fast

DEFAULT_BEATS = [
    {"id": "hook_1", "scene": "hook", "text": "In this town, the Mayor passed one completely absurd law.", "sfx": "gavel"},
    {"id": "hook_2", "scene": "hook", "text": "You are NEVER allowed to stop smiling, not even for a second.", "sfx": "tick"},
    {"id": "hook_3", "scene": "hook", "text": "If your smile drops, the Smile Police arrest you on the spot.", "sfx": "siren_short"},
    {"id": "world_1", "scene": "world", "text": "Every morning, the whole town wakes up forcing huge fake grins.", "sfx": "chime"},
    {"id": "world_2", "scene": "world", "text": "At the hospital, doctors smile through surgeries, and workers grin carrying steel.", "sfx": "tick"},
    {"id": "world_3", "scene": "world", "text": "Even kids tape painted cardboard smiles over their faces just to survive school.", "sfx": "pop"},
    {"id": "world_4", "scene": "world", "text": "A glowing badge over every head tracks your smile every single second.", "sfx": "scan"},
    {"id": "stakes_1", "scene": "stakes", "text": "Everyone obeyed, except my best friend Leo, who just lost his dog yesterday.", "sfx": "soft_drop"},
    {"id": "stakes_2", "scene": "stakes", "text": "All morning, his cheeks were shaking, and his smile badge kept flickering yellow.", "sfx": "warn_beep"},
    {"id": "stakes_3", "scene": "stakes", "text": "I walked beside him toward City Hall, telling terrible jokes to keep him grinning.", "sfx": "tick"},
    {"id": "climax_1", "scene": "climax", "text": "Then right in front of the Mayor's speech, Leo tripped on the curb.", "sfx": "thud"},
    {"id": "climax_2", "scene": "climax", "text": "His dog's red collar hit the sidewalk, and for ONE second, his smile vanished.", "sfx": "alarm"},
    {"id": "climax_3", "scene": "climax", "text": "Sirens blared! The Smile Police sprinted in, pointing straight at Leo!", "sfx": "siren_full"},
    {"id": "twist_1", "scene": "twist", "text": "The Mayor stormed down the steps, furious, screaming right in Leo's face.", "sfx": "boom"},
    {"id": "twist_2", "scene": "twist", "text": "NO FROWNING IN MY TOWN! WAIT—", "sfx": "alarm_mayor"},
    {"id": "twist_3", "scene": "twist", "text": "He was yelling SO angrily that his OWN face triggered the town scanner!", "sfx": "siren_full"},
    {"id": "finale_1", "scene": "finale", "text": "Red lights flashed over the Mayor's head, and the police arrested HIM instead!", "sfx": "cuffs"},
    {"id": "finale_2", "scene": "finale", "text": "And for the first time in ten years, the whole town finally laughed for real.", "sfx": "finale_swell"},
]


def trim_silence(samples: np.ndarray, threshold: float = 0.012, pad: int = 720) -> np.ndarray:
    idx = np.where(np.abs(samples) > threshold)[0]
    if len(idx) == 0:
        return samples
    start = max(0, int(idx[0]) - pad)
    end = min(len(samples), int(idx[-1]) + pad)
    return samples[start:end]


def pitch_and_speed_shift(samples: np.ndarray, factor: float) -> np.ndarray:
    up = 100
    down = int(round(100 * factor))
    return resample_poly(samples.astype(np.float64), up, down).astype(np.float32)


def split_caption_chunks(text: str) -> list[str]:
    raw_words = text.replace("—", " ").split()
    chunks: list[str] = []
    short_glue = {
        "in", "the", "a", "an", "to", "of", "on", "at", "for", "my",
        "his", "her", "and", "but", "not", "or", "is", "are", "was", "were",
    }
    i = 0
    while i < len(raw_words):
        w = raw_words[i]
        clean_w = re.sub(r"[^A-Za-z]", "", w)
        if len(clean_w) >= 2 and clean_w.isupper():
            chunks.append(w)
            i += 1
            continue
        if i + 1 < len(raw_words):
            w2 = raw_words[i + 1]
            clean_w2 = re.sub(r"[^A-Za-z]", "", w2)
            if len(clean_w2) >= 2 and clean_w2.isupper():
                chunks.append(w)
                i += 1
                continue
            if (
                w.lower().strip(",.!?") in short_glue
                and i + 2 < len(raw_words)
                and len(w) + len(w2) + len(raw_words[i + 2]) <= 15
                and not (
                    len(re.sub(r"[^A-Za-z]", "", raw_words[i + 2])) >= 2
                    and re.sub(r"[^A-Za-z]", "", raw_words[i + 2]).isupper()
                )
            ):
                chunks.append(f"{w} {w2} {raw_words[i + 2]}")
                i += 3
                continue
            if len(w) + len(w2) <= 14:
                chunks.append(f"{w} {w2}")
                i += 2
                continue
        chunks.append(w)
        i += 1
    return chunks


def synth_sfx(kind: str, sr: int = SR) -> np.ndarray:
    def env(n, a=0.02, d=0.3):
        t = np.linspace(0, 1, n, dtype=np.float32)
        return np.minimum(1.0, t / max(a, 1e-4)) * np.exp(-t / max(d, 1e-4))

    if kind in ("gavel", "thud", "boom"):
        dur = 0.28 if kind != "boom" else 0.45
        n = int(sr * dur)
        t = np.arange(n, dtype=np.float32) / sr
        freq = np.linspace(150.0, 42.0, n, dtype=np.float32)
        sig = np.sin(2 * np.pi * np.cumsum(freq) / sr) * np.exp(-t * (11.0 if kind != "boom" else 6.0))
        return (sig * 0.24).astype(np.float32)

    if kind in ("tick", "pop"):
        n = int(sr * 0.08)
        t = np.arange(n, dtype=np.float32) / sr
        f = 780.0 if kind == "tick" else 520.0
        return (np.sin(2 * np.pi * f * t) * np.exp(-t * 48.0) * 0.14).astype(np.float32)

    if kind == "chime":
        n = int(sr * 0.35)
        t = np.arange(n, dtype=np.float32) / sr
        sig = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * np.exp(-t * 9.0)
        return (sig * 0.10).astype(np.float32)

    if kind in ("scan", "warn_beep"):
        n = int(sr * 0.42)
        t = np.arange(n, dtype=np.float32) / sr
        b1 = (t < 0.12).astype(np.float32) * np.sin(2 * np.pi * (920 if kind == "warn_beep" else 1200) * t)
        b2 = ((t > 0.20) & (t < 0.32)).astype(np.float32) * np.sin(2 * np.pi * (820 if kind == "warn_beep" else 1480) * t)
        return ((b1 + b2) * 0.13).astype(np.float32)

    if kind in ("alarm", "alarm_mayor"):
        n = int(sr * 0.75)
        t = np.arange(n, dtype=np.float32) / sr
        sq = np.sign(np.sin(2 * np.pi * (680 + 180 * (np.sin(2 * np.pi * 8 * t) > 0)) * t))
        return (sq * np.exp(-t * 2.2) * 0.12).astype(np.float32)

    if kind in ("siren_short", "siren_full"):
        dur = 0.75 if kind == "siren_short" else 1.45
        n = int(sr * dur)
        t = np.arange(n, dtype=np.float32) / sr
        f = 720.0 + 260.0 * np.sin(2 * np.pi * 2.6 * t)
        fade = np.minimum(1.0, t / 0.08) * np.minimum(1.0, (dur - t) / 0.15)
        return (np.sin(2 * np.pi * np.cumsum(f) / sr) * fade * 0.12).astype(np.float32)

    if kind == "cuffs":
        n = int(sr * 0.25)
        t = np.arange(n, dtype=np.float32) / sr
        noise = np.random.default_rng(7).standard_normal(n).astype(np.float32)
        return ((np.sin(2 * np.pi * 2400 * t) * 0.6 + noise * 0.4) * np.exp(-t * 32.0) * 0.16).astype(np.float32)

    if kind == "soft_drop":
        n = int(sr * 0.45)
        f = np.linspace(380.0, 210.0, n, dtype=np.float32)
        return (np.sin(2 * np.pi * np.cumsum(f) / sr) * env(n, 0.05, 0.4) * 0.12).astype(np.float32)

    if kind == "finale_swell":
        n = int(sr * 1.8)
        t = np.arange(n, dtype=np.float32) / sr
        notes = [261.63, 329.63, 392.00, 493.88, 587.33]
        sig = sum(np.sin(2 * np.pi * f * t) for f in notes) / len(notes)
        fade = np.minimum(1.0, t / 0.35) * np.minimum(1.0, (1.8 - t) / 0.6)
        return (sig * fade * 0.18).astype(np.float32)

    return np.zeros(1, dtype=np.float32)


def generate_bgm(total_samples: int, climax_sample: int, finale_sample: int) -> np.ndarray:
    out = np.zeros(total_samples, dtype=np.float32)
    step_samples = int(SR * 0.22)
    pat_quirky = [220.0, 261.63, 329.63, 293.66, 220.0, 246.94, 329.63, 392.00]
    pat_tense = [146.83, 174.61, 220.0, 207.65, 146.83, 174.61, 233.08, 220.0]
    pat_happy = [261.63, 329.63, 392.00, 523.25, 293.66, 349.23, 440.00, 523.25]

    pos, step_i = 0, 0
    while pos < total_samples:
        end = min(total_samples, pos + step_samples)
        lt = np.arange(end - pos, dtype=np.float32) / SR
        if pos >= finale_sample:
            freq = pat_happy[step_i % len(pat_happy)]
        elif pos >= climax_sample:
            freq = pat_tense[step_i % len(pat_tense)]
        else:
            freq = pat_quirky[step_i % len(pat_quirky)]
        note = (np.sin(2 * np.pi * freq * lt) + 0.25 * np.sin(2 * np.pi * freq * 2 * lt)) * np.exp(-lt * 7.5)
        out[pos:end] += note * 0.030
        pos = end
        step_i += 1
    fade_n = min(int(SR * 0.8), total_samples)
    out[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)
    return out


def main():
    parser = argparse.ArgumentParser(description="Generate Roblox Short Kokoro TTS (am_adam helium) + SFX + Cues")
    parser.add_argument("--script", type=str, default=None, help="Path to JSON file containing {beats: [{id, scene, text, sfx?, pitchBoost?}]}")
    parser.add_argument("--out-wav", type=str, default=str(PUBLIC_DIR / "soundtrack.wav"))
    parser.add_argument("--out-json", type=str, default=str(PUBLIC_DIR / "kokoro-cues.json"))
    parser.add_argument("--voice", type=str, default=DEFAULT_VOICE)
    parser.add_argument("--base-speed", type=float, default=DEFAULT_BASE_SPEED)
    parser.add_argument("--pitch-factor", type=float, default=DEFAULT_PITCH_SPEED_FACTOR)
    parser.add_argument("--no-bgm", action="store_true", help="Skip synthetic BGM so external song can be mixed in Remotion")
    args = parser.parse_args()

    beats = DEFAULT_BEATS
    if args.script:
        raw_cfg = json.loads(Path(args.script).read_text(encoding="utf-8"))
        beats = raw_cfg["beats"] if isinstance(raw_cfg, dict) else raw_cfg

    print(f"Loading Kokoro ONNX ({args.voice}, base_speed={args.base_speed}, pitch_factor={args.pitch_factor})...")
    kokoro = Kokoro(str(MODEL_PATH), str(VOICES_PATH))

    pause_samples = int(SR * 0.075)
    lead_in_samples = int(SR * 0.16)
    tail_samples = int(SR * 0.80)

    voice_segments = [np.zeros(lead_in_samples, dtype=np.float32)]
    beat_timings = []
    captions = []
    sfx_events = []
    cursor = lead_in_samples

    for beat in beats:
        extra_pitch = float(beat.get("pitchBoost", 1.04 if beat.get("id") == "twist_2" else 1.0))
        raw, sample_rate = kokoro.create(
            beat["text"],
            voice=beat.get("voice", args.voice),
            speed=float(beat.get("baseSpeed", args.base_speed)),
            lang="en-us",
        )
        assert sample_rate == SR
        trimmed = trim_silence(raw)
        shifted = pitch_and_speed_shift(trimmed, args.pitch_factor * extra_pitch)
        peak = float(np.max(np.abs(shifted))) or 1.0
        shifted = (shifted / peak) * 0.86

        start_sample = cursor
        end_sample = cursor + len(shifted)
        beat_timings.append({
            "id": beat["id"],
            "scene": beat.get("scene", "main"),
            "speaker": beat.get("speaker", "narrator"),
            "text": beat["text"],
            "startFrame": int(round((start_sample / SR) * FPS)),
            "endFrame": int(round((end_sample / SR) * FPS)),
            "startSec": round(start_sample / SR, 3),
            "endSec": round(end_sample / SR, 3),
        })

        if beat.get("sfx"):
            sfx_events.append((start_sample, beat["sfx"]))

        chunks = split_caption_chunks(beat["text"])
        weights = [max(2, len(re.sub(r"\s+", "", c))) for c in chunks]
        total_w = sum(weights)
        sub_cursor = start_sample
        for c_idx, (chunk, w) in enumerate(zip(chunks, weights)):
            dur_s = int(round((w / total_w) * len(shifted))) if c_idx < len(chunks) - 1 else (end_sample - sub_cursor)
            c_start_f = int(round((sub_cursor / SR) * FPS))
            c_end_f = max(c_start_f + 2, int(round(((sub_cursor + dur_s) / SR) * FPS)))
            clean_alpha = re.sub(r"[^A-Za-z]", "", chunk)
            captions.append({
                "text": chunk,
                "startFrame": c_start_f,
                "endFrame": c_end_f,
                "highlight": len(clean_alpha) >= 2 and clean_alpha.isupper(),
            })
            sub_cursor += dur_s

        voice_segments.append(shifted)
        voice_segments.append(np.zeros(pause_samples, dtype=np.float32))
        cursor = end_sample + pause_samples

    voice_segments.append(np.zeros(tail_samples, dtype=np.float32))
    voice_track = np.concatenate(voice_segments)
    total_samples = len(voice_track)
    total_sec = total_samples / SR
    duration_in_frames = int(math.ceil(total_sec * FPS))

    climax_bt = next((b for b in beat_timings if b["scene"] == "climax"), beat_timings[len(beat_timings) // 2])
    finale_bt = next((b for b in beat_timings if b["scene"] == "finale"), beat_timings[-1])
    if args.no_bgm:
        mix = voice_track.copy()
    else:
        bgm = generate_bgm(total_samples, int(climax_bt["startSec"] * SR), int(finale_bt["startSec"] * SR))
        mix = voice_track + bgm
    for s_pos, s_kind in sfx_events:
        sfx = synth_sfx(s_kind, SR)
        end = min(total_samples, s_pos + len(sfx))
        mix[s_pos:end] += sfx[: end - s_pos]

    mix = np.tanh(mix * 0.95).astype(np.float32)
    out_wav = Path(args.out_wav)
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_wav), mix, SR, subtype="PCM_16")

    cues = {
        "fps": FPS,
        "sampleRate": SR,
        "durationInSeconds": round(total_sec, 3),
        "durationInFrames": duration_in_frames,
        "voice": args.voice,
        "baseSpeed": args.base_speed,
        "pitchSpeedFactor": args.pitch_factor,
        "beatTimings": beat_timings,
        "captions": captions,
    }
    out_json = Path(args.out_json)
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(cues, indent=2), encoding="utf-8")

    print(f"Generated {out_wav} ({total_sec:.2f}s = {duration_in_frames} frames @ {FPS}fps)")
    print(f"Captions: {len(captions)} chunks across {len(beat_timings)} beats")


if __name__ == "__main__":
    main()
