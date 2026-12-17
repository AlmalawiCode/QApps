# A stand-in for Python's turtle module, used by py_run.sh: no window opens. It counts the lines, checks pen sizes and
# colours, and prints STUB_OK at the end.
# Endless programs (while True: …) must end in a test, so:
#   - time.sleep() does not sleep: it counts, and after MAX_SLEEPS calls it raises StubStop;
#   - after MAX_MOVES moves (a while True with no sleep) it raises StubStop too.
# py_run.sh catches StubStop and prints "STUB_OK stopped …".
import math
import time as _time

STATS = {"segs": 0, "ink": 0, "sleeps": 0, "clears": 0}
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
    def pencolor(self, c):
        assert isinstance(c, str) and c, c
        self.c = c


def done():
    print("STUB_OK segs=%d ink=%d" % (STATS["segs"], STATS["ink"]))
