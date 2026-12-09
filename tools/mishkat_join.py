"""mishkat_join.py — /apps/mishkat/join/ «انضم إلى تجربة مشكاة المسلم»
(owner, 2026-12-09: «لا تفكر أن الناس تعرف كل شيء… اشرح بطريقة حلوة جدًا،
فيها صور، ولا تخلط بين الأشياء»).

First ONE question: Android or iPhone. Then only that phone's path, in three
illustrated steps: 1) send us the account email (with how to find it),
2) wait for our message (Android) / install TestFlight (iPhone), 3) join and
install. The pictures are drawn in HTML/CSS (marked «رسم توضيحي»), so no real
person's account appears in them. The request goes to /api/testers; the owner
accepts it in /admin/testers/. #android-ready / #iphone-ready (the links in
the owner's acceptance message) open step 3 directly. Arabic only."""

from mishkat_page import PLAY_TESTING, PLAY_STORE

TESTFLIGHT = "https://apps.apple.com/app/testflight/id899247664"

CSS = """
.mj{max-width:760px;margin:0 auto;direction:rtl;text-align:right}
.mj-head{display:flex;gap:16px;align-items:center;margin:6px 0 4px}
.mj-head img{width:72px;height:72px;border-radius:18px;box-shadow:0 6px 18px rgba(0,0,0,.15)}
.mj-head h1{margin:0;font-size:clamp(25px,6vw,34px);line-height:1.3}
.mj-lead{font-size:17px;color:var(--muted,#556);margin:8px 0 18px}
.mj-q{font-size:20px;font-weight:800;margin:20px 0 12px}
.mj-pick{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.mj-pick button{font:inherit;cursor:pointer;border:2px solid var(--line);background:var(--surface);border-radius:22px;padding:20px 10px;display:flex;flex-direction:column;align-items:center;gap:8px;color:inherit}
.mj-pick button b{font-size:18px}.mj-pick button small{color:var(--muted,#667)}
.mj-pick button:hover{border-color:var(--accent)}
.mj-pick button.on{border-color:var(--accent);background:var(--accent-soft,#FFE7DE)}
.mj-ico{font-size:44px;line-height:1}
.mj-path[hidden]{display:none}
.mj-step{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:18px 18px 20px;margin:18px 0;position:relative}
.mj-step h2{display:flex;align-items:center;gap:10px;font-size:20px;margin:0 0 6px}
.mj-n{flex:none;width:34px;height:34px;border-radius:50%;background:var(--accent);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:800}
.mj-step p{margin:6px 0}
.mj-how{background:var(--bg);border-radius:16px;padding:12px 14px;margin:10px 0}
.mj-how b{display:block;margin-bottom:4px}
.mj-row{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
.mj-row>div{flex:1 1 240px}
.mj-form{display:grid;gap:10px;margin-top:12px}
.mj-form[hidden]{display:none}
.mj-form button[type=submit]{font-size:17px;padding:12px 22px}
.mj-form input{font:inherit;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--bg);direction:ltr;text-align:left}
.mj-form input[name=name]{direction:rtl;text-align:right}
.mj-form .lbl{font-weight:700;font-size:15px}
.mj-form label{display:grid;gap:5px}
.mj-hp{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none;inset-inline-start:0}
.mj-form{position:relative}
.mj-ok{background:#E3F3E8;color:#1F6B3A;border-radius:16px;padding:12px 14px;font-weight:700}
.mj-ok[hidden],.mj-err[hidden]{display:none}
.mj-err{background:#FDECEA;color:#8A1C14;border-radius:12px;padding:8px 12px;font-weight:600}
.mj-wait{display:flex;gap:14px;align-items:center}
.mj-wait .mj-ico{font-size:52px}
.mj-btn{display:inline-flex;align-items:center;gap:8px;background:var(--accent);color:#fff;text-decoration:none;font-weight:800;border-radius:999px;padding:11px 22px;margin:6px 0}
.mj-btn.alt{background:var(--ink,#0F1B2D)}
.mj-note{font-size:14.5px;color:var(--muted,#667)}
.mj-accepted{background:#E3F3E8;border:2px solid #9ED3AE;color:#1F6B3A;border-radius:18px;padding:12px 16px;font-weight:800;font-size:17px;margin:14px 0}
.mj-accepted[hidden]{display:none}
.mj-dots{display:flex;gap:6px;justify-content:center;margin:12px 0 0}
/* drawn phones («رسم توضيحي») */
.mk-phone{width:210px;margin:0 auto;border:7px solid #1b1b1f;border-radius:30px;background:#fff;overflow:hidden;box-shadow:0 10px 26px rgba(0,0,0,.18);font-size:12.5px;direction:ltr;text-align:left;position:relative}
.mk-phone.rtl{direction:rtl;text-align:right}
.mk-bar{height:18px;background:#f2f2f2}
.mk-scr{padding:10px 10px 14px;min-height:250px}
.mk-cap{text-align:center;font-size:12px;color:var(--muted,#888);margin-top:6px}
.mk-tap{position:relative;outline:3px solid #FF5B2E;outline-offset:2px;border-radius:10px;animation:mkp 1.4s infinite}
.mk-tap::after{content:"👆";position:absolute;font-size:24px;bottom:-26px;right:-8px}
@keyframes mkp{50%{outline-color:rgba(255,91,46,.25)}}
.mk-search{background:#eef1f4;border-radius:20px;padding:6px 10px;color:#777;display:flex;justify-content:space-between;align-items:center}
.mk-av{width:24px;height:24px;border-radius:50%;background:#7B61FF;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700}
.mk-card{border:1px solid #e3e3e3;border-radius:14px;padding:10px;margin-top:10px;background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.08)}
.mk-mail{font-weight:700;color:#1a73e8;padding:3px 4px}
.mk-gbtn{background:#1a73e8;color:#fff;border-radius:6px;text-align:center;padding:7px;font-weight:700;margin-top:10px}
.mk-green{background:#01875f;color:#fff;border-radius:18px;text-align:center;padding:7px;font-weight:700;margin-top:10px}
.mk-blue{background:#0a84ff;color:#fff;border-radius:18px;text-align:center;padding:6px;font-weight:700}
.mk-row{display:flex;align-items:center;gap:8px;padding:7px 4px;border-bottom:1px solid #eee}
.mk-icon{width:34px;height:34px;border-radius:9px;flex:none}
.mk-gray{color:#888;font-size:11.5px}
.mk-title{font-weight:800;font-size:14px;margin:6px 0}
"""


