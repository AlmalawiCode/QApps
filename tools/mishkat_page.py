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


def build_page(render, crumbs):
    src = open(SRC, encoding="utf-8").read()
    css = _scope_css(re.search(r"<style>(.*?)</style>", src, re.S).group(1))
    body = re.search(r"<body>(.*?)<footer", src, re.S).group(1)

    body = body.replace('<header class="hero">', '<div class="hero">').replace("</div></header>", "</div></div>", 1)
    body = body.replace('src="../graphics/icon-512.png"', 'src="/assets/img/apps/mishkat/icon.png"')
    body = re.sub(r'src="\.\./\.\./marketing/ar/screenshots/android/([0-9a-z_]+)\.jpg"',
                  r'src="/assets/img/apps/mishkat/\1.jpg" loading="lazy"', body)
    body = body.replace('<div class="badge">نسخة تجريبية للمختبرين</div>',
                        '<div class="badge">🧪 تحت التجربة</div>')
    test = f'''<div class="test"><b>نسخة تجريبية للمنضمين إلى التجربة فقط</b>
<p>التطبيق الآن في مرحلة التجربة على أندرويد. إن كنت ممن انضموا إلى التجربة، فاضغط «انضم إلى التجربة» مرة واحدة، ثم «حمّل من Google Play».</p>
<div class="acts"><a class="btn" href="{PLAY_TESTING}" target="_blank" rel="noopener">١. انضم إلى التجربة</a>
<a class="btn2" href="{PLAY_STORE}" target="_blank" rel="noopener">٢. حمّل من Google Play</a></div>
<div class="soon">الآيفون: قريبًا إن شاء الله.</div></div>'''
    body = body.replace('</p>\n</div>\n<div class="phones">', '</p>\n' + test + '\n</div>\n<div class="phones">', 1)
    if test not in body:
        body = re.sub(r'(<p class="lead">.*?</p>)', lambda m: m.group(1) + test, body, count=1, flags=re.S)
    body = re.sub(r'<div class="steps">.*?</div>\s*</div>\s*<a class="btn"[^>]*>[^<]*</a>',
                  '<div class="acts"><a class="btn" href="/apps/mishkat/report/">🛠️ أبلغ عن مشكلة</a>'
                  '<a class="btn2" href="/suggest/?app=mishkat">💡 اقترح فكرة أو أداة</a></div>',
                  body, count=1, flags=re.S)
    body += ('<section><div class="wrap" style="text-align:center;color:var(--muted);font-size:15px">'
             'مشكاة المسلم · تنشره Q Apps · <a href="/privacy/mishkat/ar/">سياسة الخصوصية</a></div></section>')

    page = (f'{crumbs([("Home","الرئيسية","/"),("Apps","التطبيقات","/apps/"),("Mishkat Al-Muslim","مشكاة المسلم",None)])}'
            f'<div class="mk" lang="ar" dir="rtl">{body}</div>')
    render("/apps/mishkat/",
           "Mishkat Al-Muslim (testing) — Q Apps",
           "مشكاة المسلم (تحت التجربة) — كيو آبز",
           "Mishkat Al-Muslim: the Qur'an with recitations and tafsir, adhkar and the misbaha, prayer times and qibla. In testing on Android.",
           "مشكاة المسلم: المصحف بتلاواته وتفسيره، والأذكار والمسبحة، ومواقيت الصلاة والقبلة. تحت التجربة على أندرويد.",
           page, head_extra=f"<style>{css}</style>")
    return "/apps/mishkat/"
