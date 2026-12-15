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
import hashlib


def _ver(rel):
    """Content hash for ?v= so a new script is never paired with an old page."""
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    with open(os.path.join(root, rel), "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]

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
<div class="mv-grid"><div class="mv-box"><div class="mv-h">① بالسحب</div><div class="mv-phone"><video src="/assets/img/apps/mishkat/anim/misbaha_swipe_ar.mp4" poster="/assets/img/apps/mishkat/anim/misbaha_swipe_ar.jpg" muted playsinline preload="metadata"></video></div><p class="mv-say"><span data-t="0">ضع إصبعك على الخرزة التي فوق الفراغ</span><span data-t="0.48">اسحبها إلى الأسفل</span><span data-t="1.08">تجاوزت النصف ورفعت إصبعك: أكملت وحدها، ودار الخيط، والعدّاد <b>٣٢</b></span><span data-t="2.2">مرة أخرى: <b>٣٣</b>، تمّ العدد ويهتز الجوال ثلاث هزّات</span><span data-t="4.0">سحبة قصيرة دون النصف: ترجع الخرزة <b>ولا تُحسب</b></span></p></div><div class="mv-box"><div class="mv-h">② بالضغط</div><div class="mv-phone"><video src="/assets/img/apps/mishkat/anim/misbaha_tap_ar.mp4" poster="/assets/img/apps/mishkat/anim/misbaha_tap_ar.jpg" muted playsinline preload="metadata"></video></div><p class="mv-say"><span data-t="0">اضغط في أي مكان من منطقة العدّ</span><span data-t="0.4">كل ضغطة تسبيحة: <b>٦، ٧، ٨، ٩</b></span></p></div><div class="mv-box"><div class="mv-h">③ بالصوت</div><div class="mv-phone"><video src="/assets/img/apps/mishkat/anim/misbaha_voice_ar.mp4" poster="/assets/img/apps/mishkat/anim/misbaha_voice_ar.jpg" muted playsinline preload="metadata"></video></div><p class="mv-say"><span data-t="0">اضغط دائرة الميكروفون</span><span data-t="0.48">يستمع: الميكروفون أحمر، و«أستمع إليك…»</span><span data-t="1.16">قل «سبحان الله»: <b>١١</b></span><span data-t="2.04">«سبحان الله»: <b>١٢</b></span><span data-t="2.92">«سبحان الله»: <b>١٣</b></span></p></div></div><p class="dt-note">رسوم متحركة من صور التطبيق نفسه، تُعرض أبطأ من الحقيقة لتتضح. والعدّ بالصوت في الرسم من تجربة تحاكي خدمة التعرّف على الكلام في الجوال.</p>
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
<ol><li>اضغط دائرة الميكروفون الكبيرة فيبدأ الاستماع: يصير الميكروفون أحمر، وتظهر «أستمع إليك…». (وهو قبل ذلك بلون المسبحة.)</li>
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

DETAILS["mushaf"] = """
<div class="dt-where"><b>أين تجده؟</b> في شريط التطبيق السفلي اضغط <b>«المصحف»</b>. يفتح المصحف على الصفحة التي كنت تقرأ فيها آخر مرة.
وفي «الرئيسية» بطاقة تقول «أكمل القراءة: صفحة …»، أو تعرض ورد الختمة إذا كانت لك ختمة. اضغطها فيفتح المصحف حيث تبدأ، والآية مظلّلة.</div>
<p class="dt-note">صفحات المصحف كلها (٦٠٤ صفحة) وخطوطه ونص الآيات داخل التطبيق. تقرأ بلا إنترنت من أول مرة، ولا يُنزَّل المصحف أبدًا.</p>

<h3 class="dt-h">الصفحة كما في المصحف المطبوع</h3>
<ul>
<li><b>مصحف المدينة النبوية، طبعة ١٤٤١هـ، رواية حفص</b>: ١٥ سطرًا بخط المصحف المطبوع نفسه.</li>
<li><b>التقليب:</b> اسحب الصفحة بإصبعك. الصفحة التالية من جهة <b>اليسار</b> كالمصحف الورقي.</li>
<li><b>رأس الصفحة:</b> زر «رجوع»، ورقم الجزء، ورسم صغير لكتاب مفتوح يبيّن هل الصفحة يمنى أو يسرى، وزر الليل والنهار 🌙، وزر الإعدادات ⚙، واسم السورة بخط المصحف.</li>
<li><b>أسفل الصفحة:</b> رقم الصفحة، وبجانبه الحزب أو ربعه أو نصفه أو ثلاثة أرباعه إذا بدأ في هذه الصفحة.</li>
</ul>

<h3 class="dt-h">الشريطان: اضغط على الصفحة</h3>
<p>اضغط مرة على الصفحة فيظهر شريط في الأعلى وشريط في الأسفل. يختفيان بضغطة أخرى، أو وحدهما بعد ثلاث ثوانٍ، أو إذا قلّبت الصفحة.</p>
<div class="shots dt-shots"><figure><img src="/assets/img/apps/mishkat/21_mushaf_strips_ar.jpg" alt="الشريطان" loading="lazy"><figcaption>الشريطان</figcaption></figure><figure><img src="/assets/img/apps/mishkat/22_mushaf_index_ar.jpg" alt="الفهرس" loading="lazy"><figcaption>الفهرس</figcaption></figure></div>
<ul>
<li><b>الشريط العلوي:</b> 🔍 البحث، واسم السورة والجزء في الوسط (اضغطه ليفتح <b>الفهرس</b>)، و✕ لإغلاق المصحف.</li>
<li><b>الشريط السفلي:</b> «عادي · تجويد» لتلوين التجويد، و🔍+ <b>«قراءة مكبّرة»</b>، و⏬ <b>«تمرير تلقائي»</b>، وزر <b>«وقفة»</b> يأخذك إلى حيث توقفت (يظهر إذا وضعت وقفة).</li>
</ul>

<h3 class="dt-h">الفهرس والبحث: الوصول إلى أي موضع</h3>
<ul>
<li><b>الفهرس</b> فيه أربعة أقسام: <b>«السور»</b> (١١٤ سورة، مكية أو مدنية، وعدد الآيات، ورقم الصفحة، مع مربع لكتابة اسم السورة)، و<b>«الأجزاء»</b> (٣٠ جزءًا، وفي كل جزء أحزابه وأرباعه)، و<b>«الصفحة»</b> (اكتب رقمًا من ١ إلى ٦٠٤)، و<b>«الآية»</b> (اختر السورة واكتب رقم الآية).</li>
<li><b>البحث 🔍</b>: مربع واحد تكتب فيه ما تريد:
 <ul>
 <li>موضع: «البقرة ٢٥٥» أو «2:255» أو رقم صفحة أو «جزء ٥» أو أول اسم السورة.</li>
 <li>كلمات من الآية: من حرفين فأكثر. لا يهم التشكيل ولا صور الهمزة، وتظهر الآيات التي فيها كل الكلمات، والكلمات ملوّنة.</li>
 </ul></li>
<li>إذا ذهبت إلى آية من الفهرس أو البحث تُظلَّل لحظات حتى تراها.</li>
</ul>

<h3 class="dt-h">الجوال قائم أو مائل (أفقي)</h3>
<p>لا تحتاج أن تختار شيئًا: أدِر الجوال فيتغيّر العرض وحده.</p>
<div class="ma-box ma-turn" data-anim="turn" aria-label="رسم متحرك: الجوال يُدار من قائم إلى مائل، ثم تصعد الآيات وحدها">
<div class="ma-stage"><div class="ma-up"><img src="/assets/img/apps/mishkat/anim/upright_ar.jpg" alt="" loading="lazy"></div><div class="ma-side"><div class="ma-screen"><div class="ma-strip"></div><img class="ma-veil" src="/assets/img/apps/mishkat/anim/veil_ar.jpg" alt="" loading="lazy"><span class="ma-pill"></span><i class="ma-finger"></i></div></div><span class="ma-rot">↺</span></div>
<p class="ma-say"><span data-say="0">① الجوال قائم: صفحة واحدة، تقلّبها بالسحب</span><span data-say="1">② أمِل الجوال: الصفحة بعرض الشاشة، والخط أكبر</span><span data-say="2">③ اضغط على الصفحة فيظهر الشريطان، ثم اضغط <b>«تمرير تلقائي» ⏬</b></span><span data-say="3">④ <b>تصعد الآيات وحدها</b>، صفحة بعد صفحة (هنا بسرعة ٦٣٥ كلمة في الدقيقة)</span></p>
</div>
<p>وما إن تُميل الجوال حتى تصير الصفحات <b>متصلة</b> كالشريط الطويل: تنزل فيها بإصبعك، أو تجعلها <b>تصعد وحدها</b> بزر «تمرير تلقائي». وتتحكم في سرعتها بإصبعك، كما في الرسمين المتحركين في <a href="#mushaf-move">«القراءة بلا تقليب، والتحكم في السرعة»</a>.</p>
<div class="shots dt-shots"><figure class="wide"><img src="/assets/img/apps/mishkat/23_mushaf_side_phone_ar.jpg" alt="الجوال مائلًا: الصفحة بعرض الشاشة وخط أكبر" loading="lazy"><figcaption>الجوال مائلًا: الصفحة بعرض الشاشة وخط أكبر</figcaption></figure></div>
<ul>
<li><b>الجوال قائم:</b> صفحة واحدة، تقلّبها بالسحب.</li>
<li><b>الجوال مائل:</b> الصفحة تملأ عرض الشاشة فيكبر الخط، والصفحات <b>متصلة</b> تنزل فيها بإصبعك من أعلى إلى أسفل، صفحة بعد صفحة.</li>
<li><b>الجهاز اللوحي (آيباد وغيره) أو الجوال المطوي مفتوحًا، وهو مائل:</b> <b>صفحتان متقابلتان</b> كالمصحف المفتوح. وفي الهامش شريط جانبي صغير فيه «رجوع» والجزء والليل والنهار ورقم الصفحة. وزرّ مستدير يبدّل بين «صفحتان متقابلتان» و«صفحة واحدة بخط أكبر»، ويحفظ التطبيق اختيارك.</li>
</ul>
<div class="shots dt-shots"><figure class="wide"><img src="/assets/img/apps/mishkat/24_mushaf_side_tablet_ar.jpg" alt="الجهاز اللوحي مائلًا: صفحتان متقابلتان" loading="lazy"><figcaption>الجهاز اللوحي مائلًا: صفحتان متقابلتان</figcaption></figure></div>
<p class="dt-note">خط صفحة المصحف لا يتأثر بحجم الخط في إعدادات الجوال، حتى تبقى الصفحة كما طُبعت. وإن أردت خطًا أكبر فأدِر الجوال، أو استعمل «القراءة المكبّرة».</p>

<h3 class="dt-h">اختيار آية وما تفعله بها</h3>
<p><b>اضغط على الآية مطوّلًا</b> (اضغط وانتظر لحظة) فتُظلَّل ويهتز الجوال هزة خفيفة. ولتختار عدة آيات اضغط مطوّلًا على آية أخرى من السورة نفسها. تحت الآية يظهر شريط صغير فيه:</p>
<ul>
<li><b>«وقفة»</b>: تضع علامة حيث توقفت عن القراءة.</li>
<li><b>«ورد»</b>: يظهر إذا كانت لك ختمة، ويسجّل أنك قرأت وردك إلى هذه الآية.</li>
<li><b>«التفسير»</b>، و<b>▶ الاستماع</b>، و<b>🔁 التكرار</b>، و<b>⚙ إعدادات التلاوة</b>.</li>
<li><b>⋯</b> وفيه: <b>«نسخ»</b> (الآية بين ﴿ ﴾ واسم السورة ورقم الآية)، و<b>«مشاركة»</b>، و<b>«مشاركة صورة»</b> (بطاقة جميلة فيها نص الآية تشاركها صورة)، و«حذف العلامة» إذا كانت على الآية علامة.</li>
</ul>

<h3 class="dt-h">الاستماع: القرّاء، وكيف تصل التلاوة</h3>
<ol class="dt-parts">
<li>اضغط على الآية مطوّلًا، ثم ▶. تبدأ التلاوة من هذه الآية وتستمر آية بعد آية، ومن سورة إلى التي بعدها.</li>
<li>قبل أول كل سورة تُقرأ البسملة (إلا الفاتحة والتوبة).</li>
<li>الآية التي تُتلى <b>تُظلَّل</b>، و<b>تنقلب الصفحة وحدها</b> حين تصل التلاوة إلى الصفحة التالية.</li>
<li>أسفل الشاشة دائرة ⏸/▶ للإيقاف المؤقت، و✕ للإيقاف. تختفي بعد ثلاث ثوانٍ حتى لا تغطي الأسطر، واضغط على الصفحة لتعود.</li>
<li>في أندرويد يظهر إشعار فيه اسم السورة ورقم الآية واسم القارئ، وفيه «إيقاف مؤقت» و«إيقاف»، حتى والشاشة مقفلة. وإذا أغلقت المصحف تتوقف التلاوة.</li>
</ol>
<div class="shots dt-shots"><figure><img src="/assets/img/apps/mishkat/25_mushaf_recite_ar.jpg" alt="إعدادات التلاوة" loading="lazy"><figcaption>إعدادات التلاوة</figcaption></figure><figure><img src="/assets/img/apps/mishkat/26_mushaf_repeat_ar.jpg" alt="التكرار" loading="lazy"><figcaption>التكرار</figcaption></figure></div>
<ul>
<li><b>٢٢ قارئًا:</b> علي الحذيفي، مشاري العفاسي، سعود الشريم، عبدالرحمن السديس، سعد الغامدي، ياسر الدوسري، محمود خليل الحصري (مرتّل ومجوّد)، محمد صديق المنشاوي، عبدالباسط عبدالصمد (مرتّل ومجوّد)، محمود علي البنا، ماهر المعيقلي، أبو بكر الشاطري، إبراهيم الأخضر، خليفة الطنيجي، عبدالله عواد الجهني، عبدالله بصفر، علي جابر، محمد أيوب، ناصر القطامي، ياسر سلامة. التلاوات من موقع EveryAyah.com.</li>
<li><b>تغيير القارئ:</b> ⚙ ← «التلاوة» ← «القارئ»، وفيه مربع بحث عن القارئ. من نزّلت تلاوته يظهر بجانبه «على جهازك». وإذا غيّرت القارئ أثناء التلاوة تُعاد الآية نفسها بصوته.</li>
<li><b>سرعة التلاوة:</b> ⚙ ← «التلاوة» ← «السرعة»: <b>0.75×</b> (أبطأ، تفيد الحفظ) أو <b>1×</b> أو <b>1.25×</b> (أسرع). تعود إلى 1× كلما فتحت المصحف من جديد.</li>
</ul>

<h4 class="dt-h4">كيف تنزل الأصوات؟</h4>
<p>في ⚙ ← «التلاوة» ← <b>«الاستماع»</b> تختار:</p>
<ul>
<li><b>«من الإنترنت»:</b> كل آية ملف صغير يُسمع من الإنترنت، ويُحفظ ما سمعته في الجوال حتى ٢٠٠ ميغابايت، فإذا أعدت سماعه لم يحتج الإنترنت. وأثناء الاستماع يجهّز التطبيق بقية السورة: السورة كلها على الواي فاي، و٥ آيات فقط على بيانات الجوال حتى لا يستهلك باقتك. والآية التالية تُجهَّز قبل أن تنتهي التي قبلها، فلا يكون بين الآيات انقطاع.</li>
<li><b>«من جهازي»:</b> تنزّل التلاوة مرة وتسمعها بعد ذلك بلا إنترنت. تختار <b>«سورة …»</b> (السورة التي أنت فيها) أو <b>«المصحف كاملًا»</b> لهذا القارئ، ويُكتب حجم كل منهما. اضغط ⬇، فيظهر شريط تقدّم وزر ✕ لإلغاء التنزيل، ثم ✓ إذا تمّ.</li>
<li><b>«على جهازك»:</b> قائمة بكل قارئ نزّلت تلاوته وحجمها، وزر 🗑 لحذفها إذا أردت مساحة. ما نزّلته بنفسك لا يُحذف وحده أبدًا.</li>
</ul>
<p class="dt-note">إذا لم تعمل التلاوة يخبرك التطبيق بالسبب: لا اتصال (ونزّل السورة لتسمعها بلا إنترنت)، أو السورة غير موجودة بصوت هذا القارئ (فاختر قارئًا آخر).</p>

<h4 class="dt-h4">التكرار للحفظ 🔁</h4>
<ul>
<li>اختر الآية أو الآيات، ثم 🔁 في الشريط الصغير.</li>
<li><b>«المقطع كاملًا»</b>: يُعاد المقطع كله بالعدد. أو <b>«كل آية»</b>: تُعاد كل آية بالعدد قبل أن تنتقل إلى التالية.</li>
<li><b>«من»</b> و<b>«إلى»</b>: تستطيع تغييرهما، والسهمان ‹ › ينقلانك إلى سورة أخرى.</li>
<li><b>«المرات»</b>: ١، ٢، ٣ (الأصل)، ٥، ١٠، أو ∞ (بلا توقف حتى توقفه أنت). ثم اضغط ▶. ويظهر في أسفل الشاشة أين وصلت، مثل «٢/٣».</li>
</ul>

<h3 class="dt-h" id="mushaf-move">القراءة بلا تقليب، والتحكم في السرعة</h3>
<p>طريقتان تقرأ فيهما والمصحف يتحرك وحده، وكلتاهما بسرعة واحدة تُقاس <b>بعدد الكلمات في الدقيقة</b> (الأصل ٤٠ كلمة، من ١٠ إلى ١٠٠٠)، ويحفظ التطبيق السرعة التي اخترتها.</p>
<div class="shots dt-shots"><figure><img src="/assets/img/apps/mishkat/27_mushaf_auto_ar.jpg" alt="تمرير تلقائي" loading="lazy"><figcaption>تمرير تلقائي</figcaption></figure><figure><img src="/assets/img/apps/mishkat/28_mushaf_large_ar.jpg" alt="قراءة مكبّرة" loading="lazy"><figcaption>قراءة مكبّرة</figcaption></figure></div>
<div class="dt-ways">
<div class="dt-way"><div class="dt-way-h"><span>①</span>«تمرير تلقائي» ⏬</div>
<p>من الشريط السفلي. تصير الصفحات متصلة وتصعد وحدها ببطء بقدر سرعتك. ضع إصبعك على الصفحة فتقف، وارفعه فتكمل. والشاشة لا تنطفئ ما دام يعمل.</p></div>
<div class="dt-way"><div class="dt-way-h"><span>②</span>«قراءة مكبّرة» 🔍+</div>
<p>من الشريط السفلي. الآيات بخط المصحف نفسه، كبيرة جدًا، في شاشة كاملة. ولها عرضان:</p>
<ul><li><b>«أسطر تصعد»</b>: الأسطر تصعد، وشريط فاتح يبيّن السطر الذي تقرؤه.</li>
<li><b>«كلمة واحدة»</b>: كلمة واحدة في وسط الشاشة ثم التي بعدها. اسحب يسارًا للكلمة التالية، ويمينًا للسابقة.</li></ul>
<p>«إنهاء القراءة المكبّرة» يرجعك إلى صفحة المصحف عند الآية التي وصلت إليها.</p></div>
</div>
<h4 class="dt-h4">أزرار التحكم</h4>
<ul>
<li>شريط صغير عائم فيه: ✕ إنهاء، و<b>− «أبطأ»</b>، و⏸/▶، و<b>+ «أسرع»</b>، وفي القراءة المكبّرة أيضًا زر «كلمة واحدة / أسطر تصعد» و🔍− «كلمات أصغر» و🔍+ «كلمات أكبر». وبجانبها السرعة، مثل «٤٠ كلمة/د».</li>
<li>كل ضغطة على «أسرع» أو «أبطأ» تغيّر السرعة نحو الخُمس.</li>
<li><b>انقل الشريط</b> إلى أي مكان بسحبه من مقبضه ⠿. وزر ≪ يخبّئه في طرف الشاشة لسان صغير، اضغطه ليعود. ويحفظ التطبيق مكانه.</li>
<li><b>بإصبعين:</b> حرّك إصبعين على الشاشة <b>نحو اليسار لتسرع</b>، و<b>نحو اليمين لتبطئ</b>. يظهر عدّاد بإبرة مثل عدّاد السيارة، ويهتز الجوال هزة خفيفة مع كل درجة، ويختفي العدّاد بعد أن ترفع إصبعيك.</li>
</ul>
<h4 class="dt-h4">بإصبعك: أوقفها، وأسرِع، وأبطئ</h4>
<p>رسمان متحركان من صور التطبيق نفسه، والجوال مائل و«تمرير تلقائي» يعمل:</p>
<div class="ma-pair">
<div class="ma-box" data-anim="hold" aria-label="رسم متحرك: إصبع واحدة توقف الصفحة">
<div class="ma-phone"><div class="ma-screen"><div class="ma-strip"></div><span class="ma-pill"></span><i class="ma-finger"></i></div></div>
<p class="ma-say"><span data-say="0">① الصفحة تصعد وحدها (١٦٠ كلمة في الدقيقة)</span><span data-say="1">② ضع <b>إصبعًا واحدة</b> على الصفحة: تقف</span><span data-say="2">③ ارفع إصبعك: تكمل من حيث وقفت</span></p>
</div>
<div class="ma-box" data-anim="speed" aria-label="رسم متحرك: إصبعان نحو اليسار للإسراع ونحو اليمين للإبطاء">
<div class="ma-phone"><div class="ma-screen"><div class="ma-strip"></div><span class="ma-meter"></span><span class="ma-pill"></span><i class="ma-finger"></i><i class="ma-finger"></i></div></div>
<p class="ma-say"><span data-say="0">① تصعد على مهل: ١٠٠ كلمة في الدقيقة</span><span data-say="1">② <b>إصبعان معًا نحو اليسار</b>: أسرع، والإبرة تتحرك</span><span data-say="2">③ ارفعهما: تبقى السرعة الجديدة (٦٣٥)، ويختفي العدّاد</span><span data-say="3">④ <b>إصبعان نحو اليمين</b>: أبطأ</span><span data-say="4">⑤ رجعت إلى ١٠٠ كلمة في الدقيقة</span></p>
</div>
</div>
<ul>
<li><b>إصبع واحدة</b> على الصفحة توقفها ما دامت عليها، ولا تغيّر السرعة.</li>
<li><b>إصبعان</b>: كل عرض الشاشة يقطع العدّاد من أوله إلى آخره. فحركة قصيرة تغيّر قليلًا، وحركة طويلة تغيّر كثيرًا. والصفحة تبقى تتحرك وأنت تغيّر السرعة، فترى أثرها في الحال.</li>
<li>والإصبعان يعملان كذلك في «القراءة المكبّرة».</li>
</ul>
<p class="dt-note">العدّاد في الرسم هو عدّاد التطبيق نفسه، رُسم عند كل خطوة من حركة الإصبعين. وسرعة الصفحة في الرسم محسوبة كما يحسبها التطبيق، على صفحة من نحو ١٤٠ كلمة.</p>

<h3 class="dt-h" id="mushaf-look">التحكم في المظهر</h3>
<p>افتحه من ⚙ في رأس الصفحة ← قسم <b>«المصحف»</b>.</p>
<div class="shots dt-shots"><figure><img src="/assets/img/apps/mishkat/29_mushaf_look_ar.jpg" alt="إعدادات المظهر" loading="lazy"><figcaption>إعدادات المظهر</figcaption></figure><figure><img src="/assets/img/apps/mishkat/30_mushaf_tajweed_ar.jpg" alt="تجويد" loading="lazy"><figcaption>تجويد</figcaption></figure><figure><img src="/assets/img/apps/mishkat/31_mushaf_night_ar.jpg" alt="ليلي" loading="lazy"><figcaption>ليلي</figcaption></figure></div>
<ul>
<li><b>«عادي» أو «تجويد»</b>: صفحة التجويد ملوّنة بأحكامه. والزر نفسه في الشريط السفلي.</li>
<li><b>«الورق»</b>:
 <ul>
 <li><b>«يتبع التطبيق»</b> (الأصل): لون الورق والحبر والزخارف ودوائر أرقام الآيات من ألوان التطبيق التي اخترتها.</li>
 <li><b>«ليلي»</b>: صفحة داكنة وحبر فاتح، تريح العين في الظلام.</li>
 </ul>
 وزر 🌙 في رأس الصفحة يبدّل بين الليل والنهار بضغطة.</li>
<li><b>ألوان التطبيق</b> تغيّر لون صفحة المصحف أيضًا: ١٧ لونًا، لكل منها فاتح وداكن، مثل «جلدٌ ونحاس» و«مَرمَر وذهب» و«ورق أبيض» و«ورق كريمي». تختارها من إعدادات التطبيق، وتختار «حسب الجوال» أو «فاتح» أو «داكن».</li>
<li><b>«الشاشة لا تنطفئ أثناء القراءة»</b>: مطفأ في الأصل.</li>
<li><b>«إظهار معاني الكلمات على الصفحة»</b>: تتلوّن الكلمات الغريبة التي لها شرح، وتختار <b>«لونها»</b> من ستة: لون التطبيق، أو الأحمر (الأصل)، أو البرتقالي أو الأخضر أو الأزرق أو البنفسجي. وفي صفحة التجويد يوضع تحتها خط بدل اللون.</li>
<li><b>حجم خط التفسير</b>: ⚙ ← «التفسير» ← «حجم الخط»، صغير أو متوسط أو كبير. وأما صفحة المصحف فتملأ الشاشة دائمًا بخطها المطبوع.</li>
</ul>

<h3 class="dt-h">العلامات: «وقفة» و«ورد»</h3>
<ul>
<li><b>«وقفة»</b> (شريط أخضر): اختر الآية التي توقفت عندها ثم «وقفة». إذا ضغطتها مرة ثانية على الآية نفسها تُرفع. والتقليب لا يحرّكها.</li>
<li><b>«ورد»</b> (شريط ذهبي): يظهر إذا كانت لك ختمة في أداة «ختمة»، ويسجّل ما قرأت منها.</li>
<li>العلامتان تتدلّيان من رأس الصفحة، وعلى كل منهما دائرة صغيرة فيها رقم الآية. <b>اضغط الدائرة</b> فتنتقل إلى حيث تبدأ القراءة، والآية مظلّلة.</li>
<li>إذا أتممت ورد اليوم من ختمتك يقول التطبيق: «أتممتَ ورد اليوم، تقبّل الله».</li>
</ul>

<h3 class="dt-h">التفسير</h3>
<ul>
<li>اختر الآية ثم <b>«التفسير»</b>. يظهر التفسير في نصف الشاشة والصفحة ظاهرة فوقه. اسحبه لأعلى ليكبر، والسهمان ‹ › ينقلانك إلى المقطع السابق أو التالي وتنقلب الصفحة معك.</li>
<li>في أوله مربع <b>«الكلمات»</b>: معاني الكلمات الغريبة في هذه الآيات.</li>
<li><b>«التفسير الميسّر»</b> (مجمع الملك فهد) داخل التطبيق، بلا إنترنت. و<b>تفسير ابن كثير</b>: اختره، فإذا فتحت آية في جزء لم ينزل بعد اضغط «تنزيل» فينزل هذا الجزء ويبقى في جوالك، أو نزّله كاملًا من ⚙ ← «التفسير» (نحو ٣٫٧ ميغابايت)، وتستطيع حذفه هناك.</li>
</ul>

<h3 class="dt-h">معاني الكلمات (السراج في بيان غريب القرآن)</h3>
<p>إذا شغّلت «إظهار معاني الكلمات على الصفحة»، اضغط على كلمة ملوّنة فتظهر بطاقة فيها معناها من كتاب «السراج في بيان غريب القرآن» للشيخ محمد بن عبد العزيز الخضيري، وزر «التفسير ›» لتفسير الآية كلها.</p>

<h3 class="dt-h">أسئلة وأجوبة</h3>
<div class="dt-qa">
<details><summary>ضغطت على الآية فلم يحدث شيء غير ظهور الشريطين.</summary><p>الضغطة العادية تُظهر الشريطين. لتختار الآية <b>اضغط عليها مطوّلًا</b> حتى يهتز الجوال.</p></details>
<details><summary>كيف أكبّر خط المصحف؟</summary><p>أدِر الجوال أفقيًا فتملأ الصفحة عرض الشاشة. أو استعمل «قراءة مكبّرة» من الشريط السفلي، وفيها 🔍+ لتكبير الكلمات أكثر.</p></details>
<details><summary>التلاوة سريعة عليّ وأنا أحفظ.</summary><p>⚙ ← «التلاوة» ← «السرعة» ← 0.75×. واستعمل 🔁 «التكرار» لتعيد الآية عدة مرات.</p></details>
<details><summary>أريد أن أسمع التلاوة بلا إنترنت.</summary><p>⚙ ← «التلاوة» ← «الاستماع» ← «من جهازي»، ثم نزّل السورة أو المصحف كاملًا للقارئ الذي تحبه.</p></details>
<details><summary>هل يستهلك الاستماع باقة الجوال؟</summary><p>على بيانات الجوال لا يجهّز إلا ٥ آيات مقدّمًا، وما سمعته يبقى محفوظًا فلا يُنزَّل ثانية. وعلى الواي فاي يجهّز السورة كاملة.</p></details>
<details><summary>كيف أغيّر سرعة التمرير التلقائي؟</summary><p>بزرّي «أسرع» و«أبطأ» في الشريط العائم، أو بإصبعين: إلى اليسار أسرع، وإلى اليمين أبطأ.</p></details>
<details><summary>هل أحتاج الإنترنت لقراءة المصحف؟</summary><p>لا. الصفحات والتفسير الميسّر داخل التطبيق. الإنترنت للتلاوة التي لم تنزّلها، ولتفسير ابن كثير أول مرة فقط.</p></details>
</div>

<p class="dt-where">عندك فكرة تجعل المصحف أفضل؟ <a href="/suggest/?app=mishkat">اقترحها علينا</a>، بالكتابة أو بصوتك.</p>
"""

CSS_DETAILS = """
.mk .mv-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:14px 0}
@media (max-width:860px){.mk .mv-grid{grid-template-columns:1fr;max-width:320px;margin-inline:auto}}
.mk .mv-box{background:var(--card,#fff);border:1px solid rgba(0,0,0,.08);border-radius:18px;padding:10px}
.mk .mv-h{font-weight:700;text-align:center;margin-bottom:8px}
.mk .mv-phone{background:#1d1712;border-radius:22px;padding:10px 8px;box-shadow:0 6px 18px rgba(0,0,0,.18)}
.mk .mv-phone video{display:block;width:100%;aspect-ratio:432/800;border-radius:12px;background:#f6ead8}
.mk .mv-say{position:relative;min-height:3.4em;margin:10px 2px 0;font-size:15px;line-height:1.6}
.mk .mv-say span{position:absolute;inset:0;opacity:0;transition:opacity .25s}
.mk .mv-say span.on{opacity:1}
.mk .ma-box{margin:14px 0;background:var(--card,#fff);border:1px solid rgba(0,0,0,.08);border-radius:18px;padding:12px}
.mk .ma-pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media (max-width:860px){.mk .ma-pair{grid-template-columns:1fr}}
.mk .ma-phone{background:#1d1712;border-radius:22px;padding:9px 14px;box-shadow:0 6px 18px rgba(0,0,0,.18);direction:ltr}
.mk .ma-screen{position:relative;aspect-ratio:960/432;overflow:hidden;border-radius:10px;container-type:inline-size;background:#fffaee}
.mk .ma-strip{position:absolute;inset:0;background:url(/assets/img/apps/mishkat/anim/side_strip_ar.jpg) 0 0/100% auto no-repeat}
.mk .ma-meter{position:absolute;left:33.4%;top:5.6%;width:33.3%;height:47.3%;border-radius:2.5cqw;background:url(/assets/img/apps/mishkat/anim/meter_sprite_ar.jpg) 0 0/100% 900% no-repeat;box-shadow:0 3px 10px rgba(0,0,0,.22);opacity:0;transition:opacity .22s}
.mk .ma-meter.on{opacity:1}
.mk .ma-pill{position:absolute;left:.83%;top:88.9%;width:30%;height:9.26%;background:url(/assets/img/apps/mishkat/anim/pill_sprite_ar.png) 0 0/auto 900% no-repeat;filter:drop-shadow(0 2px 3px rgba(0,0,0,.2))}
.mk .ma-finger{position:absolute;width:8cqw;height:8cqw;margin:-4cqw 0 0 -4cqw;border-radius:50%;background:rgba(214,120,60,.45);border:3px solid rgba(160,70,20,.85);box-shadow:0 0 0 6px rgba(214,120,60,.18);opacity:0;transform:scale(1.4);transition:opacity .15s,transform .15s;pointer-events:none}
.mk .ma-finger.on{opacity:1;transform:scale(1)}
.mk .ma-say{position:relative;min-height:3.2em;margin:10px 4px 0;font-size:15.5px;line-height:1.6}
.mk .ma-say span{position:absolute;inset:0;opacity:0;transition:opacity .3s}
.mk .ma-say span.on{opacity:1}
.mk .ma-stage{position:relative;aspect-ratio:16/9;max-width:620px;margin:0 auto;overflow:hidden}
.mk .ma-up{position:absolute;left:50%;top:50%;height:88%;aspect-ratio:432/960;padding:1.4% 1%;border-radius:16px;background:#1d1712;box-shadow:0 6px 18px rgba(0,0,0,.18);transform:translate(-50%,-50%)}
.mk .ma-up img{display:block;width:100%;height:100%;border-radius:8px}
.mk .ma-turn.st-turning .ma-up{transition:transform 1s ease-in-out,opacity .35s ease .85s;transform:translate(-50%,-50%) rotate(-90deg) scale(1.75);opacity:0}
.mk .ma-turn.st-side .ma-up{opacity:0;transform:translate(-50%,-50%) rotate(-90deg) scale(1.75)}
.mk .ma-turn .ma-side{position:absolute;left:50%;top:50%;width:90%;transform:translate(-50%,-50%);opacity:0;padding:0;box-shadow:none;background:none}
.mk .ma-turn .ma-side .ma-screen{border:9px solid #1d1712;border-width:9px 14px;border-radius:22px;box-shadow:0 6px 18px rgba(0,0,0,.18);box-sizing:content-box}
.mk .ma-turn.st-turning .ma-side{transition:opacity .35s ease .85s;opacity:1}
.mk .ma-turn.st-side .ma-side{opacity:1}
.mk .ma-rot{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:64px;color:#c0662a;text-shadow:0 2px 6px rgba(255,255,255,.8);opacity:0;pointer-events:none}
.mk .ma-turn.st-turning .ma-rot{opacity:1;transition:opacity .2s}
.mk .ma-veil{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .25s}
.mk .ma-veil.on{opacity:1}
.mk .ma-turn .ma-pill{opacity:0;transition:opacity .25s}
.mk .ma-turn .ma-pill.on{opacity:1}
.mk .dt-shots{margin:12px 0 14px}
.mk .dt-shots figure.wide{width:auto;max-width:100%;flex:1 1 100%}
.mk .dt-shots figure.wide img{width:100%!important;max-width:100%!important;height:auto!important;aspect-ratio:auto!important;object-fit:contain!important;border-radius:14px}
.mk .dt-h4{font-size:17px;margin:16px 0 6px;color:var(--ink)}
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
            f'<script>{JS}</script>'
            f'<script src="/assets/js/mushaf-anim.js?v={_ver("assets/js/mushaf-anim.js")}" defer></script>')
    render("/apps/mishkat/",
           "Mishkat Al-Muslim (testing) — Q Apps",
           "مشكاة المسلم (تحت التجربة) — كيو آبز",
           "Mishkat Al-Muslim: the Qur'an with recitations and tafsir, adhkar and the misbaha, prayer times and qibla. In testing on Android.",
           "مشكاة المسلم: المصحف بتلاواته وتفسيره، والأذكار والمسبحة، ومواقيت الصلاة والقبلة. تحت التجربة على أندرويد.",
           page, head_extra=f"<style>{css}</style>")
    return "/apps/mishkat/"