def _phone(inner, cap, rtl=False):
    return (f'<div><div class="mk-phone{" rtl" if rtl else ""}"><div class="mk-bar"></div><div class="mk-scr">{inner}</div></div>'
            f'<div class="mk-cap">{cap} · رسم توضيحي</div></div>')


ICON = '<img class="mk-icon" src="/assets/img/apps/mishkat/icon.png" alt="">'

# Android pictures
A_FIND = _phone('''<div class="mk-search"><span>Search apps &amp; games</span><span class="mk-av mk-tap">م</span></div>
<div class="mk-card"><div style="display:flex;gap:8px;align-items:center"><span class="mk-av">م</span><div><b>محمد</b><div class="mk-mail mk-tap" style="outline-offset:1px">yourname@gmail.com</div></div></div>
<div class="mk-gray" style="margin-top:8px">Manage your Google Account</div></div>''', "متجر Google Play: اضغط صورتك، يظهر بريدك")
A_JOIN = _phone(f'''<div style="display:flex;gap:8px;align-items:center">{ICON}<b>Mishkat Al-Muslim</b></div>
<div class="mk-title">You're invited to become a tester</div><div class="mk-gray">Testers get early versions of this app…</div>
<div class="mk-gbtn mk-tap">BECOME A TESTER</div>''', "صفحة الانضمام: اضغط الزر الأزرق")
A_INSTALL = _phone(f'''<div style="display:flex;gap:8px;align-items:center">{ICON}<div><b>مشكاة المسلم</b><div class="mk-gray">Q Apps · Early access</div></div></div>
<div class="mk-green mk-tap">تثبيت</div><div class="mk-gray" style="margin-top:12px;text-align:center">بعد التثبيت تجده بين تطبيقاتك</div>''', "Google Play: اضغط «تثبيت»", rtl=True)

