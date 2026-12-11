"""Generate the low-fidelity wireframes in docs/ui/wireframes/ and the gallery docs/ui/index.html.

Run: python docs/ui/make_wireframes.py
"""
import os
from html import escape

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "wireframes")
os.makedirs(OUT, exist_ok=True)

ACCENT = "#d9480f"
FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
GALLERY = []  # (file, title)


class Svg:
    def __init__(self, w, h):
        self.w, self.h, self.parts = w, h, []

    def add(self, s):
        self.parts.append(s)

    def rect(self, x, y, w, h, fill="#fff", stroke="#999", sw=1.5, rx=0, extra=""):
        self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')

    def text(self, x, y, s, size=16, weight=400, fill="#222", anchor="start", extra=""):
        self.add(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {extra}>{escape(s)}</text>')

    def button(self, x, y, w, h, label, size=20, primary=False, rx=12):
        self.rect(x, y, w, h, fill="#444" if primary else "#fff", stroke="#444", sw=2, rx=rx)
        self.text(x + w / 2, y + h / 2 + size * 0.35, label, size, 600, "#fff" if primary else "#222", "middle")

    def callout(self, x, y, n):
        self.add(f'<circle cx="{x}" cy="{y}" r="13" fill="{ACCENT}"/>')
        self.text(x, y + 5, str(n), 14, 700, "#fff", "middle")

    def note(self, x, y, s, size=14, anchor="start"):
        self.text(x, y, s, size, 500, ACCENT, anchor, 'font-style="italic"')

    def save(self, name, title):
        body = "\n".join(self.parts)
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" '
               f'font-family="{FONT}">\n<title>{escape(title)}</title>\n'
               f'<rect width="{self.w}" height="{self.h}" fill="#f4f4f4"/>\n{body}\n</svg>\n')
        open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8").write(svg)
        GALLERY.append((name + ".svg", title))


# ---------------------------------------------------------------- kitchen photo sketch
# Objects in photo coordinates (1000 x 750). Used for the sketch, highlights and review outlines.
OBJ = {
    "refrigerator": (60, 80, 190, 560),
    "cabinet": (280, 60, 620, 160),
    "microwave oven": (590, 235, 120, 70),
    "counter": (280, 375, 620, 30),
    "sink": (320, 360, 160, 30),
    "stove": (560, 330, 160, 310),
    "oven": (575, 440, 130, 150),
    "tea kettle": (575, 285, 55, 50),
    "pot": (650, 290, 60, 45),
    "toaster": (790, 335, 70, 42),
    "dish towel": (600, 410, 40, 70),
    "table": (520, 590, 440, 120),
    "chair": (880, 500, 100, 240),
}


def kitchen(svg, ox, oy, scale, dim=False):
    """Draw a simple kitchen 'photo' at (ox, oy), photo frame 1000x750 scaled."""
    def r(x, y, w, h, fill, stroke="#8a8a8a", rx=0):
        svg.rect(ox + x * scale, oy + y * scale, w * scale, h * scale, fill=fill, stroke=stroke, sw=1.2, rx=rx * scale)

    def c(x, y, rad, fill):
        svg.add(f'<circle cx="{ox + x * scale}" cy="{oy + y * scale}" r="{rad * scale}" fill="{fill}" stroke="#8a8a8a" stroke-width="1.2"/>')

    r(0, 0, 1000, 750, "#dedede", "#777")          # wall
    r(0, 600, 1000, 150, "#cbcbcb", "#cbcbcb")      # floor
    # upper cabinets
    for i in range(5):
        r(280 + i * 124, 60, 124, 160, "#c4c4c4")
    r(590, 235, 120, 70, "#b5b5b5")                  # microwave
    r(600, 248, 70, 44, "#9c9c9c")
    r(60, 80, 190, 560, "#ececec", rx=8)            # fridge
    r(60, 80, 190, 200, "#e6e6e6", rx=8)
    r(225, 140, 8, 90, "#999")
    r(225, 320, 8, 120, "#999")
    r(280, 405, 620, 235, "#c9c9c9")                # lower cabinets
    for i in range(5):
        r(290 + i * 124, 420, 104, 205, "#d2d2d2")
    r(280, 375, 620, 30, "#b8b8b8")                 # counter
    r(320, 360, 160, 30, "#a9a9a9", rx=14)          # sink
    r(395, 330, 8, 32, "#8a8a8a")
    r(560, 330, 160, 310, "#bdbdbd")                # stove
    r(575, 440, 130, 150, "#a8a8a8")                # oven door
    r(595, 470, 90, 70, "#8f8f8f")
    c(602, 312, 26, "#9a9a9a")                      # kettle
    r(650, 290, 60, 45, "#8c8c8c")                  # pot
    r(790, 335, 70, 42, "#b0b0b0", rx=8)            # toaster
    r(600, 410, 40, 70, "#e9e9e9")                  # dish towel
    r(520, 590, 440, 28, "#a5a5a5")                 # table
    r(540, 618, 18, 92, "#a5a5a5")
    r(920, 618, 18, 92, "#a5a5a5")
    r(880, 500, 100, 20, "#9e9e9e")                 # chair back
    r(890, 520, 16, 220, "#9e9e9e")
    r(955, 520, 16, 220, "#9e9e9e")
    r(880, 640, 100, 18, "#9e9e9e")
    svg.text(ox + 12, oy + 750 * scale - 12, "photo of the room", 12, 400, "#777")


