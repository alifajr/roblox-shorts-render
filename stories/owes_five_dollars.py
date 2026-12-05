"""Scenario 02 — He Owes Me $5 Since March. Two-voice dialogue short.
Marc (am_michael, flat creditor) vs Jay (am_adam, shameless borrower).
One static location: playground (park). Build:
    python scripts/make_short.py stories/owes_five_dollars.py --stills
    python scripts/make_short.py stories/owes_five_dollars.py --skip-tts --render
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "HE OWES ME $5 SINCE MARCH"

MARC, JAY = "am_michael", "am_adam"

BEATS = [
    {"id": "b1", "who": "marc", "voice": MARC, "speed": 0.95, "text": "You've owed me five dollars since March.", "pause": 0.75},
    {"id": "b2", "who": "jay", "voice": JAY, "speed": 1.0, "text": "March of which year?", "pause": 0.75},
    {"id": "b3", "who": "marc", "voice": MARC, "speed": 0.95, "text": "This year. You bought a taco.", "pause": 0.7},
    {"id": "b4", "who": "marc", "voice": MARC, "speed": 0.95, "text": "And you said, quote, 'I got you tomorrow.'", "pause": 0.75},
    {"id": "b5", "who": "jay", "voice": JAY, "speed": 1.0, "text": "Technically, every day is a tomorrow.", "pause": 0.7},
    {"id": "b6", "who": "jay", "voice": JAY, "speed": 1.0, "text": "So I'm early.", "pause": 1.0},
    {"id": "b7", "who": "marc", "voice": MARC, "speed": 0.95, "text": "Pay me, and I'll stop bringing it up.", "pause": 0.75},
    {"id": "b8", "who": "jay", "voice": JAY, "speed": 1.0, "text": "I have four dollars. And a button.", "pause": 0.75},
    {"id": "b9", "who": "marc", "voice": MARC, "speed": 0.95, "text": "A button is not currency.", "pause": 0.75},
    {"id": "b10", "who": "jay", "voice": JAY, "speed": 1.0, "text": "Not yet. That's called investing.", "pause": 0.75},
    {"id": "b11", "who": "marc", "voice": MARC, "speed": 0.95, "text": "Fine. Keep the five. I'm done asking.", "pause": 0.75},
    {"id": "b12", "who": "jay", "voice": JAY, "speed": 1.0, "text": "Thanks, man.", "pause": 0.7},
    {"id": "b13", "who": "jay", "voice": JAY, "speed": 1.0, "text": "Hey, can I borrow five dollars? I want a taco.", "pause": 0.4},
]

# expr = speaker face during the line; face = listener reaction landing after it
STAGE = [
    {"expr": "angry", "anim": "point", "face": "deadpan"},          # b1  Jay: poker, zero shame
    {"expr": "cool", "face": "deadpan"},                            # b2  Marc: deadpan
    {"expr": "angry", "anim": "point", "face": "cool"},             # b3  Jay: thinking hard
    {"expr": "angry", "face": "smile"},                             # b4  Jay: proud of his logic
    {"expr": "cool", "anim": "point", "face": "deadpan"},           # b5  Marc: side-eye
    {"expr": "smile", "face": "smile", "zoom": True},               # b6  Marc: suppressed laughter, ZOOM
    {"expr": "deadpan", "anim": "point", "face": "smile"},          # b7  Jay: hopeful grin
    {"expr": "smile", "cam": "cu", "face": "shocked"},              # b8  Marc: jaw-drop
    {"expr": "deadpan", "face": "cool"},                            # b9  Jay: smug investor
    {"expr": "cool", "anim": "point", "face": "angry"},             # b10 Marc: facepalm-energy
    {"expr": "deadpan", "anim": "wave", "face": "smile"},           # b11 Jay: bright innocent smile
    {"expr": "smile", "face": "deadpan"},                           # b12 Marc: suspicious deadpan
    {"expr": "smile", "face": "deadpan", "zoom": True},             # b13 Marc: frozen poker, ZOOM, end on face
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b12", "b13.end")]}
SFX = [
    ("b1", "pop", {"f": 500}),
    ("b4", "pop", {"f": 700}),
    ("b8", "pop_down"),
    ("b11", "sad"),
    ("b13", "reveal"),
    ("b13.end+0.1", "twist"),
]

CAST = {
    "marc": {"extends": "kid_boy", "hair": {"style": "sidePart", "color": "brown"},
             "top": {"style": "hoodie", "color": "green", "secondary": "white"}},
    "jay": {"extends": "kid_boy", "hair": {"style": "spikyAnime", "color": "black"},
            "top": {"style": "tshirt", "color": "red", "secondary": "white"}},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="playground",
                           id_a="marc", id_b="jay",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0])
