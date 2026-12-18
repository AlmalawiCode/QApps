/* suggest.js — the "Contact & suggest" page (/suggest/).
   Sends the visitor's message to /api/feedback (saved in the site's
   database, see functions/api/feedback.js). If the site's system is not set
   up or cannot be reached, the same message can still go by WhatsApp or
   email, so a visitor's idea is never lost.
   ?app=docmatic | vault | countdown-keeper pre-selects the app. */
(function () {
  "use strict";

  var form = document.querySelector("[data-fb-form]");
  if (!form) return;
  var t0 = Date.now();
  var sent = document.querySelector("[data-fb-sent]");
  var fallback = form.querySelector("[data-fb-fallback]");
  var status = form.querySelector("[data-fb-status]");
  var submit = form.querySelector("[data-fb-submit]");
  var siteKey = form.getAttribute("data-sitekey") || "";

  function lang() {
    return document.documentElement.getAttribute("data-lang") === "ar" ? "ar" : "en";
  }
  // On the /<lang>/ pages (French, Urdu, …) the visitor's texts come from
  // window.QAPPS_T (written by tools/site_i18n.py); missing ones stay English.
  function T(en, ar) { return lang() === "ar" ? ar : ((window.QAPPS_T || {})[en] || en); }
  // The message itself goes to the owner: English or Arabic only.
  function TA(en, ar) { return lang() === "ar" ? ar : en; }

  // App from the link. Apps also send their context:
  //   ?app=…&lang=<app language>&src=app&platform=ios|android&v=<version>
  // so a message sent from inside an app is marked (and gets priority).
  var P = new URLSearchParams(location.search);
  var fromApp = P.get("src") === "app";
  var platform = /^(ios|android)$/.test(P.get("platform") || "") ? P.get("platform") : "";
  var appVersion = (P.get("v") || "").replace(/[^0-9A-Za-z.+-]/g, "").slice(0, 20);
  var userLang = /^[a-z]{2}$/.test(P.get("lang") || "") ? P.get("lang") : "";
  var want = P.get("app");
  var wantOpt = want && form.elements.app.querySelector('option[value="' + want + '"]');
  if (wantOpt) {
    // A hidden app (e.g. Mishkat while in testing) is offered only to its link.
    if (wantOpt.hasAttribute("data-hidden-app")) { wantOpt.hidden = false; wantOpt.disabled = false; }
    form.elements.app.value = want;
  }
  // ?type=problem etc. picks the kind of message (an app's «أبلغ عن مشكلة»).
  var wantType = form.querySelector('input[name="type"][value="' + (P.get("type") || "").replace(/[^a-z]/g, "") + '"]');
  if (wantType) wantType.checked = true;

  // ---- Pictures and a voice note (owner, 2026-12-09) -------------------
  // Up to 3 pictures, shrunk here to 1600 px JPEG before sending; one voice
  // note of up to 10 minutes, speech quality. The server checks again.
  var MAX_IMAGES = 3, MAX_SIDE = 1600, MAX_IMAGE_BYTES = 2 * 1024 * 1024, MAX_SECONDS = 600;
  var images = [];          // {blob, url}
  var voice = null;         // {blob, seconds, ext}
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
      var img = new Image();
      var url = URL.createObjectURL(file);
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
    if (images.length + list.length > MAX_IMAGES) {
      show(T("Up to 3 pictures.", "حتى ٣ صور فقط."), "warn");
    }
    list = list.slice(0, MAX_IMAGES - images.length);
    Promise.all(list.map(shrink)).then(function (blobs) {
      blobs.forEach(function (b) { if (b) images.push({ blob: b, url: URL.createObjectURL(b) }); });
      if (blobs.some(function (b) { return !b; })) show(T("One picture could not be read.", "تعذّرت قراءة إحدى الصور."), "warn");
      drawThumbs();
    });
  });

  var rec = null, recTimer = null, recStart = 0;
  function fmt(sec) { return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); }
  function setRecLabel(on) {
    recLabel.innerHTML = on
      ? '<span data-en>Stop recording</span><span data-ar>أوقف التسجيل</span>'
      : '<span data-en>Record your voice</span><span data-ar>سجّل بصوتك</span>';
    recBtn.firstChild.nodeValue = on ? "⏹ " : "🎙️ ";
  }
  function stopRec() { if (rec && rec.state !== "inactive") rec.stop(); }
  function clearVoice() {
    if (voice && voiceAudio.src) URL.revokeObjectURL(voiceAudio.src);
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
        if (sec >= MAX_SECONDS) stopRec(); // 10 minutes: it stops by itself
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

  // The question and hint change with the type.
  var types = form.querySelectorAll('input[name="type"]');
  function updateType() {
    var sel = form.querySelector('input[name="type"]:checked');
    if (!sel) return;
    var l = form.querySelector("[data-fb-question]");
    l.setAttribute("data-q-en", sel.getAttribute("data-q-en"));
    l.setAttribute("data-q-ar", sel.getAttribute("data-q-ar"));
    l.textContent = T(sel.getAttribute("data-q-en"), sel.getAttribute("data-q-ar"));
    form.elements.message.placeholder = T(sel.getAttribute("data-ph-en"), sel.getAttribute("data-ph-ar"));
  }
  types.forEach(function (r) { r.addEventListener("change", updateType); });
  updateType();
  // Follow the language switch.
  new MutationObserver(updateType).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });

  function show(msg, kind) {
    status.textContent = msg;
    status.className = "fb-status" + (kind ? " " + kind : "");
    status.hidden = !msg;
  }

  function appLabel() {
    var o = form.elements.app.selectedOptions[0];
    return o ? o.getAttribute("data-" + lang()) || o.textContent : "";
  }
  function typeLabel() {
    var sel = form.querySelector('input[name="type"]:checked');
    return sel ? sel.getAttribute("data-label-" + lang()) : "";
  }
  function composed() {
    var name = form.elements.name.value.trim();
    var contact = form.elements.contact.value.trim();
    var tag = fromApp
      ? "📱 " + TA("From the app", "من التطبيق") + (platform ? " · " + platform : "") + (appVersion ? " · " + appVersion : "") + (userLang ? " · " + userLang : "") + "\n"
      : "";
    return tag + "[" + appLabel() + " · " + typeLabel() + "]\n\n" + form.elements.message.value.trim() +
      (name || contact ? "\n\n—" : "") +
      (name ? "\n" + TA("Name: ", "الاسم: ") + name : "") +
      (contact ? "\n" + TA("Reply to: ", "للرد: ") + contact : "");
  }

  // The buttons to send another way exist only while the site shows a contact
  // address (owner, 2026-12-19: the form is the only way in).
  var hasOther = !!form.querySelector("[data-fb-mail], [data-fb-wa]");
  function openFallback(reason) {
    fallback.hidden = !hasOther;
    show(reason, "warn");
  }
  var waBtn = form.querySelector("[data-fb-wa]");   // absent while WhatsApp is hidden
  if (waBtn) waBtn.addEventListener("click", function () {
    window.open("https://wa.me/" + form.getAttribute("data-wa") + "?text=" + encodeURIComponent(composed()), "_blank", "noopener");
  });
  var mailBtn = form.querySelector("[data-fb-mail]");   // absent while the email is hidden
  if (mailBtn) mailBtn.addEventListener("click", function () {
    location.href = "mailto:" + form.getAttribute("data-email") +
      "?subject=" + encodeURIComponent("[" + appLabel() + " · " + typeLabel() + "]") +
      "&body=" + encodeURIComponent(composed());
  });

  function done() {
    var app = form.elements.app.value;
    var back = sent.querySelector("[data-fb-back]");
    if (["docmatic", "vault", "countdown-keeper"].indexOf(app) >= 0) {
      var fixed = document.documentElement.hasAttribute("data-fixed-lang");
      back.href = (fixed ? "/" + document.documentElement.getAttribute("lang") : "") + "/apps/" + app + "/";
      var be = back.querySelector("[data-en]"), ba = back.querySelector("[data-ar]");
      if (be) be.textContent = "Back to " + (form.elements.app.selectedOptions[0].getAttribute("data-en"));
      if (ba) ba.textContent = "عُد إلى صفحة " + (form.elements.app.selectedOptions[0].getAttribute("data-ar"));
      if (fixed) back.textContent = "← " + form.elements.app.selectedOptions[0].textContent;
    }
    form.hidden = true;
    sent.hidden = false;
    sent.scrollIntoView({ behavior: "smooth", block: "center" });
  }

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
      show(T("Please write a little more (at least 10 letters).", "فضلًا اكتب أكثر قليلًا (10 أحرف على الأقل)."), "err");
      form.elements.message.focus();
      return;
    }
    if (!siteKey) {
      openFallback(hasOther ? T("Sending from the website is not ready yet — send it by email below.",
                     "الإرسال من الموقع غير جاهز بعد — أرسلها بالبريد بالأسفل.")
        : T("We could not send it right now. Your message is still here — please try again in a moment.",
            "تعذّر الإرسال الآن. رسالتك ما زالت هنا — حاول مرة أخرى بعد قليل."));
      return;
    }
    var tokenField = form.querySelector('[name="cf-turnstile-response"]');
    var token = tokenField ? tokenField.value : "";
    if (!token) {
      show(T("One moment — we are checking you are not a robot…", "لحظة — نتحقق أنك لست روبوتًا…"), "");
      return;
    }
    var sel = form.querySelector('input[name="type"]:checked');
    submit.disabled = true;
    show(T("Sending…", "جارٍ الإرسال…"), "");
    var data = {
        app: form.elements.app.value,
        type: sel ? sel.value : "message",
        message: text,
        name: form.elements.name.value,
        contact: form.elements.contact.value,
        lang: lang(),
        source: fromApp ? "app" : "web",
        platform: platform,
        appVersion: appVersion,
        userLang: userLang || lang(),
        website: form.elements.website.value,
        t: Date.now() - t0,
        token: token
    };
    var req;
    if (images.length || voice) {
      var fd = new FormData();
      fd.append("data", JSON.stringify(data));
      images.forEach(function (im, i) { fd.append("image" + i, im.blob, "picture" + (i + 1) + ".jpg"); });
      if (voice) {
        fd.append("audio", voice.blob, "voice." + voice.ext);
        fd.append("seconds", String(voice.seconds));
      }
      req = { method: "POST", body: fd };
    } else {
      req = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) };
    }
    fetch("/api/feedback", req).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { code: r.status, d: d }; });
    }).then(function (res) {
      submit.disabled = false;
      if (res.code === 200 && res.d.ok) return done();
      if (window.turnstile) try { window.turnstile.reset(); } catch (x) {}
      var err = res.d.error;
      if (err === "rate_limited") return show(T("You have sent several messages already — please try again later.", "أرسلت عدة رسائل بالفعل — حاول مرة أخرى لاحقًا."), "err");
      if (err === "bot_check") return show(T("We could not confirm you are not a robot. Please try again.", "تعذّر التأكد أنك لست روبوتًا. حاول مرة أخرى."), "err");
      if (err === "file_too_large" || err === "too_large" || err === "audio_too_long") return show(T("A picture or the recording is too large.", "إحدى الصور أو التسجيل أكبر من المسموح."), "err");
      if (err === "file_type") return show(T("Only pictures and voice recordings can be sent.", "تُرسل الصور والتسجيلات الصوتية فقط."), "err");
      if (err === "length") return show(T("Your message is too short or too long.", "رسالتك قصيرة جدًا أو طويلة جدًا."), "err");
      openFallback(hasOther ? T("We could not send it from the website right now — send it by email below.",
                     "تعذّر الإرسال من الموقع الآن — أرسلها بالبريد بالأسفل.")
        : T("We could not send it right now. Your message is still here — please try again in a moment.",
            "تعذّر الإرسال الآن. رسالتك ما زالت هنا — حاول مرة أخرى بعد قليل."));
    }).catch(function () {
      submit.disabled = false;
      openFallback(hasOther ? T("No connection to the website right now — send it by email below.",
                     "لا اتصال بالموقع الآن — أرسلها بالبريد بالأسفل.")
        : T("No connection right now. Your message is still here — please try again in a moment.",
            "لا اتصال الآن. رسالتك ما زالت هنا — حاول مرة أخرى بعد قليل."));
    });
  });
})();
