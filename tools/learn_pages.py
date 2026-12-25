"""learn_pages.py — the «تعلّم / Learn» section (owner's choices 1-A 2-A 3-A 4-A 5-A 6-A, 16 Dec 2026).

/learn/                        the section: four tracks
/learn/<track>/                a track: its units and lessons (Programming also holds the turtle lab)
/learn/<track>/<lesson>/       a lesson: video, «you will learn», chapters, summary, quiz, done ✓

Facts only from the owner's own material:
- videos, titles, lengths, chapters: the YouTube channel (API, 16 Dec 2026) and the video descriptions;
- hash-table summaries and questions: the lecture scripts
  /mnt/Research/02_Teaching/CPCS204_DataStructures/videos/hashTable/script/p1.js p2.js p3.js
  (the «ملخص» / «خريطة الموضوع» cards and the quiz scenes; questions that need a table shown in the
  video are left out).
Arabic and English only (3-A): these pages are not copied into the other 16 languages (site_i18n).
No sign-up (4-A): «done ✓» lives in the visitor's browser (localStorage), nothing is sent anywhere.
Videos: the thumbnail is served from this site; the player loads only when pressed. While embedding is
off on the channel (EMBED = False) the button opens the video on YouTube instead.
"""
import json
import os
import re

EMBED = True           # turn on after the owner allows embedding on the channel's education videos
SITE_URL = "https://qeuapps.com"


def _t(en, ar):
    return f'<span data-en>{en}</span><span data-ar>{ar}</span>'


def secs(ts):
    parts = [int(x) for x in ts.split(":")]
    s = 0
    for x in parts:
        s = s * 60 + x
    return s


# ----------------------------------------------------------------------------------------------
# content
# ----------------------------------------------------------------------------------------------
HT_CH = {
    1: ["0:00 البداية", "0:12 مشكلة عمر", "0:36 الفكرة 1: Array و Linear Search", "1:18 الفكرة 2: Array مرتبة و Binary Search",
        "2:19 أين وصلنا؟", "2:53 الفكرة 3: Direct Addressing", "3:46 الحل: Hash Function", "4:12 أشهر Hash Function: باقي القسمة (mod)",
        "4:48 مثال: Table حجمه 10", "5:54 ماذا لو كان الـ key اسمًا؟", "6:21 الحاسب يعطي كل حرف رقمًا", "7:12 أكثر من طريقة",
        "8:07 كيف صار فهد 21320؟", "9:50 ما الطريقة الجيدة؟", "10:28 Hash Table للأسماء", "11:36 المشكلة: Collision",
        "12:26 كيف نعالج الـ Collision؟", "13:00 سؤال سريع", "13:32 سؤال 2", "13:51 سؤال 3", "14:14 سؤال 4", "14:36 ملخص الجزء الأول"],
    2: ["0:00 البداية", "0:17 Open Addressing", "0:38 Linear Probing", "2:46 الـ search في Linear Probing",
        "3:45 مشكلة Primary Clustering", "4:33 Quadratic Probing", "6:37 عيوب Quadratic Probing", "7:45 مقارنة",
        "8:16 سؤال سريع", "9:04 سؤال 2", "9:39 سؤال 3", "9:57 سؤال 4", "10:45 ملخص الجزء الثاني"],
    3: ["0:00 البداية", "0:19 فكرة Double Hashing", "1:00 الـ Hash Functions في مقررنا: h1 و h2", "1:27 مثال: Table حجمه 11",
        "3:58 شرطان بسيطان", "4:33 مقارنة Linear و Quadratic و Double Hashing", "5:19 فكرة مختلفة: Buckets", "5:50 Bucket بـ Array",
        "7:18 Bucket بـ Linked List: Separate Chaining", "9:00 Load Factor", "9:39 نصائح للاختبار",
        "10:19 سؤال 1", "11:00 سؤال 2", "11:31 سؤال 3", "11:56 خريطة الموضوع"],
}
AR_ONLY = ("Video in Arabic, with Arabic captions.", "الفيديو بالعربية، مع ترجمة عربية مكتوبة.")

LESSONS = {
    # ---------------- data structures: Hash Tables (3 parts) ----------------
    "hash-tables-1": dict(
        track="data-structures", unit="hash", n=1,
        title=("Hash Tables, part 1: why do we need a hash table?", "Hash Tables، الجزء 1: لماذا نحتاج Hash Table؟"),
        short=("Why we need it", "لماذا نحتاجه؟"),
        desc=("How do we find one student among 50,000 in a blink? From linear and binary search to hash functions, names as keys, and collisions.",
              "كيف نجد طالبًا بين 50,000 طالب في لمح البصر؟ من Linear Search و Binary Search إلى Hash Function، والأسماء كـ keys، والـ Collision."),
        video={"ar": "6i752O04nyQ"}, minutes=15, level=("Beginner", "مبتدئ"), note=AR_ONLY,
        learn=[("Array and linear search O(n), then binary search O(log n)", "Array و Linear Search بزمن O(n)، ثم Binary Search بزمن O(log n)"),
               ("Direct addressing, and why it wastes memory", "Direct Addressing ولماذا يهدر الذاكرة"),
               ("Hash functions and h(k) = k mod m", "Hash Function، ومثالها h(k) = k mod m"),
               ("Turning names (Arabic or English) into numbers: Unicode, letter order and binary", "تحويل الأسماء (بالعربي أو بالإنجليزي) إلى أرقام: Unicode وترتيب الحروف و Binary"),
               ("Collisions, and the ways to handle them", "Collision وطرق علاجه (Collision Resolution)")],
        summary=[("Unsorted array: searching is slow, O(n)", "Unsorted Array: الـ search بطيء O(n)"),
                 ("Sorted array: searching is O(log n), but inserting is O(n)", "Sorted Array: الـ search بزمن O(log n) لكن الـ insert بزمن O(n)"),
                 ("Direct addressing: O(1), but it wastes memory", "Direct Addressing: O(1) لكنه يهدر الذاكرة"),
                 ("Hash table: a function turns the key into an index, h(k) = k mod m", "Hash Table: الـ Hash Function تحوّل الـ key إلى index، h(k) = k mod m"),
                 ("A name in any language as the key? Turn it into a number by a method we choose, then mod m", "الـ key اسم بأي لغة؟ نحوّله إلى رقم بطريقة نختارها، ثم mod m"),
                 ("Collision: two keys in the same slot. It cannot be avoided, so it must be handled", "Collision: اثنان من الـ keys في الـ slot نفسه، لا مفرّ منه، ويجب علاجه")],
        quiz=[(("A table of size 7 with h(k) = k mod 7: which two keys collide?", "Hash Table حجمه 7 والـ Hash Function هي h(k) = k mod 7: أي اثنين من الـ keys يحدث بينهما Collision؟"),
               [("10 and 20", "10 و 20"), ("15 and 22", "15 و 22"), ("8 and 16", "8 و 16")], 1),
              (("What is the search time in a hash table, on average?", "ما زمن الـ search في Hash Table في المتوسط (average case)؟"),
               [("O(n)", "O(n)"), ("O(log n)", "O(log n)"), ("O(1)", "O(1)")], 2),
              (("A table of size 10 with h(k) = k mod 10: where does key 47 go?", "Hash Table حجمه 10 والـ Hash Function هي h(k) = k mod 10: أين يوضع الـ key رقم 47؟"),
               [("Slot 4", "Slot 4"), ("Slot 7", "Slot 7"), ("Slot 47", "Slot 47")], 1),
              (("Which method turns a name into a number and keeps the order of its letters?", "أي طريقة تحوّل الاسم إلى رقم وتحفظ ترتيب الحروف؟"),
               [("The sum of the letters' positions in the alphabet", "مجموع ترتيب الحروف في الأبجدية"), ("The sum of the Unicode codes", "مجموع أكواد Unicode"),
                ("Binary codes placed one after another", "أكواد Binary متتالية")], 2)],
        chapters={"ar": HT_CH[1]},
    ),
    "hash-tables-2": dict(
        track="data-structures", unit="hash", n=2,
        title=("Hash Tables, part 2: linear and quadratic probing", "Hash Tables، الجزء 2: Linear Probing و Quadratic Probing"),
        short=("Linear and quadratic probing", "Linear و Quadratic Probing"),
        desc=("How do we handle a collision inside the table itself (open addressing)? Linear probing, primary clustering and quadratic probing.",
              "كيف نعالج الـ Collision داخل الـ Table نفسه (Open Addressing)؟ Linear Probing و Primary Clustering و Quadratic Probing."),
        video={"ar": "RN5cMDq_XsA"}, minutes=12, level=("Intermediate", "متوسط"), note=AR_ONLY,
        learn=[("Probing, and how to count the probes", "Probing و probe، وكيف نعدّ الـ probes"),
               ("Linear probing: inserting and searching, and wrapping to the start with mod m", "Linear Probing: الـ insert والـ search، والرجوع إلى أول الـ Table بـ mod m"),
               ("Primary clustering: why the blocks grow", "Primary Clustering: لماذا تكبر الـ clusters"),
               ("Quadratic probing: jumps of 0, 1, 4, 9 from the original slot", "Quadratic Probing: القفزات 0, 1, 4, 9 من الـ home slot"),
               ("Secondary clustering, and why some slots may never be visited", "Secondary Clustering، ولماذا قد لا نزور كل الـ slots")],
        summary=[("Probing: checking slots one after another; each slot checked is one probe", "Probing: فحص الـ slots واحدًا بعد آخر، وكل slot نفحصه = probe"),
                 ("Linear: (h(k) + i) mod m. Simple; its weakness is primary clustering", "Linear: (h(k) + i) mod m، بسيط، وعيبه Primary Clustering"),
                 ("Quadratic: (h(k) + i²) mod m. The jump is from the original slot", "Quadratic: (h(k) + i²) mod m، القفزة من الـ home slot"),
                 ("mod m takes us back to the start of the table when we pass its end", "mod m يُرجعنا إلى أول الـ Table إذا تجاوزنا آخره (wrap around)"),
                 ("A search stops at the key, or at an empty slot", "الـ search يتوقف عند: الـ key، أو empty slot")],
        quiz=[(("Which method suffers from primary clustering?", "أي طريقة تعاني من Primary Clustering؟"),
               [("Linear probing", "Linear Probing"), ("Quadratic probing", "Quadratic Probing"), ("Double hashing", "Double Hashing")], 0)],
        quiz_note=("The other questions in the video use the table shown on screen: watch them from minute 8:16.",
                   "باقي أسئلة الفيديو تعتمد على الـ Table الظاهر في الشاشة: شاهدها من الدقيقة 8:16."),
        chapters={"ar": HT_CH[2]},
    ),
    "hash-tables-3": dict(
        track="data-structures", unit="hash", n=3,
        title=("Hash Tables, part 3: double hashing and buckets", "Hash Tables، الجزء 3: Double Hashing و Buckets"),
        short=("Double hashing and buckets", "Double Hashing و Buckets"),
        desc=("Double hashing with two functions, buckets with an array or a linked list (separate chaining), and the load factor.",
              "Double Hashing باستخدام اثنتين من الـ Hash Functions، و Buckets باستخدام Array أو Linked List (Separate Chaining)، و Load Factor."),
        video={"ar": "ywHEFtvgCQ0"}, minutes=12, level=("Intermediate", "متوسط"), note=AR_ONLY,
        learn=[("Double hashing: two functions h1 and h2, and each key gets its own step", "Double Hashing: اثنتان من الـ Hash Functions هما h1 و h2، ولكل key طول خطوة (step) خاص به"),
               ("Two simple conditions: h2 is never zero, and the table size is a prime", "شرطان بسيطان: h2 لا تساوي صفرًا، وحجم الـ Table عدد أولي (prime)"),
               ("Comparing linear, quadratic and double hashing", "مقارنة Linear و Quadratic و Double Hashing"),
               ("Buckets with an array and an overflow area", "Buckets باستخدام Array ومنطقة Overflow"),
               ("Separate chaining with a linked list, the load factor, and exam tips", "Separate Chaining باستخدام Linked List، و Load Factor، ونصائح للاختبار")],
        summary=[("Open addressing, inside the table: linear + i, quadratic + i², double hashing + i × h2(k)",
                  "Open Addressing، داخل الـ Table: Linear + i، و Quadratic + i²، و Double Hashing + i × h2(k)"),
                 ("Buckets, a slot that holds more: with an array + overflow, or a linked list (separate chaining)",
                  "Buckets، slot يتسع لأكثر من key: بـ Array + Overflow، أو بـ Linked List (Separate Chaining)"),
                 ("Load factor: α = n / m", "Load Factor: α = n / m"),
                 ("Hash table: insert and search in O(1) on average", "Hash Table: الـ insert والـ search بزمن O(1) في المتوسط (average case)")],
        quiz=[(("Separate chaining, table of size 5. We insert 7, then 12, then 17. How many comparisons to search for 17?",
                "Separate Chaining، Table حجمه 5. أدخلنا 7 ثم 12 ثم 17. كم comparison نحتاج للـ search عن 17؟"),
               [("1", "1"), ("2", "2"), ("3", "3")], 2),
              (("Separate chaining: 12 keys in a table of size 8. What is the load factor?", "Separate Chaining: 12 key في Table حجمه 8. كم الـ Load Factor؟"),
               [("0.67", "0.67"), ("1.5", "1.5"), ("8", "8")], 1)],
        quiz_note=("The first question in the video uses the table shown on screen: watch it from minute 10:19.",
                   "السؤال الأول في الفيديو يعتمد على الـ Table الظاهر في الشاشة: شاهده من الدقيقة 10:19."),
        chapters={"ar": HT_CH[3]},
    ),
    # ---------------- teach me ----------------
    "turtle-black-box": dict(
        track="teach-me", n=1,
        title=("What will the turtle draw? The black box of AI", "ماذا سترسم السلحفاة؟ حكاية الصندوق الأسود في الذكاء الاصطناعي"),
        short=("The black box of AI", "الصندوق الأسود في الذكاء الاصطناعي"),
        desc=("A triangle, a two-degree turn, a repeat loop… and a circle that nobody asked for. Why even the people who build AI worry about it.",
              "مثلث، ثم استدارة درجتين، ثم حلقة تكرار… فتظهر دائرة لم يطلبها أحد! لماذا يقلق من الذكاء الاصطناعي حتى من يصنعونه؟"),
        video={"ar": "IbEtC7qDHV0", "en": "qKwOhYYPBaM"}, minutes=7, level=("Everyone", "للجميع"),
        learn=[("Why even the people who build artificial intelligence worry about it", "لماذا يقلق من الذكاء الاصطناعي حتى من يصنعونه؟"),
               ("What a “black box” means", "ما معنى «صندوق أسود»؟"),
               ("Why you can know every line of a program and still not predict what it does", "كيف تفهم كل سطر في برنامج، ومع ذلك لا تستطيع أن تتوقّع ما يفعله"),
               ("When the surprise is a dangerous answer, or a robot's unexpected action", "ماذا لو كانت المفاجأة إجابةً خطيرة، أو تصرّفًا غير متوقّع من روبوت؟")],
        source=("Source of the statement shown in the video: Center for AI Safety, “Statement on AI Risk”, 30 May 2023.",
                "مصدر البيان الظاهر في الفيديو: Center for AI Safety، «Statement on AI Risk»، 30 مايو 2023.",
                "https://safe.ai/work/statement-on-ai-risk"),
        try_it=True,
        chapters={"ar": ["0:00 العنوان", "0:07 لماذا يقلق منه حتى من يصنعونه؟", "1:12 ذكرى: سلحفاة «لوغو»", "1:53 الدائرة التي لم يطلبها أحد",
                         "2:23 هل تستطيع أن تتوقّع الرسم؟", "3:04 أمام الطلاب", "3:45 من «لوغو» إلى الذكاء الاصطناعي: مليارات الأوزان",
                         "4:07 ما معنى «صندوق أسود»؟", "4:32 فرق مهم", "5:07 إجابة خاطئة… وإجابة خطيرة", "5:30 تخيّل روبوتًا",
                         "6:07 السؤال الأهم", "6:47 جرّب السلحفاة بنفسك"],
                  "en": ["0:00 Title", "0:07 Why do even AI's makers worry?", "1:05 A memory: the Logo turtle", "1:39 The circle nobody asked for",
                         "2:05 Could you predict the drawing?", "2:45 In front of the students", "3:20 From Logo to AI: billions of weights",
                         "3:40 What is a “black box”?", "4:02 An important difference", "4:32 Wrong answers and dangerous ones",
                         "4:51 Imagine a robot", "5:22 The question that matters", "5:55 Try the turtle yourself"]},
    ),
    "claude-usage-limits": dict(
        track="teach-me", n=2,
        title=("Claude's “five hours” are not five hours: usage limits explained", "«الخمس ساعات» في Claude ليست خمس ساعات: شرح حدود الاستخدام"),
        short=("Claude's usage limits", "حدود الاستخدام في Claude"),
        desc=("Explained with a mobile-data example: the session limit (every five hours) and the weekly limit, what uses up your allowance fast, and six tips.",
              "نشرح بمثال باقة الإنترنت الفرق بين حد الجلسة (كل خمس ساعات) والحد الأسبوعي، وما الذي يستهلك رصيدك بسرعة، وست نصائح."),
        video={"ar": "WMNYRcl4Oo0"}, minutes=6, level=("Everyone", "للجميع"), note=AR_ONLY,
        learn=[("The difference between the session limit (every five hours) and the weekly limit", "الفرق بين حد الجلسة (كل خمس ساعات) والحد الأسبوعي"),
               ("What tokens are", "ما هي التوكنز؟"),
               ("What uses up your allowance quickly", "ما الذي يستهلك رصيدك بسرعة"),
               ("Six tips that make it last longer", "ست نصائح تجعله يدوم أطول")],
        source=("Sources: Claude's official help centre (read 4 Dec 2026). The data-plan numbers in the example are for illustration only, and the limits may change.",
                "المصادر: مركز مساعدة Claude الرسمي (قُرئ في 4 ديسمبر 2026). أرقام الباقة في المثال للتوضيح فقط، وقد تتغير الحدود من وقت لآخر.",
                "https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work"),
        chapters={"ar": ["0:00 Q Apps", "0:06 المشكلة", "0:33 لماذا نخلط؟", "1:01 ما هي التوكنز؟", "1:25 مثال باقة الإنترنت",
                         "2:28 أحمد وخالد", "3:20 الحد الأسبوعي", "4:01 الترجمة إلى Claude", "4:40 أي الخطط؟",
                         "4:59 ست نصائح لتوفير رصيدك", "5:43 الخلاصة", "6:04 Q Apps"]},
    ),
}

