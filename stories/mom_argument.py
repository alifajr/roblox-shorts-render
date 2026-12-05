"""Scenario 03 — You Can't Win an Argument Against Mom. Two-voice dialogue short.
Sam (af_heart, kid logic) vs Mom (af_bella, undefeated). One location: kitchen.
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "YOU CAN'T WIN AN ARGUMENT AGAINST MOM"

SAM, MOM = "af_heart", "af_bella"

BEATS = [
    {"id": "b1", "who": "sam", "voice": SAM, "speed": 1.0, "text": "Mom, you said the living room must stay clean.", "pause": 0.75},
    {"id": "b2", "who": "sam", "voice": SAM, "speed": 1.0, "text": "Because guests might come.", "pause": 0.75},
    {"id": "b3", "who": "sam", "voice": SAM, "speed": 1.0, "text": "Nobody has visited us since 2023.", "pause": 0.75},
    {"id": "b4", "who": "mom", "voice": MOM, "speed": 0.97, "text": "And the room is ready. You're welcome.", "pause": 0.75},
    {"id": "b5", "who": "sam", "voice": SAM, "speed": 1.0, "text": "That's not logic, that's just—", "pause": 0.7},
    {"id": "b6", "who": "mom", "voice": MOM, "speed": 0.97, "text": "Careful. Choose your next words like I chose your name.", "pause": 0.75},
    {"id": "b7", "who": "sam", "voice": SAM, "speed": 1.0, "text": "I'm just saying... I won this argument.", "pause": 0.75},
    {"id": "b8", "who": "mom", "voice": MOM, "speed": 0.97, "text": "Sam. I was in labor for twenty-six hours.", "pause": 0.85},
    {"id": "b9", "who": "sam", "voice": SAM, "speed": 1.0, "text": "That has nothing to do with the living room!", "pause": 0.75},
    {"id": "b10", "who": "mom", "voice": MOM, "speed": 0.97, "text": "It has to do with EVERY room. Forever.", "pause": 0.7},
    {"id": "b11", "who": "mom", "voice": MOM, "speed": 0.97, "text": "That's the rule.", "pause": 0.75},
    {"id": "b12", "who": "sam", "voice": SAM, "speed": 1.0, "text": "...I'll vacuum.", "pause": 0.4},
]

STAGE = [
    {"expr": "smile", "anim": "point", "face": "deadpan"},      # b1  Mom: calm poker
    {"expr": "smile", "face": "deadpan"},                       # b2  Mom: still calm
    {"expr": "cool", "face": "cool"},                           # b3  Mom: slow side-eye
    {"expr": "deadpan", "face": "smile"},                       # b4  Sam: suppressed laughter
    {"expr": "smile", "face": "angry", "zoom": True},           # b5  Mom: warning eyebrow, ZOOM
    {"expr": "deadpan", "face": "smile"},                       # b6  Sam: nervous grin
    {"expr": "smile", "face": "cool"},                          # b7  Mom: slow dangerous smile
    {"expr": "deadpan", "anim": "point", "face": "shocked"},    # b8  Sam: jaw-drop
    {"expr": "shocked", "anim": "point", "face": "deadpan"},    # b9  Mom: victorious poker
    {"expr": "deadpan", "face": "deadpan"},                     # b10 Sam: defeated
    {"expr": "cool", "face": "deadpan"},                        # b11 Sam: fully defeated
    {"expr": "deadpan", "face": "smile", "zoom": True},         # b12 Mom: sweet innocent smile, ZOOM
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b7", "b8.end")]}
SFX = [
    ("b3", "pop", {"f": 600}),
    ("b5", "riser", {"dur": 1.4}),
    ("b8", "bell_low"),
    ("b12", "twist"),
]

CAST = {
    "sam": {"extends": "kid_boy", "hair": {"style": "messyFringe", "color": "black"},
            "top": {"style": "tshirt", "color": "sky", "secondary": "white"}, "scale": 0.9},
    "mom": {"extends": "real_mom", "hair": {"color": "darkBrown"}},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="kitchen", variant="yellow",
                           id_a="sam", id_b="mom",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0],
                           scale_a=0.9, scale_b=1.0)