def highlight(svg, ox, oy, scale, word):
    x, y, w, h = OBJ[word]
    X, Y, W, H = ox + x * scale, oy + y * scale, w * scale, h * scale
    pw, ph = 1000 * scale, 750 * scale
    svg.add(f'<path fill="#000" fill-opacity="0.45" fill-rule="evenodd" d="M{ox},{oy}h{pw}v{ph}h{-pw}z M{X - 8},{Y - 8}h{W + 16}v{H + 16}h{-W - 16}z"/>')
    svg.rect(X - 8, Y - 8, W + 16, H + 16, fill="none", stroke="#111", sw=5, rx=10)
    svg.rect(X - 16, Y - 16, W + 32, H + 32, fill="none", stroke="#fff", sw=3, rx=14, extra='stroke-dasharray="10 6"')


# ---------------------------------------------------------------- game frame
def game_frame(svg, title, hud=True, test=False, menu=True):
    W = svg.w
    top = 0
    if test:
        svg.rect(0, 0, W, 30, fill="#222", stroke="#222")
        svg.text(W / 2, 21, "TEST SITE  ·  testwords6e.parjupiter.cloud", 14, 700, "#fff", "middle")
        top = 30
    svg.rect(0, top, W, 64, fill="#fff", stroke="#ccc")
    if menu:
        svg.button(20, top + 10, 120, 44, "☰  Menu", 18)
    svg.text(W / 2, top + 41, title, 24, 700, "#222", "middle")
    if hud:
        svg.text(W - 30, top + 41, "Correct 4 / 6   ·   1:32", 20, 600, "#222", "end")
    return top + 64


def photo_area(svg, top, bottom, margin_x=0):
    """Fit the 4:3 photo between top and bottom; return ox, oy, scale."""
    avail_h = bottom - top - 20
    avail_w = svg.w - 2 * margin_x - 40
    scale = min(avail_w / 1000, avail_h / 750)
    ox = margin_x + (svg.w - 2 * margin_x - 1000 * scale) / 2
    oy = top + 10 + (avail_h - 750 * scale) / 2
    return ox, oy, scale


# ================================================================== screens
PC = (1440, 900)
IPAD = (1180, 820)