# ---------------- programming: «تعلّم لغة الكمبيوتر مع السلحفاة» (owner, 22 Dec 2026) ----------------
# Each episode has TWO videos, the same lesson voiced for boys and for girls: video={"boys": id, "girls": id}. The page shows
# two buttons «للأولاد / للبنات»; the choice is kept on the device. Texts here are neutral (no «جرّب / جرّبي»).
# Facts: the summary and challenge scenes of ~/QApps_Educational_Channel/series_programming/epNN/scenes.
TURTLE_LEVEL = ("Children, beginners", "للأطفال، مبتدئ")
LESSONS.update({
    "turtle-ep1": dict(
        track="programming", unit="turtle", n=1,
        title=("Episode 1: how do we talk to the computer?", "الحلقة 1: كيف نتكلم مع الكمبيوتر؟"),
        short=("How do we talk to the computer?", "كيف نتكلم مع الكمبيوتر؟"),
        desc=("A drawing that no hand drew: the computer made it, because someone gave it commands in its language. This episode shows how we talk to the computer, and writes a first program for the turtle.",
              "رسمة لم يرسمها إنسان بيده: رسمها الكمبيوتر، لأن أحدًا أعطاه أوامر بلغته. في هذه الحلقة نعرف كيف نتكلم مع الكمبيوتر، ونكتب أول برنامج للسلحفاة."),
        video={"boys": "QLnO5meXmoc", "girls": "QY7JU7IpQOI"}, minutes=7, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("Behind every smart device there is a program that a person wrote", "وراء كل جهاز ذكي برنامج كتبه إنسان"),
               ("The computer has languages, such as Java, Python and Logo, and we talk to it with them", "للكمبيوتر لغات، مثل Java و Python و Logo، وبها نكلّمه"),
               ("Our commands must be clear, exact and in order, because it does exactly what we say", "أوامرنا يجب أن تكون واضحة ودقيقة وبالترتيب، لأنه ينفّذ ما نقوله بالضبط")],
        challenge=("Different numbers with the “forward” command: what is the longest line that can be drawn?",
                   "أرقام مختلفة مع أمر «تقدّم»: ما أطول خط يمكن رسمه؟")),
    "turtle-ep2": dict(
        track="programming", unit="turtle", n=2,
        title=("Episode 2: the turtle's commands", "الحلقة 2: أوامر السلحفاة"),
        short=("The turtle's commands", "أوامر السلحفاة"),
        desc=("The turtle's first commands, one by one: forward, back, turn, and the pen.",
              "أوامر السلحفاة الأولى، واحدًا واحدًا: تقدّم، وارجع، واستدر، والقلم."),
        video={"boys": "Qs6-1Xwgb9M", "girls": "JeXT4_2JzlU"}, minutes=9, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("“Forward” and “back” move the turtle ahead and behind, and they draw", "«تقدّم» و«ارجع» يحرّكان السلحفاة إلى الأمام وإلى الخلف، ويرسمان"),
               ("“Turn” spins it in its place, in degrees, and does not draw. A quarter turn is 90, a whole turn is 360", "«استدر» يديرها في مكانها بالدرجات، ولا يرسم. ربع اللفة 90، واللفة كلها 360"),
               ("With the pen we choose: the turtle draws as it walks, or walks without drawing", "بالقلم نختار: هل ترسم السلحفاة وهي تمشي، أم تمشي بلا رسم")],
        challenge=("A staircase of three steps, like the stairs at home. Hint: each step is forward, turn right, forward, turn left.",
                   "سلّم من ثلاث درجات، مثل درج البيت. تلميح: كل درجة هي: تقدّم، ثم استدر يمينًا، ثم تقدّم، ثم استدر يسارًا.")),
    "turtle-ep3": dict(
        track="programming", unit="turtle", n=3,
        title=("Episode 3: the square, step by step", "الحلقة 3: المربع خطوة بخطوة"),
        short=("The square, step by step", "المربع خطوة بخطوة"),
        desc=("A whole square from eight commands. This episode shows why the order of the commands matters, and how the step-by-step button finds a mistake.",
              "مربع كامل من ثمانية أوامر. في هذه الحلقة نعرف لماذا ترتيب الأوامر مهم، وكيف نجد الخطأ بزر «خطوة بخطوة»."),
        video={"boys": "KP1eBUyNp7Q", "girls": "IGCBNUEJPbs"}, minutes=9, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("Sequence: the computer carries out the commands in order, one after the other", "التسلسل: الكمبيوتر ينفّذ الأوامر بالترتيب، واحدًا بعد واحد"),
               ("The order matters: the same commands in another order draw another shape", "الترتيب مهم: الأوامر نفسها، بترتيب آخر، ترسم شكلًا آخر"),
               ("With the step-by-step button we find the mistake and fix it. This is called debugging", "بزر «خطوة بخطوة» نجد الخطأ ونصلحه، وهذا اسمه debugging")],
        challenge=("A rectangle with two long sides and two short sides, like a door. Hint: forward 400, turn 90, forward 200, turn 90… then once more.",
                   "مستطيل له ضلعان طويلان وضلعان قصيران، مثل الباب. تلميح: تقدّم 400، استدر 90، تقدّم 200، استدر 90… ثم مرة أخرى.")),
    "why-teach-programming": dict(
        track="programming", n=0,
        title=("Why do we teach our children programming?", "لماذا نعلّم أبناءنا البرمجة؟"),
        short=("Why do we teach our children programming?", "لماذا نعلّم أبناءنا البرمجة؟"),
        desc=("A short talk for parents and teachers: the aim is not that children write code, but that they learn how to think.",
              "مقطع قصير للآباء والأمهات والمعلمين: الهدف ليس أن يكتب أبناؤنا الأكواد، بل أن يتعلّموا كيف يفكّرون."),
        video={"ar": "g9qneyon274"}, minutes=6, level=("Parents and teachers", "للآباء والأمهات والمعلمين"), note=AR_ONLY,
        learn=[("Programming trains analysis, abstraction, logical thinking and problem solving", "البرمجة تدرّب على التحليل والتجريد والتفكير المنطقي وحل المشكلات"),
               ("The idea is old: Seymour Papert and the Logo language (1980), then Jeannette Wing and “computational thinking” (2006)", "الفكرة قديمة: سيمور بابرت ولغة LOGO (1980)، ثم جانيت وينغ و«التفكير الحاسوبي» (2006)"),
               ("Teaching programming is more than memorising commands and rules", "تعليم البرمجة أكبر من حفظ الأوامر والقواعد"),
               ("In the age of AI writing code got easier, and thinking matters even more", "في عصر الذكاء الاصطناعي صارت كتابة الكود أسهل، وصار التفكير أهم")]),
    "turtle-ep4": dict(
        track="programming", unit="turtle", n=4,
        title=("Episode 4: the long code problem… and the answer: repeat", "الحلقة 4: مشكلة الكود الطويل… والحل: كرّر"),
        short=("The long code problem, and the answer: repeat", "مشكلة الكود الطويل… والحل: كرّر"),
        desc=("Eight commands for one square is long and tiring. This episode shows the “repeat” command: the same square from three commands only.",
              "ثمانية أوامر لمربع واحد كود طويل ومتعب. في هذه الحلقة نتعرّف على الأمر «كرّر»: المربع نفسه بثلاثة أوامر فقط."),
        video={"boys": "XBXPDqw2rXU", "girls": "WBnumtjOZXo"}, minutes=9, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("Long code is boring, and it is easy to make a mistake in it", "الكود الطويل مملّ، وسهل أن نخطئ فيه"),
               ("The “repeat” command, the loop, repeats what is inside it as many times as we write", "الأمر «كرّر»، أي الحلقة، يكرّر ما في داخله بالعدد الذي نكتبه"),
               ("The same idea lives in other languages: REPEAT in Logo, and for in Python", "الفكرة نفسها في لغات أخرى: REPEAT في لوغو، و for في بايثون")],
        challenge=("A pentagon, a shape with five sides, with the repeat command. Hint: repeat five times. And how many degrees to turn? Divide 360 by 5.",
                   "شكل خماسي له خمسة أضلاع، بالأمر «كرّر». تلميح: كرّر خمس مرات. وكم درجة تستدير؟ اقسم 360 على 5.")),    "turtle-ep5": dict(
        track="programming", unit="turtle", n=5,
        title=("Episode 5: the power of repeating", "الحلقة 5: قوة التكرار"),
        short=("The power of repeating", "قوة التكرار"),
        desc=("Why 90 for the square? This episode gives one rule for the triangle, the square and the hexagon, then draws a circle and a flower from a few commands.",
              "لماذا 90 بالذات في المربع؟ في هذه الحلقة قاعدة واحدة للمثلث والمربع والسداسي، ثم نرسم دائرة ووردة بأوامر قليلة."),
        video={"boys": "iEUc9tVQdsg", "girls": "uj0ksOUl9Hc"}, minutes=9, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("When the turtle walks around a square, a triangle or a hexagon and comes back, the turns add up to 360", "حين تمشي السلحفاة حول مربع أو مثلث أو سداسي وتعود إلى مكانها، يكون مجموع الاستدارات 360"),
               ("The same program draws many shapes: we change the numbers only", "بالبرنامج نفسه نرسم أشكالًا كثيرة، ونغيّر الأرقام فقط"),
               ("A shape repeated with a small turn makes a flower, and the computer repeats without getting tired", "إذا كرّرنا شكلًا مع استدارة صغيرة صنعنا وردة، والكمبيوتر يكرّر بلا تعب ولا ملل")],
        challenge=("A flower of stars. Choose the star in “draw a shape”, repeat it, and turn a little after every star. How many times do you repeat to finish the whole turn?",
                   "وردة من النجوم. اختر النجمة في «ارسم شكلًا»، وكرّرها، واستدر قليلًا بعد كل نجمة. واحسب: كم مرة تكرّر لتكمل اللفة؟")),
    "turtle-ep6": dict(
        track="programming", unit="turtle", n=6,
        title=("Episode 6: a loop inside a loop", "الحلقة 6: التكرار داخل التكرار"),
        short=("A loop inside a loop", "التكرار داخل التكرار"),
        desc=("We put one repeat inside another, like the seconds inside the minutes, and see how the numbers multiply and why the place of a command matters.",
              "نضع تكرارًا داخل تكرار، مثل الثواني داخل الدقائق، ونرى كيف يُضرب عدد المرات، ولماذا مكان الأمر مهم."),
        video={"boys": "Xeg6pVK4K_U", "girls": "1cPuHEmG-Dk"}, minutes=8, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("We can put a repeat inside a repeat, like the seconds inside the minutes", "نستطيع أن نضع تكرارًا داخل تكرار، مثل الثواني داخل الدقائق"),
               ("The numbers of times multiply: 10 times 10 is 100, and 10 times 10 times 10 is 1000", "عدد المرات يُضرب: 10 في 10 = 100، و10 في 10 في 10 = 1000"),
               ("The place of a command matters: in the inner loop, or in the outer loop", "مكان الأمر مهم: في الحلقة الداخلية، أم في الحلقة الخارجية")],
        challenge=("A loop of 5 times inside a loop of 4 times. How many times does the command inside run? Work it out first, then check with “step by step”. Hint: multiply the outer number by the inner number.",
                   "حلقة من 5 مرات، داخل حلقة من 4 مرات. كم مرة يُنفَّذ الأمر الذي في الداخل؟ احسبها أولًا، ثم تأكّد بـ«خطوة بخطوة». تلميح: اضرب عدد مرات الحلقة الخارجية في عدد مرات الحلقة الداخلية.")),
    "turtle-ep7": dict(
        track="programming", unit="turtle", n=7,
        title=("Episode 7: colours and the order of commands", "الحلقة 7: الألوان وترتيب الأوامر"),
        short=("Colours and the order of commands", "الألوان وترتيب الأوامر"),
        desc=("Colour is a command too. We see why its place matters: before the drawing or after it, inside the loop or outside it.",
              "اللون أمر أيضًا. نرى لماذا مكانه مهم: قبل الرسم أم بعده، داخل الحلقة أم خارجها."),
        video={"boys": "Muzcv_2FTiM", "girls": "Q7jVJ3TjRgs"}, minutes=10, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("Colour is a command, like the other commands", "اللون أمر، مثل بقية الأوامر"),
               ("It changes the pen for what is drawn after it, not for what was drawn before it, so we put it before the drawing", "يغيّر القلم لما يُرسم بعده، لا لما رُسم قبله، فنضعه قبل الرسم"),
               ("With two loops, one after the other, and a colour before each loop, we make a drawing in two colours", "بحلقتين متتاليتين، ولون قبل كل حلقة، نصنع رسمة بلونين")],
        challenge=("Draw a flag in two colours: for example a red square and a green square beside it. Think: where do you put each colour? Hint: draw the first square, move the turtle beside it, and put a new colour command before the second square.",
                   "ارسم علمًا بلونين. مثلًا: مربع أحمر، وبجانبه مربع أخضر. وفكّر: أين تضع كل لون؟ تلميح: ارسم المربع الأول، ثم حرّك السلحفاة إلى جانبه، وقبل المربع الثاني ضع أمر لون جديد.")),
    "turtle-ep8": dict(
        track="programming", unit="turtle", n=8,
        title=("Episode 8: the computer decides with “if”", "الحلقة 8: الكمبيوتر يقرّر: إذا"),
        short=("The computer decides: if", "الكمبيوتر يقرّر: إذا"),
        desc=("How does the computer take a decision? With the word “if”: a question with two ways, one for yes and one for no. We use it to draw a flower in two colours.",
              "كيف يتخذ الكمبيوتر قرارًا؟ بكلمة «إذا»: سؤال له طريقان، طريق لـ«نعم» وطريق لـ«لا». ونرسم بها زهرة بلونين."),
        video={"boys": "I0G28VyrjEw", "girls": "aVfkHyXGzuA"}, minutes=9, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("The word “if” lets the computer decide", "كلمة «إذا» تجعل الكمبيوتر يقرّر"),
               ("A decision is a question with two ways: “do” when the answer is yes, and “else” when it is no", "القرار سؤال له طريقان: «نفّذ» إذا كان الجواب نعم، و«وإلا» إذا كان لا"),
               ("On our page, “if” asks about the number of the lap: even or odd", "في صفحتنا، «إذا» تسأل عن رقم اللفة: زوجية أو فردية")],
        challenge=("Open the example “a flower in two colours” and make the odd laps green. What will you change in the program? Hint: do not change the question; change the colour in one of the two ways.",
                   "افتح المثال «زهرة بلونين»، واجعل اللفات الفردية خضراء. ماذا ستغيّر في البرنامج؟ تلميح: لا تغيّر السؤال، بل غيّر اللون في أحد الطريقين.")),
    "turtle-ep9": dict(
        track="programming", unit="turtle", n=9,
        title=("Episode 9: smarter decisions", "الحلقة 9: قرارات أذكى"),
        short=("Smarter decisions", "قرارات أذكى"),
        desc=("Three new questions for “if”: is the lap a multiple of a number, greater than a number, or smaller than a number? And with two loops, we choose which loop the question is about.",
              "ثلاثة أسئلة جديدة لكلمة «إذا»: هل اللفة من مضاعفات عدد؟ وهل هي أكبر من عدد؟ وهل هي أصغر من عدد؟ ومع حلقتين، نختار عن أي حلقة نسأل."),
        video={"boys": "TUAWwGzdTI0", "girls": "FAstyzvTHiI"}, minutes=9, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("“Multiples of 3” means every third lap", "«مضاعفات 3» تعني: كل ثالث لفة"),
               ("“Greater than” and “smaller than” split the laps at a number we choose", "«أكبر من» و«أصغر من» تقسمان اللفات عند رقم نختاره"),
               ("With two loops, we choose: ask about the outer loop or the inner loop", "مع حلقتين، نختار: هل نسأل عن الحلقة الخارجية أم الداخلية")],
        challenge=("Draw a flower whose two colours take turns, with a star in every third lap. Hint: put “if” twice: one for the colour and one for the shape.",
                   "ارسم زهرة بلونين بالتناوب، ونجمة في كل لفة ثالثة. تلميح: ضع «إذا» مرتين: واحدة للون، وأخرى للشكل.")),
    "turtle-ep10": dict(
        track="programming", unit="turtle", n=10,
        title=("Episode 10: your first project", "الحلقة 10: مشروعك الأول"),
        short=("Your first project", "مشروعك الأول"),
        desc=("We build a whole drawing from zero, the way programmers work: an idea, a plan on paper, building step by step, testing, fixing the mistake, then sharing. The project is a garden of three flowers.",
              "نبني رسمة كاملة من الصفر بطريقة المبرمجين: فكرة، ثم خطة على الورق، ثم بناء خطوة بخطوة، ثم تجربة وإصلاح للخطأ، ثم مشاركة. والمشروع: حديقة من ثلاث زهرات."),
        video={"boys": "glMHKm8ufi4", "girls": "vq1AT4KIDZU"}, minutes=10, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("The programmer's way: an idea, then a plan on paper", "طريقة المبرمج: فكرة، ثم خطة على الورق"),
               ("Build step by step, and test after every part", "بناء خطوة بخطوة، مع تجربة بعد كل جزء"),
               ("Look for the mistake and fix it, then share your work", "نبحث عن الخطأ ونصلحه، ثم نشارك عملنا")],
        challenge=("Design your own drawing. Draw it on paper first, then build it step by step. Use a loop, a colour and “if”. Then share it with your friends and make it a contest.",
                   "صمّم رسمتك الخاصة. ارسمها على الورق أولًا، ثم ابنِها خطوة بخطوة. استخدم تكرارًا، ولونًا، و«إذا». ثم شاركها مع أصدقائك، واجعلوها مسابقة.")),
    "turtle-ep11": dict(
        track="programming", unit="turtle", n=11,
        title=("Episode 11: the professional pen", "الحلقة 11: القلم الاحترافي"),
        short=("The professional pen", "القلم الاحترافي"),
        desc=("New tools for the turtle's pen: the thickness of the line, its kind (solid, dashed or dotted), and a colour you choose yourself.",
              "أدوات جديدة لقلم السلحفاة: سُمك الخط، ونوعه (متصل أو متقطّع أو منقّط)، ولون خاص تختاره بنفسك."),
        video={"boys": "tFRxC29cjbw", "girls": "mMheDV6SPUI"}, minutes=8, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("The pen command has a thickness for the line, from 1 to 10", "في أمر «القلم» سُمك للخط، من 1 إلى 10"),
               ("It also has the kind of line: solid, dashed or dotted; and the last colour square opens any colour", "وفيه نوع الخط: متصل، أو متقطّع، أو منقّط. وآخر مربع في الألوان يفتح أي لون"),
               ("The pen setting stays for everything drawn after it, until a new pen command changes it", "إعداد القلم يبقى لكل ما يُرسم بعده، حتى نغيّره بأمر قلم جديد")],
        challenge=("Draw a square of length 400 with a pen of thickness 8, dotted, in a colour of your choice. Hint: put the pen command and the colour command before the square, and do not forget to set the pen “down”.",
                   "ارسم مربعًا طوله 400، بقلم سُمكه 8، ونوعه منقّط، وبلون من اختيارك. تلميح: ضع أمر القلم وأمر اللون قبل المربع، ولا تنسَ أن تجعل القلم «منزلًا».")),
    "turtle-ep12": dict(
        track="programming", unit="turtle", n=12,
        title=("Episode 12: “else if”, more than two ways", "الحلقة 12: وإلا إذا: أكثر من طريقين"),
        short=("“Else if”: more than two ways", "وإلا إذا: أكثر من طريقين"),
        desc=("“If … else” gives two ways only. With “else if” we add a third way, a fourth, and more. The computer asks the questions from top to bottom, and the first “yes” is the one that runs.",
              "«إذا … وإلا» لها طريقان فقط. وبـ«وإلا إذا» نضيف طريقًا ثالثًا، ورابعًا، وأكثر. والكمبيوتر يسأل الأسئلة من أعلى إلى أسفل، وأول «نعم» هو الذي يُنفَّذ."),
        video={"boys": "TakiCd4p9dg", "girls": "sYp_xpYD9Cs"}, minutes=10, level=TURTLE_LEVEL, note=AR_ONLY, try_it=True,
        learn=[("“Else if” adds a third way, a fourth, and more", "«وإلا إذا» تضيف طريقًا ثالثًا، ورابعًا، وأكثر"),
               ("The computer asks from top to bottom, and the first “yes” runs, so the order of the questions matters", "الكمبيوتر يسأل من أعلى إلى أسفل، وأول «نعم» هو الذي يُنفَّذ، فترتيب الأسئلة مهم"),
               ("“If” also works without “else”, when we want something in some laps only", "«إذا» تعمل أيضًا بلا «وإلا»، حين نريد شيئًا في بعض اللفات فقط")],
        challenge=("Repeat 12 times, and in every lap draw a line of length 300, then go back 300 and turn 30. Laps 1 to 4 are red, laps 5 to 8 are green, and the rest are blue. Hint: the first question is “smaller than 5”, then “else if smaller than 9”, then “else”.",
                   "كرّر 12 مرة، وارسم في كل لفة خطًّا طوله 300، ثم ارجع 300 واستدر 30. اللفات من 1 إلى 4 حمراء، ومن 5 إلى 8 خضراء، والباقي أزرق. تلميح: السؤال الأول «أصغر من 5»، ثم «وإلا إذا أصغر من 9»، ثم «وإلا».")),
})

