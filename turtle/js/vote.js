/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* vote.js — «شارك للتصويت»: a picture card for a WhatsApp group, made on the device.
   Holds: the card font and logo, makeCard() (the picture), the vote dialog and its preview.
   Depends on: core, draw (the canvas, segsBox, paintText: written texts are on the card too), run (job), gallery (chosen). */
"use strict";

/* ---------------- share to vote: a picture card for a WhatsApp group ---------------- */
// WhatsApp cannot be told to create a poll by a website, so the card carries the way to vote (a 👍 reaction).
// The picture is made here, on the device, and shared alone (iPhone may drop a picture sent together with text).
const VKEY = "qapps-turtle-vote";
let cardFont = null;
function loadCardFont() {
  if (!cardFont) cardFont = Promise.all([["800", "Tajawal-ExtraBold"], ["700", "Tajawal-Bold"]].map(([w, f]) =>
    new FontFace("TajawalCard", `url(/assets/fonts/tajawal/${f}.ttf)`, { weight: w }).load().then(ff => document.fonts.add(ff)))).catch(() => {});
  return cardFont;
}
let cardLogo = null;
function loadLogo() {
  if (!cardLogo) cardLogo = new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = "/assets/img/brand/logo.svg"; });
  return cardLogo;
}
function fitText(g, s, maxW) { if (g.measureText(s).width <= maxW) return s; while (s.length > 1 && g.measureText(s + "…").width > maxW) s = s.slice(0, -1); return s + "…"; }
async function makeCard(name, num) {
  await loadCardFont(); const logo = await loadLogo();
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const F = (w, px) => `${w} ${px}px TajawalCard, Tajawal, "Noto Sans Arabic", Arial, sans-serif`, rtl = L === "ar";
  g.fillStyle = "#f7f3ea"; g.fillRect(0, 0, W, H); g.direction = rtl ? "rtl" : "ltr"; g.textBaseline = "middle";
  // number pill and name
  g.font = F(800, 54); const pill = T(`رقم ${num}`, `No. ${num}`), pw = g.measureText(pill).width + 64;
  const px = rtl ? 60 : W - 60 - pw;
  g.fillStyle = "#e4572e"; g.beginPath(); g.roundRect(px, 46, pw, 88, 44); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(pill, px + pw / 2, 92);
  g.fillStyle = "#1f2328"; g.font = F(800, 46); g.textAlign = rtl ? "right" : "left";
  const who = name ? T(`رسمة: ${name}`, `Drawing by ${name}`) : T("رسمتي", "My drawing");
  g.fillText(fitText(g, who, W - 120 - pw - 30), rtl ? W - 60 : 60, 92);
  // the drawing on a white panel (same segments and colours as on screen)
  const P = 900, x0 = 90, y0 = 170;
  g.save(); g.shadowColor = "rgba(31,35,40,.25)"; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = "#fff";
  g.beginPath(); g.roundRect(x0, y0, P, P, 36); g.fill(); g.restore();
  const segs = job && job.segs.length ? job.segs : compile(prog).segs;
  const [a, b, cc, d] = segsBox(segs);              // (written texts count with their size)
  const k = Math.min(3 * P / N, (P - 90) / Math.max(cc - a, d - b, 1)), ox = x0 + P / 2 - k * (a + cc) / 2, oy = y0 + P / 2 - k * (b + d) / 2;
  g.lineCap = "round"; const lw = segs.length > 20000 ? 1.2 : 2.2; g.globalAlpha = segs.length > 20000 ? .75 : .92;
  for (const s of segs) { if (!s[4]) continue; if (s[11]) { paintText(g, s, { k, ox, oy }, 1, "#fff"); g.globalAlpha = segs.length > 20000 ? .75 : .92; continue; } g.globalAlpha = penFor(g, s, "#fff") ? 1 : segs.length > 20000 ? .75 : .92; lineStyle(g, s, lw, k); g.beginPath(); g.moveTo(ox + k * s[0], oy + k * s[1]); g.lineTo(ox + k * s[2], oy + k * s[3]); g.stroke(); }
  g.globalAlpha = 1;
  // program, way to vote, brand
  g.textAlign = "center"; g.fillStyle = "#5b6470"; g.font = F(700, 34); g.fillText(fitText(g, summary(prog), W - 140), W / 2, 1122);
  g.fillStyle = "#0F1B2D"; g.font = F(800, 50); g.fillText(T("أعجبتك؟ صوّت بتفاعل 👍", "Like it? Vote with a 👍 reaction"), W / 2, 1200);
  g.font = F(800, 32); g.direction = "ltr";
  g.fillStyle = "#4f46e5"; g.textAlign = "right"; g.fillText("qeuapps.com/turtle 🐢", W - 60, 1296);
  g.fillStyle = "#1f2328"; g.textAlign = "left";
  if (logo) g.drawImage(logo, 60, 1274, 44, 44);
  g.fillText("Q Apps", logo ? 116 : 60, 1296);
  return new Promise(ok => c.toBlob(ok, "image/png"));
}
let voteBusy = false, prevUrl = null, prevT = null;
function setBusy(btn, on, label) {
  btn.disabled = on;
  if (on) { btn.dataset.html = btn.innerHTML; btn.innerHTML = `<span class="spin"></span>${label}`; }
  else if (btn.dataset.html) btn.innerHTML = btn.dataset.html;
}
function readVote() {
  const n = Math.min(99, Math.max(1, Math.round(+$("voteNum").value) || 1));
  return { name: $("voteName").value.trim().slice(0, 24), num: n };
}
async function refreshPreview() {
  const { name, num } = readVote(), blob = await makeCard(name, num);
  if (prevUrl) URL.revokeObjectURL(prevUrl); prevUrl = URL.createObjectURL(blob); $("votePrev").src = prevUrl;
  return blob;
}
$("vote").onclick = async () => {
  const b = $("vote"); if (voteBusy) return;
  if (!(job && job.segs.length) && !compile(prog).segs.length) { toast(T("ارسم شيئًا أولًا", "Draw something first")); return; }
  voteBusy = true; setBusy(b, true, T("يجهّز الصورة…", "Preparing the picture…"));
  try {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(VKEY) || "{}"); } catch (e) {}
    $("voteName").value = saved.name || ""; $("voteNum").value = saved.next || 1;
    await refreshPreview();
    $("voteDlg").showModal();
  } finally { voteBusy = false; setBusy(b, false); }
};
["input", "change"].forEach(ev => $("voteForm").addEventListener(ev, e => {
  if (e.target.id !== "voteName" && e.target.id !== "voteNum") return;
  clearTimeout(prevT); prevT = setTimeout(refreshPreview, 250);
}));
$("voteCancel").onclick = () => $("voteDlg").close();
$("voteGo").onclick = async () => {
  const b = $("voteGo"); if (b.disabled) return;
  setBusy(b, true, T("يجهّز…", "Preparing…"));
  const { name, num } = readVote();
  try {
    const blob = await makeCard(name, num);
    const file = new File([blob], `turtle-${num}.png`, { type: "image/png" });
    let shared = false;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); shared = true; }
      catch (e) { if (e && e.name === "AbortError") { setBusy(b, false); return; } }
    }
    if (!shared) {                                   // no picture sharing here (e.g. Firefox, Linux): save it instead
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast(T("حُفظت الصورة: أرسلها إلى الجروب من واتساب", "Picture saved: send it to the group from WhatsApp"));
    }
    try { localStorage.setItem(VKEY, JSON.stringify({ name, next: Math.min(99, num + 1) })); } catch (e) {}
    $("voteDlg").close();
  } finally { setBusy(b, false); }
};

