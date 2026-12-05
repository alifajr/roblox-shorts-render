"""Scenario 04 — My Sister Stole My Hoodie (Legally?). Two-voice dialogue short.
Ben (am_adam) vs Mia (af_nicole, self-appointed lawyer). One location: bedroom.
Mia wears the stolen hoodie.
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "MY SISTER STOLE MY HOODIE (LEGALLY?)"

BEN, MIA = "am_adam", "af_nicole"

BEATS = [
    {"id": "b1", "who": "ben", "voice": BEN, "speed": 1.0, "text": "That's my hoodie.", "pause": 0.75},
    {"id": "b2", "who": "mia", "voice": MIA, "speed": 1.0, "text": "Was. Past tense.", "pause": 0.75},
    {"id": "b3", "who": "ben", "voice": BEN, "speed": 1.0, "text": "You took it from my room yesterday.", "pause": 0.75},
    {"id": "b4", "who": "mia", "voice": MIA, "speed": 1.0, "text": "It sat in the laundry room for nine days.", "pause": 0.7},
    {"id": "b5", "who": "mia", "voice": MIA, "speed": 1.0, "text": "Abandoned property becomes sister property.", "pause": 0.75},
    {"id": "b6", "who": "ben", "voice": BEN, "speed": 1.0, "text": "That's not a real law!", "pause": 0.75},
    {"id": "b7", "who": "mia", "voice": MIA, "speed": 1.0, "text": "Tell that to your socks. And your charger.", "pause": 0.7},
    {"id": "b8", "who": "mia", "voice": MIA, "speed": 1.0, "text": "And your good headphones.", "pause": 0.8},
    {"id": "b9", "who": "ben", "voice": BEN, "speed": 1.0, "text": "Wait. My charger has been 'missing' since March.", "pause": 0.75},
    {"id": "b10", "who": "mia", "voice": MIA, "speed": 1.0, "text": "Missing is such a strong word.", "pause": 0.7},
    {"id": "b11", "who": "mia", "voice": MIA, "speed": 1.0, "text": "It lives with me now. It's happy.", "pause": 0.75},
    {"id": "b12", "who": "ben", "voice": BEN, "speed": 1.0, "text": "Fine. Keep the hoodie. But the charger comes home.", "pause": 0.75},
    {"id": "b13", "who": "mia", "voice": MIA, "speed": 1.0, "text": "Deal. It missed you.", "pause": 0.7},
    {"id": "b14", "who": "mia", "voice": MIA, "speed": 1.0, "text": "It told me while it was charging my phone.", "pause": 0.4},
]

STAGE = [
    {"expr": "angry", "anim": "point", "face": "deadpan"},      # b1  Mia: zero guilt
    {"expr": "cool", "face": "shocked"},                        # b2  Ben: confused blink
    {"expr": "angry", "anim": "point", "face": "cool"},         # b3  Mia: lawyer face, chin up
    {"expr": "cool", "face": "shocked"},                        # b4  Ben: jaw-drop
    {"expr": "cool", "anim": "point", "face": "shocked"},       # b5  Ben: still dropping
    {"expr": "angry", "face": "cool"},                          # b6  Mia: smug smile
    {"expr": "cool", "face": "panic", "zoom": True},            # b7->b8 Ben: dawning horror, ZOOM on b8 reaction
    {"expr": "cool", "face": "panic"},                          # b8  Ben: horror complete
    {"expr": "shocked", "face": "smile"},                       # b9  Mia: innocent wide eyes
    {"expr": "smile", "face": "deadpan"},                       # b10 Ben: processing
    {"expr": "smile", "face": "angry"},                         # b11 Ben: facepalm-energy
    {"expr": "deadpan", "anim": "wave", "face": "smile"},       # b12 Mia: sweet smile
    {"expr": "smile", "face": "deadpan"},                       # b13 Ben: wary
    {"expr": "smile", "face": "deadpan", "zoom": True},         # b14 Ben: frozen stare, ZOOM
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b13", "b14.end")]}
SFX = [
    ("b2", "pop", {"f": 600}),
    ("b5", "pop", {"f": 800}),
    ("b9", "bell_low"),
    ("b14", "twist"),
]

CAST = {
    "ben": {"extends": "kid_boy", "hair": {"style": "messyFringe", "color": "darkBrown"},
            "top": {"style": "tshirt", "color": "orange", "secondary": "white"}},
    "mia": {"extends": "kid_girl", "hair": {"style": "ponytail", "color": "black"},
            "top": {"style": "hoodie", "color": "green", "secondary": "white"}, "scale": 0.95},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="bedroom", variant="blue",
                           id_a="ben", id_b="mia",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0],
                           scale_a=1.0, scale_b=0.95)