# iPhone pictures
I_FIND = _phone('''<div class="mk-title" style="font-size:16px">الإعدادات</div>
<div class="mk-row mk-tap" style="border-radius:10px"><span class="mk-av" style="width:34px;height:34px">م</span><div><b>محمد</b><div class="mk-gray">Apple ID, iCloud…</div></div></div>
<div class="mk-card" style="text-align:center"><span class="mk-av" style="width:40px;height:40px">م</span><div><b>محمد</b></div><div class="mk-mail">yourname@icloud.com</div></div>''', "الإعدادات: اضغط اسمك، يظهر بريدك", rtl=True)
I_TF = _phone('''<div style="display:flex;gap:8px;align-items:center"><span class="mk-icon" style="background:linear-gradient(135deg,#29a8ff,#0a5bd8)"></span><div><b>TestFlight</b><div class="mk-gray">Apple</div></div></div>
<div class="mk-blue mk-tap" style="width:70px;margin:12px 0 0 auto">Get</div>
<div class="mk-gray" style="margin-top:14px">تطبيق من Apple نفسها، مجاني</div>''', "App Store: ثبّت TestFlight")
I_INVITE = _phone(f'''<div class="mk-gray">From: TestFlight</div><div class="mk-title">Mishkat Al-Muslim is ready to test</div>
<div class="mk-blue mk-tap">View in TestFlight</div>
<div class="mk-card"><div style="display:flex;gap:8px;align-items:center">{ICON}<b>Mishkat Al-Muslim</b></div><div class="mk-blue" style="margin-top:8px">Accept</div><div class="mk-blue" style="margin-top:6px">Install</div></div>''', "رسالة Apple ثم TestFlight")


def _form(platform, label, ph):
    return f'''<form class="mj-form" data-mj-form data-platform="{platform}" novalidate>
  <label><span class="lbl">{label}</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="{ph}" required></label>
  <label><span class="lbl">اسمك (اختياري)</span><input name="name" type="text" maxlength="80" autocomplete="name"></label>
  <input class="mj-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  <div data-mj-ts></div>
  <p class="mj-err" data-mj-err hidden></p>
  <button class="mj-btn" type="submit" style="border:0;cursor:pointer;justify-content:center">أرسل الطلب</button>
</form>
<div class="mj-ok" data-mj-ok hidden>✓ وصل طلبك. سنضيف بريدك ونرسل لك رسالة، غالبًا خلال يوم. بعدها اتّبع الخطوة ٣ أدناه.</div>'''


