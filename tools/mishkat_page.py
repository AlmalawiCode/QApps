"""mishkat_page.py — /apps/mishkat/ (owner, 2026-12-09: «أضف مشكاة في الموقع،
تحت التجربة، للمنضمين إلى التجربة فقط»).

The page is the vision page the owner reviewed (tools/mishkat/vision_ar.html,
copied from the masbahati repo store/site/), placed inside the site's layout:
its styles are scoped under .mk so they never touch the rest of the site, the
picture paths point at /assets/, and two blocks are added: the test notice
with the Google Play buttons (closed test: only testers on the list can join)
and the «report a problem / suggest» buttons. Arabic only, like the app."""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "mishkat", "vision_ar.html")

PLAY_TESTING = "https://play.google.com/apps/testing/com.qapps.mishkat"
PLAY_STORE = "https://play.google.com/store/apps/details?id=com.qapps.mishkat"


def _scope_css(css):
    """Prefix every rule with .mk (body/:root become .mk itself)."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"@font-face\{[^}]*\}", "", css)
    out = []

    def scope_rules(block):
        res = []
        for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", block):
            parts = []
            for s in sel.split(","):
                s = s.strip()
                if s in ("body", ":root", "html"):
                    parts.append(".mk")
                elif s == "*":
                    parts.append(".mk,.mk *")
                else:
                    parts.append(".mk " + s)
            res.append(",".join(parts) + "{" + body + "}")
        return "".join(res)

    pos = 0
    for m in re.finditer(r"@media[^{]+\{((?:[^{}]*\{[^{}]*\})*)\s*\}", css):
        out.append(scope_rules(css[pos:m.start()]))
        out.append(m.group(0).split("{", 1)[0] + "{" + scope_rules(m.group(1)) + "}")
        pos = m.end()
    out.append(scope_rules(css[pos:]))
    fonts = ("@font-face{font-family:Tj;src:url(/assets/fonts/tajawal/Tajawal-Regular.ttf);font-display:swap}"
             "@font-face{font-family:Tj;font-weight:700;src:url(/assets/fonts/tajawal/Tajawal-Bold.ttf);font-display:swap}"
             "@font-face{font-family:Tj;font-weight:900;src:url(/assets/fonts/tajawal/Tajawal-ExtraBold.ttf);font-display:swap}")
    extra = """