def home(state):
    s = Svg(*PC)
    test = state in ("test",)
    t = 0
    if test:
        s.rect(0, 0, s.w, 30, fill="#222", stroke="#222")
        s.text(s.w / 2, 21, "TEST SITE  ·  testwords6e.parjupiter.cloud", 14, 700, "#fff", "middle")
        t = 30
    s.text(s.w / 2, t + 110, "Words 6e", 56, 800, "#222", "middle")
    s.text(s.w / 2, t + 160, "Choose a room", 26, 500, "#555", "middle")
    s.callout(s.w / 2 + 175, t + 80, 1)
    if state == "empty":
        s.rect(470, 300, 500, 220, fill="#fff", stroke="#bbb", rx=16, extra='stroke-dasharray="8 6"')
        s.text(720, 400, "No rooms yet.", 26, 600, "#555", "middle")
        s.text(720, 440, "Come back soon!", 20, 400, "#777", "middle")
        s.callout(985, 300, 2)
        s.save("home-pc-empty", "Room list (laptop): no rooms yet")
        return
    rooms = [("Kitchen", 12, 2), ("Bedroom", 18, 0), ("Bathroom", 15, 0), ("Living room", 20, 1), ("Garage", 9, 0)]
    if not test:
        rooms = [(n, w, 0) for n, w, m in rooms[:4]]
    cw, ch, gap = 300, 280, 40
    per_row = 4
    x0 = (s.w - (per_row * cw + (per_row - 1) * gap)) / 2
    for i, (name, words, missing) in enumerate(rooms):
        x = x0 + (i % per_row) * (cw + gap)
        y = t + 220 + (i // per_row) * (ch + 30)
        s.rect(x, y, cw, ch, fill="#fff", stroke="#999", rx=16)
        kitchen(s, x + 12, y + 12, (cw - 24) / 1000)
        s.text(x + 20, y + 252, name, 24, 700)
        s.text(x + cw - 20, y + 252, f"{words} words", 16, 400, "#666", "end")
        if test:
            if missing:
                s.rect(x + 12, y + 12, 170, 30, fill="#222", stroke="#222", rx=6)
                s.text(x + 22, y + 33, f"⚠ {missing} word{'s' if missing > 1 else ''} not found", 14, 700, "#fff")
            s.rect(x + cw - 112, y + 12, 100, 30, fill="#fff", stroke="#444", rx=6)
            s.text(x + cw - 62, y + 33, "Review ▸", 14, 700, "#222", "middle")
    s.callout(x0 - 15, t + 220, 2)
    s.callout(x0 + cw + 18, t + 220 + 246, 3)
    if test:
        s.callout(x0 + 2 * (cw + gap) + 300, t + 220, 4)
        s.callout(x0 + 15, t + 220 + 50, 5)
        s.note(40, s.h - 30, "Test site only: banner, missing-word badge and Review link. Rooms not yet on production are listed too.")
        s.save("home-pc-test", "Room list (laptop): test site")
    else:
        s.note(40, s.h - 30, "Rooms in the order they were added. Tap a room to choose an activity.")
        s.save("home-pc", "Room list (laptop): production")


def activity():
    s = Svg(*PC)
    s.button(20, 20, 140, 48, "‹  Rooms", 18)
    s.callout(175, 44, 1)
    kitchen(s, 120, 110, 0.36)
    s.text(530, 175, "Kitchen", 48, 800)
    s.text(530, 220, "12 words", 22, 400, "#666")
    s.text(530, 300, "What do you want to play?", 28, 600, "#333")
    acts = [("Listen and find", "I read a word. I tap the object."),
            ("Look and identify", "An object lights up. I choose its name."),
            ("Recall and spell", "An object lights up. I type its name.")]
    for i, (a, d) in enumerate(acts):
        y = 340 + i * 150
        s.rect(530, y, 760, 125, fill="#fff", stroke="#444", sw=2, rx=18)
        s.rect(555, y + 25, 75, 75, fill="#ddd", stroke="#999", rx=12)
        s.text(592, y + 74, ["👆", "🔤", "⌨"][i], 30, 400, "#444", "middle")
        s.text(660, y + 55, a, 30, 700)
        s.text(660, y + 92, d, 20, 400, "#555")
        s.text(1260, y + 75, "▸", 32, 700, "#444", "end")
    s.callout(1305, 340, 2)
    s.note(530, 840, "Free choice, no order imposed (D-01). The last activity played could be pre-selected: open question.")
    s.save("activity-pc", "Choose an activity (laptop)")


def find(state):
    s = Svg(*PC)
    test = state == "test"
    top = game_frame(s, "Kitchen  ·  Listen and find", test=test)
    s.rect(0, top, s.w, 96, fill="#fff", stroke="#ccc")
    s.text(s.w / 2, top + 62, "Find the refrigerator.", 44, 700, "#111", "middle")
    s.callout(s.w / 2 + 290, top + 46, 4)
    ox, oy, sc = photo_area(s, top + 96, s.h - 24)
    kitchen(s, ox, oy, sc)
    s.callout(32, 32 + (30 if test else 0), 1)
    s.callout(s.w / 2 + 210, 32 + (30 if test else 0), 2)
    s.callout(s.w - 20, 70 + (30 if test else 0), 3)
    s.callout(ox + 20, oy + 20, 5)
    if state == "wrong":
        # tap mark on the sink
        tx, ty = ox + 400 * sc, oy + 375 * sc
        s.add(f'<circle cx="{tx}" cy="{ty}" r="26" fill="none" stroke="#111" stroke-width="4"/>')
        s.rect(s.w / 2 - 260, oy + 260, 520, 120, fill="#fff", stroke="#111", sw=3, rx=20)
        s.text(s.w / 2, oy + 312, "Not quite. Try again!", 34, 700, "#111", "middle")
        s.text(s.w / 2, oy + 352, "That is the sink.", 22, 400, "#444", "middle")
        s.callout(s.w / 2 + 270, oy + 260, 6)
        s.note(40, s.h - 12, "Wrong tap: brief encouraging message, says what was tapped (open question), then the child taps again.")
        s.save("find-pc-wrong", "Listen and find (laptop): wrong answer, try again")
        return
    if state == "reveal":
        highlight(s, ox, oy, sc, "refrigerator")
        x, y, w, h = OBJ["refrigerator"]
        s.rect(ox + (x + w) * sc + 30, oy + 220 * sc, 360, 110, fill="#fff", stroke="#111", sw=3, rx=20)
        s.text(ox + (x + w) * sc + 210, oy + 220 * sc + 50, "This is the", 22, 400, "#444", "middle")
        s.text(ox + (x + w) * sc + 210, oy + 220 * sc + 90, "refrigerator", 36, 800, "#111", "middle")
        s.button(s.w - 230, s.h - 80, 200, 56, "Next  ▸", 22, primary=True)
        s.callout(ox + (x + w) * sc + 395, oy + 220 * sc, 7)
        s.note(40, s.h - 12, "After 2 wrong tries: the object is shown and named. Moves on by itself after a few seconds, or with Next (open question).")
        s.save("find-pc-reveal", "Listen and find (laptop): reveal after 2 wrong tries")
        return
    if state == "correct":
        x, y, w, h = OBJ["refrigerator"]
        s.rect(ox + x * sc - 8, oy + y * sc - 8, w * sc + 16, h * sc + 16, fill="none", stroke="#111", sw=6, rx=12)
        s.rect(s.w / 2 - 200, oy + 40, 400, 90, fill="#fff", stroke="#111", sw=3, rx=20)
        s.text(s.w / 2, oy + 98, "★  Great job!", 38, 800, "#111", "middle")
        s.callout(s.w / 2 + 210, oy + 40, 6)
        s.note(40, s.h - 12, "Right tap: the object pulses with a glow, short praise, next word after about 1 second.")
        s.save("find-pc-correct", "Listen and find (laptop): correct answer")
        return
    if test:
        s.note(40, s.h - 12, "Test site: missing words are written on the photo (see the two options for how).")
        missing_a(s, ox, oy, sc)
        s.save("find-pc-test", "Listen and find (laptop): test site with missing words")
        return
    s.note(40, s.h - 12, "The photo fills the space below the prompt, keeping its proportions (letterbox at the sides).")
    s.save("find-pc", "Listen and find (laptop)")


def missing_a(s, ox, oy, sc):
    """Option A: a strip across the top of the photo."""
    pw = 1000 * sc
    s.rect(ox, oy, pw, 54, fill="#111", stroke="#111", extra='fill-opacity="0.85"')
    s.text(ox + 20, oy + 35, "⚠  Not found in this photo:  rolling pin  ·  colander", 22, 700, "#fff")
    s.callout(ox + pw - 20, oy + 27, 8)


def missing_options():
    for opt in ("a", "b"):
        s = Svg(*PC)
        top = game_frame(s, "Kitchen  ·  Listen and find", test=True)
        s.rect(0, top, s.w, 96, fill="#fff", stroke="#ccc")
        s.text(s.w / 2, top + 62, "Find the refrigerator.", 44, 700, "#111", "middle")
        ox, oy, sc = photo_area(s, top + 96, s.h - 24)
        kitchen(s, ox, oy, sc)
        if opt == "a":
            missing_a(s, ox, oy, sc)
            s.note(40, s.h - 12, "Option A: a dark strip across the top of the photo, always visible while playing on test. Recommended: readable, hides little.")
            s.save("missing-words-option-a", "Missing words, option A: strip across the photo")
        else:
            for i, (word, x, y) in enumerate([("rolling pin", 300, 250), ("colander", 760, 470)]):
                X, Y = ox + x * sc, oy + y * sc
                s.add(f'<g transform="rotate(-8 {X} {Y})">')
                s.rect(X - 120, Y - 34, 240, 68, fill="#fff", stroke="#111", sw=4, rx=8)
                s.text(X, Y - 6, "NOT FOUND", 14, 800, "#111", "middle")
                s.text(X, Y + 22, word, 26, 800, "#111", "middle")
                s.add("</g>")
            s.callout(ox + 300 * sc + 135, oy + 250 * sc - 40, 8)
            s.note(40, s.h - 12, "Option B: a 'sticker' per missing word stamped on the photo. More striking, but it covers parts of the room.")
            s.save("missing-words-option-b", "Missing words, option B: stickers on the photo")


def menu_open():
    s = Svg(*PC)
    top = game_frame(s, "Kitchen  ·  Listen and find")
    s.rect(0, top, s.w, 96, fill="#fff", stroke="#ccc")
    s.text(s.w / 2, top + 62, "Find the refrigerator.", 44, 700, "#111", "middle")
    ox, oy, sc = photo_area(s, top + 96, s.h - 24)
    kitchen(s, ox, oy, sc)
    s.rect(0, 0, s.w, s.h, fill="#000", stroke="none", extra='fill-opacity="0.4"')
    s.rect(520, 220, 400, 420, fill="#fff", stroke="#444", sw=2, rx=20)
    s.text(720, 280, "Paused", 32, 800, "#222", "middle")
    for i, l in enumerate(["Continue", "Change activity", "Change room"]):
        s.button(570, 320 + i * 95, 300, 70, l, 24, primary=(i == 0))
    s.callout(935, 220, 9)
    s.note(40, s.h - 20, "Menu: the round pauses (timer stops). Leaving needs no extra confirmation (#9).")
    s.save("menu-pc", "Menu during a round (laptop)")


def identify():
    s = Svg(*PC)
    top = game_frame(s, "Kitchen  ·  Look and identify")
    s.rect(0, top, s.w, 70, fill="#fff", stroke="#ccc")
    s.text(s.w / 2, top + 46, "What is this?", 32, 700, "#111", "middle")
    bar = 150
    ox, oy, sc = photo_area(s, top + 70, s.h - bar)
    kitchen(s, ox, oy, sc)
    highlight(s, ox, oy, sc, "toaster")
    s.callout(ox + (OBJ["toaster"][0] + 90) * sc, oy + OBJ["toaster"][1] * sc - 20, 10)
    s.rect(0, s.h - bar, s.w, bar, fill="#fff", stroke="#ccc")
    words = ["tea kettle", "toaster", "microwave oven", "sink"]
    bw, gap = 300, 30
    x0 = (s.w - (4 * bw + 3 * gap)) / 2
    for i, w in enumerate(words):
        s.button(x0 + i * (bw + gap), s.h - bar + 35, bw, 80, w, 28)
    s.callout(x0 - 18, s.h - bar + 35, 11)
    s.note(40, s.h - 6, "3 or 4 large word buttons. Wrong choice: that button shakes and is greyed out; the child picks again.")
    s.save("identify-pc", "Look and identify (laptop)")


def spell(device):
    s = Svg(*(PC if device == "pc" else IPAD))
    top = game_frame(s, "Kitchen  ·  Recall and spell")
    s.rect(0, top, s.w, 70, fill="#fff", stroke="#ccc")
    s.text(s.w / 2, top + 46, "Type the name of this object.", 30, 700, "#111", "middle")
    kb = 300 if device == "ipad" else 0
    bar = 130
    ox, oy, sc = photo_area(s, top + 70, s.h - bar - kb)
    kitchen(s, ox, oy, sc)
    highlight(s, ox, oy, sc, "stove")
    y = s.h - bar - kb
    s.rect(0, y, s.w, bar, fill="#fff", stroke="#ccc")
    iw = 560
    x = (s.w - iw - 200) / 2
    s.rect(x, y + 30, iw, 70, fill="#fff", stroke="#444", sw=2, rx=12)
    s.text(x + 24, y + 77, "sto|", 34, 500, "#222")
    s.button(x + iw + 20, y + 30, 180, 70, "Check ✓", 26, primary=True)
    s.callout(x - 20, y + 30, 12)
    if device == "ipad":
        s.rect(0, s.h - kb, s.w, kb, fill="#d0d0d0", stroke="#aaa")
        rows = ["q w e r t y u i o p", "a s d f g h j k l", "z x c v b n m"]
        for r_i, row in enumerate(rows):
            keys = row.split()
            kw = 92
            x0 = (s.w - len(keys) * (kw + 10)) / 2
            for k_i, k in enumerate(keys):
                s.rect(x0 + k_i * (kw + 10), s.h - kb + 20 + r_i * 70, kw, 58, fill="#fff", stroke="#aaa", rx=8)
                s.text(x0 + k_i * (kw + 10) + kw / 2, s.h - kb + 58 + r_i * 70, k, 24, 400, "#222", "middle")
        s.rect(300, s.h - 70, 580, 52, fill="#fff", stroke="#aaa", rx=8)
        s.text(s.w / 2, s.h - 36, "iPad keyboard", 16, 400, "#888", "middle")
        s.callout(s.w - 30, s.h - kb + 20, 13)
        s.note(20, top + 92, "iPad: the photo shrinks to stay visible above the keyboard; no auto-correct or auto-capitals.", 14)
        s.save("spell-ipad-keyboard", "Recall and spell (iPad): on-screen keyboard open")
    else:
        s.note(40, s.h - 8, "Enter key also checks. Wrong: 'Not quite. Try again!' and the field is kept for editing (open question).")
        s.save("spell-pc", "Recall and spell (laptop)")


def summary():
    s = Svg(*PC)
    s.rect(0, 0, s.w, 64, fill="#fff", stroke="#ccc")
    s.text(s.w / 2, 41, "Kitchen  ·  Listen and find", 24, 700, "#222", "middle")
    s.rect(370, 110, 700, 560, fill="#fff", stroke="#999", rx=24)
    for i, (x, y) in enumerate([(430, 160), (1000, 180), (470, 330), (980, 360), (720, 140)]):
        s.text(x, y, "✦", 30, 400, "#999", "middle")
    s.callout(1085, 120, 14)
    s.text(720, 230, "Well done!", 56, 800, "#111", "middle")
    s.text(720, 330, "10 / 12", 80, 800, "#111", "middle")
    s.text(720, 375, "words found on the first or second try", 22, 400, "#555", "middle")
    s.text(720, 430, "Time: 3:05", 26, 600, "#333", "middle")
    s.callout(870, 330, 15)
    s.button(470, 490, 500, 76, "Play again", 28, primary=True)
    s.button(470, 585, 240, 64, "Change activity", 20)
    s.button(730, 585, 240, 64, "Change room", 20)
    s.callout(455, 490, 16)
    s.note(370, 720, "The tone celebrates progress whatever the score. A short celebration plays here in M3 (#28).")
    s.note(370, 745, "Open question: list the words that needed a reveal, so the child sees what to practise?")
    s.save("summary-pc", "Round summary (laptop)")


def review(opt):
    s = Svg(*PC)
    s.rect(0, 0, s.w, 30, fill="#222", stroke="#222")
    s.text(s.w / 2, 21, "TEST SITE  ·  testwords6e.parjupiter.cloud", 14, 700, "#fff", "middle")
    s.rect(0, 30, s.w, 64, fill="#fff", stroke="#ccc")
    s.button(20, 40, 140, 44, "‹  Rooms", 18)
    s.text(s.w / 2, 71, "Review  ·  Kitchen", 24, 700, "#222", "middle")
    s.button(s.w - 200, 40, 180, 44, "Play this room", 18)
    side = 360 if opt == "b" else 0
    ox, oy, sc = photo_area(s, 94, s.h - 40, 0)
    if opt == "b":
        sc = min((s.w - side - 60) / 1000, (s.h - 94 - 60) / 750)
        ox, oy = 30, 94 + 20
    kitchen(s, ox, oy, sc)
    sel = "pot" if opt == "b" else None
    for i, (word, (x, y, w, h)) in enumerate(OBJ.items()):
        X, Y, W, H = ox + x * sc, oy + y * sc, w * sc, h * sc
        if opt == "b" and word != sel:
            s.rect(X, Y, W, H, fill="none", stroke="#555", sw=1.5, extra='stroke-dasharray="5 4"')
            continue
        s.rect(X, Y, W, H, fill="none", stroke="#111", sw=3.5 if word == sel else 2.5)
        tw = len(word) * 8.2 + 14
        ly = Y - 22 if Y - 22 > oy else Y + 2
        s.rect(X, ly, tw, 20, fill="#111", stroke="#111")
        s.text(X + 7, ly + 15, word, 13, 700, "#fff")
    if opt == "a":
        missing_a(s, ox, oy + 750 * sc - 54, sc)
        s.callout(ox + OBJ["stove"][0] * sc - 14, oy + OBJ["stove"][1] * sc, 17)
        s.note(40, s.h - 12, "Option A: every region outlined and labelled at once. Simple, but crowded where objects overlap (stove / oven / pot / kettle).")
        s.save("review-pc-option-a", "Review view, option A: all regions at once")
    else:
        x0 = s.w - side - 10
        s.rect(x0, 110, side - 10, s.h - 130, fill="#fff", stroke="#999", rx=12)
        s.text(x0 + 20, 145, "Found: 12 of 14 words", 20, 700)
        words = list(OBJ.keys())[:12]
        for i, w in enumerate(words):
            y = 165 + i * 44
            s.rect(x0 + 12, y, side - 34, 38, fill="#444" if w == sel else "#fff", stroke="#bbb", rx=8)
            s.text(x0 + 28, y + 25, ("● " if w == sel else "○ ") + w, 17, 600, "#fff" if w == sel else "#222")
            if w == "chair":
                s.text(x0 + side - 40, y + 25, "×2", 15, 600, "#666", "end")
        y = 165 + 12 * 44 + 10
        s.text(x0 + 20, y + 20, "Not found", 18, 700, "#111")
        for i, w in enumerate(["rolling pin  · bug #41", "colander  · bug #42"]):
            s.text(x0 + 28, y + 48 + i * 26, "⚠ " + w, 16, 600, "#111")
        s.button(x0 + 12, s.h - 76, side - 34, 44, "Show all outlines", 16)
        s.callout(x0, 110, 18)
        s.callout(x0, y + 10, 19)
        s.note(30, s.h - 12, "Option B (recommended): list of words beside the photo; tap a word to show only its region(s); 'Show all' outlines everything.")
        s.save("review-pc-option-b", "Review view, option B: word list beside the photo")


def portrait():
    s = Svg(820, 1180)
    s.rect(0, 0, s.w, s.h, fill="#fff", stroke="#999")
    s.rect(310, 420, 200, 140, fill="#fff", stroke="#444", sw=4, rx=16)
    s.text(410, 640, "⟳", 80, 400, "#444", "middle")
    s.text(410, 740, "Please turn your iPad", 36, 700, "#222", "middle")
    s.text(410, 785, "The game is played sideways.", 24, 400, "#555", "middle")
    s.callout(530, 420, 20)
    s.save("portrait-ipad", "iPad in portrait: turn the iPad")


def issue_form():
    s = Svg(390, 844)
    s.rect(0, 0, 390, 56, fill="#fff", stroke="#ccc")
    s.text(16, 35, "‹  truffio / Words6e", 16, 600)
    s.text(16, 90, "New room", 24, 800)
    s.text(16, 115, "Take a photo, list the words, submit.", 14, 400, "#555")
    s.callout(370, 82, 21)
    s.text(16, 155, "Room name *", 15, 700)
    s.rect(16, 165, 358, 44, fill="#fff", stroke="#999", rx=6)
    s.text(28, 193, "Kitchen", 16, 400)
    s.text(16, 240, "Photo *", 15, 700)
    s.rect(16, 250, 358, 200, fill="#fff", stroke="#999", rx=6)
    kitchen(s, 26, 260, 0.2)
    s.text(240, 300, "IMG_2041.jpg", 13, 400, "#555")
    s.text(240, 320, "attached ✓", 13, 600, "#333")
    s.text(26, 435, "Attach or take a photo", 13, 400, "#777")
    s.callout(370, 250, 22)
    s.text(16, 480, "Words * (one per line)", 15, 700)
    s.rect(16, 490, 358, 210, fill="#fff", stroke="#999", rx=6)
    lines = ["refrigerator / fridge", "stove", "oven", "sink", "microwave oven / microwave", "tea kettle / kettle", "cutting board / chopping board", "rolling pin", "…"]
    for i, l in enumerate(lines):
        s.text(28, 515 + i * 22, l, 14, 400, "#222", "start", 'font-family="ui-monospace, monospace"')
    s.callout(370, 490, 23)
    s.text(16, 722, "Alternatives on one line, separated by /", 13, 400, "#555")
    s.text(16, 740, "The first one is shown in the game.", 13, 400, "#555")
    s.button(16, 765, 358, 52, "Submit new issue", 18, primary=True, rx=8)
    s.save("room-issue-form-phone", "New room issue form (GitHub, phone)")


def issue_thread():
    s = Svg(390, 844)
    s.rect(0, 0, 390, 56, fill="#fff", stroke="#ccc")
    s.text(16, 35, "‹  Room: Kitchen  #40", 16, 600)
    s.text(16, 80, "room · open", 13, 600, "#555")

    def comment(y, h, who, lines, n=None):
        s.rect(16, y, 358, h, fill="#fff", stroke="#aaa", rx=8)
        s.text(28, y + 24, who, 13, 700, "#555")
        for i, l in enumerate(lines):
            bold = l.startswith("**")
            s.text(28, y + 50 + i * 22, l.strip("*"), 15, 700 if bold else 400)
        if n:
            s.callout(370, y, n)

    comment(100, 190, "words6e-bot", ["**On the test site ✓", "Found 12 of 14 words.", "▸ Play the room", "▸ Review the regions", "Not found: rolling pin (#41),", "colander (#42)"], 24)
    comment(305, 112, "truffio", ["pot is wrong, it's the black one", "on the stove", "(photo of the stove attached)"], 25)
    comment(432, 112, "words6e-bot", ["**Updated on the test site ✓", "Opened bug #43 for 'pot'; fixed:", "pot found again. Bug #43 closed."])
    s.rect(16, 560, 358, 40, fill="#eee", stroke="#ccc", rx=8)
    s.text(28, 586, "truffio added the  approved  label", 14, 600, "#333")
    s.callout(370, 560, 26)
    comment(615, 112, "words6e-bot", ["**Can't go to production yet", "Open bugs: #41 rolling pin,", "#42 colander. Fix or remove them."])
    s.note(16, 760, "Once the bugs are closed, adding approved again", 13)
    s.note(16, 778, "puts the room live, with a link to production.", 13)
    s.save("room-issue-thread-phone", "Room issue thread (GitHub, phone): status messages")


home("prod"); home("test"); home("empty")
activity()
for st in ("default", "correct", "wrong", "reveal", "test"):
    find(st)
missing_options()
menu_open()
identify()
spell("pc"); spell("ipad")
summary()
review("a"); review("b")
portrait()
issue_form(); issue_thread()


cards = "\n".join(f'<figure><figcaption>{escape(t)}<br><code>{f}</code></figcaption><img src="wireframes/{f}" alt="{escape(t)}"></figure>' for f, t in GALLERY)
open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Words6e: UI first cut</title>
<style>body{{font-family:{FONT};margin:24px;background:#fafafa;color:#222}}
figure{{margin:0 0 40px;padding:16px;background:#fff;border:1px solid #ddd;border-radius:8px}}
figcaption{{font-weight:600;margin-bottom:10px}} code{{font-weight:400;color:#666}}
img{{max-width:100%;border:1px solid #ccc}}</style></head><body>
<h1>Words6e: UI first cut</h1><p>Low-fidelity wireframes. Descriptions: <a href="ui-proposal.md">ui-proposal.md</a>.</p>
{cards}
</body></html>
""")
print(len(GALLERY), "wireframes")
