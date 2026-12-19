/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* main.js — start-up. Loaded LAST, after every other file (see index.html).
   Opens the program from the link (#p=…), or the task / example the link names (?task=, ?ex=: task.js), or example 0;
   applies the language, sizes the drawing and draws.
   window.Turtle is the small door phone.js uses. */
"use strict";

window.Turtle = { start, fit: fitStage, busy: () => runState === "busy" };   // used by phone.js
const fromLink = loadHash();   // a program in the link (#p=…)
if (!linkStart(fromLink) && !fromLink) chosen = 0;   // ?task=<id> / ?ex=N (task.js); else example 0 (it has no variables)
applyLang();
fitStage();
start();