.mk{direction:rtl;text-align:right}
.mk section{padding:54px 0}
.mk .hero h1{color:#fff}
.mk .test{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.28);border-radius:18px;padding:14px 18px;margin-top:22px;max-width:560px}
.mk .test b{color:#fff;font-size:18px}.mk .test p{margin:4px 0 10px;color:#fbe3cc;font-size:15.5px;line-height:1.8}
.mk .acts{display:flex;gap:10px;flex-wrap:wrap}
.mk .btn2{display:inline-block;background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.6);text-decoration:none;font-weight:700;border-radius:999px;padding:9px 22px;font-size:17px}
.mk .call .acts{margin-top:18px}
.mk .soon{font-size:14px;color:#fbe3cc;margin-top:10px}
"""
    return fonts + "".join(out) + extra


# --- The page as a menu on the right (owner, 2026-12-09: «قائمة على اليمين…
# طلب الانضمام، النظرة العامة، ماذا نريد أن نحقق، ثلاثة أركان، ما في التطبيق
# اليوم (كل واحدة مشروحة)، ثم رأيك أمانة وأبلغ عن مشكلة واقترح فكرة… حتى
# يكون منضبطًا ومنظّمًا»). One section shows at a time, beside the menu;
# without JavaScript every section shows, one under the other.

IMG = "/assets/img/apps/mishkat/"

# Each tool of the app: (id, icon, name, what it means, its points, pictures).
FEATURES = [
    ("mushaf", "📖", "المصحف",
     "كتاب الله كما تراه في المصحف المطبوع، صفحةً صفحة، تقرأ فيه وتسمع وتفهم.",
     ["صفحات مصحف المدينة كما هي في المطبوع.",
      "أكثر من عشرين قارئًا، تتصل تلاوتهم آيةً بعد آية دون انقطاع.",
      "التفسير: اضغط على الآية فيظهر تفسيرها.",
      "معاني الكلمات الغريبة، ملوّنة في الصفحة.",
      "التكرار للحفظ: تُعاد الآية أو المقطع بالعدد الذي تختاره.",
      "علامة «وقفة» تحفظ أين توقفت."],
     ["02_mushaf_ar.jpg", "03_tafsir_ar.jpg"]),
    ("library", "📚", "المكتبة",
     "كتب نافعة لعامة المسلمين، سهلة القراءة، تكبر مع الوقت.",
     ["«تحفة الأخيار» في الأدعية والأذكار.",
      "«كنوز يومية من الصحيحين»: أحاديث قصيرة من البخاري ومسلم.",
      "«نور على الدرب»: فتاوى العلماء، تقرؤها وتسمعها.",
      "تُضاف كتب أخرى لاحقًا، في الصيام والحج وغيرهما."],
     ["09_library_ar.jpg"]),
    ("misbaha", "📿", "المسبحة",
     "مسبحة في جوالك تعدّ لك الذكر، فلا تنشغل بالعدّ عن الذكر نفسه.",
     ["العدّ بتحريك الخرز، أو باللمس، أو بالصوت.",
      "اختر الذكر والعدد، ويخبرك حين تتمّه.",
      "ألوان وأشكال تختار منها ما يريحك.",
      "إحصاءات بسيطة: كم ذكرت اليوم وفي الأيام الماضية."],
     ["04_misbaha_ar.jpg|بالسحب", "19_misbaha_tap_ar.jpg|بالضغط", "20_misbaha_voice_ar.jpg|بالصوت"]),
    ("wird", "✅", "ورد الأذكار اليومي",
     "الأذكار التي جاء في فضلها عدد معيّن، تقولها كل يوم في وقتها.",
     ["قائمة قصيرة لكل يوم، مثل أذكار النوم، والتسبيح مئة، والاستغفار مئة.",
      "تذكير في الأوقات المناسبة.",
      "زر «بالسبحة» يفتح المسبحة على الذكر نفسه.",
      "«أيام الورد»: ترى الأيام التي أتممت فيها وردك."],
     ["07_wird_ar.jpg"]),
    ("adhkar", "☀️", "أذكار الصباح والمساء",
     "أذكار الصباح والمساء من كتاب «تحفة الأخيار»، كل ذكر بعدده.",
     ["تضغط على الذكر فيُعدّ، حتى يتمّ عدده.",
      "تبدأ بآية الكرسي، ويمكنك ترتيبها كما تحب.",
      "النص كما في الكتاب، لا يُغيَّر فيه حرف."],
     ["10_adhkar_ar.jpg"]),
    ("repeat", "🗣️", "ردّد معي",
     "لمن لا يحفظ الأذكار أو لا يقرأ: يقول المرشد الذكر بصوت هادئ، ثم يسكت لتردّده بعده.",
     ["تتعلم الذكر بالسماع، كما يتعلم الطفل.",
      "تختار طول السكتة بعد كل ذكر لتردّد براحتك.",
      "ما كان من القرآن يُسمع بتلاوة قارئ حقيقية، لا بصوت آلي."],
     ["11_repeat_ar.jpg"]),
    ("clock", "🕐", "الساعة الناطقة",
     "ضغطة واحدة فتسمع الساعة والصلاة القادمة واليوم.",
     ["مفيدة لكبير السن، ولمن لا يقرأ، ولمن ضعف بصره.",
      "تقول كم بقي على الصلاة القادمة."],
     ["12_clock_ar.jpg"]),
    ("prayer", "🕌", "مواقيت الصلاة والأذان",
     "مواقيت الصلاة لموقعك، والأذان كاملًا في وقته ولو كان الجوال صامتًا.",
     ["المواقيت تُحسب على الجوال لموقعك، بلا إنترنت.",
      "لكل صلاة تختار: صامت، أو إشعار، أو أذان كامل.",
      "تسمع صوت المؤذن قبل أن تختاره.",
      "تذكير قبل الصلاة بدقائق تختارها، ووقت الإقامة."],
     ["05_prayer_ar.jpg"]),
    ("qibla", "🧭", "اتجاه القبلة",
     "بوصلة تشير إلى الكعبة من مكانك.",
     ["سهم واضح نحو القبلة.",
      "الزاوية من الشمال، والمسافة إلى مكة."],
     ["06_qibla_ar.jpg"]),
    ("khatma", "🗓️", "ختمة",
     "خطة لختم القرآن تناسب وقتك، وورد كل يوم، وأين وصلت.",
     ["تختار مدة الختمة، فتُقسم لك على الأيام.",
      "ورد اليوم يفتح في المصحف على موضعه.",
      "تحفظ ما قرأت والأيام التي فاتتك، ليسهل عليك التعويض."],
     ["08_khatma_ar.jpg"]),
    ("calendar", "🌓", "التقويم",
     "الشهر الهجري كاملًا، وتحت كل يوم مقابله بالميلادي، والقمر كما يُرى.",
     ["ثلاثة تقاويم: أم القرى، والرؤية، والميلادي.",
      "تاريخ اليوم كاملًا بخط كبير، بالهجري والميلادي، ومفتاح يكتب الأشهر بأرقامها أو بأسمائها.",
      "اضغط على أي يوم فترى تاريخه في التقاويم الثلاثة، ومواقيت الصلاة فيه."],
     ["18_calendar_ar.jpg"]),
    ("tasmee", "🎙️", "التسميع",
     "اقرأ من حفظك والجوال يسمعك، كأن معك من يسمّع لك.",
     ["تظهر الكلمة في الشاشة حين تقرؤها.",
      "ينبّهك إذا أخطأت."],
     ["13_tasmee_ar.jpg"]),
    ("listen", "🚗", "استمع وتفقّه",
     "فتاوى «نور على الدرب» بالصوت، متتابعة، بالمدة التي تختارها.",
     ["مناسبة وأنت في السيارة أو في الطريق.",
      "تختار المدة، فتسمع فتاوى متنوعة حتى تنتهي."],
     ["14_listen_ar.jpg"]),
    ("date", "📅", "التاريخ والعمر",
     "تحويل التاريخ بين الهجري والميلادي، وحساب العمر.",
     ["اكتب تاريخًا فترى مقابله في التقويم الآخر.",
      "احسب العمر بالسنين والأشهر والأيام."],
     ["15_hijri_ar.jpg", "16_age_ar.jpg"]),
    ("speed", "🚘", "عدّاد السرعة",
     "سرعتك من GPS الجوال، مع تنبيه إذا تجاوزت الحد.",
     ["عدّاد كبير واضح تقرؤه بنظرة.",
      "تختار الحد، فينبّهك عند تجاوزه."],
     ["17_speed_ar.jpg"]),
]

# --- Full explanations (owner, 2026-12-15: «ما عطيت تفاصيل… شروحات كاملة عن
# كل جزء… مثلاً السبحة، تشرح السبحة وتشرح طريقتها»). A tool with an entry
# here shows it under its lead line instead of the short points. Every fact
# was read from the app's code (masbahati repo, lib/features/<tool>); keep it
# in step with the app when the tool changes.
DETAILS = {}

DETAILS["misbaha"] = """
<div class="dt-where"><b>أين تجدها؟</b> في شريط التطبيق السفلي اضغط <b>«الأدوات»</b> ثم <b>«المسبحة»</b>.
ولتصل إليها بضغطة واحدة ثبّتها في «الرئيسية» بزر الدبوس 📌 بجانبها في قائمة الأدوات.</div>

<h3 class="dt-h">شاشة المسبحة</h3>
<ol class="dt-parts">
<li><b>العدّاد</b> في الأعلى: كم ذكرت من هذا الذكر.</li>
<li>بجانب العدّاد زرّان: <b>«تغيير الذكر»</b> و<b>«إعادة»</b> (تُرجع عدّ هذا الذكر إلى صفر).</li>
<li>تحت العدّاد <b>نص الذكر</b>. إذا كان الذكر طويلًا اضغط عليه لتقرأه كاملًا.</li>
<li>تحت ذلك <b>منطقة العدّ</b>، وشكلها يتغيّر حسب الطريقة التي اخترتها (الخرز، أو اليد، أو الميكروفون).</li>
<li>في الزاوية العليا <b>زر القائمة ☰</b>، وفيه: «طريقة التسبيح»، «الإحصاءات»، «إعدادات الأذكار»، «إعدادات السبحة».</li>
</ol>
<p class="dt-note">الشاشة تبقى قائمة ولا تدور إذا أدرت الجوال، لأن المسبحة تُمسك والجوال قائم.</p>

<h3 class="dt-h">طرق العدّ الثلاث</h3>
<p>تختار الطريقة من <b>☰ ← «طريقة التسبيح»</b>. يحفظ التطبيق اختيارك، فتفتح المسبحة على طريقتك كل مرة.</p>
<div class="dt-ways">
<div class="dt-way"><div class="dt-way-h"><span>①</span>بالسحب <em>الطريقة الأولى عند أول استعمال</em></div>
<p>مسبحة حقيقية الشكل على الشاشة: خيط مغلق فيه خرز، وفي أحد جانبيه فراغ فيه خرزة واحدة هي التي تسحبها.</p>
<ol><li>ضع إصبعك على الخرزة واسحبها إلى الأسفل.</li>
<li>إذا تجاوزت نصف المسافة ثم رفعت إصبعك أكملت الخرزة طريقها وحدها، <b>وحُسبت تسبيحة</b>، ودار الخيط خرزةً واحدة.</li>
<li>إذا رفعت إصبعك قبل النصف رجعت الخرزة مكانها <b>ولم تُحسب</b>. هذا يمنع العدّ الخطأ إذا لمست الشاشة بلا قصد.</li></ol>
<p class="dt-note">إذا حرّكت الجوال يتمايل الطرف الآخر من الخيط كالمسبحة الحقيقية. التمايل للشكل فقط ولا يُحسب أبدًا. لا يُحسب إلا سحب إصبعك.</p></div>

<div class="dt-way"><div class="dt-way-h"><span>②</span>بالضغط</div>
<ol><li>اضغط في أي مكان من منطقة العدّ. رسم اليد علامة فقط، والمنطقة كلها تقبل الضغط.</li>
<li>كل ضغطة = تسبيحة واحدة، وتُحسب لحظة لمس الشاشة.</li></ol>
<p class="dt-note">أسهل طريقة لكبير السن، ولمن يذكر وهو يمشي.</p></div>

<div class="dt-way"><div class="dt-way-h"><span>③</span>بالصوت</div>
<ol><li>اضغط دائرة الميكروفون الكبيرة. وهي خضراء فيبدأ الاستماع ويصير لونها أحمر.</li>
<li>قل الذكر المكتوب على الشاشة، مثل «سبحان الله»، فيُحسب وحده. تستطيع أن تقوله سريعًا متتابعًا، أو بطيئًا كلمةً كلمة.</li>
<li>لا يُحسب إلا <b>الذكر المختار</b>. أي كلام آخر، أو ذكر غير المختار، يُتجاهل.</li>
<li>اضغط الدائرة مرة أخرى لتوقف الاستماع.</li></ol>
<p class="dt-note">الميكروفون لا يُفتح إلا بضغطك، ويُغلق إذا خرجت من التطبيق أو غيّرت الطريقة. في أول مرة يطلب الجوال إذن الميكروفون.<br>
التعرّف على الكلام تقوم به خدمة الجوال نفسه (خدمة Google أو Samsung في أندرويد، والإملاء في آيفون). التطبيق لا يرسل صوتك إلى أي مكان. لكن خدمة الجوال قد تحتاج الإنترنت. لتعمل بلا إنترنت في أندرويد نزّل حزمة العربية من إعدادات Google ← الصوت ← التعرّف على الكلام دون اتصال.</p></div>
</div>

<h3 class="dt-h">الذكر والعدد</h3>
<ul>
<li><b>تغيير الذكر:</b> اضغط «تغيير الذكر» بجانب العدّاد، فتظهر قائمة «اختر الذكر». بجانب كل ذكر هدفه، وكم قلته اليوم.</li>
<li><b>الأذكار الجاهزة وأهدافها:</b> سبحان الله (٣٣)، الحمد لله (٣٣)، الله أكبر (٣٤)، أستغفر الله (١٠٠)، لا إله إلا الله (١٠٠)، سبحان الله وبحمده (١٠٠)، سبحان الله العظيم (١٠٠)، الصلاة على النبي ﷺ (١٠٠).</li>
<li><b>لكل ذكر عدّه الخاص:</b> إذا انتقلت من «سبحان الله» إلى «الحمد لله» ثم رجعت، تجد عدّ «سبحان الله» كما تركته.</li>
<li><b>عند تمام العدد</b> (مثل ٣٣) يهتزّ الجوال ثلاث هزّات. العدّاد لا يتجاوز الهدف: التسبيحة التالية تبدأ دورة جديدة من ١.</li>
<li><b>إعادة:</b> تُرجع عدّ الذكر الحالي إلى صفر، ولا تمسح شيئًا من الإحصاءات.</li>
</ul>

<h3 class="dt-h">إدارة الأذكار: أضف ذكرك ورتّب القائمة</h3>
<p>افتحها من <b>☰ ← «إعدادات الأذكار»</b>، أو من زر «إدارة أذكار العدّ» أسفل قائمة «اختر الذكر». فيها:</p>
<ul>
<li><b>إضافة ذكر:</b> اكتب نص الذكر والهدف. العدّ بالصوت يعمل مع الذكر الجديد مباشرة.</li>
<li><b>تغيير الهدف:</b> ٣٣ أو ٣٤ أو ١٠٠ أو ١٠٠٠، أو أي عدد تكتبه.</li>
<li><b>إخفاء ذكر</b> لا تستعمله، فلا يظهر في القائمة. ويبقى ذكر واحد على الأقل.</li>
<li><b>الترتيب:</b> اسحب الذكر إلى مكانه في القائمة.</li>
<li><b>حذف</b> ما أضفته أنت. الأذكار الجاهزة لا تُحذف، لكن تستطيع إخفاءها.</li>
</ul>

<h3 class="dt-h">الإحصاءات</h3>
<p>من <b>☰ ← «الإحصاءات»</b> تفتح «سجل الذكر»: <b>مجموع اليوم</b>، ثم <b>حسب الذكر</b> (كم قلت من كل ذكر اليوم)، ثم <b>الأيام السابقة</b> لنحو ثلاثة أشهر. السجل محفوظ في جوالك فقط.</p>

<h3 class="dt-h">إعدادات السبحة: الشكل والاهتزاز</h3>
<ul>
<li><b>المظهر:</b> «حسب الجوال» أو «فاتح» أو «داكن»، ثم لون المسبحة: «يتبع التطبيق» أو أحد الألوان. اللون للمسبحة وحدها، ولا يغيّر لون بقية التطبيق.</li>
<li><b>اهتزاز كل تسبيحة:</b> هزّة خفيفة مع كل تسبيحة، باللمس أو السحب أو الصوت. يعمل من البداية، وتستطيع إطفاءه.</li>
<li><b>اهتزاز عند تمام العدد:</b> ثلاث هزّات عند بلوغ الهدف، ولو أطفأت اهتزاز كل تسبيحة. يعمل من البداية.</li>
</ul>
<p class="dt-note">لا يوجد في المسبحة صوت نقر. التنبيه بالاهتزاز فقط، حتى لا تزعج من حولك.</p>

<h3 class="dt-h">المسبحة مع «ورد الأذكار اليومي»</h3>
<p>في الورد اليومي زر <b>«بالسبحة»</b> يفتح المسبحة على ذكر الورد نفسه. تعدّ بطريقتك المعتادة، وتحت الخرز شريط يبيّن أين وصلت في الورد، و✕ للرجوع. هنا لا يظهر في الزاوية إلا زر واحد لتغيير «طريقة التسبيح». إذا تمّ الذكر رجعت المسبحة وحدها إلى الورد، وعليه علامة ✓.</p>

<h3 class="dt-h">أسئلة وأجوبة</h3>
<div class="dt-qa">
<details><summary>سحبت الخرزة ولم تُحسب، لماذا؟</summary><p>رفعت إصبعك قبل نصف المسافة، فرجعت الخرزة ولم تُحسب. اسحبها أبعد من النصف ثم ارفع إصبعك.</p></details>
<details><summary>هل يُحسب إذا تحرّك الجوال في جيبي أو يدي؟</summary><p>لا. حركة الجوال تحرّك شكل الخيط فقط. العدّ بالسحب لا يكون إلا بإصبعك.</p></details>
<details><summary>العدّ بالصوت لا يعمل، ماذا أفعل؟</summary><p>إذا ظهرت رسالة الإذن، اسمح للتطبيق بالميكروفون من إعدادات الجوال. وإذا ظهرت رسالة «يحتاج اتصالًا بالإنترنت»، فاتصل بالإنترنت أو نزّل حزمة العربية دون اتصال كما في الشرح أعلاه. وتأكد أن الدائرة حمراء، فالاستماع لا يبدأ إلا بضغطها.</p></details>
<details><summary>هل يسمع التطبيق كلامي أو يحفظه؟</summary><p>لا يفتح التطبيق الميكروفون إلا حين تضغط الدائرة، ولا يحفظ صوتك ولا يرسله. ولا يُحسب إلا الذكر المختار، وأي كلام آخر يُتجاهل.</p></details>
<details><summary>أريد أن أذكر ذكرًا غير موجود في القائمة.</summary><p>☰ ← «إعدادات الأذكار» ← «إضافة ذكر». اكتب الذكر وعدده، ويعمل معه العدّ بالطرق الثلاث، ومنها الصوت.</p></details>
<details><summary>وصلت ٣٣، فماذا يحدث بعدها؟</summary><p>يهتزّ الجوال ثلاث هزّات. والتسبيحة التالية تبدأ دورة جديدة من ١. لتنتقل إلى ذكر آخر اضغط «تغيير الذكر».</p></details>
<details><summary>ضغطت «إعادة» بالخطأ، هل ضاعت إحصاءاتي؟</summary><p>لا. «إعادة» تُرجع العدّاد الظاهر إلى صفر فقط. ما ذكرته اليوم يبقى محفوظًا في «الإحصاءات».</p></details>
<details><summary>هل أحتاج الإنترنت للمسبحة؟</summary><p>لا، في السحب والضغط. أما الصوت فقد يحتاجه، حسب خدمة التعرّف على الكلام في جوالك.</p></details>
<details><summary>إذا غيّرت جوالي هل تنتقل إحصاءاتي؟</summary><p>الإحصاءات محفوظة في الجوال نفسه، ولا تُرفع إلى أي خادم.</p></details>
</div>
"""

CSS_DETAILS = """
.mk .dt-where{background:var(--cream);border:1px solid var(--line);border-radius:14px;padding:12px 16px;margin:10px 0 6px;line-height:1.9}
.mk .dt-h{font-size:22px;color:var(--leather);margin:26px 0 8px;padding-top:12px;border-top:1px solid var(--line)}
.mk .dt-parts li,.mk .dt-way li{margin:4px 0}
.mk .dt-note{font-size:15.5px;color:#6b5040;background:#fbf4ea;border-inline-start:4px solid var(--brass);border-radius:8px;padding:8px 12px;margin:10px 0}
.mk .dt-ways{display:grid;gap:14px}
.mk .dt-way{border:1px solid var(--line);border-radius:16px;padding:14px 18px;background:#fff}
.mk .dt-way-h{font-size:20px;font-weight:900;color:var(--leather);display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.mk .dt-way-h span{color:var(--brass);font-size:24px}
.mk .dt-way-h em{font-style:normal;font-size:13.5px;font-weight:700;background:var(--brass);color:#2b1a10;border-radius:999px;padding:1px 10px}
.mk .dt-way ol{padding-right:22px;margin:6px 0}
.mk .dt-qa details{border:1px solid var(--line);border-radius:12px;margin:8px 0;background:#fff}
.mk .dt-qa summary{cursor:pointer;padding:11px 16px;font-weight:700;color:var(--ink)}
.mk .dt-qa details[open] summary{color:var(--leather);border-bottom:1px solid var(--line)}
.mk .dt-qa details p{margin:0;padding:10px 16px 12px;line-height:1.9}
"""

CSS_LAYOUT = """
.mk .mk-layout{display:grid;grid-template-columns:270px minmax(0,1fr);gap:26px;max-width:1240px;margin:0 auto;padding:18px 18px 50px;align-items:start}
.mk .mk-nav{position:sticky;top:76px;max-height:calc(100vh - 90px);overflow:auto;background:#fff;border:1px solid var(--line);border-radius:20px;padding:10px;box-shadow:0 2px 12px rgba(90,36,16,.06)}
.mk .mk-nav a{display:flex;gap:9px;align-items:center;padding:8px 12px;border-radius:12px;text-decoration:none;color:var(--ink);font-size:16.5px;line-height:1.5}
.mk .mk-nav a:hover{background:var(--cream)}
.mk .mk-nav a.on{background:var(--leather);color:#fff;font-weight:700}
.mk .mk-nav a.join{background:var(--brass);color:#2b1a10;font-weight:900;margin-bottom:6px}
.mk .mk-nav a.join.on{outline:3px solid var(--leather)}
.mk .mk-nav .sub{padding-inline-start:12px;border-inline-start:2px solid var(--line);margin:2px 16px 6px 0}
.mk .mk-nav .sub a{font-size:15.5px;padding:5px 10px}
.mk .mk-nav .gap{height:1px;background:var(--line);margin:8px 6px}
.mk .mk-nav .grp{font-size:13px;color:var(--muted);padding:4px 12px 0}
.mk .mk-menu-btn{display:none}
.mk .mk-panel{background:#fff;border:1px solid var(--line);border-radius:22px;padding:26px 28px;margin-bottom:22px;box-shadow:0 2px 12px rgba(90,36,16,.05)}
.mk.js .mk-panel{display:none}.mk.js .mk-panel.on{display:block}
.mk .mk-panel section{padding:0;background:none;border:0}
.mk .mk-panel .wrap{max-width:none;padding:0}
.mk .mk-panel .hero{border-radius:18px;padding:30px 24px 44px;margin:0 0 26px}
.mk .mk-panel .hero .wrap{padding:0 6px}
.mk .mk-panel h2{font-size:30px}
.mk .mk-panel .call{margin-top:0}
.mk .feat-head{display:flex;gap:14px;align-items:center;margin-bottom:6px}
.mk .feat-head .ic{font-size:44px;margin:0}
.mk .feat-lead{font-size:19.5px;color:#4a3426;margin:6px 0 10px}
.mk .mk-panel ul{padding-right:22px;margin:0 0 10px}.mk .feat li{margin:4px 0}
.mk .shots{display:flex;gap:16px;flex-wrap:wrap;margin-top:16px}
.mk .shots img{width:220px;max-width:46%;border-radius:22px;border:5px solid #1d0d05;box-shadow:0 10px 26px rgba(0,0,0,.25)}
.mk .shots figure{margin:0;width:200px;max-width:31%;text-align:center}
.mk .shots figure img{width:100%;max-width:100%}
.mk .shots figcaption{margin-top:8px;font-weight:700;color:var(--leather);font-size:17px}
@media (max-width:700px){.mk .shots{gap:8px;flex-wrap:nowrap}.mk .shots figure{max-width:none;flex:1 1 0;width:auto}.mk .shots figcaption{font-size:15px}}
.mk .feat-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:18px}
.mk .feat-list a{display:block;background:var(--cream);border:1px solid var(--line);border-radius:16px;padding:14px 16px;text-decoration:none;color:var(--ink)}
.mk .feat-list a b{display:block;color:var(--leather);font-size:19px}
.mk .feat-list a span{font-size:15.5px;color:#5b4536;line-height:1.7;display:block}
.mk .feat-list a:hover{border-color:var(--brass)}
.mk .next{margin:22px 0 0;font-size:16px;text-align:left}
.mk .bigbtns{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin-top:20px}
.mk .bigbtns a{display:block;border-radius:18px;padding:18px 20px;text-decoration:none;background:var(--leather);color:#fff;line-height:1.7}
.mk .bigbtns a b{display:block;font-size:20px}.mk .bigbtns a span{color:#fbe3cc;font-size:15.5px}
.mk .bigbtns a.alt{background:var(--brass);color:#2b1a10}.mk .bigbtns a.alt span{color:#3b2414}
@media(max-width:860px){
 .mk .mk-layout{grid-template-columns:1fr;padding:10px 12px 40px;gap:12px}
 .mk .mk-nav{position:static;max-height:none}
 .mk.js .mk-nav{display:none}
 .mk.js .mk-nav.open{display:block;margin-top:8px}
 .mk.js .mk-menu-btn{display:flex;width:100%;justify-content:space-between;align-items:center;background:var(--leather);color:#fff;border:0;border-radius:16px;padding:12px 16px;font:inherit;font-weight:700;font-size:17px;cursor:pointer}
 .mk .mk-panel{padding:20px 16px}
 .mk .mk-panel .hero{padding:22px 14px 34px}
 .mk .shots img{width:46%}
}
"""

JS = """
(function(){var r=document.querySelector('.mk');if(!r)return;r.classList.add('js');
var nav=r.querySelector('.mk-nav'),btn=r.querySelector('.mk-menu-btn'),cur=r.querySelector('.mk-menu-btn span');
function show(id,scroll){var p=document.getElementById('p-'+id);if(!p){id='overview';p=document.getElementById('p-overview');}
r.querySelectorAll('.mk-panel').forEach(function(x){x.classList.toggle('on',x===p);});
r.querySelectorAll('.mk-nav a[data-p]').forEach(function(a){var on=a.getAttribute('data-p')===id;a.classList.toggle('on',on);if(on&&cur)cur.textContent='☰ '+a.textContent.trim();});
nav.classList.remove('open');if(scroll){var t=r.getBoundingClientRect().top+window.scrollY-70;if(window.scrollY>t)window.scrollTo(0,t);}}
btn&&btn.addEventListener('click',function(){nav.classList.toggle('open');});
window.addEventListener('hashchange',function(){show(location.hash.slice(1),true);});
show(location.hash.slice(1)||'overview',false);})();
"""

JOIN = """<div class="feat-head"><div class="ic">🧪</div><h2>اطلب الانضمام إلى التجربة</h2></div>
<p class="feat-lead">«مشكاة المسلم» الآن تحت التجربة، والتجربة مغلقة: لا يستطيع التحميل إلا من أضفنا بريده.</p>
<ul><li>اختر نوع جوالك: سامسونج أو أي أندرويد، أو آيفون.</li>
<li>أرسل لنا بريد حسابك في Google أو Apple.</li>
<li>نضيفك ونرسل لك رسالة، ثم تتبع خطوات التحميل المشروحة بالصور.</li></ul>
<div class="bigbtns"><a class="alt" href="/apps/mishkat/join/"><b>اطلب الانضمام إلى التجربة</b><span>خطوات سهلة مشروحة بالصور</span></a>
<a href="/apps/mishkat/join/#android-ready"><b>قُبلت؟ حمّل التطبيق</b><span>إذا وصلتك رسالة القبول</span></a></div>"""

IDEAS = """<div class="feat-head"><div class="ic">🌱</div><h2>المقترحات</h2></div>
<p class="intro">أفكار أرسلها إلينا مستخدمو التطبيق، ونعمل عليها.</p>
<div class="bigbtns"><a href="/apps/mishkat/ideas/calendar/"><b>📅 التقويم</b><span>شكرًا جزيلًا لمن اقترح علينا أداة التقويم. هذه فكرتها وكيف تعمل: أم القرى والرؤية والميلادي، والقمر كما هو.</span></a>
<a class="alt" href="/suggest/?app=mishkat"><b>💬 عندك ملاحظات؟</b><span>أرسلها لنا مرة أخرى، نصًّا أو صورةً أو صوتًا</span></a></div>"""

SHARE_BTNS = """<div class="bigbtns"><a href="/apps/mishkat/report/"><b>🛠️ أبلغ عن مشكلة</b><span>اختر القسم، وانظر هل مشكلتك معروفة، ثم اكتبها أو سجّلها بصوتك</span></a>
<a class="alt" href="/suggest/?app=mishkat"><b>💡 اقترح فكرة أو أداة</b><span>أداة جديدة أو كتاب نافع، نصًّا أو صورةً أو صوتًا</span></a></div>"""


def _sections(src):
    body = re.search(r"<body>(.*?)<footer", src, re.S).group(1)
    hero = re.search(r'<header class="hero">.*?</header>', body, re.S).group(0)
    hero = hero.replace('<header class="hero">', '<div class="hero">').replace("</header>", "</div>")
    hero = hero.replace('src="../graphics/icon-512.png"', f'src="{IMG}icon.png"')
    hero = re.sub(r'src="\.\./\.\./marketing/ar/screenshots/android/([0-9a-z_]+)\.jpg"',
                  rf'src="{IMG}\1.jpg" loading="lazy"', hero)
    hero = hero.replace('<div class="badge">نسخة تجريبية للمختبرين</div>', '<div class="badge">🧪 تحت التجربة</div>')
    out = {"hero": hero}
    for m in re.finditer(r"<section[^>]*>.*?</section>", body, re.S):
        k = re.search(r'class="kicker">([^<]*)', m.group(0))
        out[k.group(1) if k else "call"] = m.group(0)
    return out


def build_page(render, crumbs):
    src = open(SRC, encoding="utf-8").read()
    css = _scope_css(re.search(r"<style>(.*?)</style>", src, re.S).group(1)) + CSS_LAYOUT + CSS_DETAILS
    sec = _sections(src)

    def panel(pid, inner):
        return f'<article class="mk-panel" id="p-{pid}">{inner}</article>'

    def nxt(pid, label):
        return f'<p class="next"><a href="#{pid}">التالي: {label} ←</a></p>'

    panels = [panel("join", JOIN)]
    panels.append(panel("overview", sec["hero"] + sec["الرؤية"] + '<div style="height:30px"></div>'
                        + sec["للجميع"] + nxt("goals", "ماذا نريد أن نحقّق؟")))
    panels.append(panel("goals", sec["الأهداف"] + nxt("pillars", "ثلاثة أركان تتواصل")))
    panels.append(panel("pillars", sec["فلسفة التصميم"] + nxt("today", "ما في التطبيق اليوم")))
    cards = "".join(f'<a href="#{fid}"><b>{ic} {name}</b><span>{lead}</span></a>'
                    for fid, ic, name, lead, _, _ in FEATURES)
    panels.append(panel("today", '<div class="kicker">ما في التطبيق اليوم</div><h2>المصحف، والمكتبة، والأدوات</h2>'
                        '<p class="intro">اضغط على أي واحدة لترى ماذا تعني وكيف تستعملها.</p>'
                        f'<div class="feat-list">{cards}</div>'))
    for i, (fid, ic, name, lead, points, shots) in enumerate(FEATURES):
        lis = "".join(f"<li>{x}</li>" for x in points)
        def shot(f):
            # «file|caption»: a picture with its name under it.
            f, _, cap = f.partition("|")
            img = f'<img src="{IMG}{f}" alt="{cap or name}" loading="lazy">'
            return f'<figure>{img}<figcaption>{cap}</figcaption></figure>' if cap else img
        imgs = "".join(shot(f) for f in shots)
        after = FEATURES[i + 1] if i + 1 < len(FEATURES) else None
        panels.append(panel(fid, '<div class="feat"><div class="kicker">ما في التطبيق اليوم</div>'
                            f'<div class="feat-head"><div class="ic">{ic}</div><h2>{name}</h2></div>'
                            f'<p class="feat-lead">{lead}</p>'
                            # The pictures first, under the title (owner,
                            # 2026-12-15: below a long explanation nobody saw them).
                            + (f'<div class="shots">{imgs}</div>' if imgs else "")
                            + (DETAILS[fid] if fid in DETAILS else f'<ul>{lis}</ul>') + "</div>"
                            + (nxt(after[0], after[2]) if after else nxt("share", "رأيك أمانة"))))
    call = re.sub(r'<div class="steps">.*?</div>\s*</div>\s*<a class="btn"[^>]*>[^<]*</a>', "",
                  sec["call"], count=1, flags=re.S)
    panels.append(panel("share", call + SHARE_BTNS))
    panels.append(panel("ideas", IDEAS))

    sub = "".join(f'<a href="#{fid}" data-p="{fid}">{ic} {name}</a>' for fid, ic, name, *_ in FEATURES)
    nav = (f'<nav class="mk-nav" aria-label="أقسام الصفحة">'
           f'<a class="join" href="#join" data-p="join">🧪 اطلب الانضمام إلى التجربة</a>'
           f'<a href="#overview" data-p="overview">🌙 نظرة عامة</a>'
           f'<a href="#goals" data-p="goals">🎯 ماذا نريد أن نحقّق؟</a>'
           f'<a href="#pillars" data-p="pillars">🏛️ ثلاثة أركان تتواصل</a>'
           f'<a href="#today" data-p="today">📱 ما في التطبيق اليوم</a>'
           f'<div class="sub">{sub}</div>'
           f'<div class="gap"></div><div class="grp">شاركنا</div>'
           f'<a href="#share" data-p="share">🤝 رأيك أمانة</a>'
           f'<a href="/apps/mishkat/report/">🛠️ أبلغ عن مشكلة</a>'
           f'<a href="#ideas" data-p="ideas">🌱 المقترحات</a>'
           f'<a href="/suggest/?app=mishkat">💡 اقترح فكرة أو أداة</a>'
           f'<div class="gap"></div><a href="/privacy/mishkat/ar/">🔒 سياسة الخصوصية</a></nav>')
    page = (f'{crumbs([("Home","الرئيسية","/"),("Apps","التطبيقات","/apps/"),("Mishkat Al-Muslim","مشكاة المسلم",None)])}'
            f'<div class="mk" lang="ar" dir="rtl"><div class="mk-layout">'
            f'<div><button class="mk-menu-btn" type="button"><span>☰ القائمة</span><b>▾</b></button>{nav}</div>'
            f'<div>{"".join(panels)}</div></div></div>'
            f'<script>{JS}</script>')
    render("/apps/mishkat/",
           "Mishkat Al-Muslim (testing) — Q Apps",
           "مشكاة المسلم (تحت التجربة) — كيو آبز",
           "Mishkat Al-Muslim: the Qur'an with recitations and tafsir, adhkar and the misbaha, prayer times and qibla. In testing on Android.",
           "مشكاة المسلم: المصحف بتلاواته وتفسيره، والأذكار والمسبحة، ومواقيت الصلاة والقبلة. تحت التجربة على أندرويد.",
           page, head_extra=f"<style>{css}</style>")
    return "/apps/mishkat/"
