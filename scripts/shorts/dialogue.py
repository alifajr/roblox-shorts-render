"""Two-voice dialogue staging: builds ONE static-location scene from dialogue beats.

Format (per the two-voice training pack + Hassan's spec):
- Two actors stand facing each other (angled 3/4 toward camera) in one location.
- Camera ping-pongs: speaker shot for the line, then a reaction shot on the
  listener's face (the FACE beat) that starts just before the line ends and
  holds into the next line (L-cut). Peak reactions get a tight zoom close-up.
- Short lines (< ~1.4 s) are delivered in a medium 2-shot so the listener's
  reaction face stays visible.
- The video ends on the final reaction face (last segment runs to T.END).

Usage in a story file:

    from shorts.dialogue import dialogue_scenes

    STAGE = [  # one dict per beat, same order as BEATS
        {"expr": "angry", "anim": "point", "face": "deadpan"},
        {"expr": "cool", "face": "deadpan", "zoom": False},
        ...
    ]
    def scenes(T):
        return dialogue_scenes(T, BEATS, STAGE, location="playground",
                               id_a="marc", id_b="jay",
                               pos_a=[-2.75, 0, 1.0], pos_b=[2.75, 0, 1.0])

Stage keys per beat:
  expr   speaker expression while delivering the line (required)
  anim   speaker animation (default "idle")
  face   listener reaction expression landing right after the line (required)
  zoom   True -> reaction shot is a tight zoom close-up
  cam    "talk" (default) | "wide" (line in a wide 2-shot) | "cu" (line in close-up)
  prop   prop held by the SPEAKER during this line
  lprop  prop held by the LISTENER during this line
  target [x,y,z] -> line shot is a manual cutaway aimed at this point
"""
from __future__ import annotations

import math

from shorts.scene import close_up, kf, medium, shot, wide

FPS = 30
REACT_LEAD = 4        # reaction shot starts this many frames before the line ends
REACT_TAIL = 16       # reaction shot holds this many frames into the next line
MIN_SHOT = 30         # engine rule: shots are 1.0-3.5 s
MAX_SHOT = 105
SHORT_LINE = 42       # lines shorter than this (frames) play in a medium 2-shot


def _face_angle(src, dst):
    return math.atan2(dst[0] - src[0], dst[2] - src[2])


def _segments(T, beats):
    """Raw (start, end, kind, beat_idx) segments tiling [0, T.END]."""
    ids = [b["id"] for b in beats]
    segs = []
    for i, bid in enumerate(ids):
        B, E = T.B[bid], T.E[bid]
        start = 0 if i == 0 else B + REACT_TAIL
        segs.append([start, E + REACT_LEAD, "speaker", i])
        nxt = T.B[ids[i + 1]] + REACT_TAIL if i + 1 < len(ids) else T.END
        segs.append([E + REACT_LEAD, nxt if i + 1 < len(ids) else T.END, "reaction", i])
    segs[-1][1] = T.END
    return segs


def _normalize(segs):
    """Merge sub-1s segments into the previous one; split over-3.5s segments."""
    out = []
    for s in segs:
        if out and s[1] - s[0] < MIN_SHOT:
            out[-1][1] = s[1]
            if s[2] == "reaction":
                out[-1][3] = s[3]  # the merged-in reaction is the point of the hold
                out[-1][2] = "merged_reaction"
        else:
            out.append(list(s))
    final = []
    for s in out:
        while s[1] - s[0] > MAX_SHOT:
            mid = s[0] + 75
            final.append([s[0], mid, s[2], s[3]])
            s = [mid, s[1], s[2] + "_cont", s[3]]
        final.append(s)
    # re-tile exactly (merges/splits keep edges aligned, but guard rounding)
    for a, b in zip(final, final[1:]):
        b[0] = a[1]
    return final


