/* core.js — the shared basics every other file uses.
   Holds: $ (getElementById), PHONE (the phone layout rule), the page language L and T(arabic, english),
   LIMITS (the largest numbers a program may use), esc() for HTML, showInfo() (the line under the drawing), toast().
   Depends on: nothing (load it first).
   Change here: a limit (e.g. the biggest repeat count, the 10,000-lap guard of «طالما») -> LIMITS. */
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
  ahead: 4000 };                // live runner: lines the machine may compute ahead of the drawing
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* ---------------- misc ---------------- */
function showInfo(s, warn) { $("info").textContent = s; $("info").classList.toggle("warn", !!warn); }
let tt; function toast(s) { const el = $("toast"); el.textContent = s; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2200); }
