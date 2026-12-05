"""Scenario 06 — My Dog Uploaded My Homework. Two-voice dialogue short.
Tim (af_heart, confident liar) vs Ms. Reed (bf_emma, dry teacher). One location: classroom.
"""
from shorts.dialogue import dialogue_scenes  # noqa: F401

TITLE = "MY DOG UPLOADED MY HOMEWORK"

TIM, REED = "af_heart", "bf_emma"

BEATS = [
    {"id": "b1", "who": "reed", "voice": REED, "speed": 0.97, "text": "Tim, where is your homework?", "pause": 0.75},
    {"id": "b2", "who": "tim", "voice": TIM, "speed": 1.0, "text": "It's in the cloud, Miss Reed.", "pause": 0.75},
    {"id": "b3", "who": "reed", "voice": REED, "speed": 0.97, "text": "Which cloud?", "pause": 0.75},
    {"id": "b4", "who": "tim", "voice": TIM, "speed": 1.0, "text": "The big one. Outside.", "pause": 0.7},
    {"id": "b5", "who": "tim", "voice": TIM, "speed": 1.0, "text": "My dog put it there.", "pause": 0.75},
    {"id": "b6", "who": "reed", "voice": REED, "speed": 0.97, "text": "Your dog uploaded your homework.", "pause": 0.7},
    {"id": "b7", "who": "reed", "voice": REED, "speed": 0.97, "text": "To the sky.", "pause": 0.75},
    {"id": "b8", "who": "tim", "voice": TIM, "speed": 1.0, "text": "He's very modern. He has a tablet.", "pause": 0.8},
    {"id": "b9", "who": "reed", "voice": REED, "speed": 0.97, "text": "Interesting. Because your dog emailed me this morning.", "pause": 0.75},
    {"id": "b10", "who": "reed", "voice": REED, "speed": 0.97, "text": "He says you never wrote it.", "pause": 0.7},
    {"id": "b11", "who": "reed", "voice": REED, "speed": 0.97, "text": "And he wants a raise in treats.", "pause": 0.8},
    {"id": "b12", "who": "tim", "voice": TIM, "speed": 1.0, "text": "He would never betray me.", "pause": 0.75},
    {"id": "b13", "who": "reed", "voice": REED, "speed": 0.97, "text": "He attached screenshots, Tim.", "pause": 0.4},
]

STAGE = [
    {"expr": "deadpan", "face": "smile"},                        # b1  Tim: confident grin
    {"expr": "smile", "face": "cool"},                           # b2  Reed: raised eyebrow
    {"expr": "cool", "face": "smile"},                           # b3  Tim: proud smile
    {"expr": "smile", "face": "deadpan"},                        # b4  Reed: deadpan
    {"expr": "smile", "face": "deadpan"},                        # b5  Reed: still deadpan
    {"expr": "deadpan", "face": "smile"},                        # b6  Tim: eager nodding grin
    {"expr": "deadpan", "face": "smile"},                        # b7  Tim: still grinning
    {"expr": "smile", "anim": "point", "face": "smile", "zoom": True},  # b8  Reed: suppressed laughter, ZOOM
    {"expr": "deadpan", "face": "panic"},                        # b9  Tim: smile freezing
    {"expr": "deadpan", "face": "shocked"},                      # b10 Tim: dawning horror
    {"expr": "cool", "face": "shocked", "zoom": True},           # b11 Tim: jaw-drop, ZOOM
    {"expr": "shocked", "face": "deadpan"},                      # b12 Reed: victorious poker
    {"expr": "deadpan", "face": "panic"},                        # b13 Tim: facepalm-energy, end on face
]

MUSIC = {"file": "music/fallen-down.mp3", "under_voice": 0.022, "gaps": 0.05,
         "dropouts": [("b9", "b11.end")]}
SFX = [
    ("b2", "pop", {"f": 600}),
    ("b9", "riser", {"dur": 1.2}),
    ("b11", "reveal"),
    ("b13", "twist"),
]

CAST = {
    "tim": {"extends": "schoolboy", "hair": {"color": "brown"}, "scale": 0.9},
    "reed": {"extends": "teacher_woman", "hair": {"color": "auburn"}},
}


def scenes(T):
    return dialogue_scenes(T, BEATS, STAGE, location="classroom",
                           board_text=["HOMEWORK", "DUE TODAY"],
                           id_a="tim", id_b="reed",
                           pos_a=[-2.3, 0, 1.0], pos_b=[2.3, 0, 1.0],
                           scale_a=0.9, scale_b=1.0)
