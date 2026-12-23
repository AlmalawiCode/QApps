/* Q Apps — minimal vanilla JS.
   Handles the Arabic/English switch (persisted) and the mobile nav.
   The initial language is applied by a tiny inline script in <head>
   (see the generated pages) so there is no flash of the wrong language. */
(function () {
  "use strict";

  var STORAGE_KEY = "qapps-lang";

  function apply(lang) {
    var html = document.documentElement;
    // /<lang>/… pages (French, Urdu, …) are written in one language only.
    if (html.hasAttribute("data-fixed-lang")) return;
    html.setAttribute("data-lang", lang);
    html.setAttribute("lang", lang);
    html.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    // Update every language button label to show the *other* language.
    var btns = document.querySelectorAll("[data-lang-toggle]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].textContent = lang === "ar" ? "English" : "العربية";
      btns[i].setAttribute(
        "aria-label",
        lang === "ar" ? "Switch to English" : "التبديل إلى العربية"
      );
    }
  }

  function current() {
    return document.documentElement.getAttribute("data-lang") || "en";
  }

  function setLang(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    apply(lang);
  }

  // "Suggest a feature" form: nothing is sent from the website itself; we
  // open WhatsApp or the visitor's mail app with the message pre-filled.
  function sendSuggestion(btn) {
    var form = btn.closest("[data-suggest]");
    if (!form) return;
    var idea = form.elements.idea.value.trim();
    var err = form.querySelector("[data-suggest-error]");
    if (!idea) {
      if (err) err.hidden = false;
      form.elements.idea.focus();
      return;
    }
    if (err) err.hidden = true;
    var app = form.elements.app.value;
    var name = form.elements.name.value.trim();
    var ar = current() === "ar";
    var text = (ar ? "اقتراح لـ Q Apps" : "Suggestion for Q Apps") + "\n" +
      (ar ? "التطبيق: " : "App: ") + app + "\n\n" + idea +
      (name ? "\n\n" + (ar ? "الاسم: " : "Name: ") + name : "");
    var url;
    if (btn.getAttribute("data-suggest-send") === "wa") {
      url = "https://wa.me/" + form.getAttribute("data-wa") + "?text=" + encodeURIComponent(text);
      window.open(url, "_blank", "noopener");
    } else {
      url = "mailto:" + form.getAttribute("data-email") +
        "?subject=" + encodeURIComponent((ar ? "اقتراح: " : "Suggestion: ") + app) +
        "&body=" + encodeURIComponent(text);
      window.location.href = url;
    }
  }

  // Campaign source (?utm_source=…) for the download statistic, kept for the
  // visit so a tap on a later page still counts for the link that brought you.
  function source() {
    try {
      var m = (location.search || "").match(/[?&]utm_source=([^&#]*)/);
      if (m) sessionStorage.setItem("qapps_src", decodeURIComponent(m[1].replace(/\+/g, " ")).slice(0, 40));
      return sessionStorage.getItem("qapps_src") || "";
    } catch (e) { return ""; }
  }
  source();

  // Download statistic: a tap on an App Store / Google Play button is one row
  // (/api/promo/e — no cookie, no address; see /privacy/#free). A tap is not
  // an install; installs are in the store consoles.
  // The app whose page we are on (/apps/<slug>/, /tutorials/<slug>/, /vault/…),
  // so a YouTube tap — which has no store link — is counted for the right app.
  function pageApp() {
    var m = location.pathname.match(/^\/(?:[a-z]{2}\/)?(?:apps|tutorials|support|privacy)\/([a-z0-9-]+)\//);
    if (m) return m[1];
    if (/^\/vault(-new)?\//.test(location.pathname)) return "vault";
    return "";
  }
  function countStoreTap(a, kind) {
    var body = JSON.stringify({ href: a.href, app: pageApp(), kind: kind || "download", page: location.pathname, src: source(), lang: current() });
    try { if (navigator.sendBeacon && navigator.sendBeacon("/api/promo/e", body)) return; } catch (e) {}
    try { fetch("/api/promo/e", { method: "POST", body: body, keepalive: true, headers: { "content-type": "text/plain" } }); } catch (e) {}
  }

  // Visitor count (/privacy/#visits): one row per page opened. The first page
  // of a browser session is a "visit" (= one visitor), later pages are
  // "view"s; a flag in sessionStorage tells them apart — no cookie, no address.
  // The source is the campaign tag or, failing that, the site that sent the
  // visitor (its host name only). Reloads and back/forward are not counted.
  function sendCount(body) {
    try { if (navigator.sendBeacon && navigator.sendBeacon("/api/promo/e", body)) return; } catch (e) {}
    try { fetch("/api/promo/e", { method: "POST", body: body, keepalive: true, headers: { "content-type": "text/plain" } }); } catch (e) {}
  }
  function countPageLoad() {
    if (/^\/(admin|api)\//.test(location.pathname)) return;
    // The owner's own devices are left out when he ticks the box on /admin/visits/.
    try { if (localStorage.getItem("qapps_nocount") === "1") return; } catch (e) {}
    try {
      var nav = performance.getEntriesByType && performance.getEntriesByType("navigation");
      if (nav && nav.length && (nav[0].type === "reload" || nav[0].type === "back_forward")) return;
    } catch (e) {}
    var first = true;
    try {
      first = !sessionStorage.getItem("qapps_visited") && !sessionStorage.getItem("vault_visited");
      sessionStorage.setItem("qapps_visited", "1");
    } catch (e) {}
    var src = source();
    if (!src && first) {
      try {
        var ref = document.referrer ? new URL(document.referrer) : null;
        if (ref && ref.host !== location.host) src = ref.hostname.replace(/^www\./, "");
      } catch (e) {}
    }
    sendCount(JSON.stringify({ app: pageApp(), kind: first ? "visit" : "view", page: location.pathname, src: first ? src : (src || "internal"), lang: current() }));
    // Learning sections (/admin/visits/): one "sect" row the first time a browser
    // session opens any page of a section, so lessons 5 and 6 of one section count once.
    var sm = location.pathname.match(/^\/learn\/(arabic-grade-5|english-grade-5|programming)\//);
    if (sm) {
      var fresh = true;
      try { fresh = !sessionStorage.getItem("qapps_sect_" + sm[1]); sessionStorage.setItem("qapps_sect_" + sm[1], "1"); } catch (e) {}
      if (fresh) sendCount(JSON.stringify({ kind: "sect", page: "/learn/" + sm[1] + "/", src: src || "", lang: current() }));
    }
  }
  countPageLoad();

  document.addEventListener("DOMContentLoaded", function () {
    // Sync button labels with whatever the head script already applied.
    apply(current());

    document.addEventListener("click", function (e) {
      // 🌐 language menu: English/Arabic switch in place on the en/ar pages;
      // every other choice opens that language's pages. The choice is kept.
      var pick = e.target.closest && e.target.closest("a[data-set-lang]");
      if (pick) {
        var L = pick.getAttribute("data-set-lang");
        try { localStorage.setItem(STORAGE_KEY, L); } catch (err) {}
        if ((L === "en" || L === "ar") && !document.documentElement.hasAttribute("data-fixed-lang")) {
          e.preventDefault();
          setLang(L);
          var dm = pick.closest("details");
          if (dm) dm.open = false;
          var dt = document.documentElement.getAttribute("data-title-" + L);
          if (dt) document.title = dt;
        }
        return;
      }
      var openMenu = document.querySelector("details.lang-menu[open]");
      if (openMenu && !(e.target.closest && e.target.closest("details.lang-menu"))) openMenu.open = false;
      var toggle = e.target.closest && e.target.closest("[data-lang-toggle]");
      if (toggle) {
        e.preventDefault();
        setLang(current() === "ar" ? "en" : "ar");
        return;
      }
      var storeLink = e.target.closest && e.target.closest("a.store-btn");
      if (storeLink && /apps\.apple\.com|play\.google\.com/.test(storeLink.href)) countStoreTap(storeLink);
      else if (storeLink && /youtube\.com|youtu\.be/.test(storeLink.href)) countStoreTap(storeLink, "youtube");
      var send = e.target.closest && e.target.closest("[data-suggest-send]");
      if (send) {
        e.preventDefault();
        sendSuggestion(send);
        return;
      }
      var navToggle = e.target.closest && e.target.closest("[data-nav-toggle]");
      if (navToggle) {
        var links = document.getElementById("nav-links");
        if (links) {
          var open = links.classList.toggle("open");
          navToggle.setAttribute("aria-expanded", open ? "true" : "false");
        }
      }
    });
  });
})();
