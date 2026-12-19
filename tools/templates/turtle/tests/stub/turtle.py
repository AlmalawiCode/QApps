# A stand-in for Python's turtle module, used by py_run.sh: no window opens. It counts the lines, checks pen sizes and
# colours, and prints STUB_OK at the end.
# Endless programs (while True: …) must end in a test, so:
#   - time.sleep() does not sleep: it counts, and after MAX_SLEEPS calls it raises StubStop;
#   - after MAX_MOVES moves (a while True with no sleep) it raises StubStop too.
# py_run.sh catches StubStop and prints "STUB_OK stopped …".
# «اكتب على الورقة»: t.write(...) and the Tk canvas of the helper write_turned() (getscreen().getcanvas().create_text) are
# checked too (text, font, angle, colour); print() is Python's own.
import json
import math
import os
import time as _time

STATS = {"segs": 0, "ink": 0, "sleeps": 0, "clears": 0, "writes": 0, "texts": 0}
TEXTS = []                      # every text written: [x, y, angle, text, "write" | "canvas"]; saved to $STUB_DUMP at done()
MAX_SLEEPS = 5
MAX_MOVES = 300000


class StubStop(Exception):
    pass


def _sleep(s):
    assert 0 < s <= 60, s
    STATS["sleeps"] += 1
    if STATS["sleeps"] >= MAX_SLEEPS:
        raise StubStop("after %d sleeps" % STATS["sleeps"])


_time.sleep = _sleep            # the program's `import time` gets this module object, so time.sleep is the stub


def _font(font):
    assert isinstance(font, tuple) and len(font) == 3 and isinstance(font[0], str), font
    assert isinstance(font[1], (int, float)) and 0 < font[1] <= 200, font
    assert font[2] in ("normal", "bold", "italic"), font


class _Canvas:                  # the Tk canvas, as much as write_turned() uses
    def __init__(self):
        self.items = {}; self.n = 0
    def create_text(self, x, y, text=None, angle=0, fill=None, font=None, **kw):
        assert isinstance(x, (int, float)) and isinstance(y, (int, float)), (x, y)
        assert isinstance(text, str), text
        assert isinstance(angle, (int, float)), angle
        assert isinstance(fill, str) and fill, fill
        _font(font)
        assert not kw, kw
        self.n += 1; self.items[self.n] = text; STATS["texts"] += 1; TEXTS.append([x, y, angle, text, "canvas"])
        return self.n
    def delete(self, item):
        assert item in self.items, item
        del self.items[item]


class _Screen:
    def __init__(self):
        self.cv = _Canvas()
    def getcanvas(self):
        return self.cv
    def bgcolor(self, *a):          # «ممحاة»: t.pencolor(t.getscreen().bgcolor())
        assert not a, a
        return "white"


_SCREEN = _Screen()


class Turtle:
    def __init__(self):
        self.x = 0.0; self.y = 0.0; self.h = 0.0; self.down = True; self.w = 1; self.c = "black"
    def speed(self, s): pass
    def _go(self, n):
        r = math.radians(self.h); self.x += n * math.cos(r); self.y += n * math.sin(r)
        STATS["segs"] += 1
        if self.down and n: STATS["ink"] += 1
        if STATS["segs"] >= MAX_MOVES:
            raise StubStop("after %d moves" % STATS["segs"])
    def forward(self, n): self._go(n)
    def backward(self, n): self._go(-n)
    def right(self, d): self.h -= d
    def left(self, d): self.h += d
    def setheading(self, d): self.h = d
    def heading(self): return self.h
    def home(self):
        assert not self.down, "home() with the pen down would draw a line"
        self.x = 0.0; self.y = 0.0; self.h = 0.0
    def clear(self): STATS["clears"] += 1
    def penup(self): self.down = False
    def pendown(self): self.down = True
    def isdown(self): return self.down
    def pensize(self, w):
        assert 0 < w <= 50, w
        self.w = w
    def pencolor(self, c=None):
        if c is None:
            return self.c
        assert isinstance(c, str) and c, c
        self.c = c
    def position(self): return (self.x, self.y)
    def getscreen(self): return _SCREEN
    def write(self, arg, move=False, align="left", font=("Arial", 8, "normal")):
        assert move is False, move
        assert align in ("left", "center", "right"), align
        _font(font)
        STATS["writes"] += 1; TEXTS.append([self.x, -self.y, 0, str(arg), "write"])   # (y as on the Tk canvas)


def done():
    if os.environ.get("STUB_DUMP"):
        json.dump(TEXTS, open(os.environ["STUB_DUMP"], "w"), ensure_ascii=False)
    print("STUB_OK segs=%d ink=%d writes=%d texts=%d" % (STATS["segs"], STATS["ink"], STATS["writes"], STATS["texts"]))