# Kindergarten («روضتي», girls first): the pages are made by /mnt/Research/Rawda/Kinder/build.py + site.py
LESSONS["rawdati"] = dict(track="kindergarten", unit="kg", n=0, interactive=True, img="kg-rawdati", minutes=15,
    title=("My kindergarten: cartoon stories", "روضتي: قصص كرتونية"),
    short=("My kindergarten: seven cartoon stories to play in (Arabic)", "روضتي: سبع قصص كرتونية تلعب فيها الطفلة"),
    level=("Kindergarten", "الروضة"))
LESSONS["huruf"] = dict(track="kindergarten", unit="kg", n=0, interactive=True, img="kg-huruf", minutes=15,
    title=("The Arabic letters", "حديقة الحروف"),
    short=("The Arabic letters: listen, trace and play (Arabic)", "حديقة الحروف: استماع وكتابة ولعب"),
    level=("Kindergarten", "الروضة"))
# interactive lessons (no video): the whole page is tools/templates/learn/<track>/<slug>.html, made by
# Lughati5_Interactive/src/build.py --site <this repo>; its voice is in assets/audio/learn/.
LESSONS["hamza-on-alif"] = dict(
    track="arabic-grade-5", unit="u1", n=1, interactive=True, img="hamza-on-alif", minutes=25,
    title=("The medial hamza on alif", "الهمزة المتوسطة على الألف"),
    short=("The medial hamza on alif (interactive, in Arabic)", "الهمزة المتوسطة على الألف (درس تفاعلي بالصوت)"),
    level=("Grade 5", "الصف الخامس"))
LESSONS["hamza-on-waw"] = dict(
    track="arabic-grade-5", unit="u1", n=2, interactive=True, img="hamza-on-waw", minutes=25,
    title=("The medial hamza on waw", "الهمزة المتوسطة على الواو"),
    short=("The medial hamza on waw (interactive, in Arabic)", "الهمزة المتوسطة على الواو (درس تفاعلي بالصوت)"),
    level=("Grade 5", "الصف الخامس"))
