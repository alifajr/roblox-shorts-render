"""Scenario 07 — The Shopkeeper Scammed Me With a Sale. Two-voice dialogue short.
Max (am_adam) vs the Shopkeeper (bm_george, weaponized confidence). One location: shop.
The wooden sword is a wood_plank prop.
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "THE SHOPKEEPER SCAMMED ME WITH A SALE"

MAX, SHOP = "am_adam", "bm_george"

BEATS = [
    {"id": "b1", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "Welcome! Everything today is on sale!", "pause": 0.75},
    {"id": "b2", "who": "max", "voice": MAX, "speed": 1.0, "text": "Finally! How much is the wooden sword?", "pause": 0.75},
    {"id": "b3", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "Only fifty coins! It was sixty.", "pause": 0.7},
    {"id": "b4", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "You save ten!", "pause": 0.75},
    {"id": "b5", "who": "max", "voice": MAX, "speed": 1.0, "text": "Yesterday it was thirty.", "pause": 0.8},
    {"id": "b6", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "Yesterday is gone, friend. Today is expensive.", "pause": 0.75},
    {"id": "b7", "who": "max", "voice": MAX, "speed": 1.0, "text": "Do you have anything free?", "pause": 0.75},
    {"id": "b8", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "Yes! One free item! Price: fifty coins!", "pause": 0.75},
    {"id": "b9", "who": "max", "voice": MAX, "speed": 1.0, "text": "That's the same price!", "pause": 0.75},
    {"id": "b10", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "But this one says FREE on it.", "pause": 0.7},
    {"id": "b11", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "Words are valuable.", "pause": 0.75},
    {"id": "b12", "who": "max", "voice": MAX, "speed": 1.0, "text": "You know what, I'll just take the sword.", "pause": 0.75},
    {"id": "b13", "who": "shop", "voice": SHOP, "speed": 0.98, "text": "Excellent! For you, special price. Fifty-five.", "pause": 0.4},
]

STAGE = [
    {"expr": "smile", "anim": "wave", "face": "smile"},          # b1  Max: excited grin
    {"expr": "smile", "face": "smile"},                          # b2  Shopkeeper: salesman smile
    {"expr": "smile", "prop": "wood_plank", "face": "smile"},    # b3  presents the "sword"; Max: pleased
    {"expr": "smile", "face": "cool"},                           # b4  Max: suspicious squint
    {"expr": "cool", "anim": "point", "face": "deadpan", "zoom": True},  # b5  Shopkeeper: unblinking poker, ZOOM
    {"expr": "deadpan", "face": "deadpan"},                      # b6  Max: deadpan
    {"expr": "deadpan", "face": "smile"},                        # b7  Shopkeeper: bright smile
    {"expr": "smile", "face": "shocked"},                        # b8  Max: jaw-drop
    {"expr": "shocked", "anim": "point", "face": "cool"},        # b9  Shopkeeper: proud nod
    {"expr": "cool", "face": "angry"},                           # b10 Max: facepalm-energy
    {"expr": "cool", "face": "angry"},                           # b11 Max: still broken
    {"expr": "deadpan", "prop": "wood_plank", "face": "smile"},  # b12 Max takes the sword; Shopkeeper: delighted
    {"expr": "smile", "face": "deadpan", "zoom": True},          # b13 Max: frozen stare of a broken man, ZOOM
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b12", "b13.end")]}
SFX = [
    ("b1", "sparkle"),
    ("b4", "pop", {"f": 700}),
    ("b8", "pop_down"),
    ("b13", "reveal"),
    ("b13.end+0.1", "twist"),
]

CAST = {
    "max": {"extends": "kid_boy", "hair": {"style": "fluffySwept", "color": "blonde"},
            "top": {"style": "tshirt", "color": "lime", "secondary": "white"}},
    "shop": {"extends": "builderman", "facialHair": "mustache"},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="shop",
                           id_a="max", id_b="shop",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0])
