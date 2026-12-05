"""Scenario 09 — The 3 AM Noodle Thief. Two-voice dialogue short.
Zack (am_michael, detective) vs Ryan (am_adam, sleepwalking suspect).
One location: kitchen at night. Ryan wears the sauce-orange shirt.
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "THE 3 AM NOODLE THIEF"

ZACK, RYAN = "am_michael", "am_adam"

BEATS = [
    {"id": "b1", "who": "zack", "voice": ZACK, "speed": 0.95, "text": "My noodles are gone. You ate them.", "pause": 0.75},
    {"id": "b2", "who": "ryan", "voice": RYAN, "speed": 1.0, "text": "I would never. I respect noodles too much.", "pause": 0.75},
    {"id": "b3", "who": "zack", "voice": ZACK, "speed": 0.95, "text": "There's noodle sauce on your shirt.", "pause": 0.75},
    {"id": "b4", "who": "ryan", "voice": RYAN, "speed": 1.0, "text": "That's... fashion. Sauce is in this year.", "pause": 0.75},
    {"id": "b5", "who": "zack", "voice": ZACK, "speed": 0.95, "text": "Luckily, I have security footage.", "pause": 0.7},
    {"id": "b6", "who": "zack", "voice": ZACK, "speed": 0.95, "text": "From my phone. At 3 AM.", "pause": 0.75},
    {"id": "b7", "who": "ryan", "voice": RYAN, "speed": 1.0, "text": "Ha! Then you'll see it wasn't me!", "pause": 0.8},
    {"id": "b8", "who": "zack", "voice": ZACK, "speed": 0.95, "text": "Oh, I saw. It's you. Sleepwalking.", "pause": 0.7},
    {"id": "b9", "who": "zack", "voice": ZACK, "speed": 0.95, "text": "Eating them. With your hands.", "pause": 0.75},
    {"id": "b10", "who": "ryan", "voice": RYAN, "speed": 1.0, "text": "Then technically, I owe nobody.", "pause": 0.7},
    {"id": "b11", "who": "ryan", "voice": RYAN, "speed": 1.0, "text": "Dream Ryan did it.", "pause": 0.75},
    {"id": "b12", "who": "zack", "voice": ZACK, "speed": 0.95, "text": "Dream Ryan also ordered a pizza. With your card.", "pause": 0.4},
]

STAGE = [
    {"expr": "angry", "anim": "point", "face": "smile"},         # b1  Ryan: innocent wide eyes
    {"expr": "smile", "face": "cool"},                           # b2  Zack: detective squint
    {"expr": "cool", "anim": "point", "face": "panic"},          # b3  Ryan: panic flash, caught
    {"expr": "panic", "face": "deadpan"},                        # b4  Zack: deadpan
    {"expr": "deadpan", "face": "cool"},                         # b5  Ryan: smug relief
    {"expr": "cool", "face": "cool"},                            # b6  Ryan: still smug
    {"expr": "cool", "anim": "point", "face": "smile", "zoom": True},  # b7  Zack: slow grin, ZOOM
    {"expr": "smile", "face": "shocked"},                        # b8  Ryan: jaw-drop
    {"expr": "smile", "face": "shocked"},                        # b9  Ryan: horrified
    {"expr": "shocked", "face": "deadpan"},                      # b10 Zack: poker face
    {"expr": "cool", "face": "deadpan"},                         # b11 Zack: still poker
    {"expr": "deadpan", "face": "panic", "zoom": True},          # b12 Ryan: horrified stare, ZOOM
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b12", "b12.end")]}
SFX = [
    ("b3", "pop", {"f": 500}),
    ("b7", "riser", {"dur": 1.0}),
    ("b9", "reveal"),
    ("b12", "twist"),
]

CAST = {
    "zack": {"extends": "kid_boy", "hair": {"style": "sidePart", "color": "black"},
             "top": {"style": "hoodie", "color": "navy", "secondary": "white"}},
    "ryan": {"extends": "kid_boy", "hair": {"style": "messyFringe", "color": "lightBrown"},
             "top": {"style": "tshirt", "color": "orange", "secondary": "white"}},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="kitchen", variant="green",
                           is_night=True,
                           id_a="zack", id_b="ryan",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0])
