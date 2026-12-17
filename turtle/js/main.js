/* main.js — start-up. Loaded LAST, after every other file (see index.html).
   Opens the program from the link (or example 0), applies the language, sizes the drawing and draws.
   window.Turtle is the small door phone.js uses. */
"use strict";

window.Turtle = { start, fit: fitStage, busy: () => runState === "busy" };   // used by phone.js
if (!loadHash()) chosen = 0;   // (EXAMPLES[0] has no variables)
applyLang();
fitStage();
start();