def build_page(render, crumbs, sitekey):
    android = f'''<div class="mj-path" data-mj-path="android" hidden>
  <div class="mj-accepted" data-mj-accepted hidden>✓ قُبل طلبك — اتّبع الخطوة ٣ الآن.</div>
  <div class="mj-step"><h2><span class="mj-n">١</span>أرسل لنا بريد حساب Google الذي في جوالك</h2>
    <div class="mj-row"><div>
      <div class="mj-how"><b>لا تعرف بريدك؟</b>افتح تطبيق <b style="display:inline">متجر Google Play</b>، واضغط <b style="display:inline">صورتك</b> في أعلى الشاشة، فيظهر بريدك تحت اسمك.</div>
      {_form("android", "بريد حساب Google", "name@gmail.com")}
    </div>{A_FIND}</div>
  </div>
  <div class="mj-step"><h2><span class="mj-n">٢</span>انتظر رسالتنا</h2>
    <div class="mj-wait"><span class="mj-ico">✉️</span><p>نضيف بريدك إلى قائمة المختبرين في Google Play، ثم نرسل لك رسالة. لا تستطيع التحميل قبل ذلك، حتى لو كان معك الرابط.</p></div>
  </div>
  <div class="mj-step" id="android-ready"><h2><span class="mj-n">٣</span>بعد رسالتنا: انضم ثم حمّل</h2>
    <div class="mj-row"><div>
      <p><b>أ.</b> افتح صفحة الانضمام <b>من جوالك</b>، واضغط الزر الأزرق <b dir="ltr">BECOME A TESTER</b>.</p>
      <a class="mj-btn" href="{PLAY_TESTING}" target="_blank" rel="noopener">افتح صفحة الانضمام</a>
      <p class="mj-note">افتحها بحساب Google نفسه الذي أرسلت بريده.</p>
    </div>{A_JOIN}</div>
    <div class="mj-row" style="margin-top:16px"><div>
      <p><b>ب.</b> ثم افتح التطبيق في Google Play واضغط <b>«تثبيت»</b>.</p>
      <a class="mj-btn alt" href="{PLAY_STORE}" target="_blank" rel="noopener">حمّل من Google Play</a>
    </div>{A_INSTALL}</div>
  </div>
</div>'''
    iphone = f'''<div class="mj-path" data-mj-path="ios" hidden>
  <div class="mj-accepted" data-mj-accepted hidden>✓ قُبل طلبك — اتّبع الخطوتين ٢ و٣ الآن.</div>
  <div class="mj-how" style="border:1px dashed var(--line)"><b>نسخة الآيفون تُجهَّز الآن.</b>سجّل بريدك اليوم، ونرسل لك الدعوة حين تجهز إن شاء الله.</div>
  <div class="mj-step"><h2><span class="mj-n">١</span>أرسل لنا بريد Apple ID</h2>
    <div class="mj-row"><div>
      <div class="mj-how"><b>لا تعرف بريدك؟</b>افتح <b style="display:inline">الإعدادات</b>، واضغط <b style="display:inline">اسمك</b> في أعلى الشاشة، فيظهر بريدك تحت اسمك.</div>
      {_form("ios", "بريد Apple ID", "name@icloud.com")}
    </div>{I_FIND}</div>
  </div>
  <div class="mj-step"><h2><span class="mj-n">٢</span>ثبّت تطبيق TestFlight</h2>
    <div class="mj-row"><div>
      <p>TestFlight تطبيق مجاني من Apple، تُجرَّب به التطبيقات قبل نزولها في المتجر.</p>
      <a class="mj-btn alt" href="{TESTFLIGHT}" target="_blank" rel="noopener">TestFlight في App Store</a>
    </div>{I_TF}</div>
  </div>
  <div class="mj-step" id="iphone-ready"><h2><span class="mj-n">٣</span>افتح دعوة Apple</h2>
    <div class="mj-row"><div>
      <p>تصلك رسالة من <b>TestFlight</b> على بريدك. افتحها من الآيفون واضغط <b dir="ltr">View in TestFlight</b>، ثم <b dir="ltr">Accept</b>، ثم <b dir="ltr">Install</b>.</p>
      <p class="mj-note">لم تجد الرسالة؟ انظر في «البريد غير الهام».</p>
    </div>{I_INVITE}</div>
  </div>
</div>'''
    body = f'''{crumbs([("Home","الرئيسية","/"),("Mishkat Al-Muslim","مشكاة المسلم","/apps/mishkat/"),("Join the test","انضم إلى التجربة",None)])}
<section class="section"><div class="container"><div class="mj" lang="ar" dir="rtl" data-mj data-sitekey="{sitekey}">
  <div class="mj-head"><img src="/assets/img/apps/mishkat/icon.png" alt=""><div><h1>انضم إلى تجربة مشكاة المسلم</h1></div></div>
  <p class="mj-lead">التجربة مغلقة: نضيف بريدك أولًا، ثم تستطيع التحميل. ثلاث خطوات سهلة.</p>
  <p class="mj-q">ما نوع جوالك؟</p>
  <div class="mj-pick">
    <button type="button" data-mj-pick="android"><span class="mj-ico">🤖</span><b>سامسونج أو أي أندرويد</b><small>من Google Play</small></button>
    <button type="button" data-mj-pick="ios"><span class="mj-ico">📱</span><b>آيفون</b><small>من TestFlight</small></button>
  </div>
  {android}
  {iphone}
  <p class="mj-note" style="margin-top:22px">واجهتك مشكلة في الانضمام؟ <a href="/apps/mishkat/report/?cat=app">أخبرنا</a>. ونحفظ بريدك لنضيفك إلى التجربة فقط، انظر <a href="/privacy/#messages">الخصوصية</a>.</p>
</div></div></section>'''
    head = (f"<style>{CSS}</style>\n"
            + ('<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>\n' if sitekey else "")
            + '<script src="/assets/js/join.js?v=JOINV" defer></script>')
    return body, head
