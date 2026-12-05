"""Scenario 10 — Just Five Minutes, Bro. Two-voice dialogue short.
Dan (am_michael, big brother) vs Eli (af_heart, 9-year-old negotiator).
One location: living room. Eli gets a gold halo for the GOLDEN chicken beat.
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "JUST FIVE MINUTES, BRO"

DAN, ELI = "am_michael", "af_heart"

BEATS = [
    {"id": "b1", "who": "eli", "voice": ELI, "speed": 1.02, "text": "Dan. I need your account.", "pause": 0.7},
    {"id": "b2", "who": "eli", "voice": ELI, "speed": 1.02, "text": "Five minutes. Tops.", "pause": 0.75},
    {"id": "b3", "who": "dan", "voice": DAN, "speed": 0.95, "text": "Last time, 'five minutes' was a weekend.", "pause": 0.75},
    {"id": "b4", "who": "eli", "voice": ELI, "speed": 1.02, "text": "That was a long five minutes.", "pause": 0.7},
    {"id": "b5", "who": "eli", "voice": ELI, "speed": 1.02, "text": "Time is relative. Like us.", "pause": 0.75},
    {"id": "b6", "who": "dan", "voice": DAN, "speed": 0.95, "text": "You sold my best sword for a chicken.", "pause": 0.75},
    {"id": "b7", "who": "eli", "voice": ELI, "speed": 1.02, "text": "A GOLDEN chicken. He lays golden eggs.", "pause": 0.7},
    {"id": "b8", "who": "eli", "voice": ELI, "speed": 1.02, "text": "Probably.", "pause": 0.75},
    {"id": "b9", "who": "dan", "voice": DAN, "speed": 0.95, "text": "He lays normal eggs, Eli.", "pause": 0.75},
    {"id": "b10", "who": "eli", "voice": ELI, "speed": 1.02, "text": "Allegedly. Look, this time is different.", "pause": 0.7},
    {"id": "b11", "who": "eli", "voice": ELI, "speed": 1.02, "text": "I've matured.", "pause": 0.75},
    {"id": "b12", "who": "dan", "voice": DAN, "speed": 0.95, "text": "You're nine.", "pause": 0.75},
    {"id": "b13", "who": "eli", "voice": ELI, "speed": 1.02, "text": "And we've now negotiated for six minutes.", "pause": 0.7},
    {"id": "b14", "who": "eli", "voice": ELI, "speed": 1.02, "text": "See? Time flies with me.", "pause": 0.75},
    {"id": "b15", "who": "eli", "voice": ELI, "speed": 1.02, "text": "Imagine how fun the game will be.", "pause": 0.4},
]

STAGE = [
    {"expr": "smile", "face": "deadpan", "zoom": True},          # b1  Dan: instant poker face, ZOOM
    {"expr": "smile", "face": "deadpan"},                        # b2  Dan: seen this before
    {"expr": "deadpan", "face": "smile"},                        # b3  Eli: innocent smile
    {"expr": "smile", "face": "cool"},                           # b4  Dan: side-eye
    {"expr": "smile", "face": "cool"},                           # b5  Dan: still side-eye
    {"expr": "deadpan", "anim": "point", "face": "smile"},       # b6  Eli: proud grin
    {"expr": "smile", "prop": "halo_gold", "face": "deadpan"},   # b7  Dan: deadpan (golden halo gag)
    {"expr": "smile", "face": "deadpan"},                        # b8  Dan: unimpressed
    {"expr": "deadpan", "face": "cool"},                         # b9  Eli: lawyer face
    {"expr": "cool", "face": "cool"},                            # b10 Dan: raised eyebrow
    {"expr": "cool", "face": "cool"},                            # b11 Dan: still eyebrow
    {"expr": "deadpan", "face": "cool"},                         # b12 Eli: smug smile
    {"expr": "cool", "face": "smile", "zoom": True},             # b13 Dan: suppressed laughter, losing, ZOOM
    {"expr": "smile", "face": "smile"},                          # b14 Dan: cracking
    {"expr": "smile", "face": "smile"},                          # b15 Dan: defeated grin, end on face
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b13", "b14.end")]}
SFX = [
    ("b1", "pop", {"f": 500}),
    ("b7", "sparkle"),
    ("b13", "pop", {"f": 700}),
    ("b15", "twist"),
]

CAST = {
    "dan": {"extends": "kid_boy", "hair": {"style": "sidePart", "color": "darkBrown"},
            "top": {"style": "pullover", "color": "gray"}, "scale": 1.05},
    "eli": {"extends": "little_brother", "hair": {"color": "ginger"},
            "top": {"style": "tshirt", "color": "yellow", "secondary": "white"}, "scale": 0.75},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="living_room", variant="white",
                           id_a="dan", id_b="eli",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0],
                           scale_a=1.05, scale_b=0.75)
