"""Scenario 05 — Gamers Will Blame ANYTHING But Themselves. Two-voice dialogue short.
Kai (am_fenrir, excuse machine) vs Noah (am_michael, deadpan). One location: bedroom (gaming desk).
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "GAMERS WILL BLAME ANYTHING BUT THEMSELVES"

KAI, NOAH = "am_fenrir", "am_michael"

BEATS = [
    {"id": "b1", "who": "noah", "voice": NOAH, "speed": 0.95, "text": "You lost. Again.", "pause": 0.7},
    {"id": "b2", "who": "noah", "voice": NOAH, "speed": 0.95, "text": "To a guy named Noob.", "pause": 0.75},
    {"id": "b3", "who": "kai", "voice": KAI, "speed": 1.05, "text": "I didn't lose. The game lost me.", "pause": 0.75},
    {"id": "b4", "who": "kai", "voice": KAI, "speed": 1.05, "text": "First, the lag. Then my teammates.", "pause": 0.7},
    {"id": "b5", "who": "kai", "voice": KAI, "speed": 1.05, "text": "Then this chair.", "pause": 0.75},
    {"id": "b6", "who": "noah", "voice": NOAH, "speed": 0.95, "text": "The chair?", "pause": 0.75},
    {"id": "b7", "who": "kai", "voice": KAI, "speed": 1.05, "text": "It doesn't support my skills.", "pause": 0.7},
    {"id": "b8", "who": "kai", "voice": KAI, "speed": 1.05, "text": "It supports my back. Different thing.", "pause": 0.75},
    {"id": "b9", "who": "noah", "voice": NOAH, "speed": 0.95, "text": "Kai, that was a tutorial bot.", "pause": 0.7},
    {"id": "b10", "who": "noah", "voice": NOAH, "speed": 0.95, "text": "It says 'great job' when you lose.", "pause": 0.85},
    {"id": "b11", "who": "kai", "voice": KAI, "speed": 1.05, "text": "It was being sarcastic. I felt it.", "pause": 0.75},
    {"id": "b12", "who": "noah", "voice": NOAH, "speed": 0.95, "text": "You've been 'not trying' for six hours.", "pause": 0.75},
    {"id": "b13", "who": "kai", "voice": KAI, "speed": 1.05, "text": "It's called a long con. Tomorrow I try.", "pause": 0.7},
    {"id": "b14", "who": "kai", "voice": KAI, "speed": 1.05, "text": "He won't see it coming.", "pause": 0.75},
    {"id": "b15", "who": "noah", "voice": NOAH, "speed": 0.95, "text": "It's a bot, Kai.", "pause": 0.4},
]

STAGE = [
    {"expr": "deadpan", "face": "angry"},                       # b1  Kai: offended glare
    {"expr": "deadpan", "face": "angry"},                       # b2  Kai: still offended
    {"expr": "angry", "anim": "point", "face": "deadpan"},      # b3  Noah: deadpan
    {"expr": "angry", "anim": "point", "face": "deadpan"},      # b4  Noah: side-eye
    {"expr": "deadpan", "anim": "point", "face": "deadpan"},    # b5  Noah: processing
    {"expr": "deadpan", "target": [6, 1, -3], "face": "deadpan"},  # b6  cutaway: gaming desk/chair corner
    {"expr": "deadpan", "face": "smile"},                       # b7  Noah: suppressed laughter
    {"expr": "deadpan", "face": "smile"},                       # b8  Noah: still holding it
    {"expr": "deadpan", "face": "shocked"},                     # b9  Kai: betrayed
    {"expr": "deadpan", "face": "shocked", "zoom": True},       # b10 Kai: jaw-drop, ZOOM
    {"expr": "shocked", "face": "deadpan"},                     # b11 Noah: poker face
    {"expr": "deadpan", "face": "cool"},                        # b12 Kai: smug, chin up
    {"expr": "cool", "anim": "point", "face": "deadpan"},       # b13 Noah: slow blink
    {"expr": "cool", "face": "deadpan"},                        # b14 Noah: done
    {"expr": "deadpan", "face": "deadpan", "zoom": True},       # b15 Kai: thousand-yard stare, ZOOM
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b14.end", "b15.end")]}
SFX = [
    ("b3", "pop", {"f": 550}),
    ("b5", "thud"),
    ("b10", "bell_low"),
    ("b15", "twist"),
]

CAST = {
    "kai": {"extends": "kid_boy", "hair": {"style": "spikyAnime", "color": "black"},
            "top": {"style": "hoodie", "color": "charcoal", "secondary": "white"},
            "accessories": ["headphones"]},
    "noah": {"extends": "kid_boy", "hair": {"style": "sidePart", "color": "brown"},
             "top": {"style": "tshirt", "color": "sky", "secondary": "white"}},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="bedroom", variant="red",
                           id_a="kai", id_b="noah",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0])