LESSONS["mubtada-khabar"] = dict(
    track="arabic-grade-5", unit="u1", n=3, interactive=True, img="mubtada-khabar", minutes=25,
    title=("Subject and predicate: the secondary signs", "رفع المبتدأ والخبر بالعلامات الفرعية"),
    short=("Subject and predicate: the secondary signs (interactive, in Arabic)", "رفع المبتدأ والخبر بالعلامات الفرعية (درس تفاعلي بالصوت)"),
    level=("Grade 5", "الصف الخامس"))
LESSONS["fail-raf"] = dict(
    track="arabic-grade-5", unit="u1", n=4, interactive=True, img="fail-raf", minutes=25,
    title=("The doer of the verb: the secondary signs", "رفع الفاعل بالعلامات الفرعية"),
    short=("The doer of the verb: the secondary signs (interactive, in Arabic)", "رفع الفاعل بالعلامات الفرعية (درس تفاعلي بالصوت)"),
    level=("Grade 5", "الصف الخامس"))
LESSONS["man-usadiq"] = dict(
    track="arabic-grade-5", unit="u1", n=5, interactive=True, img="man-usadiq", minutes=25,
    title=("The poem: Whom shall I befriend?", "قصيدة: من أصادق؟"),
    short=("The poem: Whom shall I befriend? (interactive, in Arabic)", "قصيدة: من أصادق؟ (درس تفاعلي بالصوت)"),
    level=("Grade 5", "الصف الخامس"))
