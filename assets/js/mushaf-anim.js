/* The muṣḥaf on its side, shown moving (owner, 15 Dec 2026).
   Every picture is a real frame of the app (widget-test harness):
   the upright page, the long page strip, the bars with «تمرير تلقائي»,
   and the speed meter and control bar at each speed.
   The timings follow the app: the reading speed in words a minute moves
   the page as the app does (a page ≈ 140 words when its count is unknown);
   two fingers slid 40% of the screen to the left take 100 → 635 words a
   minute (the meter frames were drawn at each step of that same slide);
   the meter fades 1.5 s after the fingers lift; one finger on the page
   holds it still. */
(function () {
  "use strict";
  var SPEEDS = [100, 125, 160, 200, 250, 320, 400, 505, 635];
  var PILL_W = [287, 290, 288, 289, 291, 292, 290, 291, 294];
  var STRIP_W = 960, STRIP_H = 3732, VIEW_H = 432;   // strip pixels
  var PAGE_PX = 2087;            // one page of the long scroll, strip pixels
  var PAGE_WORDS = 140;
  var BUTTON = [36 / 960, 402 / 432];                // «تمرير تلقائي» on the side-turned phone
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function pxPerSec(wpm) { return wpm ? PAGE_PX / (PAGE_WORDS * 60 / wpm) : 0; }
  function idxOf(wpm) { var b = 0; for (var i = 0; i < SPEEDS.length; i++) if (SPEEDS[i] <= wpm) b = i; return b; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // The scenes, in seconds: what the screen shows at time t.
  var SCENES = {
    turn: { length: 15, at: function (t) {
      var s = { wpm: 0, show: 635, fingers: [], pill: 0, veil: 0 };
      if (t < 2.5) { s.stage = "up"; s.say = 0; }
      else if (t < 3.8) { s.stage = "turning"; s.say = 1; }
      else if (t < 5) { s.stage = "side"; s.say = 1; }
      else if (t < 7) {
        s.stage = "side"; s.say = 2;
        if (t < 5.4) s.fingers = [[.5, .45]];         // a tap on the page…
        s.veil = t >= 5.4 ? 1 : 0;                     // …shows the bars
        if (t >= 6.3 && t < 6.8) s.fingers = [BUTTON]; // and «تمرير تلقائي»
      }
      else { s.stage = "side"; s.say = 3; s.pill = 1; s.wpm = 635; }
      return s;
    } },
    hold: { length: 12, at: function (t) {
      var finger = t >= 4 && t < 7.5;
      return { wpm: finger ? 0 : 160, show: 160, pill: 1, fingers: finger ? [[.5, .5]] : [],
               say: t < 4 ? 0 : finger ? 1 : 2 };
    } },
    speed: { length: 20, at: function (t) {
      var s = { fingers: [], meter: 0, say: 0, pill: 1 };
      if (t < 3) { s.wpm = 100; }
      else if (t < 5.4) {                        // two fingers slide left
        var p = ease(clamp((t - 3.4) / 2, 0, 1));
        s.idx = Math.round(p * 8); s.wpm = SPEEDS[s.idx];
        var x = .55 - .40 * p; s.fingers = [[x, .55], [x, .75]]; s.meter = 1; s.say = 1;
      }
      else if (t < 11) { s.wpm = 635; s.meter = t < 6.9 ? 1 : 0; s.say = 2; }
      else if (t < 13.4) {                       // and right again
        var q = ease(clamp((t - 11.4) / 2, 0, 1));
        s.idx = 8 - Math.round(q * 8); s.wpm = SPEEDS[s.idx];
        var y = .15 + .40 * q; s.fingers = [[y, .55], [y, .75]]; s.meter = 1; s.say = 3;
      }
      else { s.wpm = 100; s.meter = t < 14.9 ? 1 : 0; s.say = 4; }
      if (s.idx === undefined) s.idx = idxOf(s.wpm);
      s.show = s.wpm;
      return s;
    } }
  };

  function run(box) {
    var name = box.getAttribute("data-anim");
    var scene = SCENES[name];
    var strip = box.querySelector(".ma-strip");
    var meter = box.querySelector(".ma-meter");
    var pill = box.querySelector(".ma-pill");
    var veil = box.querySelector(".ma-veil");
    var dots = box.querySelectorAll(".ma-finger");
    var says = box.querySelectorAll("[data-say]");
    var y = 0, last = null, t0 = null, running = false, lastSay = -1, lastStage = "";

    function draw(s) {
      if (s.stage && s.stage !== lastStage) {
        if (lastStage) box.classList.remove("st-" + lastStage);
        box.classList.add("st-" + s.stage); lastStage = s.stage;
      }
      var k = strip.clientWidth / STRIP_W;
      strip.style.backgroundPosition = "0 " + (-y * k) + "px";
      var i = s.idx !== undefined ? s.idx : idxOf(s.show);
      if (pill) {
        pill.style.width = (PILL_W[i] / STRIP_W * 100) + "%";
        pill.style.backgroundPosition = "0 " + (i * 100 / 8) + "%";
        pill.classList.toggle("on", !!s.pill);
      }
      if (veil) veil.classList.toggle("on", !!s.veil);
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
      running = on; last = null; t0 = null; y = 0;
      if (on) requestAnimationFrame(frame);
    }
    if (reduce) {
      draw(name === "speed" ? { show: 635, idx: 8, pill: 1, meter: 1, fingers: [[.15, .55], [.15, .75]], say: 2 }
         : name === "turn" ? { stage: "side", show: 635, pill: 1, fingers: [], say: 3 }
         : { show: 160, pill: 1, fingers: [[.5, .5]], say: 1 });
      return;
    }
    draw(scene.at(0));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { play(es[0].isIntersecting); }, { threshold: .2 }).observe(box);
    } else play(true);
  }

  function init() {
    var boxes = document.querySelectorAll(".ma-box[data-anim]");
    for (var i = 0; i < boxes.length; i++) run(boxes[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* The misbaha films (owner, 15 Dec 2026): real app frames made into short
   videos; played at half speed so each step can be followed, a caption for
   each step (data-t = seconds into the video), a pause, then again. */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function film(box) {
    var v = box.querySelector("video"), says = box.querySelectorAll("[data-t]"), wait = null;
    function cue() {
      var t = v.currentTime, on = 0;
      for (var i = 0; i < says.length; i++) if (+says[i].getAttribute("data-t") <= t + .01) on = i;
      for (var j = 0; j < says.length; j++) says[j].classList.toggle("on", j === on);
      if (!v.paused) requestAnimationFrame(cue);
    }
    says.length && says[0].classList.add("on");
    if (reduce) { v.controls = true; v.addEventListener("timeupdate", cue); return; }
    v.playbackRate = .5; v.defaultPlaybackRate = .5;
    v.addEventListener("play", function () { v.playbackRate = .5; requestAnimationFrame(cue); });
    v.addEventListener("ended", function () {
      wait = setTimeout(function () { v.currentTime = 0; v.play().catch(function () {}); }, 1600);
    });
    function play(on) {
      clearTimeout(wait);
      if (on) v.play().catch(function () { v.controls = true; }); else v.pause();
    }
    if ("IntersectionObserver" in window)
      new IntersectionObserver(function (es) { play(es[0].isIntersecting); }, { threshold: .3 }).observe(box);
    else play(true);
  }
  function init() { var b = document.querySelectorAll(".mv-box"); for (var i = 0; i < b.length; i++) film(b[i]); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
