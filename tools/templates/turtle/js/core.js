/* core.js — the shared basics every other file uses.
   Holds: $ (getElementById), PHONE (the phone layout rule), the page language L and T(arabic, english),
   LIMITS (the largest numbers a program may use), esc() for HTML, showInfo() (the line under the drawing), toast(),
   and the text helpers of «اطبع» / «اكتب على الورقة»: cleanText() (one safe line of any language) and rtlText() (its direction).
   Depends on: nothing (load it first).
   Change here: a limit (e.g. the biggest repeat count, the 10,000-lap guard of «طالما», the 200 lines of «🖥️ الشاشة») -> LIMITS. */
"use strict";

const $ = id => document.getElementById(id);
// the same rule as the <link media> of phone.css / desktop.css: phones, tablets held upright, phones held sideways
const PHONE = matchMedia("(max-width: 900px), (max-height: 500px)");
const html = document.documentElement;
// language: ?lang=en|ar in the link, else the visitor's saved choice, else the phone/browser language
// (English video viewers land on English, Arabic phones on Arabic)
let L = /^ar\b/i.test(navigator.language || "ar") ? "ar" : "en";
try { const s = localStorage.getItem("qapps-lang"); if (s === "en" || s === "ar") L = s; } catch (e) {}
try { const q = new URLSearchParams(location.search).get("lang"); if (q === "en" || q === "ar") L = q; } catch (e) {}
const T = (ar, en) => L === "ar" ? ar : en;
const LIMITS = { repeat: 360, size: 400, fd: 400, depth: 3, blocks: 40, segments: 250000,
  secMin: 0.1, secMax: 60,      // «انتظر» and the timer: seconds
  laps: 10000,                  // «طالما» / «نفّذ ثم كرّر طالما»: laps with no wait before the page stops it
  ahead: 4000,                  // live runner: lines the machine may compute ahead of the drawing
  text: 60, items: 3,           // «اطبع»: up to 3 items; a text item (and «اكتب على الورقة») up to 60 characters
  wsMin: 8, wsMax: 72,          // «اكتب على الورقة»: the size of the letters, in steps of the paper (like a line's length)
  outShow: 200, outKeep: 10000 };   // «🖥️ الشاشة» shows the last 200 lines; the machine keeps at most 10,000 (older ones are counted)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* ---------------- text of any language (owner, 18 Dec 2026: «global learning programming») ---------------- */
// one line typed by the child (or read from a shared link): no control characters, no line breaks, and none of the
// bidi overrides / isolates U+202A–202E, U+2066–2069 (a shared link must not be able to reverse text to spoof it).
// Joiners (U+200C/U+200D, needed by Persian, Hindi and emoji) and the marks LRM/RLM stay. At most LIMITS.text characters.
const BADCH = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\u2028\u2029\ufeff\ufff9-\ufffb]/g;
function cleanText(s) {
  if (typeof s !== "string" && typeof s !== "number") return "";
  return Array.from(String(s).replace(/[\r\n\t]+/g, " ").replace(BADCH, ""))
    .filter(c => { const k = c.codePointAt(0); return k < 0xd800 || k > 0xdfff; })   // a lone half of a surrogate pair is dropped
    .slice(0, LIMITS.text).join("");
}
// the direction of a text from its first strong letter (as dir="auto"): Arabic, Urdu, Persian, Hebrew… -> right to left;
// a text with no letters (only numbers and signs, like "70 = 7 × 10") -> left to right, so it reads in its natural order
const RTLCH = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}\p{Script=Samaritan}\p{Script=Mandaic}\p{Script=Hanifi_Rohingya}]/u;
function rtlText(s) { const m = String(s).match(/\p{L}/u); return !!m && RTLCH.test(m[0]); }
/* ---------------- misc ---------------- */
function showInfo(s, warn) { $("info").textContent = s; $("info").classList.toggle("warn", !!warn); }
let tt; function toast(s) { const el = $("toast"); el.textContent = s; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2200); }
