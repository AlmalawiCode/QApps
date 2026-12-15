/* The muṣḥaf on its side, shown moving (owner, 15 Dec 2026).
   Every picture is a real frame of the app (widget-test harness):
   the long page strip, the speed meter and the control bar at each speed.
   The timings follow the app: the reading speed in words a minute moves
   the page as the app does (a page ≈ 140 words), two fingers slid 40% of
   the screen to the left take 40 → 250 words a minute (the meter frames
   were drawn at each step of that same slide), the meter fades 1.5 s after
   the fingers lift, and one finger on the page holds it still. */
(function () {
  "use strict";
  var SPEEDS = [40, 50, 65, 80, 100, 125, 160, 200, 250];
  var STRIP_W = 960, STRIP_H = 3732, VIEW_H = 432;   // strip pixels
  var PAGE_PX = 2087;            // one page of the long scroll, strip pixels
  var PAGE_WORDS = 140;          // the app's guess when a page's count is unknown
  var PILL_W = [288, 288, 288, 288, 290, 292, 290, 291, 294], PILL_H = 40;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function pxPerSec(wpm) { return PAGE_PX / (PAGE_WORDS * 60 / wpm); }
  function idxOf(wpm) { var b = 0; for (var i = 0; i < SPEEDS.length; i++) if (SPEEDS[i] <= wpm) b = i; return b; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // The scenes, in seconds. Each returns what the screen shows at time t.
  var SCENES = {
    hold: { length: 12, at: function (t) {
      var finger = t >= 4 && t < 7.5;
      return { wpm: finger ? 0 : 100, show: 100, fingers: finger ? [[.5, .5]] : [],
               say: t < 4 ? 0 : finger ? 1 : 2 };
    } },
    speed: { length: 22, at: function (t) {
      var s = { fingers: [], meter: 0, say: 0 };
      if (t < 3) { s.wpm = 40; }
      else if (t < 5.4) {                        // two fingers slide left
        var p = ease(clamp((t - 3.4) / 2, 0, 1));
        s.idx = Math.round(p * 8); s.wpm = SPEEDS[s.idx];
        var x = .55 - .40 * p; s.fingers = [[x, .55], [x, .75]]; s.meter = 1; s.say = 1;
      }
      else if (t < 11) { s.wpm = 250; s.meter = t < 6.9 ? 1 : 0; s.say = 2; }
      else if (t < 13.4) {                       // and right again
        var q = ease(clamp((t - 11.4) / 2, 0, 1));
        s.idx = 8 - Math.round(q * 8); s.wpm = SPEEDS[s.idx];
        var y = .15 + .40 * q; s.fingers = [[y, .55], [y, .75]]; s.meter = 1; s.say = 3;
      }
      else { s.wpm = 40; s.meter = t < 14.9 ? 1 : 0; s.say = 4; }
      if (s.idx === undefined) s.idx = idxOf(s.wpm);
      s.show = s.wpm;
      return s;
    } }
  };

  function scroller(box) {
    var scene = SCENES[box.getAttribute("data-anim")];
    var strip = box.querySelector(".ma-strip");
    var meter = box.querySelector(".ma-meter");
    var pill = box.querySelector(".ma-pill");
    var dots = box.querySelectorAll(".ma-finger");
    var says = box.querySelectorAll("[data-say]");
    var y = 0, last = null, t0 = null, running = false, lastSay = -1;

    function draw(s) {
      var k = strip.clientWidth / STRIP_W;
      strip.style.backgroundPosition = "0 " + (-y * k) + "px";
      var i = s.idx !== undefined ? s.idx : idxOf(s.show);
      if (pill) {
        pill.style.width = (PILL_W[i] / STRIP_W * 100) + "%";
        pill.style.backgroundPosition = "0 " + (i * 100 / 8) + "%";
      }
      if (meter) {
        meter.style.backgroundPosition = "0 " + (i * 100 / 8) + "%";
        meter.classList.toggle("on", !!s.meter);
      }
      for (var d = 0; d < dots.length; d++) {
        var f = s.fingers[d];
        dots[d].classList.toggle("on", !!f);
        if (f) { dots[d].style.left = (f[0] * 100) + "%"; dots[d].style.top = (f[1] * 100) + "%"; }
      }
      if (s.say !== lastSay) {
        lastSay = s.say;
        for (var j = 0; j < says.length; j++)
          says[j].classList.toggle("on", +says[j].getAttribute("data-say") === s.say);
      }
    }
    function frame(now) {
      if (!running) return;
      if (t0 === null) t0 = now;
      var dt = last === null ? 0 : Math.min(.1, (now - last) / 1000);
      last = now;
      var t = ((now - t0) / 1000) % scene.length;
      if (t < dt) y = 0;                          // a new round from the top
      var s = scene.at(t);
      y = clamp(y + pxPerSec(s.wpm) * dt, 0, STRIP_H - VIEW_H);
      draw(s);
      requestAnimationFrame(frame);
    }
    function play(on) {
      if (on === running) return;
      running = on; last = null;
      if (on) requestAnimationFrame(frame);
    }
    if (reduce) { draw(box.getAttribute("data-anim") === "speed"
        ? { show: 250, idx: 8, meter: 1, fingers: [[.15, .55], [.15, .75]], say: 2 }
        : { show: 100, fingers: [[.5, .5]], say: 1 }); return; }
    draw(scene.at(0));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { play(es[0].isIntersecting); }, { threshold: .2 }).observe(box);
    } else play(true);
  }

  function init() {
    var boxes = document.querySelectorAll(".ma-box[data-anim]");
    for (var i = 0; i < boxes.length; i++) {
      if (boxes[i].getAttribute("data-anim") === "turn") {
        if (reduce) boxes[i].classList.add("still");
      } else scroller(boxes[i]);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