def dialogue_scenes(T, beats, stage, *, location, id_a, id_b, pos_a, pos_b,
                    variant=None, is_night=False, board_text=None, school_name=None,
                    scale_a=1.0, scale_b=1.0, scene_id="dialogue"):
    assert len(stage) == len(beats), "STAGE must have one entry per beat"
    pos = {id_a: pos_a, id_b: pos_b}
    scale = {id_a: scale_a, id_b: scale_b}
    mid = [(pos_a[0] + pos_b[0]) / 2, 0, (pos_a[2] + pos_b[2]) / 2]
    # actors angled 3/4 toward camera while addressing each other
    rot = {
        id_a: _face_angle(pos_a, pos_b) * 0.55,
        id_b: _face_angle(pos_b, pos_a) * 0.55,
    }
    side = {id_a: 2.2 if pos_b[0] > pos_a[0] else -2.2,
            id_b: 2.2 if pos_a[0] > pos_b[0] else -2.2}

    def other(x):
        return id_b if x == id_a else id_a

    # ---- camera shots ------------------------------------------------------
    segs = _normalize(_segments(T, beats))
    shots = []
    for (a, b, kind, i) in segs:
        beat, st = beats[i], stage[i]
        spk, lst = beat["who"], other(beat["who"])
        base = kind.split("_cont")[0]
        if base == "reaction":
            shots.append(close_up(a, b, pos[lst], scale=scale[lst], side=side[lst],
                                  dist=5.4 if st.get("zoom") else 7.0,
                                  push=1.8 if st.get("zoom") else 1.2))
        elif base == "merged_reaction":
            shots.append(medium(a, b, mid, dist=16.5))
        elif st.get("target"):
            t = st["target"]
            shots.append(shot(a, b, [t[0] + side[spk] * 1.5, t[1] + 3.2, t[2] + 12.5],
                              [t[0] + side[spk] * 1.2, t[1] + 2.9, t[2] + 11.0],
                              t, t, 50))
        elif st.get("cam") == "wide" or (T.E[beat["id"]] - T.B[beat["id"]] < SHORT_LINE and st.get("cam") != "cu"):
            shots.append(medium(a, b, mid, dist=16.5))
        elif st.get("cam") == "cu" or i % 2 == 1:
            shots.append(close_up(a, b, pos[spk], scale=scale[spk], side=side[spk]))
        else:
            shots.append(medium(a, b, pos[spk]))

    # ---- actor keyframes ----------------------------------------------------
    keys = {id_a: {}, id_b: {}}

    def put(actor, frame, anim, expr, prop=None):
        keys[actor][frame] = kf(frame, pos[actor], rot[actor], anim, expr, prop)

    for actor in (id_a, id_b):
        put(actor, 0, "idle", "deadpan")
    for i, beat in enumerate(beats):
        st = stage[i]
        spk, lst = beat["who"], other(beat["who"])
        B, E = T.B[beat["id"]], T.E[beat["id"]]
        put(spk, B, st.get("anim", "idle"), st["expr"], st.get("prop"))
        put(lst, B, "idle", stage[i - 1]["face"] if i > 0 else "deadpan", st.get("lprop"))
        put(lst, min(E + 2, T.END), "idle", st["face"])
        put(spk, min(E + 2, T.END), "idle", st["expr"])
    for actor in (id_a, id_b):
        last = keys[actor][max(keys[actor])]
        keys[actor][T.END] = kf(T.END, pos[actor], rot[actor], "idle", last["expression"],
                                last.get("prop"))
    characters = {a: [keys[a][f] for f in sorted(keys[a])] for a in (id_a, id_b)}

    scene = {"id": scene_id, "location": location, "startFrame": 0, "endFrame": T.END,
             "cameraShots": shots, "characters": characters}
    if variant:
        scene["variant"] = variant
    if is_night:
        scene["isNight"] = True
    if board_text:
        scene["boardText"] = board_text
    if school_name:
        scene["schoolName"] = school_name
    return [scene]
