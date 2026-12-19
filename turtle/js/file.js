/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
/* file.js — «💾 احفظ / افتح» (owner, 20 Dec 2026: «we have to save and we have to open and we have to share»).
   The program gets a name; it is saved as a small file "<name>.turtle" on the device (a computer: «Downloads»; an iPhone:
   «Files»), can be sent as a file (the phone's share sheet), and a saved file opens here again. The 🔗 link (share.js)
   carries the name too.
   File: JSON { app: "qeuapps.com/turtle", version: 1, name, p: program, v: variables, saved }.
   Opening checks EVERYTHING, as for a link: loadData() (share.js) → sanitize() + sanVars(); a wrong file gets a message.
   Each button shows its spinner at once and is blocked while it works (owner's rule, 13 Dec 2026).
   Depends on: core (T, toast, cleanText), state, share (loadData, saveHash), editor (render), gallery (renderFrom),
   drag (remember), run (start, stale). */
"use strict";

const FILE_APP = "qeuapps.com/turtle", FILE_MAX = 300000;   // a saved program is a few KB; anything far bigger is not one
function cleanName(s) { return cleanText(s).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40); }
const fileName = () => (cleanName(progName) || T("برنامجي", "my-program")) + ".turtle";
function fileData() {
  pruneVars();
  return JSON.stringify({ app: FILE_APP, version: 1, name: progName || "", p: prog, v: vars, saved: new Date().toISOString() }, null, 1);
}
function showName() {                               // the name beside «برنامجك»; a tap opens the window
  const b = $("pname"); b.hidden = !progName; b.textContent = progName ? "📄 " + progName : "";
}
function fBusy(btn, on) {                           // the spinner on the button at once, every button blocked meanwhile
  document.querySelectorAll("#fileDlg .facts .btn").forEach(x => x.disabled = on);
  if (on) { btn.dataset.html = btn.innerHTML; btn.innerHTML = `<span class="spin"></span>` + btn.innerHTML; }
  else if (btn.dataset.html) { btn.innerHTML = btn.dataset.html; delete btn.dataset.html; }
}
const fErr = s => { $("fErr").textContent = s || ""; };
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));   // let the spinner paint first
function takeName() {                               // the name the child typed is kept (and goes into the link)
  const n = cleanName($("fName").value);
  if (n !== progName) { progName = n; saveHash(); showName(); }
}
function emptyProg() {
  if (prog.length) return false;
  fErr(T("برنامجك فارغ: أضف أمرًا واحدًا على الأقل، ثم احفظه.", "Your program is empty: add at least one command, then save it."));
  return true;
}

$("fileOpen").onclick = () => {
  fErr(""); $("fName").value = progName;
  const probe = typeof File === "function" ? new File(["{}"], "x.turtle", { type: "application/json" }) : null;
  $("fSend").hidden = !(navigator.canShare && probe && navigator.canShare({ files: [probe] }));
  $("fileDlg").showModal();
};
$("pname").onclick = () => $("fileOpen").click();
$("fClose").onclick = () => { takeName(); $("fileDlg").close(); };
$("fileDlg").addEventListener("cancel", takeName);
$("fName").addEventListener("change", takeName);
$("fileForm").addEventListener("submit", e => { e.preventDefault(); $("fSave").click(); });   // Enter in the name = save

$("fSave").onclick = async () => {
  const b = $("fSave"); if (b.disabled) return; fErr(""); takeName(); if (emptyProg()) return;
  fBusy(b, true); await nextFrame();
  try {
    const blob = new Blob([fileData()], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(T(`حُفظ «${fileName()}» في جهازك ✓`, `“${fileName()}” is saved on your device ✓`));
  } catch (e) { fErr(T("لم أستطع حفظ الملف في هذا المتصفح. جرّب «📤 أرسل الملف» أو زر 🔗 الرابط.", "The file could not be saved in this browser. Try «📤 Send the file» or the 🔗 link.")); }
  fBusy(b, false);
};

$("fSend").onclick = async () => {
  const b = $("fSend"); if (b.disabled) return; fErr(""); takeName(); if (emptyProg()) return;
  fBusy(b, true); await nextFrame();
  try {
    const f = new File([fileData()], fileName(), { type: "application/json" });
    await navigator.share({ files: [f], title: progName || T("برنامج السلحفاة", "Turtle program"),
      text: T("افتح هذا الملف في qeuapps.com/turtle ← «💾 احفظ / افتح» ← «📂 افتح برنامجًا محفوظًا»", "Open this file at qeuapps.com/turtle → «💾 Save / Open» → «📂 Open a saved program»") });
  } catch (e) { if (!e || e.name !== "AbortError") fErr(T("لم يُرسَل الملف. جرّب «💾 احفظ في جهازي» ثم أرسله من «الملفات».", "The file was not sent. Try «💾 Save on my device», then send it from «Files».")); }
  fBusy(b, false);
};

$("fOpen").onclick = () => { if ($("fOpen").disabled) return; fErr(""); $("fPick").value = ""; $("fPick").click(); };
$("fPick").addEventListener("change", async () => {
  const f = $("fPick").files && $("fPick").files[0]; if (!f) return;
  const b = $("fOpen"); fBusy(b, true); await nextFrame();
  const bad = T(`«${cleanText(f.name)}» ليس برنامج سلحفاة محفوظًا من هذه الصفحة. اختر ملفًّا ينتهي بـ ‎.turtle`, `“${cleanText(f.name)}” is not a turtle program saved from this page. Choose a file ending in .turtle`);
  try {
    if (f.size > FILE_MAX) throw 0;
    const d = JSON.parse(await f.text());
    if (!d || typeof d !== "object" || Array.isArray(d) || (d.app !== FILE_APP && !Array.isArray(d.p))) throw 0;
    const before = { p: prog, v: vars, n: progName };
    remember();                                       // ↶ «تراجع» brings back the program that was here
    if (!loadData(d)) { prog = before.p; vars = before.v; progName = before.n; throw 0; }
    if (!progName) progName = cleanName(f.name.replace(/\.(turtle|json|txt)$/i, ""));
    chosen = null; document.querySelectorAll(".excard.on").forEach(x => x.classList.remove("on"));
    render(); renderFrom(); showName(); saveHash(); stale();
    fBusy(b, false); $("fileDlg").close();
    toast(T(`فُتح «${progName}» ✓`, `“${progName}” is open ✓`));
    document.dispatchEvent(new CustomEvent("turtle:drawing"));   // phone: go to the 🎨 tab and watch it drawn (phone.js)
    start();
    return;
  } catch (e) { fErr(bad); }
  fBusy(b, false);
});

// «ابدأ من الصفر» and an example: a new program has no name yet
$("blank").addEventListener("click", () => { progName = ""; showName(); saveHash(); });
$("examples").addEventListener("click", e => { if (e.target.closest("[data-ex]")) { progName = ""; showName(); saveHash(); } });
document.addEventListener("DOMContentLoaded", showName);
showName();
