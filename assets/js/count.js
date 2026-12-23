/* count.js — the site's own visit counter for pages that do not load site.js (the interactive
   lesson pages). Same rules as countPageLoad() in site.js (/privacy/#visits): one row per page
   opened, no cookie, no address. First page of a browser session = "visit", later pages = "view";
   the first page of a session inside a learning section also sends one "sect" row, so several
   lessons of one section count as one visitor of that section (/admin/visits/). */
(function () {
  "use strict";
  try { if (localStorage.getItem("qapps_nocount") === "1") return; } catch (e) {}
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation");
    if (nav && nav.length && (nav[0].type === "reload" || nav[0].type === "back_forward")) return;
  } catch (e) {}
  function send(o) {
    var body = JSON.stringify(o);
    try { if (navigator.sendBeacon && navigator.sendBeacon("/api/promo/e", body)) return; } catch (e) {}
    try { fetch("/api/promo/e", { method: "POST", body: body, keepalive: true, headers: { "content-type": "text/plain" } }); } catch (e) {}
  }
  var lang = (document.documentElement.lang || "").slice(0, 2).toLowerCase();
  var src = "", first = true;
  try {
    var m = (location.search || "").match(/[?&]utm_source=([^&#]*)/);
    if (m) sessionStorage.setItem("qapps_src", decodeURIComponent(m[1].replace(/\+/g, " ")).slice(0, 40));
    src = sessionStorage.getItem("qapps_src") || "";
    first = !sessionStorage.getItem("qapps_visited") && !sessionStorage.getItem("vault_visited");
    sessionStorage.setItem("qapps_visited", "1");
  } catch (e) {}
  if (!src && first) {
    try {
      var ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.host !== location.host) src = ref.hostname.replace(/^www\./, "");
    } catch (e) {}
  }
  send({ kind: first ? "visit" : "view", page: location.pathname, src: first ? src : (src || "internal"), lang: lang });
  var sm = location.pathname.match(/^\/learn\/(arabic-grade-5|english-grade-5|programming)\//);
  if (sm) {
    var fresh = true;
    try { fresh = !sessionStorage.getItem("qapps_sect_" + sm[1]); sessionStorage.setItem("qapps_sect_" + sm[1], "1"); } catch (e) {}
    if (fresh) send({ kind: "sect", page: "/learn/" + sm[1] + "/", src: src || "", lang: lang });
  }
})();
