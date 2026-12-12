"""mishkat_calendar.py — /apps/mishkat/ideas/calendar/ (owner, 2026-12-12):
the «التقويم» tool proposal, published for the user who suggested it so he can
read it and send his notes before it is built. The page body is
tools/mishkat/calendar_ar.html (generated in the masbahati repo with the
owner's proposal, minus the decisions); its styles are scoped under .mk.
Arabic only, not in the sitemap (noindex)."""
import os
import re

from mishkat_page import _scope_css

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "mishkat", "calendar_ar.html")

EXTRA = """
.mk{font-family:Tj,Tahoma,sans-serif;padding-bottom:30px}
.mk .phone{font-family:Tj,Tahoma,sans-serif}
"""


def build_page(render, crumbs):
    src = open(SRC, encoding="utf-8").read()
    css = _scope_css(re.search(r"<style>(.*?)</style>", src, re.S).group(1)).replace("'Haradh',", "Tj,") + EXTRA
    body = re.search(r"<body>(.*?)</body>", src, re.S).group(1)
    page = (crumbs([("Home", "الرئيسية", "/"), ("Apps", "التطبيقات", "/apps/"),
                    ("Mishkat Al-Muslim", "مشكاة المسلم", "/apps/mishkat/"), ("Calendar", "التقويم", None)])
            + f'<div class="mk" lang="ar" dir="rtl">{body}</div>')
    render("/apps/mishkat/ideas/calendar/",
           "Calendar tool — Mishkat Al-Muslim",
           "أداة «التقويم» — مشكاة المسلم",
           "The calendar tool: Umm al-Qura, sighting and Gregorian, with the moon.",
           "أداة التقويم: أم القرى والرؤية والميلادي، والقمر كما هو.",
           page, head_extra=f'<style>{css}</style>\n<meta name="robots" content="noindex">')
    return None
