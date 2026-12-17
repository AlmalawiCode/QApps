/* examples.js — the ready-made examples (data only) and their sections.
   Holds: EXAMPLES (each: names ar/en, section cat, what it teaches t, variables v, program p) and EXCATS (the sections, in order,
   each with the order of its cards: a path from easy to hard).
   Depends on: blocks.js (the block makers).
   RULE: never reorder or remove examples 0-42: published videos and links open them by their index.
   New examples go at the END of EXAMPLES; the section (cat) decides where the card is shown. */
"use strict";

/* ---------------- examples (all original) ---------------- */
const EXAMPLES = [
  { ar: "وردة المثلثات", en: "Triangle rose", cat: "rep", t: ["«كرّر» يرسم الشكل مرات كثيرة ويستدير قليلًا كل مرة", "Repeat draws a shape many times, turning a little each time"], p: [R(180, S("tri", 160), TURN(2))] },
  { ar: "مثلث ودائرة", en: "Triangle & circle", cat: "rep", t: ["أكثر من أمر داخل «كرّر»: شكلان وخطوة", "Several commands inside one repeat: two shapes and a step"], p: [R(60, S("tri", 130), S("circ", 90), FD(12), TURN(6))] },
  { ar: "زهرة المربعات", en: "Square flower", cat: "col", t: ["لون عشوائي داخل «كرّر»: لون جديد في كل لفة", "A random colour inside repeat: a new colour every lap"], p: [R(36, COL("random"), S("sq", 150), TURN(10))] },
  { ar: "دوائر متداخلة", en: "Circle ring", cat: "rep", t: ["الدائرة: نختار اللون مرة واحدة قبل «كرّر»", "The circle; the colour is chosen once, before the repeat"], p: [COL("blue"), R(36, S("circ", 170), TURN(10))] },
  { ar: "نجوم دوّارة", en: "Spinning stars", cat: "rep", t: ["شكل النجمة مع «كرّر»", "The star shape with repeat"], p: [COL("purple"), R(24, S("star", 220), TURN(15))] },
  { ar: "سداسيات", en: "Hexagons", cat: "rep", t: ["شكل السداسي مع «كرّر»", "The hexagon shape with repeat"], p: [COL("green"), R(18, S("hex", 90), TURN(20))] },
  { ar: "شبكة خماسية", en: "Pentagon web", cat: "nest", t: ["تكرار داخل تكرار: 12 خماسيًا، ثماني مرات", "A loop inside a loop: 12 pentagons, eight times"], p: [R(8, COL("random"), R(12, S("pent", 50), TURN(30)), FD(130), TURN(45))] },
  { ar: "دائرة المربعات", en: "Ring of squares", cat: "rep", t: ["«تقدّم» مع «استدر» قليلًا: الأشكال تمشي في دائرة", "Forward plus a small turn: the shapes walk round a circle"], p: [COL("red"), R(120, S("sq", 60), FD(5), TURN(3))] },
  { ar: "زهرة بلونين (إذا)", en: "Two-colour flower (if)", cat: "if", t: ["«إذا» اللفة زوجية: أحمر، «وإلا» أزرق", "If the lap is even: red, else blue"], p: [R(36, IF("even", 2, [COL("red")], [COL("blue")]), S("sq", 150), TURN(10))] },
  { ar: "نجمة كل ثالثة (إذا)", en: "Star every third (if)", cat: "if", t: ["«إذا» اللفة من مضاعفات 3: نجمة، وإلا مثلث", "If the lap is a multiple of 3: a star, else a triangle"], p: [COL("purple"), R(24, IF("mult", 3, [S("star", 220)], [S("tri", 90)]), TURN(15))] },
  { ar: "دائرة تتغيّر (إذا)", en: "Ring that changes (if)", cat: "if", t: ["«إذا» اللفة أكبر من 60: يتغيّر اللون في المنتصف", "If the lap is greater than 60: the colour changes half way"], p: [R(120, IF("gt", 60, [COL("red")], [COL("blue")]), S("sq", 60), FD(5), TURN(3))] },   // ONE full turn (120 × 3° = 360°): blue half, then red half — they never draw over each other (owner 18 Dec 2026: 9° made 3 loops, red then blue on top),
  { ar: "مربع متقطّع (بالتكرار)", en: "Dashed square (with repeat)", cat: "col", t: ["رفع القلم وإنزاله داخل «كرّر»: خط متقطّع", "Pen up and down inside repeat: a dashed line"], p: [COL("blue"), R(4, R(10, PEN("down"), FD(12), PEN("up"), FD(8)), TURN(90))] },   // the pen goes down and up inside «كرّر» (owner chose 2-A, 18 Dec 2026)
  // variables and «وإلا إذا» (18 Dec 2026). APPEND new examples only: video scripts click the cards by index.
  { ar: "الحلزون (متغيّر)", en: "Spiral (variable)", cat: "var", t: ["الجمع: «الطول = الطول + 5»، والمتغيّر في «تقدّم» يطيل الخط كل لفة", "Addition: “size = size + 5”; the variable in forward makes the line longer every lap"], v: [V("v1", "الطول", "size", "size")],
    p: [COL("blue"), ASG("v1", 5), R(60, FD("$v1"), TURN(90), ASG("v1", "$v1", "+", 5))] },
  { ar: "العمر يغيّر اللون (وإلا إذا)", en: "Age changes the colour (else-if)", cat: "var", t: ["«وإلا إذا» تسأل عن متغيّر: ثلاثة ألوان حسب العمر", "Else-if asking about a variable: three colours by age"], v: [V("v1", "العمر", "age", "age")],
    p: [ASG("v1", 0), R(36, ASG("v1", "$v1", "+", 1), IFX(Q("lt", 12, "$v1"), [COL("green")], [[Q("lt", 24, "$v1"), [COL("orange")]]], [COL("red")]), S("sq", 150), TURN(10))] },
  { ar: "زهرة بثلاثة ألوان (وإلا إذا)", en: "Three-colour flower (else-if)", cat: "elif", t: ["«إذا… وإلا إذا… وإلا»: أول جواب «نعم» هو الذي يُنفَّذ", "If … else if … else: only the first yes runs"],
    p: [R(36, IFX(Q("mult", 3), [COL("red")], [[Q("even"), [COL("blue")]]], [COL("green")]), S("sq", 150), TURN(10))] },
  { ar: "مربعات تكبر (متغيّر)", en: "Growing squares (variable)", cat: "var", t: ["متغيّر في حجم الشكل: المربع يكبر كل لفة", "A variable as the shape size: the square grows every lap"], v: [V("v1", "الطول", "size", "size")],
    p: [COL("purple"), ASG("v1", 20), R(36, S("sq", "$v1"), TURN(10), ASG("v1", "$v1", "+", 6))] },
  { ar: "دوائر تدور أسرع (متغيّر)", en: "Circles turning faster (variable)", cat: "var", t: ["متغيّر في «استدر»: الدوران يزيد كل لفة", "A variable in turn: the turn grows every lap"], v: [V("v1", "الزاوية", "angle", "angle")],
    p: [COL("green"), ASG("v1", 0), R(40, S("circ", 120), TURN("$v1"), ASG("v1", "$v1", "+", 1))] },   // the turn grows 0°, 1°, 2°… each lap
  // the examples as a lesson plan (owner, 19 Dec 2026: «examples that cover all the cases»). Each has a section (cat, see EXCATS)
  // and a one-line «يعلّم:» note (t). Appended below: 17 onwards.
  // 1 — commands in order, no loop
  { ar: "مربع خطوة بخطوة", en: "Square step by step", cat: "seq", t: ["كل أمر يُنفَّذ مرة واحدة، بالترتيب من الأعلى إلى الأسفل", "Each command runs once, in order, top to bottom"],
    p: [FD(100), TURN(90), FD(100), TURN(90), FD(100), TURN(90), FD(100), TURN(90)] },
  { ar: "بيت", en: "House", cat: "seq", t: ["أوامر متتالية بلا تكرار: مربع، ثم سقف مثلث، ثم باب", "Commands one after another, no loop: a square, a triangle roof, a door"],
    p: [COL("blue"), S("sq", 120), FD(120), TURN(30), COL("red"), S("tri", 120), TURN(150), PEN("up"), FD(120), TURN(90, "l"), FD(45), PEN("down"),
      COL("brown"), TURN(90, "l"), FD(55), TURN(90), FD(30), TURN(90), FD(55)] },
  // 2 — repeat
  { ar: "شمس الخطوط", en: "Sun of lines", cat: "rep", t: ["«ارجع»: تقدّم ثم ارجع إلى المركز، واستدر", "Back: go forward, come back to the centre, turn"],
    p: [COL("orange"), R(24, FD(140), BK(140), TURN(15))] },
  { ar: "قلعة", en: "Castle", cat: "rep", t: ["«كرّر» يرسم سور القلعة بالاستدارة يمينًا ويسارًا", "Repeat draws the castle wall by turning right and left"],
    p: [COL("brown"), R(5, FD(40), TURN(90), FD(40), TURN(90), FD(40), TURN(90, "l"), FD(40), TURN(90, "l")), TURN(180), FD(200), TURN(90), FD(400), TURN(90), FD(200)] },
  // 3 — loop inside a loop
  { ar: "مربعات تدور", en: "Turning squares", cat: "nest", t: ["الحلقة الداخلية ترسم مربعًا، والخارجية تكرّره 10 مرات", "The inner loop draws a square; the outer loop repeats it 10 times"],
    p: [R(10, R(4, FD(100), TURN(90)), TURN(36))] },
  { ar: "زهور السداسيات", en: "Hexagon flowers", cat: "nest", t: ["ثلاث حلقات، كل واحدة داخل الأخرى", "Three loops, each one inside the other"],
    p: [COL("blue"), R(6, R(6, R(6, FD(20), TURN(60)), TURN(60)), FD(70), TURN(60))] },
  // 4 — colours and the pen
  { ar: "لون عشوائي واحد", en: "One random colour", cat: "col", t: ["لون عشوائي قبل «كرّر»: يُختار مرة واحدة للرسم كله", "A random colour before the repeat: chosen once, for the whole drawing"],
    p: [COL("random"), R(36, S("sq", 150), TURN(10))] },
  { ar: "ألوان الغروب", en: "Sunset colours", cat: "col", t: ["«أي لون»: ألوان من اختيارك، ليست من القائمة", "Any colour: colours you pick yourself, not from the list"],
    p: [R(12, COL("#ffb703"), S("circ", 220), COL("#fb8500"), S("circ", 160), COL("#c1121f"), S("circ", 100), TURN(30))] },
  { ar: "نجمة بخط سميك متقطّع", en: "Thick dashed star", cat: "col", t: ["سماكة القلم 4 ونوع الخط متقطّع", "Pen size 4 and a dashed line"],
    p: [COL("red"), PEN("down", 4, "dash"), S("star", 240)] },
  { ar: "زهرة منقّطة", en: "Dotted flower", cat: "col", t: ["نوع الخط منقّط", "A dotted line"],
    p: [COL("blue"), PEN("down", 5, "dot"), R(6, S("hex", 90), TURN(60))] },
  { ar: "ثماني دوائر منفصلة", en: "Eight separate circles", cat: "col", t: ["ارفع القلم لتنتقل بلا رسم، ثم أنزله لترسم", "Pen up to move without drawing, pen down to draw"],
    p: [COL("green"), R(8, PEN("up"), FD(120), PEN("down"), S("circ", 60), PEN("up"), BK(120), TURN(45))] },
  // 5 — if … else
  { ar: "دوائر في اللفات الفردية (إذا)", en: "Circles on odd laps (if)", cat: "if", t: ["«إذا» اللفة فردية: دائرة، وإلا مربع", "If the lap is odd: a circle, else a square"],
    p: [COL("blue"), R(24, IF("odd", 2, [S("circ", 160)], [S("sq", 110)]), TURN(15))] },
  { ar: "نصف أخضر (إذا)", en: "Half green (if)", cat: "if", t: ["«إذا» اللفة أصغر من 19: أخضر، وإلا برتقالي", "If the lap is less than 19: green, else orange"],
    p: [R(36, IF("lt", 19, [COL("green")], [COL("orange")]), S("pent", 110), TURN(10))] },
  { ar: "نجمة في اللفة 12 (إذا)", en: "A star on lap 12 (if)", cat: "if", t: ["«إذا» اللفة تساوي 12: نجمة كبيرة مرة واحدة فقط", "If the lap equals 12: one big star, only once"],
    p: [R(24, IF("eq", 12, [COL("red"), S("star", 260)], [COL("blue"), S("tri", 80)]), TURN(15))] },
  { ar: "ساعة (إذا بلا وإلا)", en: "Clock (if without else)", cat: "if", t: ["«إذا» بلا «وإلا»: كل خامس علامة أطول، والباقي لا يتغيّر", "If with no else: every fifth mark is longer, the others stay"],
    p: [R(60, TURN(6), PEN("up"), FD(140), PEN("down", 3), FD(10), IF("mult", 5, [FD(15), BK(15)]), PEN("up"), BK(150))] },
  { ar: "مربعات بالتناوب (إذا)", en: "Alternating squares (if)", cat: "if", t: ["«إذا» داخل الحلقة الداخلية تسأل عن لفّة الحلقة الخارجية", "An if in the inner loop asks about the lap of the outer loop"],
    p: [R(6, R(4, IF("even", 2, [COL("red")], [COL("blue")], 1), FD(120), TURN(90)), TURN(15))] },
  // 6 — else if
  { ar: "عجلة بخمسة ألوان (وإلا إذا)", en: "Five-colour wheel (else-if)", cat: "elif", t: ["ثلاثة «وإلا إذا»: لون لكل ثماني لفات", "Three else-ifs: one colour for every eight laps"],
    p: [R(40, IFX(Q("lt", 9), [COL("red")], [[Q("lt", 17), [COL("orange")]], [Q("lt", 25), [COL("green")]], [Q("lt", 33), [COL("blue")]]], [COL("purple")]), S("circ", 150), TURN(9))] },
  // 7 — variables
  { ar: "حلزون إلى الداخل (متغيّر)", en: "Inward spiral (variable)", cat: "var", t: ["الطرح: «الطول = الطول − 5»، فالخط يقصر كل لفة", "Subtraction: “size = size − 5”, so the line gets shorter every lap"],
    v: [V("v1", "الطول", "size", "size")], p: [COL("red"), ASG("v1", 300), R(58, FD("$v1"), TURN(92), ASG("v1", "$v1", "-", 5))] },
  { ar: "درج المربعات (متغيّران)", en: "Staircase of squares (two variables)", cat: "var", t: ["متغيّر في عدد مرات «كرّر»: كل عمود أطول بمربع", "A variable as the repeat count: each column has one more square"],
    v: [V("v1", "العدد", "count", "count"), V("v2", "الارتفاع", "height", "height")],
    p: [COL("purple"), ASG("v1", 0), ASG("v2", 0), R(8, ASG("v1", "$v1", "+", 1), ASG("v2", "$v2", "+", 30), R("$v1", S("sq", 30), FD(30)), PEN("up"), BK("$v2"), TURN(90), FD(30), TURN(90, "l"), PEN("down"))] },
  { ar: "خطوط تزداد سماكة (متغيّر)", en: "Lines getting thicker (variable)", cat: "var", t: ["متغيّر في سماكة القلم: كل خط أسمك من الذي قبله", "A variable as the pen size: each line is thicker than the one before"],
    v: [V("v1", "السماكة", "thickness", "width")], p: [COL("blue"), ASG("v1", 1), R(10, PEN("down", "$v1"), FD(180), BK(180), TURN(36), ASG("v1", "$v1", "+", 1))] },
  { ar: "عمرك يقرر الشكل (إذا)", en: "Your age picks the shape (if)", cat: "var", t: ["«إذا» خارج أي تكرار تسأل عن متغيّر: غيّر العمر إلى 5 وانظر", "An if outside any loop asks about a variable: change the age to 5 and see"],
    v: [V("v1", "العمر", "age", "age")], p: [ASG("v1", 8), IFX(Q("gt", 6, "$v1"), [COL("purple"), S("star", 220)], [], [COL("green"), S("tri", 200)])] },
  { ar: "قوقعة المربعات (متغيّران)", en: "Snail shell of squares (two variables)", cat: "var", t: ["متغيّران في برنامج واحد: حجم المربع والخطوة يكبران معًا", "Two variables in one program: the square and the step both grow"],
    v: [V("v1", "الطول", "size", "size"), V("v2", "الخطوة", "step", "step")],
    p: [COL("green"), ASG("v1", 10), ASG("v2", 10), R(40, S("sq", "$v1"), PEN("up"), FD("$v2"), PEN("down"), TURN(18), ASG("v1", "$v1", "+", 2), ASG("v2", "$v2", "+", 2))] },
  // 8 — projects that combine everything
  { ar: "حديقة الزهور", en: "Flower garden", cat: "proj", t: ["متغيّران + تكرار داخل تكرار + «وإلا إذا» + القلم: زهور تكبر ويتغيّر لونها", "Two variables + nested loops + else-if + pen: flowers that grow and change colour"],
    v: [V("v1", "الحجم", "size", "size"), V("v2", "المسافة", "gap", "gap")],
    p: [ASG("v1", 30), ASG("v2", 85), TURN(90), R(5, IFX(Q("lt", 40, "$v1"), [COL("red")], [[Q("lt", 50, "$v1"), [COL("orange")]], [Q("lt", 70, "$v1"), [COL("pink")]], [Q("lt", 80, "$v1"), [COL("blue")]]], [COL("purple")]),
      R(8, S("circ", "$v1"), TURN(45)), COL("green"), TURN(90), FD(160), BK(160), TURN(90, "l"), PEN("up"), FD("$v2"), PEN("down"), ASG("v1", "$v1", "+", 15), ASG("v2", "$v2", "+", 30))] },
  { ar: "لوحة الرماية", en: "Archery target", cat: "proj", t: ["متغيّران + «وإلا إذا» + قلم سميك: حلقات تكبر بأربعة ألوان", "Two variables + else-if + a thick pen: growing rings in four colours"],
    v: [V("v1", "الحجم", "size", "size"), V("v2", "الحلقة", "ring", "ring")],
    p: [TURN(90), ASG("v1", 20), ASG("v2", 0), R(9, ASG("v2", "$v2", "+", 1), IFX(Q("lt", 3, "$v2"), [COL("yellow")], [[Q("lt", 5, "$v2"), [COL("red")]], [Q("lt", 7, "$v2"), [COL("blue")]]], [COL("ink")]),
      PEN("down", 6), S("circ", "$v1"), PEN("up"), TURN(90, "l"), FD(15), TURN(90), ASG("v1", "$v1", "+", 30))] },
  // 7 — variables: the other operations (19 Dec 2026, owner chose 3-A: + − × ÷)
  { ar: "أي شكل منتظم (÷)", en: "Any regular shape (÷)", cat: "var", t: ["القسمة: «الزاوية = 360 ÷ الأضلاع». غيّر 7 إلى 5 أو 9", "Division: “angle = 360 ÷ sides”. Change 7 to 5 or 9"],
    v: [V("v1", "الأضلاع", "sides", "sides"), V("v2", "الزاوية", "angle", "angle")], p: [COL("blue"), ASG("v1", 7), ASG("v2", 360, "/", "$v1"), R("$v1", FD(70), TURN("$v2"))] },
  { ar: "مربعات تتضاعف (×)", en: "Doubling squares (×)", cat: "var", t: ["الضرب: «الطول = الطول × 2»: 6، 12، 24، 48، 96", "Multiplication: “size = size × 2”: 6, 12, 24, 48, 96"],
    v: [V("v1", "الطول", "size", "size")], p: [COL("orange"), ASG("v1", 6), R(5, S("sq", "$v1"), ASG("v1", "$v1", "*", 2))] },
  // 9 — time and endless loops (owner chose 1-A 2-A 3-A 4-A, 18 Dec 2026): «انتظر», «دائمًا», the timer, «طالما», «نفّذ ثم كرّر طالما».
  // These run live (live.js); a card shows the first lap of an endless one, at 10:10:30.
  { ar: "رسم بطيء (انتظر)", en: "Slow drawing (wait)", cat: "time", t: ["«انتظر» داخل «كرّر»: مربع جديد كل نصف ثانية، بثوانٍ حقيقية", "Wait inside repeat: a new square every half second, in real seconds"],
    p: [R(12, COL("random"), S("sq", 110), TURN(30), WAIT(0.5))] },
  { ar: "زهرة لا تنتهي (دائمًا)", en: "Never-ending flower (forever)", cat: "time", t: ["«كرّر دائمًا»: لا يتوقّف إلا بزر ⏹ أوقف، والألوان تتبدّل بلا نهاية", "Repeat forever: it stops only with the ⏹ Stop button, and the colours keep changing"],
    p: [FOREVER(COL("random"), S("circ", 150), TURN(10), WAIT(0.1))] },
  { ar: "مربع يدور (المؤقّت)", en: "Spinning square (timer)", cat: "time", t: ["المؤقّت: كل 0.2 ثانية يمسح الورقة ويرسم المربع بزاوية أكبر بـ 10", "The timer: every 0.2 s it clears the paper and draws the square 10° further round"],
    v: [V("v1", "الزاوية", "angle", "angle")], p: [COL("purple"), PEN("down", 3), ASG("v1", 0), EVERY(0.2, CLS(), TURN("$v1"), S("sq", 140), ASG("v1", "$v1", "+", 10))] },
  { ar: "ساعة إيقاف (متغيّر)", en: "Stopwatch (variable)", cat: "time", t: ["المؤقّت ومتغيّر يعدّ من الصفر: «الثواني = الثواني + 1» كل ثانية، والعقرب = الثواني × 6", "The timer and a variable counting from zero: “seconds = seconds + 1” every second; the hand = seconds × 6"],
    v: [V("v1", "الثواني", "seconds", "seconds"), V("v2", "الزاوية", "angle", "angle")],
    p: [ASG("v1", 0), EVERY(1, CLS(), R(12, PEN("up"), FD(130), PEN("down"), FD(15), PEN("up"), BK(145), TURN(30)),
      ASG("v2", "$v1", "*", 6), TURN("$v2"), PEN("down", 3), FD(110), ASG("v1", "$v1", "+", 1))] },
  { ar: "ساعة تعمل", en: "A working clock", cat: "time", t: ["المؤقّت و«الثانية الآن»: 360 ÷ 60 = 6 درجات لكل ثانية، و«إذا… وإلا» تطيل كل خامس علامة", "The timer and “second now”: 360 ÷ 60 = 6 degrees per second; “if … else” makes every fifth mark longer"],
    v: [V("v1", "الزاوية", "angle", "angle")],
    p: [EVERY(1, CLS(), R(60, TURN(6), PEN("up"), FD(140), PEN("down"), IF("mult", 5, [FD(16), BK(16)], [FD(6), BK(6)]), PEN("up"), BK(140)),
      ASG("v1", "$@sec", "*", 6), TURN("$v1"), PEN("down"), FD(120))] },
  { ar: "حلزون «طالما»", en: "“While” spiral", cat: "time", t: ["«كرّر طالما»: يسأل قبل كل لفّة، ويتوقّف وحده عندما يصل الطول إلى 200", "Repeat while: it asks before every lap, and stops by itself when the size reaches 200"],
    v: [V("v1", "الطول", "size", "size")], p: [COL("blue"), ASG("v1", 10), WHILE(Q("lt", 200, "$v1"), FD("$v1"), TURN(90), ASG("v1", "$v1", "+", 5))] },
  { ar: "«طالما» تسأل أولًا", en: "“While” asks first", cat: "time", t: ["الطول 300 ليس أصغر من 200، و«طالما» تسأل قبل الدخول: لا يُرسم شيء. غيّر 300 إلى 10", "300 is not less than 200, and “while” asks before going in: nothing is drawn. Change 300 to 10"],
    v: [V("v1", "الطول", "size", "size")], p: [COL("red"), ASG("v1", 300), WHILE(Q("lt", 200, "$v1"), FD("$v1"), TURN(90), ASG("v1", "$v1", "+", 10))] },
  { ar: "«نفّذ» ثم تسأل", en: "“Do”, then ask", cat: "time", t: ["البرنامج نفسه بـ «نفّذ ثم كرّر طالما»: يسأل بعد التنفيذ، فيدخل مرة واحدة ويرسم خطًّا واحدًا", "The same program with “do … then repeat while”: it asks after the body, so it runs once and draws one line"],
    v: [V("v1", "الطول", "size", "size")], p: [COL("red"), ASG("v1", 300), DOWHILE(Q("lt", 200, "$v1"), FD("$v1"), TURN(90), ASG("v1", "$v1", "+", 10))] },
  // 8 — projects
  { ar: "ساعة كاملة", en: "Full clock", cat: "proj", t: ["مشروع: ثلاثة عقارب بثلاثة ألوان من الوقت الحقيقي، و«إذا» تجعل الساعة 13 هي 1", "Project: three hands in three colours from the real time; an “if” turns hour 13 into 1"],
    v: [V("v1", "الزاوية", "angle", "angle"), V("v2", "الساعة", "hours", "hours"), V("v3", "الزيادة", "extra", "extra")],
    p: [EVERY(1, CLS(), COL("ink"), R(60, TURN(6), PEN("up"), FD(140), PEN("down"), IF("mult", 5, [FD(16), BK(16)], [FD(6), BK(6)]), PEN("up"), BK(140)),
      ASG("v2", "$@hour"), IFX(Q("gt", 11, "$v2"), [ASG("v2", "$v2", "-", 12)]), ASG("v1", "$v2", "*", 30), ASG("v3", "$@min", "/", 2), ASG("v1", "$v1", "+", "$v3"),
      COL("blue"), PEN("down", 6), TURN("$v1"), FD(70), BK(70), TURN("$v1", "l"),
      ASG("v1", "$@min", "*", 6), COL("green"), PEN("down", 4), TURN("$v1"), FD(110), BK(110), TURN("$v1", "l"),
      ASG("v1", "$@sec", "*", 6), COL("red"), PEN("down", 2), TURN("$v1"), FD(125))] },
];
// the examples' sections, in the order a child learns them (owner, 19 Dec 2026). Display only: data-ex stays the index in EXAMPLES.
// Each section lists its cards in the order of the course (18 Dec 2026): one new idea at a time, easy before hard.
const EXCATS = [
  ["seq", "أوامر بالترتيب", "Commands in order", [17, 18]],
  ["rep", "التكرار", "Repeat", [19, 4, 5, 3, 0, 1, 7, 20]],                          // forward/back, one shape, then several commands
  ["nest", "تكرار داخل تكرار", "Loop inside a loop", [21, 6, 22]],
  ["col", "الألوان والقلم", "Colours and the pen", [23, 2, 24, 27, 11, 25, 26]],      // one colour, a colour per lap, own colours, the pen
  ["if", "إذا… وإلا", "If … else", [8, 28, 9, 29, 10, 30, 31, 32]],                // even, odd, multiple, <, >, =, no else, outer lap
  ["elif", "وإلا إذا", "Else if", [14, 33]],
  ["var", "المتغيّرات", "Variables", [12, 34, 15, 16, 42, 41, 36, 35, 38, 37, 13]],   // + − × ÷, then a variable as a count, two variables, «إذا»
  ["time", "الوقت والتكرار الذي لا ينتهي", "Time and endless loops", [43, 44, 45, 46, 47, 48, 49, 50]],   // wait, forever, timer, clock, while, do-while
  ["proj", "مشاريع تجمع كل شيء", "Projects that combine everything", [39, 40, 51]],
];
