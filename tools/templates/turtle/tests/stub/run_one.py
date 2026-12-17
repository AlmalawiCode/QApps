# Runs one saved Python program with the stub turtle (see turtle.py here). usage: python3 run_one.py <stub dir> <program.py>
# The stub folder goes FIRST on sys.path: otherwise Python's real turtle would open a window on the screen.
import sys
sys.path.insert(0, sys.argv[1])
import turtle  # noqa: E402  (the stub)
assert getattr(turtle, "StubStop", None), "the real turtle module was loaded: stop"
p = sys.argv[2]
try:
    exec(compile(open(p, encoding="utf-8").read(), p, "exec"), {"__name__": "__main__"})
except turtle.StubStop as e:
    print("STUB_OK stopped %s: segs=%d ink=%d sleeps=%d clears=%d" % (e, turtle.STATS["segs"], turtle.STATS["ink"], turtle.STATS["sleeps"], turtle.STATS["clears"]))