LESSONS["anasir-qissa"] = dict(track="arabic-grade-5", unit="u1", n=6, interactive=True, img="anasir-qissa", minutes=25,
    title=("The elements of a story", "عناصر القصة"),
    short=("The elements of a story (interactive, in Arabic)", "عناصر القصة (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["nass-ielani"] = dict(track="arabic-grade-5", unit="u1", n=7, interactive=True, img="nass-ielani", minutes=25,
    title=("The advertisement", "النص الإعلاني"),
    short=("The advertisement (interactive, in Arabic)", "النص الإعلاني (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["murajaat-wahda1"] = dict(track="arabic-grade-5", unit="u1", n=8, interactive=True, img="murajaat-wahda1", minutes=30,
    title=("Unit 1 review: Treasure Island", "مراجعة الوحدة الأولى: جزيرة الكنز"),
    short=("Unit 1 review: Treasure Island (interactive, in Arabic)", "مراجعة الوحدة الأولى: جزيرة الكنز (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["tawasul-shafahi"] = dict(track="arabic-grade-5", unit="u1", n=9, interactive=True, img="tawasul-shafahi", minutes=30,
    title=("Oral communication: The storyteller's radio", "التواصل الشفهي: إذاعة الراوي الصغير"),
    short=("Oral communication: The storyteller's radio (interactive, in Arabic)", "التواصل الشفهي: إذاعة الراوي الصغير (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["anwa-jumua"] = dict(track="arabic-grade-5", unit="u1", n=10, interactive=True, img="anwa-jumua", minutes=30,
    title=("Kinds of plurals: The plural factory", "أنواع الجموع: مصنع الجموع"),
    short=("Kinds of plurals: The plural factory (interactive, in Arabic)", "أنواع الجموع: مصنع الجموع (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["nida-tafdil"] = dict(track="arabic-grade-5", unit="u1", n=11, interactive=True, img="nida-tafdil", minutes=30,
    title=("Calling and comparing: The fun park", "النداء واسم التفضيل: مدينة الألعاب"),
    short=("Calling and comparing: The fun park (interactive, in Arabic)", "النداء واسم التفضيل: مدينة الألعاب (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["afaal-khamsa"] = dict(track="arabic-grade-5", unit="u1", n=12, interactive=True, img="afaal-khamsa", minutes=30,
    title=("The five verbs: Journey to five planets", "الأفعال الخمسة: رحلة الكواكب الخمسة"),
    short=("The five verbs: Journey to five planets (interactive, in Arabic)", "الأفعال الخمسة: رحلة الكواكب الخمسة (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["khamas-khutuwat"] = dict(track="arabic-grade-5", unit="u1", n=13, interactive=True, img="khamas-khutuwat", minutes=30,
    title=("Reading in five steps: The reading mountain", "القراءة بالخطوات الخمس: جبل القراءة"),
    short=("Reading in five steps: The reading mountain (interactive, in Arabic)", "القراءة بالخطوات الخمس: جبل القراءة (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["akhlaq-muminin"] = dict(track="arabic-grade-5", unit="u1", n=14, interactive=True, img="akhlaq-muminin", minutes=30,
    title=("Manners of the believers: The brothers' neighbourhood", "أخلاق المؤمنين: حيّ الإخوة"),
    short=("Manners of the believers: The brothers' neighbourhood (interactive, in Arabic)", "أخلاق المؤمنين: حيّ الإخوة (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["murajaat-sabiqa"] = dict(track="arabic-grade-5", unit="u1", n=15, interactive=True, img="murajaat-sabiqa", minutes=30,
    title=("Warm-up review: The toolbox", "مراجعة ما سبق: صندوق الأدوات"),
    short=("Warm-up review: The toolbox (interactive, in Arabic)", "مراجعة ما سبق: صندوق الأدوات (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["adl-malik"] = dict(track="arabic-grade-5", unit="u1", n=17, interactive=True, img="adl-malik", minutes=30,
    title=("The justice of King Abdulaziz: The fair scales", "عدل الملك عبدالعزيز: ميزان العدل"),
    short=("The justice of King Abdulaziz: The fair scales (interactive, in Arabic)", "عدل الملك عبدالعزيز: ميزان العدل (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["akhlaq-fadail"] = dict(track="arabic-grade-5", unit="u1", n=16, interactive=True, img="akhlaq-fadail", minutes=30,
    title=("Good manners, the unit opening: The garden of virtues", "مدخل وحدة أخلاق وفضائل: حديقة الأخلاق"),
    short=("Good manners, the unit opening: The garden of virtues (interactive, in Arabic)", "مدخل وحدة أخلاق وفضائل: حديقة الأخلاق (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["qasaid-wahda"] = dict(track="arabic-grade-5", unit="u1", n=18, interactive=True, img="qasaid-wahda", minutes=30,
    title=("Poems and stories of the unit: The poetry gathering", "قصائد الوحدة وقصصها: مجلس القصائد"),
    short=("Poems and stories of the unit: The poetry gathering (interactive, in Arabic)", "قصائد الوحدة وقصصها: مجلس القصائد (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["warshat-katib"] = dict(track="arabic-grade-5", unit="u1", n=19, interactive=True, img="warshat-katib", minutes=30,
    title=("Writing, handwriting and test preparation: The writer's workshop", "أكتب قصتي وأستعد للاختبار: ورشة الكاتب"),
    short=("Writing, handwriting and test preparation: The writer's workshop (interactive, in Arabic)", "أكتب قصتي وأستعد للاختبار: ورشة الكاتب (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["nusus-qiraa"] = dict(track="arabic-grade-5", unit="u1", n=20, interactive=True, img="nusus-qiraa", minutes=30,
    title=("Reading texts: The reading library", "نصوص القراءة: مكتبة القراءة"),
    short=("Reading texts: The reading library (interactive, in Arabic)", "نصوص القراءة: مكتبة القراءة (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))
LESSONS["qissas-ikhtibar"] = dict(track="arabic-grade-5", unit="u1", n=21, interactive=True, img="qissas-ikhtibar", minutes=30,
    title=("The two test stories: The story theatre", "قصتا الاختبارين: مسرح القصتين"),
    short=("The two test stories: The story theatre (interactive, in Arabic)", "قصتا الاختبارين: مسرح القصتين (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))

# the exams page (all Lughati exams in one page; made by the exams builder)
LESSONS["ikhtibarat"] = dict(track="arabic-grade-5", unit="exams", n=0, exam=True, interactive=True, img="ikhtibarat", minutes=60,
    title=("Lughati exams", "اختبارات لغتي"),
    short=("Lughati exams: like the school exam (interactive, in Arabic)", "اختبارات لغتي: مثل اختبار المدرسة، مع شرح كل خطأ بالصوت"), level=("Grade 5", "الصف الخامس"))

# Maths, Grade 5: the page is made by /mnt/Research/Moaaz/MATH/Interactive/src/build.py --site <this repo>
LESSONS["place-value"] = dict(track="math-grade-5", unit="c1", n=1, interactive=True, img="math5-place-value", minutes=120,
    title=("Place value: The city of places", "القيمة المنزلية: مدينة المنازل"),
    short=("Place value: The city of places (interactive, in Arabic)", "القيمة المنزلية: مدينة المنازل (درس تفاعلي بالصوت)"), level=("Grade 5", "الصف الخامس"))

# English, Grade 5 («Glitch Town»): the pages are tools/templates/learn/english-grade-5/<slug>.html
LESSONS["back-to-school"] = dict(track="english-grade-5", unit="u0", n=0, interactive=True, img="en5-back-to-school", minutes=25,
    title=("Back to School: look and find", "العودة إلى المدرسة: انظر وابحث"),
    short=("Back to School: seven new words, on, under and behind, and three stories", "Back to School: سبع كلمات جديدة، وأين الشيء، وثلاث قصص"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-broken-clock"] = dict(track="english-grade-5", unit="u0", n=1, interactive=True, img="en5-the-broken-clock", minutes=25,
    title=("The Broken Clock: the twelve months", "الساعة المكسورة: أشهر السنة"),
    short=("The Broken Clock: five new words, the twelve months and three stories", "The Broken Clock: خمس كلمات جديدة، وأشهر السنة، وثلاث قصص"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-time-machine"] = dict(track="english-grade-5", unit="u0", n=2, interactive=True, img="en5-the-time-machine", minutes=25,
    title=("The Time Machine: numbers to 1,000", "آلة الزمن: الأعداد إلى 1,000"),
    short=("The Time Machine: five new words, numbers to 1,000, ago and from now", "The Time Machine: خمس كلمات جديدة، والأعداد إلى 1,000، وago وfrom now"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-clock-guard"] = dict(track="english-grade-5", unit="u0", n=3, interactive=True, img="en5-the-clock-guard", minutes=25,
    title=("The Clock Guard: how many, how long", "حارس الساعة: كم العدد وكم المدة"),
    short=("The Clock Guard: five new words, how many, how long, early and late", "The Clock Guard: خمس كلمات جديدة، والسؤال عن العدد والمدة، ومبكر ومتأخر"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-lost-yesterday"] = dict(track="english-grade-5", unit="u0", n=4, interactive=True, img="en5-the-lost-yesterday", minutes=25,
    title=("The Lost Yesterday: talking about the past", "الأمس الضائع: الحديث عن الماضي"),
    short=("The Lost Yesterday: went, ate, saw, and what did you do", "The Lost Yesterday: الفعل الماضي والسؤال عنه، وثلاث قصص"), level=("Grade 5", "الصف الخامس"))
LESSONS["kite-day"] = dict(track="english-grade-5", unit="u0", n=5, interactive=True, img="en5-kite-day", minutes=25,
    title=("Kite Day: the tallest, the biggest, and a review", "يوم الطائرات الورقية: الأطول والأكبر ومراجعة"),
    short=("Kite Day: the tallest, the biggest, fast English and a big race", "Kite Day: الأطول والأكبر، والكلام السريع، والسباق الكبير"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-youth-center"] = dict(track="english-grade-5", unit="u1", n=1, interactive=True, img="en5-the-youth-center", minutes=25,
    title=("The Youth Center: enormous, noisy, friendly", "مركز الشباب: كلمات الوصف"),
    short=("The Youth Center: seven new words and three funny stories in a big, noisy place", "The Youth Center: سبع كلمات جديدة، وقصص مضحكة في مركز كبير وصاخب"), level=("Grade 5", "الصف الخامس"))
LESSONS["poster-day"] = dict(track="english-grade-5", unit="u1", n=2, interactive=True, img="en5-poster-day", minutes=25,
    title=("Poster Day: my favorite interest", "يوم الملصقات: هوايتي المفضلة"),
    short=("Poster Day: six words for great things, and your own poster", "Poster Day: ست كلمات للأشياء الرائعة، وملصقك أنت"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-club-song"] = dict(track="english-grade-5", unit="u1", n=3, interactive=True, img="en5-the-club-song", minutes=25,
    title=("The Club Song: every week and last week", "أنشودة النادي: الحاضر والماضي"),
    short=("The Club Song: six new verbs, every week, last week, and a funny song", "The Club Song: ستة أفعال جديدة، والمضارع والماضي، وأنشودة مضحكة"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-new-friend"] = dict(track="english-grade-5", unit="u1", n=4, interactive=True, img="en5-the-new-friend", minutes=25,
    title=("The New Friend: a story", "الصديق الجديد: قصة"),
    short=("The New Friend: seven new words, a race car story and kind words", "The New Friend: سبع كلمات جديدة، وقصة سيارة السباق، وكلام لطيف"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-interview"] = dict(track="english-grade-5", unit="u1", n=5, interactive=True, img="en5-the-interview", minutes=25,
    title=("The Interview: what, when and why", "المقابلة: السؤال بـ What وWhen وWhy"),
    short=("The Interview: six new words, what, when and why, and your own interview", "The Interview: ست كلمات جديدة، والسؤال بـ what وwhen وwhy، ومقابلتك أنت"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-fun-fair"] = dict(track="english-grade-5", unit="u1", n=6, interactive=True, img="en5-the-fun-fair", minutes=25,
    title=("The Fun Fair: words with un", "مدينة الألعاب: كلمات تبدأ بـ un"),
    short=("The Fun Fair: six new words, the dark house, words with un, five differences", "The Fun Fair: ست كلمات جديدة، والبيت المظلم، وكلمات un، وخمسة اختلافات"), level=("Grade 5", "الصف الخامس"))
LESSONS["do-it-or-feel-it"] = dict(track="english-grade-5", unit="u1", n=7, interactive=True, img="en5-do-it-or-feel-it", minutes=25,
    title=("Do It or Feel It? Two kinds of verbs", "حركة أم شعور؟ نوعا الأفعال"),
    short=("Do It or Feel It? Seven new verbs, action and state, and a silly story", "Do It or Feel It? سبعة أفعال جديدة، والحركة والحالة، وقصة طريفة"), level=("Grade 5", "الصف الخامس"))
LESSONS["my-special-interest"] = dict(track="english-grade-5", unit="u1", n=8, interactive=True, img="en5-my-special-interest", minutes=25,
    title=("My Special Interest: an email", "هوايتي المميزة: رسالة"),
    short=("My Special Interest: six new words, an email about the stars, and your own email", "My Special Interest: ست كلمات جديدة، ورسالة عن النجوم، ورسالتك أنت"), level=("Grade 5", "الصف الخامس"))
LESSONS["around-the-world"] = dict(track="english-grade-5", unit="u1", n=9, interactive=True, img="en5-around-the-world", minutes=25,
    title=("Around the World: unusual interests", "حول العالم: هوايات غير معتادة"),
    short=("Around the World: seven new words, four countries, and your own carpet", "Around the World: سبع كلمات جديدة، وأربعة بلدان، وسجادة تصممها"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-big-review"] = dict(track="english-grade-5", unit="u1", n=10, interactive=True, img="en5-the-big-review", minutes=25,
    title=("The Big Review: Unit 1", "المراجعة الكبيرة: الوحدة الأولى"),
    short=("The Big Review: words with un, a race against Glitch, and a family poster", "The Big Review: كلمات un، وسباق مع غليتش، وملصق العائلة"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-new-house"] = dict(track="english-grade-5", unit="u2", n=1, interactive=True, img="en5-the-new-house", minutes=10,
    title=("The New House: seven words for a house", "البيت الجديد: سبع كلمات"),
    short=("The New House: gate, key, entrance and a funny tour", "The New House: البوابة والمفتاح والمدخل، وجولة مضحكة"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-architect"] = dict(track="english-grade-5", unit="u2", n=2, interactive=True, img="en5-the-architect", minutes=10,
    title=("The Architect: plan a house", "المهندس المعماري: خطط بيتًا"),
    short=("The Architect: read a plan, measurements and a house song", "The Architect: قراءة المخطط والقياسات، وأنشودة البيت"), level=("Grade 5", "الصف الخامس"))
LESSONS["i-will-i-wont"] = dict(track="english-grade-5", unit="u2", n=3, interactive=True, img="en5-i-will-i-wont", minutes=10,
    title=("I Will! I Won't! The future", "I Will وI Won't: المستقبل"),
    short=("I Will! I Won't! Solve problems and play a silly game", "I Will! I Won't! حل المشكلات ولعبة طريفة"), level=("Grade 5", "الصف الخامس"))
LESSONS["noises-in-the-basement"] = dict(track="english-grade-5", unit="u2", n=4, interactive=True, img="en5-noises-in-the-basement", minutes=10,
    title=("Noises in the Basement: a story", "أصوات في القبو: قصة"),
    short=("Noises in the Basement: a funny story and a role play", "Noises in the Basement: قصة مضحكة وتمثيل حوار"), level=("Grade 5", "الصف الخامس"))
LESSONS["homes-on-mars"] = dict(track="english-grade-5", unit="u2", n=5, interactive=True, img="en5-homes-on-mars", minutes=10,
    title=("Homes on Mars: design a home", "بيوت على المريخ: صمم بيتًا"),
    short=("Homes on Mars: listen, answer, then design a home for an animal", "Homes on Mars: استمع وأجب، ثم صمم بيتًا لحيوان"), level=("Grade 5", "الصف الخامس"))
LESSONS["pizza-instead"] = dict(track="english-grade-5", unit="u2", n=6, interactive=True, img="en5-pizza-instead", minutes=10,
    title=("Pizza Instead! Phone messages", "بيتزا بدلًا منه: رسائل الهاتف"),
    short=("Pizza Instead! Later, instead, else and your own messages", "Pizza Instead! كلمات later وinstead وelse، ورسائلك أنت"), level=("Grade 5", "الصف الخامس"))
LESSONS["a-plan-or-an-idea"] = dict(track="english-grade-5", unit="u2", n=7, interactive=True, img="en5-a-plan-or-an-idea", minutes=10,
    title=("A Plan or an Idea? Going to and will", "خطة أم فكرة؟ going to وwill"),
    short=("A Plan or an Idea? Glitch's funny calendar", "A Plan or an Idea? تقويم غليتش المضحك"), level=("Grade 5", "الصف الخامس"))
LESSONS["my-dream-bedroom"] = dict(track="english-grade-5", unit="u2", n=8, interactive=True, img="en5-my-dream-bedroom", minutes=10,
    title=("My Dream Bedroom: a letter and an email", "غرفة أحلامي: رسالة"),
    short=("My Dream Bedroom: nouns and verbs, and your own email", "My Dream Bedroom: الاسم والفعل، ورسالتك أنت"), level=("Grade 5", "الصف الخامس"))
LESSONS["buildings-of-the-future"] = dict(track="english-grade-5", unit="u2", n=9, interactive=True, img="en5-buildings-of-the-future", minutes=10,
    title=("Buildings of the Future: Jeddah Tower", "مباني المستقبل: برج جدة"),
    short=("Buildings of the Future: stadiums, Jeddah Tower and farm homes", "Buildings of the Future: الملاعب وبرج جدة وبيوت المزارع"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-big-house-race"] = dict(track="english-grade-5", unit="u2", n=10, interactive=True, img="en5-the-big-house-race", minutes=10,
    title=("The Big House Race: Unit 2 review", "سباق البيوت الكبير: مراجعة الوحدة الثانية"),
    short=("The Big House Race: a board game with all the words of Unit 2", "The Big House Race: لعبة لوح لمراجعة الوحدة الثانية"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-job-fair"] = dict(track="english-grade-5", unit="u3", n=1, interactive=True, img="en5-the-job-fair", minutes=10,
    title=("The Job Fair: seven jobs", "معرض المهن: سبع مهن"),
    short=("The Job Fair: mechanic, pilot, engineer and their tools", "The Job Fair: الميكانيكي والطيار والمهندس وأدواتهم"), level=("Grade 5", "الصف الخامس"))
LESSONS["who-am-i"] = dict(track="english-grade-5", unit="u3", n=2, interactive=True, img="en5-who-am-i", minutes=10,
    title=("Who Am I? A town chant", "من أنا؟ نشيد البلدة"),
    short=("Who Am I? Seven more jobs and a guessing game", "Who Am I? سبع مهن أخرى ولعبة تخمين"), level=("Grade 5", "الصف الخامس"))
LESSONS["maybe-maybe-not"] = dict(track="english-grade-5", unit="u3", n=3, interactive=True, img="en5-maybe-maybe-not", minutes=10,
    title=("Maybe, Maybe Not: going to, may, might", "ربما: going to وmay وmight"),
    short=("Maybe, Maybe Not: how sure are you about the future?", "Maybe, Maybe Not: كم أنت متأكد من المستقبل؟"), level=("Grade 5", "الصف الخامس"))
LESSONS["khalids-big-choice"] = dict(track="english-grade-5", unit="u3", n=4, interactive=True, img="en5-khalids-big-choice", minutes=10,
    title=("Khalid's Big Choice: a story", "قرار خالد الكبير: قصة"),
    short=("Khalid's Big Choice: a story about a choice and good advice", "Khalid's Big Choice: قصة عن الاختيار والنصيحة"), level=("Grade 5", "الصف الخامس"))
LESSONS["ali-is-moving"] = dict(track="english-grade-5", unit="u3", n=5, interactive=True, img="en5-ali-is-moving", minutes=10,
    title=("Ali Is Moving! A phone call", "علي سينتقل! مكالمة هاتف"),
    short=("Ali Is Moving! Listen, then play the moving game", "Ali Is Moving! استمع، ثم مثّل دور المنتقل"), level=("Grade 5", "الصف الخامس"))
LESSONS["where-do-they-work"] = dict(track="english-grade-5", unit="u3", n=6, interactive=True, img="en5-where-do-they-work", minutes=10,
    title=("Where Do They Work? Places", "أين يعملون؟ أماكن العمل"),
    short=("Where Do They Work? Glitch looks for a job", "Where Do They Work? غليتش يبحث عن وظيفة"), level=("Grade 5", "الصف الخامس"))
LESSONS["its-a-robot-isnt-it"] = dict(track="english-grade-5", unit="u3", n=7, interactive=True, img="en5-its-a-robot-isnt-it", minutes=10,
    title=("It's a Robot, Isn't It? Little questions", "السؤال الصغير: isn't it"),
    short=("It's a Robot, Isn't It? Question tags and a drawing game", "It's a Robot, Isn't It? السؤال الذيلي ولعبة الرسم"), level=("Grade 5", "الصف الخامس"))
LESSONS["jobs-in-2040"] = dict(track="english-grade-5", unit="u3", n=8, interactive=True, img="en5-jobs-in-2040", minutes=10,
    title=("Jobs in 2040: a web page", "مهن عام 2040"),
    short=("Jobs in 2040: food engineers and robot therapists", "Jobs in 2040: مهندس الأغذية ومعالج الروبوتات"), level=("Grade 5", "الصف الخامس"))
LESSONS["me-in-15-years"] = dict(track="english-grade-5", unit="u3", n=9, interactive=True, img="en5-me-in-15-years", minutes=10,
    title=("Me in 15 Years: the word machine", "أنا بعد 15 سنة: آلة الكلمات"),
    short=("Me in 15 Years: words with -ist, and your own page", "Me in 15 Years: كلمات تنتهي بـ ist وصفحة عن مستقبلك"), level=("Grade 5", "الصف الخامس"))
LESSONS["work-in-saudi-arabia"] = dict(track="english-grade-5", unit="u3", n=10, interactive=True, img="en5-work-in-saudi-arabia", minutes=10,
    title=("Work in Saudi Arabia: big numbers", "العمل في السعودية: أرقام"),
    short=("Work in Saudi Arabia: numbers, skills and your own talk", "Work in Saudi Arabia: أرقام ومهارات وعرض تقدمه أنت"), level=("Grade 5", "الصف الخامس"))
LESSONS["the-big-job-race"] = dict(track="english-grade-5", unit="u3", n=11, interactive=True, img="en5-the-big-job-race", minutes=10,
    title=("The Big Job Race: Unit 3 review", "سباق المهن الكبير: مراجعة الوحدة الثالثة"),
    short=("The Big Job Race: a board game with all the words of Unit 3", "The Big Job Race: لعبة لوح لمراجعة الوحدة الثالثة"), level=("Grade 5", "الصف الخامس"))

# the English exams page (made by the exams builder)
LESSONS["final-exam"] = dict(track="english-grade-5", unit="exams", n=0, exam=True, interactive=True, img="en5-final-exam", minutes=60,
    title=("English Final Exam", "الاختبار النهائي في اللغة الإنجليزية"),
    short=("English Final Exam: like the school exam, with a certificate", "الاختبار النهائي: مثل اختبار المدرسة، مع شرح كل خطأ وشهادة"), level=("Grade 5", "الصف الخامس"))

TRACKS = [
    dict(slug="kindergarten", unlisted=True, group="school",   # unlisted: pages stay live, no card on /learn/ and not in the sitemap, until the owner picks a place (25 Dec 2026)
         icon="🌷", arabic_only=True, name=("Kindergarten", "الروضة (للبنات)"),
         blurb=("Living cartoon stories the child takes part in, with voice (in Arabic).",
                "قصص كرتونية بالصوت تشارك فيها الطفلة: تغسل اليدين، وترتّب الألعاب، وتعدّ النجوم، وتتعلم الحروف."),
         units=[dict(key="kg", name=None, lessons=["rawdati", "huruf"])],
         notice=("""<b>Please note.</b> These pages were made with artificial intelligence (AI), and so were their voices.""",
                 """<b>تنويه.</b> أُعدّت هذه الصفحات وأصواتها بمساعدة الذكاء الاصطناعي (AI)، والصور ثلاثية الأبعاد من Microsoft Fluent Emoji (رخصة مجانية). والأجمل أن يشارك أحد الوالدين طفلته اللعب."""),
         more=("More stories are coming.", "قصص أخرى قادمة إن شاء الله.")),
    dict(slug="programming", group="school", icon="💻", name=("Programming", "البرمجة"),
         blurb=("A video series for children: the computer's language, step by step, with the turtle.", "سلسلة حلقات للأطفال: لغة الكمبيوتر خطوة بخطوة مع السلحفاة."),
         units=[dict(key="why", name=None, feature=True, lessons=["why-teach-programming"]),   # the wide «start here» banner (owner, 23 Dec 2026); to hide it, comment this line out
                dict(key="turtle", name=("The computer's language with the turtle", "لغة الكمبيوتر مع السلحفاة"), lessons=["turtle-ep1", "turtle-ep2", "turtle-ep3", "turtle-ep4", "turtle-ep5", "turtle-ep6", "turtle-ep7", "turtle-ep8", "turtle-ep9", "turtle-ep10", "turtle-ep11", "turtle-ep12"])],
         lab=True,   # the turtle lab lives inside Programming (owner, 22 Dec 2026): there is no separate «labs» track
         more=("New episodes are added as they are finished. Each episode comes in two voices: for boys and for girls.",
               "تُضاف الحلقات الجديدة عند اكتمالها. ولكل حلقة نسختان: للأولاد وللبنات.")),
    dict(slug="data-structures", group="uni", icon="🧱", name=("Data structures", "Data Structures (هياكل البيانات)"),
         blurb=("How data is stored so a program can reach it fast.", "كيف تُخزَّن البيانات ليصل إليها البرنامج بسرعة."),
         units=[dict(key="hash", name=("Hash tables", "Hash Tables"),
                     lessons=["hash-tables-1", "hash-tables-2", "hash-tables-3"])],
         more=("More units are coming: stacks, queues, linked lists, trees…", "وحدات قادمة: Stack، Queue، Linked List، Tree…")),
    dict(slug="teach-me", group="misc", icon="💡", name=("Teach me", "ثقّفني"),
         blurb=("Big ideas in short stories: artificial intelligence and more.", "أفكار كبيرة بحكايات قصيرة: الذكاء الاصطناعي وغيره."),
         units=[dict(key="tm", name=None, lessons=["turtle-black-box", "claude-usage-limits"])]),
    dict(slug="english-grade-5", group="school", icon="🤖", name=("English, Grade 5", "اللغة الإنجليزية، الصف الخامس الابتدائي"),
         blurb=("Short voiced lessons in clear British English: a funny story, games, speaking and a small test.",
                "دروس قصيرة بصوت بريطاني واضح: قصة مضحكة وألعاب ونطق واختبار صغير، مع زر يعرض المعنى بالعربية."),
         units=[dict(key="exams", plain=True, name=("Test yourself", "اختبر نفسك"), lessons=["final-exam"]),
                dict(key="u0", name=("Welcome to Glitch Town", "أهلًا بكم في Glitch Town"), lessons=["back-to-school", "the-broken-clock", "the-time-machine", "the-clock-guard", "the-lost-yesterday", "kite-day"]),
                dict(key="u1", name=("Unit 1: Personal Interests", "الوحدة الأولى: Personal Interests (الهوايات)"), lessons=["the-youth-center", "poster-day", "the-club-song", "the-new-friend", "the-interview", "the-fun-fair", "do-it-or-feel-it", "my-special-interest", "around-the-world", "the-big-review"]),
                dict(key="u2", name=("Unit 2: House Designs", "الوحدة الثانية: House Designs (تصميم البيوت)"), lessons=["the-new-house", "the-architect", "i-will-i-wont", "noises-in-the-basement", "homes-on-mars", "pizza-instead", "a-plan-or-an-idea", "my-dream-bedroom", "buildings-of-the-future", "the-big-house-race"]),
                dict(key="u3", name=("Unit 3: Job Paths", "الوحدة الثالثة: Job Paths (مسارات المهن)"), lessons=["the-job-fair", "who-am-i", "maybe-maybe-not", "khalids-big-choice", "ali-is-moving", "where-do-they-work", "its-a-robot-isnt-it", "jobs-in-2040", "me-in-15-years", "work-in-saudi-arabia", "the-big-job-race"])],
         notice=("""<b>Please note.</b> I prepared these lessons for my son, who is in Grade 5, and I wanted to share them with others so that they benefit too. They were made with artificial intelligence (AI). The stories, sentences, games and scenes are our own, and the 3D pictures are Microsoft Fluent Emoji (free licence); the words and grammar follow the Grade 5 course (Top Goal 2). They support the school book and do not replace it, and they are not made by the Ministry of Education or McGraw Hill. The voices are British, and the spelling and number words follow the school book. Mistakes are possible: if you find one, please <a href="/suggest/?app=general">send it through the Suggestions page</a>. Thank you.""",
                 """<b>تنويه.</b> أعددتُ هذه الدروس لابني في الصف الخامس، وأحببت أن أشاركها مع الآخرين ليستفيدوا منها. وقد أُعدّت بمساعدة الذكاء الاصطناعي (AI). القصص والجمل والألعاب والمشاهد من إعدادنا، والصور ثلاثية الأبعاد من Microsoft Fluent Emoji (رخصة مجانية)، والكلمات والقواعد على ترتيب مقرر الصف الخامس (Top Goal 2). وهي دروس مساندة لا تغني عن الكتاب، وليست إصدارًا من وزارة التعليم ولا من McGraw Hill. الأصوات بريطانية، والتهجئة وطريقة قراءة الأعداد كما في الكتاب. وقد يقع فيها خطأ؛ فإن وجدتم خطأ أو كانت لديكم ملاحظة، <a href="/suggest/?app=general">فأرسلوها إلينا من صفحة الاقتراحات</a>. وشكرًا لكم."""),
         more=("More lessons are coming.", "دروس أخرى قادمة إن شاء الله.")),
    dict(slug="math-grade-5", group="school", icon="🔢", arabic_only=True, name=("Maths, Grade 5", "الرياضيات، الصف الخامس الابتدائي"),
         blurb=("Interactive maths lessons with voice, drag and drop, games and a test (in Arabic).",
                "دروس تفاعلية بالصوت، مع السحب والألعاب واختبار، على ترتيب مهارات كتاب الرياضيات."),
         units=[dict(key="c1", plain=True, name=("Chapter 1: Place value", "الفصل الأول: القيمة المنزلية"), lessons=["place-value"])],
         notice=("""<b>Please note.</b> These lessons were made with artificial intelligence (AI). The skills follow the maths textbook; the numbers, stories and games are ours. They are not published by the Ministry of Education. The textbook and the teacher remain the reference. If you find a mistake, please <a href="/suggest/?app=general">send it through the Suggestions page</a>. Thank you.""",
                 """<b>تنويه.</b> أُعدّت هذه الدروس بمساعدة الذكاء الاصطناعي (AI). المهارات على ترتيب كتاب الرياضيات، والأعداد والقصص والألعاب من إعدادنا، وهي ليست إصدارًا من وزارة التعليم. ويبقى الكتاب والمعلم هما المرجع. وإن وجدتم خطأ أو كانت لديكم ملاحظة، <a href="/suggest/?app=general">فأرسلوها إلينا من صفحة الاقتراحات</a>، ولكم الشكر."""),
         more=("More lessons are coming.", "دروس أخرى قادمة إن شاء الله.")),
    dict(slug="arabic-grade-5", group="school", icon="📖", arabic_only=True, name=("Arabic, Grade 5", "اللغة العربية، الصف الخامس الابتدائي"),
         blurb=("Interactive lessons with voice, games, dictation and a test, following the Lughati textbook (in Arabic).",
                "دروس تفاعلية بالصوت، مع ألعاب وإملاء واختبار، على ترتيب كتاب «لغتي الجميلة»."),
         units=[dict(key="exams", plain=True, name=("Test yourself", "اختبر نفسك"), lessons=["ikhtibarat"]),
                dict(key="u1", name=("Morals and virtues", "أخلاق وفضائل"), lessons=["hamza-on-alif", "hamza-on-waw", "mubtada-khabar", "fail-raf", "man-usadiq", "anasir-qissa", "nass-ielani", "murajaat-wahda1", "tawasul-shafahi", "anwa-jumua", "nida-tafdil", "afaal-khamsa", "khamas-khutuwat", "akhlaq-muminin", "murajaat-sabiqa", "akhlaq-fadail", "adl-malik", "qasaid-wahda", "warshat-katib", "nusus-qiraa", "qissas-ikhtibar"])],
         notice=("""<b>Please note.</b> These lessons were made with artificial intelligence (AI), based on the textbook “Lughati Al-Jamilah”. The idea began when my son asked me for lessons to help him study, so I made these for him and shared them here in the hope that they help other children too. Arabic is not my field, so mistakes are possible: please keep the textbook and the teacher as the reference. If you find a mistake or have a comment, please <a href="/suggest/?app=general">send it through the Suggestions page</a>. Thank you.""",
                 """<b>تنويه.</b> أُعدّت هذه الدروس بمساعدة الذكاء الاصطناعي (AI)، بالاستناد إلى كتاب «لغتي الجميلة». بدأت الفكرة حين طلب مني ابني دروسًا تساعده على المذاكرة، فأعددتها له، ونشرتها هنا لعلها تفيد أبناءكم أيضًا. واللغة العربية ليست مجال تخصصي، فقد يقع فيها خطأ؛ لذلك نرجو الانتباه، ويبقى الكتاب والمعلم هما المرجع. وإن وجدتم خطأ أو كانت لديكم ملاحظة، <a href="/suggest/?app=general">فأرسلوها إلينا من صفحة الاقتراحات</a>، ولكم الشكر."""),
         more=("More lessons are coming.", "دروس أخرى قادمة إن شاء الله.")),
]
TRACK = {t["slug"]: t for t in TRACKS}
# the Learn page shows the tracks in three sections (every track needs one of these groups)
GROUPS = [("school", "🎒", ("Before university", "ما قبل الجامعة"), ("For school pupils", "دروس لطلاب المدارس")),
          ("uni", "🎓", ("University", "المرحلة الجامعية"), ("For university students, such as data structures", "دروس لطلاب الجامعة، مثل هياكل البيانات")),
          ("misc", "✨", ("Miscellaneous", "منوعات"), ("General knowledge, explainers and experiments for everyone", "تثقيف وشروحات وتجارب للجميع"))]
assert all(t["group"] in [g[0] for g in GROUPS] for t in TRACKS)

LEARN_CSS = """<style>
.ln-hero{background:linear-gradient(135deg,var(--night),#23395b);color:var(--on-night);border-radius:var(--radius);padding:clamp(22px,4vw,40px)}
.ln-hero h1{color:#fff;margin:0 0 8px}.ln-hero p{color:var(--on-night-muted);margin:0;font-size:clamp(16px,1.6vw,19px);max-width:42em}
.ln-group{padding:0;margin-top:40px}.ln-group h2{margin:0;font-size:clamp(23px,3vw,29px)}.ln-group>p{margin:2px 0 0;color:var(--muted);font-size:16px}
.ln-tracks{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:16px;margin-top:14px}
.ln-track{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-sm);padding:18px;box-shadow:var(--shadow-sm);transition:transform .2s,box-shadow .2s}
.ln-track:hover{transform:translateY(-3px);box-shadow:var(--shadow-md);color:var(--ink)}
.ln-track .ic{font-size:32px;line-height:1}.ln-track b{font-size:20px}.ln-track small{color:var(--muted);font-size:15px;line-height:1.6}
.ln-track .cnt{margin-top:auto;padding-top:8px;font-weight:800;font-size:14px;color:var(--accent)}
.ln-track .cnt.soon{color:var(--muted)}
.ln-feature{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:18px;align-items:center;margin-top:22px;text-decoration:none;color:#fff;background:#0F1B2D;border-radius:var(--radius-sm);padding:14px;box-shadow:var(--shadow-sm);border:2px solid transparent}
.ln-feature:hover{color:#fff;border-color:var(--accent)}
.ln-feature img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:10px}
.ln-feature .tx{display:flex;flex-direction:column;gap:8px;min-width:0;align-items:flex-start}
.ln-feature small{font-size:14px;font-weight:800;color:#7fe0c8}
.ln-feature b{font-size:clamp(24px,4.2vw,36px);font-weight:900;line-height:1.3}
.ln-feature .ds{font-size:16px;color:#d6dbe6}
.ln-feature .go{font-weight:800;background:var(--accent);color:#fff;border-radius:999px;padding:10px 20px;min-height:44px;display:inline-flex;align-items:center;gap:6px}
.ln-feature .done{font-size:13px;font-weight:800;color:#0F1B2D;background:#7fe0c8;border-radius:999px;padding:2px 10px}.ln-feature .done[hidden]{display:none}
@media (max-width:640px){.ln-feature{grid-template-columns:1fr}}
.ln-unit{margin-top:26px}.ln-unit h2{font-size:22px;margin:0 0 10px}
.ln-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.ln-item{display:flex;gap:14px;align-items:center;text-decoration:none;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-sm);padding:10px;box-shadow:var(--shadow-sm)}
.ln-item:hover{color:var(--ink);border-color:var(--accent)}
.ln-item img{width:148px;aspect-ratio:16/9;object-fit:cover;border-radius:10px;flex:none}
.ln-item .tx{display:flex;flex-direction:column;gap:2px;min-width:0}.ln-item .tx b{font-size:17px}
.ln-item .tx small{color:var(--muted);font-size:14px}
.ln-item .done{margin-inline-start:auto;font-size:13px;font-weight:800;color:var(--mint);background:var(--mint-soft);border-radius:999px;padding:2px 10px;white-space:nowrap}
.ln-item .done[hidden]{display:none}
@media (max-width:560px){.ln-item img{width:104px}.ln-item .tx b{font-size:16px}}
.ln-progress{font-weight:800;color:var(--mint);margin:6px 0 0}
.ln-gift{display:flex;align-items:center;gap:14px;background:linear-gradient(135deg,var(--night),#23395b);color:#fff;border-radius:var(--radius-sm);padding:16px 20px;margin:16px 0 0;font-size:clamp(18px,2.4vw,23px);line-height:1.7}.ln-gift>span:first-child{font-size:1.7em;line-height:1}.ln-gift b{color:#ffc83d}
.ln-note{background:var(--surface);border:1px solid var(--line);border-inline-start:5px solid var(--accent);border-radius:var(--radius-sm);padding:14px 18px;margin:14px 0 6px;line-height:1.8}.ln-note a{font-weight:800;text-decoration:underline}
.ln-soon{background:var(--surface);border:1px dashed var(--line);border-radius:var(--radius-sm);padding:16px 18px;color:var(--muted)}
.ln-lesson{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:24px;align-items:start}
@media (max-width:900px){.ln-lesson{grid-template-columns:1fr}}
.ln-aud{display:flex;gap:10px;margin-bottom:12px}
.ln-aud button{flex:1;min-height:52px;padding:10px 14px;border-radius:999px;border:2px solid var(--line);background:var(--surface);color:inherit;font:inherit;font-weight:800;font-size:18px;cursor:pointer}
.ln-aud button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.ln-video{position:relative;display:block;aspect-ratio:16/9;border-radius:var(--radius-sm);overflow:hidden;background:#000;box-shadow:var(--shadow-md)}
.ln-video img{width:100%;height:100%;object-fit:cover;display:block}
.ln-video .play{position:absolute;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;font-size:34px;box-shadow:0 10px 30px rgba(0,0,0,.35);padding-inline-start:6px}
html[dir="rtl"] .ln-video .play{padding-inline-start:0;padding-inline-end:6px;transform:none}
.ln-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.ln-video .spin{position:absolute;inset:0;margin:auto;width:46px;height:46px;border:4px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:lnspin .8s linear infinite}
@keyframes lnspin{to{transform:rotate(360deg)}}
.ln-vnote{font-size:14px;color:var(--muted);margin:8px 0 0}
.ln-chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.ln-chips span{background:var(--soft);border-radius:999px;padding:3px 12px;font-size:14px;font-weight:700}
.ln-box{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-sm);padding:16px 18px;margin-top:18px;box-shadow:var(--shadow-sm)}
.ln-box h2{font-size:20px;margin:0 0 8px}.ln-box ul,.ln-box ol{margin:0;padding-inline-start:22px}.ln-box li{margin:5px 0;line-height:1.7}
.ln-side{position:sticky;top:90px;display:flex;flex-direction:column;gap:14px}
@media (max-width:900px){.ln-side{position:static}}
.ln-side .ln-box{margin:0}
.ln-side ol{padding-inline-start:20px}.ln-side li.cur{font-weight:800;color:var(--accent)}
.ln-side li a{text-decoration:none}
.ln-ch{list-style:none;padding:0!important;max-height:340px;overflow:auto}
.ln-ch li{margin:0!important}.ln-ch a{display:flex;gap:10px;padding:5px 4px;border-radius:8px;text-decoration:none;color:var(--ink);font-size:15px}
.ln-ch a:hover{background:var(--soft)}.ln-ch a b{font-family:var(--f-mono);font-size:13px;color:var(--accent);min-width:42px;direction:ltr;text-align:start}
.ln-q{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}.ln-q:first-of-type{border-top:0;margin-top:4px;padding-top:4px}
.ln-q p{margin:0 0 8px;font-weight:700}
.ln-opts{display:flex;flex-wrap:wrap;gap:8px}
.ln-opts button{font:inherit;font-size:15px;font-weight:700;min-height:44px;padding:6px 14px;border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}
.ln-opts button:hover{border-color:var(--ink)}
.ln-opts button.right{border-color:var(--mint);background:var(--mint-soft);color:#0b6b4c}
.ln-opts button.wrong{border-color:#d6336c;background:#fde8ef;color:#a51d4f}
.ln-fb{min-height:24px;margin:6px 0 0;font-weight:700;font-size:15px}
.ln-qnote{color:var(--muted);font-size:14px;margin:10px 0 0}
.ln-acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.ln-acts .btn{min-height:48px}
.btn.ln-done{background:var(--surface);color:var(--ink);border:1.5px solid var(--line)}
.btn.ln-done.on{background:var(--mint);color:#fff;border-color:var(--mint)}
.ln-nav{display:flex;justify-content:space-between;gap:10px;margin-top:22px;flex-wrap:wrap}
.ln-nav a{font-weight:700;text-decoration:none}
.ln-src{font-size:14px;color:var(--muted);margin-top:16px}
.ln-lab{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:center}
@media (max-width:820px){.ln-lab{grid-template-columns:1fr}}
.ln-lab img{width:100%;border-radius:var(--radius-sm);box-shadow:var(--shadow-md)}
</style>"""

# progress on this device only: localStorage "qapps-learn-done" = ["data-structures/hash-tables-1", …]
LEARN_JS = """<script>(function(){
var K='qapps-learn-done';function get(){try{return JSON.parse(localStorage.getItem(K)||'[]')}catch(e){return[]}}
function put(a){try{localStorage.setItem(K,JSON.stringify(a))}catch(e){}}
var done=get();
document.querySelectorAll('[data-done-key]').forEach(function(el){el.hidden=done.indexOf(el.getAttribute('data-done-key'))<0});
document.querySelectorAll('[data-progress]').forEach(function(el){
  var keys=el.getAttribute('data-progress').split(' '),n=keys.filter(function(k){return done.indexOf(k)>=0}).length;
  if(n){el.hidden=false;el.querySelector('.n').textContent=n;el.querySelectorAll('.of').forEach(function(o){o.textContent=keys.length})}});
var b=document.querySelector('[data-mark]');
if(b){var key=b.getAttribute('data-mark');
  var show=function(){var on=get().indexOf(key)>=0;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')};
  show();b.addEventListener('click',function(){var a=get(),i=a.indexOf(key);if(i<0)a.push(key);else a.splice(i,1);put(a);show()});}
document.querySelectorAll('.ln-q').forEach(function(q){var ans=+q.getAttribute('data-ans'),fb=q.querySelector('.ln-fb');
  q.querySelectorAll('.ln-opts button').forEach(function(o,i){o.addEventListener('click',function(){
    q.querySelectorAll('.ln-opts button').forEach(function(x){x.classList.remove('right','wrong')});
    var ok=i===ans;o.classList.add(ok?'right':'wrong');
    var ar=document.documentElement.getAttribute('data-lang')==='ar';
    fb.textContent=ok?(ar?'✓ صحيح!':'✓ Correct!'):(ar?'ليس هذا. جرّب مرة أخرى.':'Not this one. Try again.');
    fb.style.color=ok?'var(--mint)':'#a51d4f'})})});
var AK='qa-learn-aud',setAud=function(a,save){
  document.querySelectorAll('[data-aud]').forEach(function(x){var on=x.getAttribute('data-aud')===a;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
  document.querySelectorAll('[data-aud-v]').forEach(function(d){var on=d.getAttribute('data-aud-v')===a;d.hidden=!on;
    if(!on){var f=d.querySelector('iframe');if(f){f.remove();var sp=d.querySelector('.spin');if(sp)sp.remove();
      d.querySelector('.ln-video').insertAdjacentHTML('beforeend','<span class="play" aria-hidden="true">▶</span>')}}});
  if(save)try{localStorage.setItem(AK,a)}catch(e){}};
document.querySelectorAll('[data-aud]').forEach(function(x){x.addEventListener('click',function(){setAud(x.getAttribute('data-aud'),true)})});
if(document.querySelector('[data-aud]')){var a0=null;try{a0=localStorage.getItem(AK)}catch(e){}if(a0==='girls')setAud('girls',false)}
document.querySelectorAll('.ln-video[data-embed]').forEach(function(v){v.addEventListener('click',function(e){
  e.preventDefault();if(v.querySelector('iframe'))return;
  v.insertAdjacentHTML('beforeend','<span class="spin"></span>');v.querySelector('.play').remove();
  var f=document.createElement('iframe');f.title=v.getAttribute('aria-label')||'video';
  f.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';f.allowFullscreen=true;
  f.src='https://www.youtube-nocookie.com/embed/'+v.getAttribute('data-embed')+'?autoplay=1&rel=0';
  f.addEventListener('load',function(){var s=v.querySelector('.spin');if(s)s.remove()});v.appendChild(f)})});
})();</script>"""


# ----------------------------------------------------------------------------------------------
# pieces
# ----------------------------------------------------------------------------------------------
def lesson_url(slug):
    return f"/learn/{LESSONS[slug]['track']}/{slug}/"


def lesson_key(slug):
    return f"{LESSONS[slug]['track']}/{slug}"


def track_lessons(t):
    return [s for u in t["units"] for s in u["lessons"]]


def video_block(vid, title, esc):
    label = esc(title)
    yt = f"https://www.youtube.com/watch?v={vid}"
    emb = f' data-embed="{vid}"' if EMBED else ""
    return (f'<a class="ln-video" href="{yt}" target="_blank" rel="noopener"{emb} aria-label="{label}">'
            f'<img src="/assets/img/learn/{vid}.jpg" alt="" width="960" height="540"><span class="play" aria-hidden="true">▶</span></a>')


def thumb_of(L):
    v = L.get("video") or {}
    return L.get("img") or v.get("ar") or v.get("en") or v.get("boys")


def videos_html(L, esc):
    v = L["video"]
    if "boys" in v:                                   # the same lesson voiced for boys and for girls: two buttons, one video shown
        return (f'<div class="ln-aud" role="group" aria-label="{_t("Choose the voice", "اختر الصوت")}">'
                f'<button type="button" class="on" data-aud="boys" aria-pressed="true">{_t("For boys", "للأولاد")}</button>'
                f'<button type="button" data-aud="girls" aria-pressed="false">{_t("For girls", "للبنات")}</button></div>'
                f'<div data-aud-v="boys">{video_block(v["boys"], L["title"][1], esc)}</div>'
                f'<div data-aud-v="girls" hidden>{video_block(v["girls"], L["title"][1], esc)}</div>')
    if "en" in v and "ar" in v:
        return (f'<div data-ar>{video_block(v["ar"], L["title"][1], esc)}</div>'
                f'<div data-en>{video_block(v["en"], L["title"][0], esc)}</div>')
    return video_block(v.get("ar") or v.get("en"), L["title"][1], esc)


def chapters_html(L, esc):
    def one(lang, vid):
        items = []
        for line in L["chapters"][lang]:
            ts, label = line.split(" ", 1)
            items.append(f'<li><a href="https://www.youtube.com/watch?v={vid}&amp;t={secs(ts)}s" target="_blank" rel="noopener"><b>{ts}</b><span>{esc(label)}</span></a></li>')
        return f'<ol class="ln-ch">{"".join(items)}</ol>'
    v, ch = L["video"], L["chapters"]
    if "en" in ch:
        return f'<div data-ar>{one("ar", v["ar"])}</div><div data-en>{one("en", v["en"])}</div>'
    return one("ar", v["ar"])


def quiz_html(L, esc):
    if not L.get("quiz"):
        return ""
    qs = []
    for (qen, qar), opts, ans in L["quiz"]:
        bt = "".join(f'<button type="button">{_t(esc(oe), esc(oa))}</button>' for oe, oa in opts)
        qs.append(f'<div class="ln-q" data-ans="{ans}"><p>{_t(esc(qen), esc(qar))}</p><div class="ln-opts">{bt}</div><p class="ln-fb" aria-live="polite"></p></div>')
    note = f'<p class="ln-qnote">{_t(esc(L["quiz_note"][0]), esc(L["quiz_note"][1]))}</p>' if L.get("quiz_note") else ""
    return f'<div class="ln-box"><h2>{_t("Check your understanding", "تأكّد من فهمك")}</h2>{"".join(qs)}{note}</div>'


def jsonld(obj):
    return f'<script type="application/ld+json">{json.dumps(obj, ensure_ascii=False)}</script>'


# ----------------------------------------------------------------------------------------------
# pages
# ----------------------------------------------------------------------------------------------
def build(render, crumbs, esc):
    urls = [page_hub(render, crumbs, esc)]
    for t in TRACKS:
        urls.append(page_track(t, render, crumbs, esc))
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.makedirs(os.path.join(root, "learn", "labs"), exist_ok=True)
    with open(os.path.join(root, "learn", "labs", "index.html"), "w", encoding="utf-8") as f:   # old address: forward it
        f.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex">'
                '<meta http-equiv="refresh" content="0; url=/learn/programming/#lab"><link rel="canonical" href="' + SITE_URL + '/learn/programming/">'
                '<title>Q Apps</title></head><body><a href="/learn/programming/#lab">مختبر السلحفاة</a></body></html>')
    listed = {x for t in TRACKS for x in track_lessons(t)}
    for slug, L in LESSONS.items():
        if slug not in listed: continue              # a lesson no track lists is hidden: no page (e.g. «why-teach-programming» while its video is private)
        urls.append(page_interactive(slug) if L.get("interactive") else page_lesson(slug, render, crumbs, esc))
    hidden = tuple(f"{SITE_URL}/learn/{t['slug']}/" for t in TRACKS if t.get("unlisted"))
    return [u for u in urls if not (hidden and str(u if isinstance(u, str) else u[0]).startswith(hidden))]


def track_count(t):
    n = sum(not LESSONS[s].get("exam") for s in track_lessons(t))
    if not n:
        return _t("Coming soon", "قريبًا")
    return _t(f"{n} lesson{'s' if n > 1 else ''}", {1: "درس واحد", 2: "درسان"}.get(n, f"{n} دروس" if n < 11 else f"{n} درسًا"))


def page_hub(render, crumbs, esc):
    cards = {g[0]: [] for g in GROUPS}
    for t in TRACKS:
        if t.get("unlisted"):
            continue
        soon = not track_lessons(t)
        cards[t["group"]].append(f'''<a class="ln-track" href="/learn/{t["slug"]}/"><span class="ic" aria-hidden="true">{t["icon"]}</span>
  {f'<b lang="ar" dir="rtl" translate="no">{t["name"][1]}</b><small lang="ar" dir="rtl" translate="no">{t["blurb"][1]}</small>' if t.get("arabic_only") else f'<b>{_t(*t["name"])}</b><small>{_t(*t["blurb"])}</small>'}<span class="cnt{' soon' if soon else ''}">{track_count(t)}</span></a>''')
    sections = "".join(f'''<section class="ln-group" id="{key}" aria-labelledby="h-{key}"><h2 id="h-{key}"><span aria-hidden="true">{icon}</span> {_t(*name)}</h2><p>{_t(*sub)}</p>
  <div class="ln-tracks">{"".join(cards[key])}</div></section>''' for key, icon, name, sub in GROUPS)
    body = f'''{crumbs([("Home", "الرئيسية", "/"), ("Learn", "تعلّم", None)])}
<section class="section"><div class="container">
  <div class="ln-hero"><h1>{_t("Learn for free, step by step", "تعلّم مجانًا، خطوة بخطوة")}</h1>
  <p>{_t("Short video lessons and hands-on labs that work on your phone. No sign-up, no ads.",
         "دروس قصيرة بالفيديو، وتجارب تفاعلية تعمل في الجوال. بلا تسجيل، وبلا إعلانات.")}</p></div>
  {sections}
</div></section>{LEARN_JS}'''
    return render("/learn/", "Learn — Q Apps", "تعلّم — كيو آبز",
                  "Free lessons from Q Apps: programming, data structures, Grade 5 Arabic and English, short explainers and interactive labs. In Arabic and English, no sign-up.",
                  "دروس مجانية من كيو آبز: البرمجة، وهياكل البيانات، ولغتي والإنجليزية للصف الخامس، وشروحات تثقيفية، ومختبرات تفاعلية. بالعربي والإنجليزي، بلا تسجيل.",
                  body, active="learn", head_extra=LEARN_CSS)


def lesson_row(slug, esc):
    L = LESSONS[slug]
    vid = thumb_of(L)
    num = f'{L["n"]}. ' if L.get("unit") and L["n"] else ""
    return f'''<li><a class="ln-item" href="{lesson_url(slug)}"><img src="/assets/img/learn/{vid}.jpg" alt="" width="960" height="540" loading="lazy">
  <span class="tx"><b>{num}{_t(esc(L["short"][0]), esc(L["short"][1]))}</b><small>⏱ {L["minutes"]} {_t("min", "دقيقة")} · {_t(*L["level"])}</small></span>
  <span class="done" data-done-key="{lesson_key(slug)}" hidden>✓ {_t("Done", "أنهيته")}</span></a></li>'''


def feature_box(slug, esc):
    """A wide «start here» banner on a track page: big picture, bold wide title (owner, 23 Dec 2026)."""
    L = LESSONS[slug]
    return f'''<a class="ln-feature" href="{lesson_url(slug)}"><img src="/assets/img/learn/{thumb_of(L)}.jpg" alt="" width="960" height="540">
  <span class="tx"><small>{_t("Start here", "ابدأ من هنا")} · {_t(*L["level"])}</small><b>{_t(esc(L["title"][0]), esc(L["title"][1]))}</b>
  <span class="ds">{_t(esc(L["desc"][0]), esc(L["desc"][1]))}</span>
  <span class="go">▶ {_t("Watch", "شاهد المقطع")} · {L["minutes"]} {_t("min", "دقائق")}</span>
  <span class="done" data-done-key="{lesson_key(slug)}" hidden>✓ {_t("Done", "أنهيته")}</span></span></a>'''


def lab_box():
    return f'''<div class="ln-box ln-lab">
  <a href="/turtle/"><img src="/assets/img/learn/aBvdmqzGauU.jpg" alt="" width="960" height="540" loading="lazy"></a>
  <div><h3>{_t("Turtle lab 🐢", "مختبر السلحفاة 🐢")}</h3>
  <p>{_t("Give the turtle commands (draw a shape, forward, back, turn, repeat, if, colour) and watch your program draw. Step through it one command at a time, then see the same program in Python and Logo.",
         "أعطِ السلحفاة أوامر (ارسم شكلًا، تقدّم، ارجع، استدر، كرّر، إذا، لون) وشاهد برنامجك يرسم. نفّذه خطوة بخطوة، ثم شاهد البرنامج نفسه بلغة Python و Logo.")}</p>
  <div class="ln-acts"><a class="btn btn-accent" href="/turtle/">{_t("Open the lab", "افتح المختبر")}</a></div></div>
</div>'''


def page_track(t, render, crumbs, esc):
    name_en, name_ar = t["name"]
    if not track_lessons(t):
        inner = f'''<div class="ln-soon">{_t("The first lessons of this track are being prepared.", "الدروس الأولى في هذا المسار قيد الإعداد.")}
  {_t('Meanwhile, start with the <a href="/turtle/">turtle lab</a>: it teaches commands, loops and conditions by drawing.',
      'وإلى أن تجهز، ابدأ بـ<a href="/turtle/">مختبر السلحفاة</a>: يعلّمك الأوامر والحلقات والشروط بالرسم.')}</div>'''
    else:
        keys = " ".join(lesson_key(s) for s in track_lessons(t) if not LESSONS[s].get("exam"))
        units = []
        for u in t["units"]:
            if u.get("feature"):
                units.append("".join(feature_box(x, esc) for x in u["lessons"])); continue
            head = f'<h2>{"" if u.get("plain") else _t("Unit", "الوحدة") + ": "}{_t(*u["name"])}</h2>' if u["name"] else ""
            units.append(f'<div class="ln-unit">{head}<ol class="ln-list">{"".join(lesson_row(s, esc) for s in u["lessons"])}</ol></div>')
        more = f'<p class="ln-soon" style="margin-top:18px">{_t(*t["more"])}</p>' if t.get("more") else ""
        inner = (f'<p class="ln-progress" data-progress="{keys}" hidden>✓ <span class="n"></span> '
                 f'{_t("of", "من")} <span class="of"></span> {_t("lessons done on this device", "دروس أنهيتها في هذا الجهاز")}</p>'
                 + "".join(units) + more)
    if t.get("lab"):
        inner += f'<div class="ln-unit" id="lab" style="margin-top:28px"><h2>{_t("The lab: try it yourself", "المختبر: جرّب بنفسك")}</h2>{lab_box()}</div>'
    body = f'''{crumbs([("Home", "الرئيسية", "/"), ("Learn", "تعلّم", "/learn/"), (name_en, name_ar, None)])}
<section class="section"><div class="container" style="max-width:900px">
  <h1 style="margin-bottom:.4em"><span aria-hidden="true">{t["icon"]}</span> {_t(name_en, name_ar)}</h1>
  <p class="lead">{_t(*t["blurb"])}</p>
  {f'<p class="ln-gift"><span aria-hidden="true">🎁</span> <span>{_t(*t["gift"])}</span></p>' if t.get("gift") else ""}
  {f'<aside class="ln-note">{_t(*t["notice"])}</aside>' if t.get("notice") else ""}
  {inner}
</div></section>{LEARN_JS}'''
    url = render(f"/learn/{t['slug']}/", f"{name_en} — Learn — Q Apps", f"{name_ar} — تعلّم — كيو آبز",
                  f"{name_en}: free lessons from Q Apps. {t['blurb'][0]}", f"{name_ar}: دروس مجانية من كيو آبز. {t['blurb'][1]}",
                  body, active="learn", head_extra=LEARN_CSS)
    if t.get("arabic_only"):
        arabic_only(t, esc)
    return url


def arabic_only(t, esc):
    """Owner, 23 Dec 2026: the Arabic track is in Arabic only, never translated (page, menu, title, search text)."""
    f = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "learn", t["slug"], "index.html")
    with open(f, encoding="utf-8") as h:
        s = h.read()
    title = f"{t['name'][1]} — تعلّم — كيو آبز"
    desc = f"{t['name'][1]}: دروس مجانية من كيو آبز. {t['blurb'][1]}"
    s, n = re.subn(r"<html [^>]*>", f'<html lang="ar" dir="rtl" data-lang="ar" data-fixed-lang translate="no" data-title-ar="{esc(title)}">', s, count=1)
    assert n == 1
    s, n = re.subn(r"<script>\(function\(\)\{try\{var S=.*?</script>", "", s, count=1, flags=re.S)   # no language switch or redirect here
    assert n == 1
    s, n = re.subn(r'<details class="lang-menu">.*?</details>', "", s, flags=re.S)
    assert n >= 1
    s = re.sub(r"<title>.*?</title>", f"<title>{esc(title)}</title>", s, count=1)
    s = re.sub(r'(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*', lambda m: m[1] + esc(title), s)
    s = re.sub(r'(<meta (?:property|name)="(?:description|og:description|twitter:description)" content=")[^"]*', lambda m: m[1] + esc(desc), s)
    out, k = [], 0   # drop every English part, with whatever tags are inside it
    for m in re.finditer(r"<(\w+)[^>]*\sdata-en(?=[\s>])[^>]*>", s):
        if m.start() < k:
            continue
        depth, e = 1, m.end()
        for x in re.finditer(rf"<(/?){m[1]}\b[^>]*>", s[m.end():]):
            depth += -1 if x[1] else 1
            if not depth:
                e = m.end() + x.end()
                break
        assert not depth, "unclosed English part"
        out.append(s[k:m.start()])
        k = e
    s = "".join(out) + s[k:]
    with open(f, "w", encoding="utf-8") as h:
        h.write(s)


def page_interactive(slug):
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    track = LESSONS[slug]["track"]
    with open(os.path.join(root, "tools", "templates", "learn", track, slug + ".html"), encoding="utf-8") as f:
        html = f.read()
    # The site's own visit counter (assets/js/count.js; /admin/visits/): these pages do not load site.js.
    tag = '<script src="/assets/js/count.js" defer></script>'
    if tag not in html:
        i = html.rfind("</body>")
        html = html[:i] + tag + html[i:] if i >= 0 else html + tag
    out = os.path.join(root, "learn", track, slug)
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as f:
        f.write(html)
    return SITE_URL + lesson_url(slug)


def page_lesson(slug, render, crumbs, esc):
    L = LESSONS[slug]
    t = TRACK[L["track"]]
    seq = track_lessons(t)
    i = seq.index(slug)
    unit = next((u for u in t["units"] if slug in u["lessons"]), None)
    ten, tar = L["title"]
    trail = [("Home", "الرئيسية", "/"), ("Learn", "تعلّم", "/learn/"), (t["name"][0], t["name"][1], f"/learn/{t['slug']}/")]
    if unit and unit["name"]:
        trail.append((unit["name"][0], unit["name"][1], None))
    learn = "".join(f"<li>{_t(esc(e), esc(a))}</li>" for e, a in L["learn"])
    summary = ""
    if L.get("summary"):
        items = "".join(f"<li>{_t(esc(e), esc(a))}</li>" for e, a in L["summary"])
        summary = f'<div class="ln-box"><h2>{_t("Summary", "الملخص")}</h2><ul>{items}</ul></div>'
    note = f'<p class="ln-vnote">{_t(*L["note"])}</p>' if L.get("note") else ""
    free = "" if "boys" in L["video"] else f'<span>{_t("Free", "مجاني")}</span>'   # the turtle series never says «مجانًا» (owner, 21 Dec 2026)
    challenge = (f'<div class="ln-box"><h2>🏆 {_t("The challenge", "التحدّي")}</h2><p>{_t(esc(L["challenge"][0]), esc(L["challenge"][1]))}</p></div>'
                 if L.get("challenge") else "")
    chapters = f'<div class="ln-box"><h2>{_t("Chapters", "الفصول")}</h2>{chapters_html(L, esc)}</div>' if L.get("chapters") else ""
    vnote = (f'<p class="ln-vnote">▶ {_t("Opens on YouTube.", "يُفتح على YouTube.")}</p>' if not EMBED else "")
    try_it = ""
    if L.get("try_it"):
        try_it = f'<a class="btn btn-accent" href="/turtle/">🐢 {_t("Try the turtle yourself", "جرّب السلحفاة بنفسك")}</a>'
    src = ""
    if L.get("source"):
        se, sa, su = L["source"]
        src = f'<p class="ln-src">{_t(esc(se), esc(sa))} <a href="{su}" target="_blank" rel="noopener">{_t("Link", "الرابط")}</a></p>'
    unit_box = ""
    if unit and len(unit["lessons"]) > 1:
        lis = []
        for s in unit["lessons"]:
            cur = ' class="cur"' if s == slug else ""
            S = LESSONS[s]
            inner = _t(esc(S["short"][0]), esc(S["short"][1]))
            link = inner if s == slug else f'<a href="{lesson_url(s)}">{inner}</a>'
            lis.append(f'<li{cur}>{link} <span class="done" data-done-key="{lesson_key(s)}" hidden style="color:var(--mint);font-weight:800">✓</span></li>')
        title = _t("Unit", "الوحدة") + ": " + _t(*unit["name"]) if unit["name"] else _t(*t["name"])
        unit_box = f'<div class="ln-box"><h2>{title}</h2><ol>{"".join(lis)}</ol></div>'
    prev_l = f'<a href="{lesson_url(seq[i - 1])}">{_t("← Previous", "→ السابق")}: {_t(esc(LESSONS[seq[i - 1]]["short"][0]), esc(LESSONS[seq[i - 1]]["short"][1]))}</a>' if i > 0 else "<span></span>"
    next_l = f'<a href="{lesson_url(seq[i + 1])}">{_t("Next", "التالي")}: {_t(esc(LESSONS[seq[i + 1]]["short"][0]), esc(LESSONS[seq[i + 1]]["short"][1]))} {_t("→", "←")}</a>' if i + 1 < len(seq) else "<span></span>"
    ld = jsonld({"@context": "https://schema.org", "@type": "LearningResource", "name": tar, "alternateName": ten,
                 "description": L["desc"][1], "url": SITE_URL + lesson_url(slug), "inLanguage": ["ar"] if "boys" in L["video"] else list(L["video"].keys()),
                 "educationalLevel": L["level"][0], "learningResourceType": "video lesson", "isAccessibleForFree": True,
                 "timeRequired": f"PT{L['minutes']}M",
                 "provider": {"@type": "Organization", "name": "Q Apps", "url": SITE_URL},
                 "isPartOf": {"@type": "Course", "name": t["name"][0], "url": f"{SITE_URL}/learn/{t['slug']}/"}})
    body = f'''{crumbs(trail)}
<section class="section"><div class="container">
  <div class="ln-lesson"><div>
    {videos_html(L, esc)}
    {note}{vnote}
    <h1 style="margin-top:18px;font-size:clamp(24px,3vw,34px)">{_t(esc(ten), esc(tar))}</h1>
    <div class="ln-chips"><span>⏱ {L["minutes"]} {_t("min", "دقيقة")}</span><span>{_t("Level", "المستوى")}: {_t(*L["level"])}</span>{free}</div>
    <p class="lead">{_t(esc(L["desc"][0]), esc(L["desc"][1]))}</p>
    <div class="ln-box"><h2>{_t("You will learn", "ستتعلم")}</h2><ul>{learn}</ul></div>
    {summary}
    {challenge}
    {quiz_html(L, esc)}
    <div class="ln-acts"><button type="button" class="btn ln-done" data-mark="{lesson_key(slug)}" aria-pressed="false">✓ {_t("I finished this lesson", "أنهيت هذا الدرس")}</button>{try_it}</div>
    {src}
    <nav class="ln-nav" aria-label="lessons">{prev_l}{next_l}</nav>
  </div>
  <aside class="ln-side">{unit_box}{chapters}</aside>
  </div>
</div></section>{ld}{LEARN_JS}'''
    return render(lesson_url(slug), f"{ten} — Q Apps", f"{tar} — كيو آبز", L["desc"][0], L["desc"][1],
                  body, active="learn", head_extra=LEARN_CSS,
                  og_image=f"/assets/img/learn/{thumb_of(L)}.jpg")
