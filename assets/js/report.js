/* report.js — «الإبلاغ عن مشكلة» (/apps/mishkat/report/, owner 2026-12-09).
   1) the visitor picks the part of the app; 2) the known problems of that
   part come from /api/issues (the owner writes them in /admin/) and he can
   say «هذه مشكلتي»; 3) if his problem is not there, he describes it in
   writing or by voice (optional screenshot) and it goes to /api/feedback as
   a "problem" with its category and the phone's name.
   ?cat=<id> opens a part directly (e.g. ?cat=adhan). */
(function () {
  "use strict";

  var APP = "mishkat";
  var root = document.querySelector(".rp");
  if (!root) return;
  var form = root.querySelector("[data-rp-form]");
  var siteKey = form.getAttribute("data-sitekey") || "";
  var status = form.querySelector("[data-fb-status]");
  var submit = form.querySelector("[data-fb-submit]");
  var t0 = Date.now();
  var cat = null;          // {id, ar, en, icon}
  var issues = null;       // from /api/issues, loaded once

  function lang() { return document.documentElement.getAttribute("data-lang") === "ar" ? "ar" : "en"; }
  function T(en, ar) { return lang() === "ar" ? ar : en; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function show(msg, kind) {
    status.textContent = msg;
    status.className = "fb-status" + (kind ? " " + kind : "");
    status.hidden = !msg;
  }
  function placeholders() {
    root.querySelectorAll("[data-ph-en]").forEach(function (el) {
      el.placeholder = T(el.getAttribute("data-ph-en"), el.getAttribute("data-ph-ar"));
    });
    if (cat) root.querySelectorAll("[data-rp-cat-name]").forEach(function (el) { el.textContent = T(cat.en, cat.ar); });
  }
  new MutationObserver(placeholders).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
  placeholders();

  function step(n) {
    root.querySelectorAll("[data-rp-step]").forEach(function (el) {
      el.hidden = el.getAttribute("data-rp-step") !== String(n);
    });
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---- 1. the part of the app -------------------------------------------
  // A light tree (owner, 2026-12-09): one line per problem; a tap opens its
  // details. Open problems first, fixed ones folded into one group; long
  // lists show PAGE lines and «more»; a search box filters by words.
  var PAGE = 8;
  var CATS = {};
  root.querySelectorAll(".rp-cat").forEach(function (b) {
    CATS[b.getAttribute("data-cat")] = { ar: b.getAttribute("data-ar-name"), en: b.getAttribute("data-en-name"), icon: b.querySelector("i").textContent };
  });
  function loadIssues() {
    if (issues) return Promise.resolve(issues);
    return fetch("/api/issues?app=" + APP).then(function (r) { return r.json(); })
      .then(function (d) { issues = (d && d.issues) || []; return issues; })
      .catch(function () { return []; });
  }
  // Arabic-friendly matching: no tashkeel, one alef, ى=ي, ة=ه.
  function norm(t) {
    return String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  }
  function match(x, q) {
    if (!q) return true;
    var hay = norm(x.title + " " + (x.workaround || ""));
    return norm(q).split(/\s+/).filter(Boolean).every(function (w) { return hay.indexOf(w) >= 0; });
  }
  function item(x, withCat) {
    var fixed = x.status === "fixed";
    var st = fixed
      ? '<span class="rp-st fixed">✓ ' + T("Fixed", "حُلّت") + (x.fixed_in ? " " + T("in version ", "في الإصدار ") + esc(x.fixed_in) : "") + "</span>"
      : '<span class="rp-st working">⏳ ' + T("We are working on it", "نعمل عليها") + "</span>";
    var work = x.workaround
      ? '<p class="rp-work"><b>' + (fixed ? T("What to do: ", "ماذا تفعل: ") : T("Until it is fixed: ", "حتى الإصلاح: ")) + "</b>" + esc(x.workaround) + "</p>"
      : "";
    var c = CATS[x.category];
    return '<details class="rp-item"><summary><i class="rp-dot' + (fixed ? " fixed" : "") + '"></i><span dir="auto">' + esc(x.title) + "</span>" +
      (withCat && c ? '<small class="rp-cat-tag">' + c.icon + " " + esc(T(c.en, c.ar)) + "</small>" : "") + "</summary>" +
      '<div class="rp-body">' + st + work +
      '<button type="button" class="rp-mine" data-rp-mine="' + x.id + '">' + T("Yes, this is my problem", "نعم، هذه مشكلتي") + "</button></div></details>";
  }
  function list(items, withCat) {
    if (!items.length) return "";
    var head = items.slice(0, PAGE).map(function (x) { return item(x, withCat); }).join("");
    var rest = items.slice(PAGE).map(function (x) { return item(x, withCat); }).join("");
    return '<div class="rp-list">' + head +
      (rest ? '<div hidden data-rp-rest>' + rest + '</div><button type="button" class="rp-more" data-rp-more>' +
        T("Show " + (items.length - PAGE) + " more", "عرض " + (items.length - PAGE) + " أخرى") + "</button>" : "") + "</div>";
  }
  function tree(items, q, withCat) {
    var open = items.filter(function (x) { return x.status !== "fixed" && match(x, q); });
    var fixed = items.filter(function (x) { return x.status === "fixed" && match(x, q); });
    return list(open, withCat) +
      (fixed.length ? '<details class="rp-group"' + (q || !open.length ? " open" : "") + '><summary>✓ ' +
        T("Fixed problems", "مشكلات حُلّت") + " (" + fixed.length + ")</summary>" + list(fixed, withCat) + "</details>" : "");
  }
  root.addEventListener("click", function (e) {
    var m = e.target.closest("[data-rp-more]");
    if (!m) return;
    m.previousElementSibling.hidden = false;
    m.remove();
  });

  // counts next to each part, and the search over all parts
  loadIssues().then(function (all) {
    root.querySelectorAll("[data-count-for]").forEach(function (el) {
      var n = all.filter(function (x) { return x.category === el.getAttribute("data-count-for"); }).length;
      el.textContent = n ? String(n) : "";
    });
  });
  var allSearch = root.querySelector("[data-rp-search-all]");
  var results = root.querySelector("[data-rp-results]");
  var browse = root.querySelector("[data-rp-browse]");
  allSearch.addEventListener("input", function () {
    var q = allSearch.value.trim();
    browse.hidden = !!q;
    results.hidden = !q;
    if (!q) return;
    loadIssues().then(function (all) {
      var html = tree(all, q, true);
      results.innerHTML = html || '<p class="rp-none">' + T("Nothing found.", "لم نجد شيئًا.") + "</p>";
      results.innerHTML += '<div class="rp-newbar"><span>' + T("Not on the list?", "لم تجد مشكلتك؟") +
        '</span><button type="button" class="btn btn-accent" data-rp-pick>' + T("Choose the part and report it", "اختر الجزء وأبلغ عنها") + "</button></div>";
    });
  });
  results.addEventListener("click", function (e) {
    if (!e.target.closest("[data-rp-pick]")) return;
    allSearch.value = "";
    browse.hidden = false;
    results.hidden = true;
  });

  var catSearch = root.querySelector("[data-rp-search]");
  function drawCat() {
    var box = root.querySelector("[data-rp-issues]");
    loadIssues().then(function (all) {
      var mine = all.filter(function (x) { return x.category === cat.id; });
      root.querySelector("[data-rp-none]").hidden = mine.length > 0;
      catSearch.hidden = mine.length < 6;
      box.innerHTML = tree(mine, catSearch.value.trim(), false) ||
        (mine.length ? '<p class="rp-none">' + T("Nothing found.", "لم نجد شيئًا.") + "</p>" : "");
    });
  }
  catSearch.addEventListener("input", drawCat);
  function choose(btn) {
    cat = {
      id: btn.getAttribute("data-cat"),
      ar: btn.getAttribute("data-ar-name"),
      en: btn.getAttribute("data-en-name"),
      icon: btn.querySelector("i").textContent
    };
    root.querySelectorAll("[data-rp-cat-icon]").forEach(function (el) { el.textContent = cat.icon; });
    placeholders();
    catSearch.value = "";
    root.querySelector("[data-rp-issues]").innerHTML = '<p class="fineprint">' + T("Loading…", "جارٍ التحميل…") + "</p>";
    step(2);
    drawCat();
  }
  root.querySelectorAll(".rp-cat").forEach(function (b) { b.addEventListener("click", function () { choose(b); }); });
  root.querySelectorAll("[data-rp-back]").forEach(function (b) {
    b.addEventListener("click", function () { show(""); step(b.getAttribute("data-rp-back")); });
  });

  // ---- 2. «هذه مشكلتي» or a new report ---------------------------------
  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-rp-mine]");
    if (!b) return;
    b.disabled = true;
    fetch("/api/issues", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: Number(b.getAttribute("data-rp-mine")) })
    }).catch(function () {});
    root.querySelector("[data-rp-thanks-new]").hidden = true;
    root.querySelector("[data-rp-thanks-known]").hidden = false;
    step(4);
  });
  root.querySelector("[data-rp-new]").addEventListener("click", function () { step(3); });

  // The phone's name, when the browser tells it without asking (Chrome on
  // Android: userAgentData). The visitor can correct it.
  var deviceField = form.elements.device;
  // Opened from inside the app («أبلغ عن مشكلة»): the app sends its version
  // and the phone, so the tester is not asked for them.
  var Q = new URLSearchParams(location.search);
  var fromApp = {
    v: (Q.get("v") || "").replace(/[^0-9A-Za-z.+-]/g, "").slice(0, 20),
    device: (Q.get("device") || "").slice(0, 80),
    platform: /^(ios|android)$/.test(Q.get("platform") || "") ? Q.get("platform") : null
  };
  if (fromApp.device) deviceField.value = fromApp.device;
  try {
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
      navigator.userAgentData.getHighEntropyValues(["model", "platformVersion"]).then(function (v) {
        if (deviceField.value) return;
        var parts = [];
        if (v.model) parts.push(v.model);
        if (v.platform === "Android" && v.platformVersion) parts.push("Android " + v.platformVersion.split(".")[0]);
        else if (v.platform) parts.push(v.platform);
        deviceField.value = parts.join(" · ");
      }).catch(function () {});
    } else if (/iPhone|iPad/.test(navigator.userAgent)) {
      var m = navigator.userAgent.match(/OS (\d+)_/);
      if (!deviceField.value) deviceField.value = (/iPad/.test(navigator.userAgent) ? "iPad" : "iPhone") + (m ? " · iOS " + m[1] : "");
    }
  } catch (x) {}

  // ---- 3. pictures and voice (same limits as /suggest/) ----------------
  var MAX_IMAGES = 3, MAX_SIDE = 1600, MAX_IMAGE_BYTES = 2 * 1024 * 1024, MAX_SECONDS = 600;
  var images = [], voice = null;
  var thumbs = form.querySelector("[data-fb-thumbs]");
  var picker = form.querySelector("[data-fb-images]");
  var recBtn = form.querySelector("[data-fb-rec]");
  var recLabel = form.querySelector("[data-fb-rec-label]");
  var voiceBox = form.querySelector("[data-fb-voice]");
  var voiceTime = form.querySelector("[data-fb-time]");
  var voiceDot = form.querySelector("[data-fb-dot]");
  var voiceAudio = form.querySelector("[data-fb-audio]");

  function shrink(file) {
    return new Promise(function (resolve) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        var g = c.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        (function tryQ(q) {
          c.toBlob(function (b) {
            if (b && b.size > MAX_IMAGE_BYTES && q > 0.4) return tryQ(q - 0.2);
            resolve(b && b.size <= MAX_IMAGE_BYTES ? b : null);
          }, "image/jpeg", q);
        })(0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }
  function drawThumbs() {
    thumbs.innerHTML = "";
    images.forEach(function (im, i) {
      var d = document.createElement("div");
      d.className = "fb-thumb";
      d.innerHTML = '<img alt=""><button class="fb-x" type="button" aria-label="Delete">✕</button>';
      d.querySelector("img").src = im.url;
      d.querySelector("button").addEventListener("click", function () {
        URL.revokeObjectURL(im.url);
        images.splice(i, 1);
        drawThumbs();
      });
      thumbs.appendChild(d);
    });
  }
  picker.addEventListener("change", function () {
    var list = Array.prototype.slice.call(picker.files || []);
    picker.value = "";
    if (images.length + list.length > MAX_IMAGES) show(T("Up to 3 pictures.", "حتى ٣ صور فقط."), "warn");
    list = list.slice(0, MAX_IMAGES - images.length);
    Promise.all(list.map(shrink)).then(function (blobs) {
      blobs.forEach(function (b) { if (b) images.push({ blob: b, url: URL.createObjectURL(b) }); });
      drawThumbs();
    });
  });

  var rec = null, recTimer = null, recStart = 0;
  function fmt(sec) { return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); }
  function setRecLabel(on) {
    recLabel.innerHTML = on
      ? '<span data-en>Stop recording</span><span data-ar>أوقف التسجيل</span>'
      : '<span data-en>Say it in your voice</span><span data-ar>قلها بصوتك</span>';
    recBtn.firstChild.nodeValue = on ? "⏹ " : "🎙️ ";
  }
  function stopRec() { if (rec && rec.state !== "inactive") rec.stop(); }
  function clearVoice() {
    if (voiceAudio.src) URL.revokeObjectURL(voiceAudio.src);
    voice = null;
    voiceAudio.removeAttribute("src");
    voiceAudio.hidden = true;
    voiceBox.hidden = true;
  }

  // A clear message right under the record button (not far below near «أرسل»), and a busy look while the
  // browser opens the microphone or waits for the permission question (owner rule: show waiting at once).
  var micMsg = document.createElement("p");
  micMsg.className = "fb-mic-msg";
  micMsg.hidden = true;
  voiceBox.parentNode.insertBefore(micMsg, voiceBox.nextSibling);
  function micSay(en, ar, kind) {
    micMsg.textContent = en ? T(en, ar) : "";
    micMsg.hidden = !en;
    micMsg.className = "fb-mic-msg" + (kind ? " " + kind : "");
  }
  function micBusy(on) {
    recBtn.disabled = on;
    recBtn.classList.toggle("is-busy", on);
    if (on) {
      recLabel.innerHTML = '<span class="fb-spin" aria-hidden="true"></span><span data-en>Opening the microphone…</span><span data-ar>جارٍ فتح الميكروفون…</span>';
      recBtn.firstChild.nodeValue = "";
    }
  }
  function micError(err) {
    var n = (err && err.name) || "";
    if (n === "NotAllowedError" || n === "SecurityError" || n === "PermissionDeniedError")
      return micSay("The microphone is not allowed. Allow it for this site in the browser settings (the lock icon next to the address), then tap again — or write instead.",
                    "لم يُسمح بالميكروفون. اسمح به لهذا الموقع من إعدادات المتصفح (رمز القفل بجانب العنوان) ثم اضغط مرة أخرى، أو اكتب بدلًا من ذلك.");
    if (n === "NotFoundError" || n === "DevicesNotFoundError" || n === "OverconstrainedError")
      return micSay("No microphone was found on this device. Connect one, or write instead.",
                    "لم نجد ميكروفونًا في هذا الجهاز. وصّل ميكروفونًا، أو اكتب بدلًا من ذلك.");
    if (n === "NotReadableError" || n === "TrackStartError" || n === "AbortError")
      return micSay("The microphone is busy with another app (a call or a recording). Close it and tap again.",
                    "الميكروفون مشغول ببرنامج آخر (مكالمة أو تسجيل). أغلقه ثم اضغط مرة أخرى.");
    micSay("The recording could not start in this browser. Open the page in Safari or Chrome, or write instead.",
           "تعذّر بدء التسجيل في هذا المتصفح. افتح الصفحة في Safari أو Chrome، أو اكتب بدلًا من ذلك.");
  }
  var canRecord = !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  // The button stays even where recording is impossible: a tap then says why, instead of a missing button.
  recBtn.addEventListener("click", function () {
    if (rec && rec.state === "recording") return stopRec();
    if (recBtn.disabled) return;
    clearVoice();
    micSay("");
    if (!canRecord) return micError(null); // e.g. an app's own browser (WhatsApp, Instagram) or a very old one
    micBusy(true);
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      micBusy(false);
      setRecLabel(false);
      var types = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
      var type = types.filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
      var opts = { audioBitsPerSecond: 32000 };
      if (type) opts.mimeType = type;
      var chunks = [];
      try { rec = new MediaRecorder(stream, opts); }
      catch (x) { rec = new MediaRecorder(stream); type = ""; } // some Safari versions refuse the options
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        clearInterval(recTimer);
        stream.getTracks().forEach(function (t) { t.stop(); });
        var seconds = Math.min(MAX_SECONDS, Math.round((Date.now() - recStart) / 1000));
        var mime = rec.mimeType || type || "audio/webm";
        var blob = new Blob(chunks, { type: mime });
        rec = null;
        setRecLabel(false);
        voiceDot.classList.add("off");
        if (!blob.size || seconds < 1) { voiceBox.hidden = true; return; }
        voice = { blob: blob, seconds: seconds, ext: /mp4/.test(mime) ? "m4a" : (/ogg/.test(mime) ? "ogg" : "webm") };
        voiceTime.textContent = fmt(seconds);
        voiceAudio.src = URL.createObjectURL(blob);
        voiceAudio.hidden = false;
        voice.heard = false;
        recLabel.innerHTML = '<span data-en>Record again</span><span data-ar>أعد التسجيل</span>';
        recBtn.firstChild.nodeValue = "🎙️ ";
        micSay("▶ Listen to your recording before sending: tap play. Not right? Tap «Record again» or ✕.",
               "▶ استمع إلى تسجيلك قبل الإرسال: اضغط زر التشغيل. لم يعجبك؟ اضغط «أعد التسجيل» أو ✕.", "info");
      };
      recStart = Date.now();
      rec.start(1000);
      setRecLabel(true);
      voiceBox.hidden = false;
      voiceDot.classList.remove("off");
      voiceAudio.hidden = true;
      voiceTime.textContent = "0:00";
      recTimer = setInterval(function () {
        var sec = Math.round((Date.now() - recStart) / 1000);
        voiceTime.textContent = fmt(Math.min(sec, MAX_SECONDS));
        if (sec >= MAX_SECONDS) stopRec();
      }, 500);
    }).catch(function (err) {
      micBusy(false);
      setRecLabel(false);
      stopRec();
      voiceBox.hidden = true;
      micError(err);
    });
  });
  form.querySelector("[data-fb-voice-del]").addEventListener("click", function () { stopRec(); clearVoice(); micSay(""); setRecLabel(false); });
  // Owner, 15 Dec 2026: the sender stops the recording and hears it before it can go.
  voiceAudio.addEventListener("play", function () {
    if (!voice || voice.heard) return;
    voice.heard = true;
    micSay("✓ You listened to it. Send it, or record again.", "✓ استمعت إليه. أرسله، أو أعد التسجيل.", "ok");
  });

  // ---- send ---------------------------------------------------------------
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = form.elements.message.value.trim();
    if (rec && rec.state === "recording") {
      micSay("Stop the recording first (⏹), then listen to it.", "أوقف التسجيل أولًا (⏹)، ثم استمع إليه.");
      micMsg.scrollIntoView({ block: "center", behavior: "smooth" });
      return show(T("Stop the recording first.", "أوقف التسجيل أولًا."), "warn");
    }
    if (voice && !voice.heard) {
      micSay("Listen to your recording first: tap play (▶). Then send.", "استمع إلى تسجيلك أولًا: اضغط زر التشغيل (▶)، ثم أرسل.");
      micMsg.scrollIntoView({ block: "center", behavior: "smooth" });
      return show(T("Listen to your recording before sending.", "استمع إلى تسجيلك قبل الإرسال."), "warn");
    }
    if (text.length < 10 && !voice) {
      show(T("Write a little more (at least 10 letters), or say it in your voice.",
             "اكتب أكثر قليلًا (١٠ أحرف على الأقل)، أو قلها بصوتك."), "err");
      return;
    }
    if (!siteKey) return show(T("Sending is not ready yet.", "الإرسال غير جاهز بعد."), "err");
    var tokenField = form.querySelector('[name="cf-turnstile-response"]');
    var token = tokenField ? tokenField.value : "";
    if (!token) return show(T("One moment — we are checking you are not a robot…", "لحظة — نتحقق أنك لست روبوتًا…"), "");
    var data = {
      app: APP, type: "problem", category: cat ? cat.id : null,
      message: text,
      device: deviceField.value, contact: form.elements.contact.value, name: "",
      lang: lang(), source: fromApp.v ? "app" : "web", userLang: lang(),
      platform: fromApp.platform, appVersion: fromApp.v,
      website: form.elements.website.value, t: Date.now() - t0, token: token
    };
    var req;
    if (images.length || voice) {
      var fd = new FormData();
      fd.append("data", JSON.stringify(data));
      images.forEach(function (im, i) { fd.append("image" + i, im.blob, "picture" + (i + 1) + ".jpg"); });
      if (voice) { fd.append("audio", voice.blob, "voice." + voice.ext); fd.append("seconds", String(voice.seconds)); }
      req = { method: "POST", body: fd };
    } else {
      req = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) };
    }
    submit.disabled = true;
    show(T("Sending…", "جارٍ الإرسال…"), "");
    fetch("/api/feedback", req).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { code: r.status, d: d }; });
    }).then(function (res) {
      submit.disabled = false;
      if (res.code === 200 && res.d.ok) {
        show("");
        form.elements.message.value = "";
        clearVoice();
        images = [];
        drawThumbs();
        t0 = Date.now();
        if (window.turnstile) try { window.turnstile.reset(); } catch (x) {}
        root.querySelector("[data-rp-thanks-new]").hidden = false;
        root.querySelector("[data-rp-thanks-known]").hidden = true;
        return step(4);
      }
      if (window.turnstile) try { window.turnstile.reset(); } catch (x) {}
      var err = res.d.error;
      if (err === "rate_limited") return show(T("You have sent several reports already — please try again later.", "أرسلت عدة بلاغات — حاول مرة أخرى لاحقًا."), "err");
      if (err === "bot_check") return show(T("We could not confirm you are not a robot. Please try again.", "تعذّر التأكد أنك لست روبوتًا. حاول مرة أخرى."), "err");
      if (err === "file_too_large" || err === "too_large" || err === "audio_too_long") return show(T("A picture or the recording is too large.", "إحدى الصور أو التسجيل أكبر من المسموح."), "err");
      if (err === "file_type") return show(T("Only pictures and voice recordings can be sent.", "تُرسل الصور والتسجيلات الصوتية فقط."), "err");
      if (err === "length") return show(T("Your report is too short or too long.", "البلاغ قصير جدًا أو طويل جدًا."), "err");
      show(T("We could not send it right now — please try again.", "تعذّر الإرسال الآن — حاول مرة أخرى."), "err");
    }).catch(function () {
      submit.disabled = false;
      show(T("No connection right now — please try again.", "لا اتصال الآن — حاول مرة أخرى."), "err");
    });
  });

  // ?cat=adhan opens that part directly (links sent to testers).
  var want = new URLSearchParams(location.search).get("cat");
  var wantBtn = want && root.querySelector('.rp-cat[data-cat="' + want.replace(/[^a-z0-9-]/g, "") + '"]');
  if (wantBtn) choose(wantBtn);
})();
