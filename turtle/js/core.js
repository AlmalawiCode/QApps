/* © 2026 qeuapps.com (Q Apps) — جميع الحقوق محفوظة. All rights reserved. Copying or republishing without permission is not allowed. */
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
// depth: loops inside each other, at most 5 (owner, 19 Dec 2026: «allow 5 nested loops»; it was 2)
// repeat: «كرّر» laps, the same as «طالما» (owner, 20 Dec 2026: «raise it to 10,000»; it was 360, from the first version)
const LIMITS = { repeat: 10000, size: 1000, fd: 1000, depth: 5, blocks: 60, segments: 250000,
  secMin: 0.1, secMax: 60,      // «انتظر» and the timer: seconds
  laps: 10000,                  // «طالما» / «نفّذ ثم كرّر طالما»: laps with no wait before the page stops it
  ahead: 4000,                  // live runner: lines the machine may compute ahead of the drawing
  text: 60, items: 3,           // «اطبع»: up to 3 items; a text item (and «اكتب على الورقة») up to 60 characters
  wsMin: 8, wsMax: 200,          // «اكتب على الورقة»: the size of the letters, in steps of the paper (like a line's length)
  outShow: 200, outKeep: 10000,  // «🖥️ الشاشة» shows the last 200 lines; the machine keeps at most 10,000 (older ones are counted)
  xvals: 12, xdepth: 4,         // a «=» line: at most 12 values, brackets at most 4 deep: ((2 + 3) × 4)
  srcMax: 120,                  // what is typed in the «=» box: at most 120 characters
  textMax: 200 };               // a text a «=» line makes («ها» × 3, «سا» + «رة»): at most 200 characters
// a variable holds a whole number exactly up to NMAX (as Python's int); a bigger result stops the program with a message,
// it is never changed silently (owner, 19 Dec 2026)
const NMAX = 1e15;
// A number typed in ANY language's digits (owner, 19 Dec 2026: the page may be used in English, Chinese, any language):
// 12, ١٢, ۱۲ (Persian), १२ (Hindi), ১২ (Bengali), １２ (full width), … with ONE decimal point (. ٫ ．) and a minus sign at the
// start (- − －). Anything else (letters, two points, thousands commas, spaces inside) is not a number: null.
// Every Unicode decimal digit (\p{Nd}) lies in a run of ten, 0 to 9, so a digit's value is its place in its run.
const ND = /\p{Nd}/u;
function digitOf(ch) { let cp = ch.codePointAt(0), k = 0; while (k < 60 && ND.test(String.fromCodePoint(cp - 1 - k))) k++; return k % 10; }
function readNum(s) {
  const t = String(s == null ? "" : s).replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, "").trim();   // direction marks phones add
  let out = "";
  for (const ch of t) {
    if (ND.test(ch)) out += digitOf(ch);
    else if (".٫．".includes(ch)) out += ".";
    else if ("-−－".includes(ch)) out += "-";
    else if ("+＋".includes(ch)) out += "+";
    else return null;
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(out)) return null;
  const v = Number(out); return Number.isFinite(v) ? v : null;
}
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
