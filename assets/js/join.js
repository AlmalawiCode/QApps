/* join.js — /apps/mishkat/join/ «انضم إلى تجربة مشكاة المسلم» (2026-12-09).
   One question first (Android or iPhone), then only that phone's path.
   The request (account email) goes to /api/testers; nobody is added until
   the owner accepts it in /admin/testers/. #android-ready / #iphone-ready
   (links in the owner's acceptance message) open step 3 directly. */
(function () {
  "use strict";
  var root = document.querySelector("[data-mj]");
  if (!root) return;
  var siteKey = root.getAttribute("data-sitekey") || "";
  var t0 = Date.now();
  var widgets = {};   // platform -> {id, token}

  function pick(platform, scrollTo) {
    root.querySelectorAll("[data-mj-pick]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-mj-pick") === platform);
    });
    root.querySelectorAll("[data-mj-path]").forEach(function (p) {
      p.hidden = p.getAttribute("data-mj-path") !== platform;
    });
    renderWidget(platform);
    var path = root.querySelector('[data-mj-path="' + platform + '"]');
    var target = scrollTo ? root.querySelector(scrollTo) : path;
    if (target) setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
  }
  function renderWidget(platform) {
    if (!siteKey || widgets[platform]) return;
    var slot = root.querySelector('[data-mj-path="' + platform + '"] [data-mj-ts]');
    if (!slot) return;
    (function wait(n) {
      if (!window.turnstile) return n > 0 && setTimeout(function () { wait(n - 1); }, 300);
      widgets[platform] = { token: "" };
      widgets[platform].id = window.turnstile.render(slot, {
        sitekey: siteKey, language: "ar", size: "flexible",
        callback: function (t) { widgets[platform].token = t; },
        "expired-callback": function () { widgets[platform].token = ""; }
      });
    })(40);
  }
  root.querySelectorAll("[data-mj-pick]").forEach(function (b) {
    b.addEventListener("click", function () { pick(b.getAttribute("data-mj-pick")); });
  });

  root.querySelectorAll("[data-mj-form]").forEach(function (form) {
    var platform = form.getAttribute("data-platform");
    var err = form.querySelector("[data-mj-err]");
    var ok = form.parentNode.querySelector("[data-mj-ok]");
    var btn = form.querySelector('button[type="submit"]');
    function fail(msg) { err.textContent = msg; err.hidden = false; }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      err.hidden = true;
      var email = form.elements.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {
        form.elements.email.focus();
        return fail("اكتب البريد كاملًا، مثل: name@gmail.com");
      }
      var w = widgets[platform];
      if (!w || !w.token) return fail("لحظة — نتحقق أنك لست روبوتًا، ثم اضغط «أرسل الطلب» مرة أخرى.");
      btn.disabled = true;
      fetch("/api/testers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          app: "mishkat", platform: platform, email: email, name: form.elements.name.value,
          website: form.elements.website.value, t: Date.now() - t0, token: w.token
        })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { return { code: r.status, d: d }; });
      }).then(function (res) {
        btn.disabled = false;
        if (window.turnstile && w.id != null) try { window.turnstile.reset(w.id); w.token = ""; } catch (x) {}
        if (res.code === 200 && res.d.ok) {
          form.hidden = true;
          if (res.d.already) {
            ok.textContent = res.d.status === "notified" || res.d.status === "accepted"
              ? "✓ بريدك مسجّل وقد قُبل. اتّبع الخطوة ٣ أدناه."
              : "✓ طلبك وصلنا من قبل، ونحن نعمل عليه. سنرسل لك رسالة قريبًا.";
          }
          ok.hidden = false;
          return;
        }
        var e2 = res.d.error;
        if (e2 === "email") return fail("هذا البريد غير صحيح. اكتبه كاملًا، مثل: name@gmail.com");
        if (e2 === "rate_limited") return fail("أرسلت عدة طلبات اليوم. حاول غدًا إن شاء الله.");
        if (e2 === "busy") return fail("طلبات كثيرة اليوم. حاول غدًا إن شاء الله.");
        if (e2 === "bot_check") return fail("تعذّر التأكد أنك لست روبوتًا. حاول مرة أخرى.");
        fail("تعذّر الإرسال الآن. حاول مرة أخرى بعد قليل.");
      }).catch(function () {
        btn.disabled = false;
        fail("لا اتصال الآن. تأكد من الإنترنت وحاول مرة أخرى.");
      });
    });
  });

  // Links from the acceptance message.
  var h = location.hash;
  if (h === "#android-ready" || h === "#iphone-ready") {
    var pf = h === "#android-ready" ? "android" : "ios";
    var path = root.querySelector('[data-mj-path="' + pf + '"]');
    path.querySelector("[data-mj-accepted]").hidden = false;
    pick(pf, h);
  }
})();
