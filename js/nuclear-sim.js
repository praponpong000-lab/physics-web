/* Chapter 20 sims: nz nuclide chart, bm mass defect, ry radiation, hl half-life, ch chain reaction, cc cloud chamber, qk quarks. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", RED = "#c0336f", BLUE = "#2563EB", GOLD = "#F59E0B", GREEN = "#0F9D6A";
  var SRC = ["#7C3AED", "#EA580C", "#0891B2", "#B45309"];
  var TAU = Math.PI * 2, K = 9e9, E0 = 1.6e-19, ME = 9.1e-31;
  var FONT = "13px Prompt, sans-serif", BOLD = "500 13px Prompt, sans-serif";
  var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var sims = [];
  var SUBS = "₀₁₂₃₄₅₆₇₈₉", SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function sub(n) { return String(n).replace(/\d/g, function (d) { return SUBS[+d]; }); }
  function num(v, p) {
    if (v === Infinity || v === -Infinity || v !== v) return "—";
    if (v === 0) return "0";
    p = p || 3; var a = Math.abs(v), s;
    if (a >= 0.01 && a < 1e5) s = (+v.toPrecision(p)).toLocaleString("en-US", { maximumFractionDigits: 6 });
    else {
      var e = Math.floor(Math.log10(a)), m = +(v / Math.pow(10, e)).toPrecision(p);
      if (Math.abs(m) >= 10) { m /= 10; e++; }
      s = m + "×10" + String(e).replace(/[-\d]/g, function (c) { return SUP[c]; });
    }
    return s.replace(/^-/, "−");
  }
  function deg(x, y) { var d = Math.round(Math.atan2(y, x) * 180 / Math.PI); if (d < 0) d += 360; return d + "° จากแกน +x"; }

  // ---------- drawing helpers ----------
  function fit(cv, ratio) {
    var w = cv.clientWidth || 300, d = window.devicePixelRatio || 1, h = Math.round(w * ratio), W = Math.round(w * d), H = Math.round(h * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.height = h + "px"; }
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    g.font = FONT; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.setLineDash([]); g.globalAlpha = 1; g.lineCap = "butt";
    return { g: g, w: w, h: h };
  }
  function line(g, x1, y1, x2, y2, col, w, dash) { g.strokeStyle = col; g.lineWidth = w || 2; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); if (dash) g.setLineDash([]); }
  function dot(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function ring(g, x, y, r, col, w) { g.strokeStyle = col; g.lineWidth = w || 1.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  function text(g, s, x, y, col, align, font) { g.font = font || FONT; g.fillStyle = col || INK; g.textAlign = align || "left"; g.fillText(s, x, y); g.font = FONT; }
  function tag(g, s, x, y, col, align, font) {
    g.font = font || FONT; var w = g.measureText(s).width, x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    g.fillStyle = "rgba(255,255,255,0.88)"; g.fillRect(x0 - 3, y - 12, w + 6, 16); text(g, s, x, y, col, align, font);
  }
  function arrow(g, x1, y1, x2, y2, col, w, dash) {
    var a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), h = Math.min(10, 4 + (w || 3) * 1.6, L * 0.6);
    if (L < 1) return;
    line(g, x1, y1, x2 - h * 0.6 * Math.cos(a), y2 - h * 0.6 * Math.sin(a), col, w || 3, dash);
    g.fillStyle = col; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45)); g.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45)); g.closePath(); g.fill();
  }
  function charge(g, x, y, q, r) {
    dot(g, x, y, r, q > 0 ? RED : q < 0 ? BLUE : MUTED); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "500 " + Math.max(11, Math.round(r * 1.3)) + "px Prompt, sans-serif"; g.fillText(q > 0 ? "+" : q < 0 ? "−" : "0", x, y + 1);
    g.textBaseline = "alphabetic"; g.font = FONT;
  }
  function grid(g, X, Y, x0, x1, y0, y1, step) {
    g.strokeStyle = "#EEF2F7"; g.lineWidth = 1; g.beginPath();
    for (var x = Math.ceil(x0 / step) * step; x <= x1 + 1e-9; x += step) { g.moveTo(X(x), Y(y0)); g.lineTo(X(x), Y(y1)); }
    for (var y = Math.ceil(y0 / step) * step; y <= y1 + 1e-9; y += step) { g.moveTo(X(x0), Y(y)); g.lineTo(X(x1), Y(y)); }
    g.stroke();
  }

  // ---------- controls: slider + number, segments, checkboxes, selects, reset ----------
  function secOf(el) { return el && el.closest ? el.closest("section.sim") : null; }
  function hook(el, key, fn) { var s = secOf(el); if (s) (s[key] = s[key] || []).push(fn); }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("[data-reset]"); if (!b) return;
    var s = secOf(b); if (!s) return;
    ["_pre", "_rs", "_post"].forEach(function (k) { (s[k] || []).forEach(function (f) { f(); }); });
  });
  function slider(id, cb) {
    var r = $(id), n = $(id + "n"); if (!r) return null;
    var lo = parseFloat(r.min), hi = parseFloat(r.max), def = parseFloat(r.getAttribute("value")), val = def;
    function clamp(v) { return Math.min(hi, Math.max(lo, v)); }
    function show(v) { val = clamp(v); r.value = val; if (n) n.value = +val.toFixed(4); }
    function set(v) { show(v); cb(val); }
    r.addEventListener("input", function () { val = parseFloat(r.value); if (n) n.value = r.value; cb(val); });
    if (n) {
      n.addEventListener("input", function () { var v = parseFloat(n.value); if (isFinite(v) && v >= lo && v <= hi) { val = v; r.value = v; cb(v); } });
      n.addEventListener("change", function () { var v = parseFloat(n.value); set(isFinite(v) ? v : val); });
      n.addEventListener("blur", function () { n.value = +val.toFixed(4); });
    }
    hook(r, "_rs", function () { set(def); });
    set(def);
    return { set: set, show: show, get: function () { return val; }, row: r.closest(".ctrl") };
  }
  function seg(id, cb) {
    var box = $(id); if (!box) return null;
    var all = box.querySelectorAll("button"), def = null;
    function mark(v) { Array.prototype.forEach.call(all, function (o) { o.setAttribute("aria-pressed", o.getAttribute("data-v") === String(v) ? "true" : "false"); }); }
    function set(v) { mark(v); cb(String(v)); }
    Array.prototype.forEach.call(all, function (b) {
      if (b.getAttribute("aria-pressed") === "true") def = b.getAttribute("data-v");
      b.addEventListener("click", function () { set(b.getAttribute("data-v")); });
    });
    hook(box, "_rs", function () { set(def); });
    return { set: set, mark: mark, btn: function (v) { return box.querySelector('[data-v="' + v + '"]'); } };
  }
  function check(id, cb) {
    var el = $(id); if (!el) return null; var def = el.defaultChecked;
    el.addEventListener("change", function () { cb(el.checked); });
    hook(el, "_rs", function () { el.checked = def; cb(def); });
    return el;
  }
  function pick(id, cb) {
    var el = $(id); if (!el) return null; var def = el.value;
    el.addEventListener("change", function () { cb(el.value); });
    hook(el, "_rs", function () { el.value = def; cb(def); });
    return el;
  }
  function button(id, fn) { var b = $(id); if (b) b.addEventListener("click", fn); return b; }

  // ---------- touch / mouse dragging (page still scrolls unless the finger starts on a draggable item) ----------
  function draggable(cv, o) {
    var cur = null, pid = null;
    function P(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    cv.addEventListener("pointerdown", function (e) {
      var p = P(e), h = o.hit(p[0], p[1], e.pointerType !== "mouse"); if (!h) return;
      cur = h; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (_) {}
      if (o.grab) o.grab(h); e.preventDefault();
    });
    cv.addEventListener("pointermove", function (e) {
      var p = P(e);
      if (cur && e.pointerId === pid) { o.move(cur, p[0], p[1]); return; }
      if (e.pointerType === "mouse") cv.style.cursor = o.hit(p[0], p[1], false) ? "grab" : o.tap ? "crosshair" : "";
    });
    function up(e) { if (cur && e.pointerId === pid) { cur = null; pid = null; if (o.end) o.end(); } }
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) return; var b = cv.getBoundingClientRect(), t = e.touches[0];
      if (o.hit(t.clientX - b.left, t.clientY - b.top, true)) e.preventDefault();
    }, { passive: false });
    cv.addEventListener("touchmove", function (e) { if (cur) e.preventDefault(); }, { passive: false });
    if (o.tap) cv.addEventListener("click", function (e) { var p = P(e); if (!o.hit(p[0], p[1], false)) o.tap(p[0], p[1]); });
    if (o.key) {
      cv.tabIndex = 0;
      cv.addEventListener("keydown", function (e) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return;
        e.preventDefault(); o.key(d[0], d[1]);
      });
    }
  }

  function sim(cv, draw) {
    var s = { cv: cv, draw: draw, t: 0, seen: true, anim: false };
    sims.push(s);
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { s.seen = e[0].isIntersecting; }).observe(cv);
    return s;
  }
  function clone(a) { return a.map(function (o) { var c = {}; for (var k in o) c[k] = o[k]; return c; }); }
  function setRead(id, label, value) { var b = $(id); if (!b) return; if (label != null) b.previousElementSibling.textContent = label; b.textContent = value; }

  function curve(g, x0, x1, fn, col, w) { g.strokeStyle = col; g.lineWidth = w || 2; g.beginPath(); for (var x = x0; x <= x1; x += 1) { var y = fn(x); if (x === x0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }

  var h = 6.626e-34, c0 = 3e8, qe = 1.6e-19;
  // ---------- shared look for the chapter 19 sims ----------
  var RM = reduce; reduce = false;   // keep the frame loop; with reduced motion every sim starts paused instead
  FONT = "15px Prompt, sans-serif"; BOLD = "600 15px Prompt, sans-serif";
  var SMALL = "14px Prompt, sans-serif", PURPLE = "#7C3AED";
  var boxes = [];
  function rrect(g, x, y, w, hh, r) { r = Math.max(0, Math.min(r, w / 2, hh / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fillR(g, x, y, w, hh, r, col) { rrect(g, x, y, w, hh, r); g.fillStyle = col; g.fill(); }
  function stage(g, W, H) { boxes = []; rrect(g, 0.5, 0.5, W - 1, H - 1, 12); g.fillStyle = "#F8FAFC"; g.fill(); g.strokeStyle = GRID; g.lineWidth = 1; g.stroke(); }
  function extent(g, s, x, align, font) { g.font = font || FONT; var w = g.measureText(s).width; g.font = FONT; return [align === "center" ? x - w / 2 : align === "right" ? x - w : x, w]; }
  function put(g, s, x, y, col, align, font) { var e = extent(g, s, x, align, font); boxes.push([e[0], y - 12, e[1], 16]); text(g, s, x, y, col, align, font); }
  function labelAt(g, s, x, y, col, align, font) {
    var e = extent(g, s, x, align, font), w = e[1], W = g.canvas.clientWidth || 300, H = g.canvas.clientHeight || 300, x0 = Math.max(6, Math.min(W - 6 - w, e[0])), y0 = Math.max(14, Math.min(H - 6, y)), n;
    function free(yy) { return yy >= 14 && yy <= H - 6 && !boxes.some(function (b) { return x0 - 3 < b[0] + b[2] + 3 && x0 + w + 3 > b[0] - 3 && yy - 12 < b[1] + 16 && yy + 4 > b[1]; }); }
    y = y0;
    for (n = 0; n < 16; n++) { var yy = y0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 18; if (free(yy)) { y = yy; break; } }
    boxes.push([x0, y - 12, w, 16]); tag(g, s, x0, y, col, "left", font);
  }
  function player(id, s) {
    var b = $(id); s.paused = RM; if (!b) return;
    function mark() { b.textContent = s.paused ? "เล่น" : "หยุด"; b.setAttribute("aria-pressed", s.paused ? "true" : "false"); }
    b.addEventListener("click", function () { s.paused = !s.paused; mark(); s.draw(0); });
    hook(b, "_rs", function () { s.paused = RM; mark(); s.draw(0); });
    s.run = function () { s.paused = false; mark(); };
    mark();
  }
  function wl(nm, a) {
    var r = 0, g = 0, b = 0;
    if (nm < 380 || nm > 750) return "rgba(150,150,150," + (a == null ? 1 : a) + ")";
    if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
    return "rgba(" + Math.round(r * 255) + "," + Math.round(g * 255) + "," + Math.round(b * 255) + "," + (a == null ? 1 : a) + ")";
  }
  function lightCol(nm) { return nm >= 380 && nm <= 750 ? wl(nm) : nm > 750 ? "#c0336f" : PURPLE; }
  function axes(g, x0, y0, x1, y1) { line(g, x0, y1, x1, y1, INK, 1.5); line(g, x0, y0, x0, y1, INK, 1.5); }
  function clipped(g, x, y, w, hh, fn) { g.save(); g.beginPath(); g.rect(x, y, w, hh); g.clip(); fn(); g.restore(); }
  // height = width * ratio, but never taller than max px (ratio is capped at 1.3)
  function fitH(cv, max, ratio) { return fit(cv, Math.min(ratio || 1.3, max / (cv.clientWidth || 300))); }

  // <pure>  (no DOM in this block: build_b/test_nuc.js evaluates it in node)
  var SYM = ("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn " +
    "Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm").split(" ");
  var THAI = "ไฮโดรเจน ฮีเลียม ลิเทียม เบริลเลียม โบรอน คาร์บอน ไนโตรเจน ออกซิเจน ฟลูออรีน นีออน โซเดียม แมกนีเซียม อะลูมิเนียม ซิลิคอน ฟอสฟอรัส กำมะถัน คลอรีน อาร์กอน โพแทสเซียม แคลเซียม".split(" ");
  var STABLE = { 1: [0, 1], 2: [1, 2], 3: [3, 4], 4: [5], 5: [5, 6], 6: [6, 7], 7: [7, 8], 8: [8, 9, 10], 9: [10], 10: [10, 11, 12], 11: [12], 12: [12, 13, 14], 13: [14], 14: [14, 15, 16], 15: [16], 16: [16, 17, 18, 20], 17: [18, 20], 18: [18, 20, 22], 19: [20, 22], 20: [20, 22, 23, 24, 26, 28] };
  function status(Z, N) {
    var list = STABLE[Z], lo = list[0], hi = list[list.length - 1];
    if (Z === 1 && N === 0) return { k: "s", t: "เสถียร (โปรตอนตัวเดียว)" };
    if (Z === 4 && N === 4) return { k: "u", t: "แตกเป็นแอลฟา 2 ตัวทันที" };
    if (list.indexOf(N) >= 0) return { k: "s", t: "เสถียร" };
    if (Math.min.apply(null, list.map(function (n) { return Math.abs(n - N); })) > 6) return { k: "x", t: "ไม่มีนิวเคลียสนี้ นิวคลีออนยึดกันไม่ได้" };
    if (N > hi) return { k: "u", t: "ไม่เสถียร: นิวตรอนเกิน มักสลายแบบ β⁻" };
    if (N < lo) return { k: "u", t: "ไม่เสถียร: โปรตอนเกิน มักสลายแบบ β⁺" };
    return { k: "u", t: "ไม่เสถียร (สลายช้า)" };
  }
  // decay practice: [Z, A, Thai name, excited]
  var START = { am: [95, 241, "อะเมริเซียม"], u: [92, 235, "ยูเรเนียม"], c: [6, 14, "คาร์บอน"], sr: [38, 90, "สตรอนเชียม"], cs: [55, 137, "ซีเซียม"], tc: [43, 99, "เทคนีเชียม", true] };
  var MAXSTEP = 5;
  function decay(s, mode) {   // returns the new nucleus, or null when the rule cannot be applied
    var Z = s.Z, A = s.A;
    if (mode === "g") return s.ex ? { Z: Z, A: A, ex: false } : null;
    if (mode === "a") { Z -= 2; A -= 4; } else if (mode === "bm") Z += 1; else Z -= 1;
    return Z >= 1 && Z <= SYM.length && A - Z >= 0 ? { Z: Z, A: A, ex: false } : null;
  }
  function bandZ(A) { return A / (1.98 + 0.0155 * Math.pow(A, 2 / 3)); }
  // mass defect: [symbol, Z, A, atomic mass (u)]
  var BM = [["He", 2, 3, 3.016029], ["Li", 3, 6, 6.015123], ["Be", 4, 9, 9.012183], ["C", 6, 13, 13.003355], ["O", 8, 16, 15.994915], ["Al", 13, 27, 26.981538], ["Fe", 26, 56, 55.934936], ["Ni", 28, 62, 61.928345], ["Ag", 47, 107, 106.905092], ["Au", 79, 197, 196.966569], ["Pb", 82, 208, 207.976652]];
  var MH = 1.007825, MN = 1.008665, UMEV = 931.5;
  function binding(row) {
    var parts = row[1] * MH + (row[2] - row[1]) * MN, dm = parts - row[3];
    return { parts: parts, dm: dm, eb: dm * UMEV, per: dm * UMEV / row[2] };
  }
  // radiation in a field: +1 = bends up on screen, -1 = down, 0 = straight (beam moves to the right)
  var RAD = { a: { q: 2, c: 0.5 }, b: { q: -1, c: 3.0 }, g: { q: 0, c: 0 } };
  function bendSign(field, dir, q) {
    if (field === "none" || q === 0) return 0;
    var s = q > 0 ? 1 : -1;
    if (field === "B") return dir === "in" ? s : -s;
    return dir === "top" ? -s : s;   // dir = where the positive plate is
  }
  function through(mat, x, type) {   // x: mm for paper and aluminium, cm for lead
    if (x <= 0) return 1;
    if (mat === "paper") return type === "a" ? (x > 0.05 ? 0 : 1) : 1;
    if (mat === "al") return type === "a" ? 0 : type === "b" ? Math.max(0, 1 - x / 3) : Math.exp(-0.02 * x);
    return type === "g" ? Math.exp(-0.6 * x) : 0;
  }
  function dose(r, t, shield) { return 100 * (t / 10) / (r * r) * (shield ? through("pb", 2, "g") : 1); }
  function lambda(T) { return 0.693 / T; }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // alive: array of 0/1; returns indexes that decayed during dt
  function decayStep(alive, lam, dt, rand) {
    var p = 1 - Math.exp(-lam * dt), out = [], i;
    for (i = 0; i < alive.length; i++) if (alive[i] && rand() < p) { alive[i] = 0; out.push(i); }
    return out;
  }
  function kChain(nu, p) { return nu * (1 - p); }
  function kState(k) { return k < 0.95 - 1e-9 ? "ดับ" : k <= 1.05 + 1e-9 ? "คงที่" : "ลุกลาม"; }
  var PART = { em: { mc2: 0.511, q: -1, name: "e⁻" }, ep: { mc2: 0.511, q: 1, name: "e⁺" }, p: { mc2: 938.3, q: 1, name: "p" }, a: { mc2: 3727, q: 2, name: "α" } };
  function pc(K, mc2) { return Math.sqrt(K * K + 2 * K * mc2); }
  function radiusRel(kind, K, B) { var o = PART[kind]; return B <= 0 ? Infinity : pc(K, o.mc2) / pc(5, 0.511) * (0.5 / B) / Math.abs(o.q); }
  function turnSign(q, dir) { return (q > 0 ? 1 : -1) * (dir === "in" ? 1 : -1); }   // +1 = counter-clockwise on screen
  var QK = { u: 2, d: -1, U: -2, D: 1 };   // charge in thirds of e; capital = antiquark
  function thirds(list) { return list.reduce(function (s, q) { return s + QK[q]; }, 0); }
  function frac(n) { return (n > 0 ? "+" : n < 0 ? "−" : "") + (Math.abs(n) % 3 === 0 ? String(Math.abs(n) / 3) : Math.abs(n) + "/3"); }
  function hadron(list, slots) {
    if (list.length < slots) return { name: "ยังเติมไม่ครบ", type: "—", ok: false };
    var anti = list.filter(function (q) { return q === q.toUpperCase(); }).length, key = list.slice().sort().join(""), bad = { name: "รวมแบบนี้ไม่ได้", type: "—", ok: false };
    if (slots === 3) {
      if (anti !== 0 && anti !== 3) return bad;
      var N = { duu: "โปรตอน p", ddu: "นิวตรอน n", DUU: "แอนติโปรตอน p̄", DDU: "แอนตินิวตรอน" }[key];
      return { name: N || "อนุภาคอื่นนอกบทเรียน", type: "แบริออน", ok: true };
    }
    if (anti !== 1) return bad;
    return { name: { Du: "ไพออน π⁺", Ud: "ไพออน π⁻", Uu: "ไพออนเป็นกลาง π⁰", Dd: "ไพออนเป็นกลาง π⁰" }[key], type: "มีซอน", ok: true };
  }
  // </pure>
  window.__nuc = { status: status, decay: decay, START: START, BM: BM, binding: binding, bendSign: bendSign, through: through, dose: dose, lambda: lambda, rng: rng, decayStep: decayStep, kChain: kChain, kState: kState, radiusRel: radiusRel, turnSign: turnSign, thirds: thirds, frac: frac, hadron: hadron };

  // ---------- shared drawing for chapter 20 ----------
  var ORANGE = "#EA580C", NEUT = "#94A3B8", sprites = {};
  var SHADE = { p: ["#FBCFE0", RED, "#7A1E46"], n: ["#F1F5F9", NEUT, "#475569"], a: ["#FED7AA", ORANGE, "#7C2D12"], e: ["#DBEAFE", BLUE, "#1E3A8A"], pos: ["#EDE9FE", PURPLE, "#4C1D95"], live: ["#D1FAE5", GREEN, "#065F46"], dead: ["#F1F5F9", "#CBD5E1", "#94A3B8"], f1: ["#FEF3C7", GOLD, "#92400E"], f2: ["#CFFAFE", "#0891B2", "#164E63"] };
  // shaded sphere, cached as a small picture so that hundreds can be drawn each frame
  function ball(g, x, y, r, kind) {
    var rr = Math.max(1, Math.round(r * 2) / 2), key = kind + rr, c = sprites[key];
    if (!c) {
      var d = (window.devicePixelRatio || 1) * 2, col = SHADE[kind]; c = sprites[key] = document.createElement("canvas"); c.width = c.height = Math.ceil(rr * 2 * d) + 2;
      var k = c.getContext("2d"), m = c.width / 2, R = rr * d, gr = k.createRadialGradient(m - R * 0.35, m - R * 0.4, R * 0.05, m, m, R);
      gr.addColorStop(0, col[0]); gr.addColorStop(0.45, col[1]); gr.addColorStop(1, col[2]); k.fillStyle = gr; k.beginPath(); k.arc(m, m, R, 0, TAU); k.fill();
      c.half = c.width / 2 / d;
    }
    g.drawImage(c, x - c.half, y - c.half, c.half * 2, c.half * 2);
  }
  function spot(i, r) { var a = i * 2.39996, d = i ? r * 0.93 * Math.sqrt(i + 0.3) : 0; return [d * Math.cos(a), d * Math.sin(a)]; }
  function ballR(A, max, cap) { return Math.min(cap || 11, max / (0.93 * Math.sqrt(A) + 1)); }
  // cluster of Z protons and N neutrons; types (array of "p"/"n") and fly (index -> 0..1) are optional
  function nucleusBall(g, x, y, Z, N, r, types, fly) {
    var A = Z + N, i;
    for (i = A - 1; i >= 0; i--) {
      var p = spot(i, r), t = types ? types[i] : (Math.floor((i + 1) * Z / A) > Math.floor(i * Z / A) ? "p" : "n"), u = fly && fly[i] != null ? fly[i] : 1, e = (1 - u) * (1 - u);
      ball(g, x + p[0] + e * 90 * Math.cos(i * 1.7), y + p[1] + e * 70 * Math.sin(i * 1.7), r, t);
    }
  }
  // nuclide symbol with mass number above atomic number; centred on x
  function nuclide(g, x, y, sym, A, Z, size) {
    var big = "600 " + size + "px Prompt, sans-serif", small = "500 " + Math.max(13, Math.round(size * 0.46)) + "px Prompt, sans-serif";
    g.font = small; var wn = Math.max(g.measureText(String(A)).width, g.measureText(String(Z)).width);
    g.font = big; var ws = g.measureText(sym).width, x0 = x - (wn + 3 + ws) / 2;
    text(g, sym, x0 + wn + 3, y, INK, "left", big);
    text(g, String(A), x0 + wn, y - size * 0.46, INK, "right", small);
    text(g, String(Z), x0 + wn, y + size * 0.1, RED, "right", small);
    boxes.push([x0, y - size, wn + 3 + ws, size * 1.15]);
  }
  function wavy(g, x1, y1, x2, y2, col, w, phase) {
    var L = Math.hypot(x2 - x1, y2 - y1), i; if (L < 2) return;
    var dx = (x2 - x1) / L, dy = (y2 - y1) / L;
    g.strokeStyle = col; g.lineWidth = w || 3; g.beginPath();
    for (i = 0; i <= L; i += 2) { var k = 5 * Math.sin(i / 3 - (phase || 0)), px = x1 + dx * i - dy * k, py = y1 + dy * i + dx * k; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  }
  function glow(g, x, y, r, rgb, a) { var gr = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r)); gr.addColorStop(0, "rgba(" + rgb + "," + a + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.max(1, r), 0, TAU); g.fill(); }
  function spark(g, x, y, u, col) { var i; for (i = 0; i < 6; i++) { var a = i * TAU / 6 + 0.4; line(g, x + Math.cos(a) * (2 + u * 8), y + Math.sin(a) * (2 + u * 8), x + Math.cos(a) * (5 + u * 11), y + Math.sin(a) * (5 + u * 11), col, 1.5); } }
  // a "reset" keeps the tab that is open
  function keepTab(id, sg, get) { var el = $(id), saved; hook(el, "_pre", function () { saved = get(); }); hook(el, "_post", function () { sg.set(saved); }); }
  function show(id, on) { var e = $(id); if (e) e.hidden = !on; }
  function readShow(id, on) { var e = $(id); if (e) e.parentNode.hidden = !on; }
  // only touch the DOM when the text really changes (readouts are redrawn every frame)
  function read(id, label, value) { var b = $(id); if (!b) return; if (label != null && b.previousElementSibling.textContent !== label) b.previousElementSibling.textContent = label; if (b.textContent !== value) b.textContent = value; }
  function say(id, t) { var e = $(id); if (e && e.textContent !== t) e.textContent = t; }

  // S1) chart of nuclides: build a nucleus / practise decay
  (function () {
    var cv = $("nzStage"); if (!cv) return;
    var p = { tab: "build", Z: 6, N: 7, sp: 1, start: "am" }, types = [], fly = {}, hyd = 0, car = 0, path = [], em = null, view = null, msg = "", blink = 0, s, sZ, sN, tabS, quiet = false;
    function sync(animate) {
      var cp = types.filter(function (t) { return t === "p"; }).length, cn = types.length - cp, i;
      while (cp > p.Z) { i = types.lastIndexOf("p"); types.splice(i, 1); cp--; fly = {}; }
      while (cn > p.N) { i = types.lastIndexOf("n"); types.splice(i, 1); cn--; fly = {}; }
      while (cp < p.Z || cn < p.N) {
        var t = cp < p.Z && (cn >= p.N || (cp + 1) * p.N <= (cn + 1) * p.Z) ? "p" : "n";
        if (animate && s && !s.paused) fly[types.length] = 0;
        types.push(t); if (t === "p") cp++; else cn++;
      }
    }
    function cur() { return path[path.length - 1]; }
    function restartPath() { var a = START[p.start]; path = [{ Z: a[0], A: a[1], ex: !!a[3], mode: null }]; em = null; msg = ""; view = null; equations(); }
    function nk(A, Z, sym, m) { return '<span class="nk"><i>' + A + (m ? "m" : "") + '</i><i>' + Z + "</i></span>" + sym; }
    function equations() {
      var ol = $("nzEq"); if (!ol) return;
      ol.innerHTML = path.length < 2 ? "<li class=\"none\">ยังไม่ได้สลาย กดปุ่มรังสีเพื่อดูสมการ</li>" : path.slice(1).map(function (b, i) {
        var a = path[i], out = { a: nk(4, 2, "He") + " (α)", bm: nk(0, "−1", "e") + " + ν̄", bp: nk(0, "+1", "e") + " + ν", g: "γ" }[b.mode];
        return "<li>" + (i + 1) + ") " + nk(a.A, a.Z, SYM[a.Z - 1], a.ex) + " → " + nk(b.A, b.Z, SYM[b.Z - 1], b.ex) + " + " + out + "</li>";
      }).join("");
    }
    function press(mode) {
      var a = cur();
      if (path.length > MAXSTEP) msg = "กดเริ่มใหม่หรือเลือกนิวเคลียสใหม่";
      else if (mode === "g" && !a.ex) msg = "ไม่มีพลังงานส่วนเกินให้ปล่อยแกมมา";
      else {
        var b = decay(a, mode);
        if (!b) msg = "นิวเคลียสนี้เล็กเกินกว่าจะสลายแบบนี้";
        else { b.mode = mode; path.push(b); em = { mode: mode, u: s.paused ? 0.55 : 0 }; msg = path.length > MAXSTEP ? "ครบ 5 ขั้นแล้ว กดเริ่มใหม่หรือเลือกนิวเคลียสใหม่" : ""; equations(); if (s.paused) view = null; }
      }
      s.draw(0);
    }
    function drawBuild(g, W, H) {
      var topH = Math.round(H * 0.37), cx = W * 0.66, cy = topH * 0.52, A = p.Z + p.N, st = status(p.Z, p.N);
      var r = ballR(A, Math.min(topH * 0.46, W * 0.27), 12);
      if (st.k === "x") g.globalAlpha = 0.35;
      nucleusBall(g, cx, cy, p.Z, p.N, r, types, fly); g.globalAlpha = 1;
      nuclide(g, W * 0.2, topH * 0.5, SYM[p.Z - 1], A, p.Z, 40);
      put(g, THAI[p.Z - 1] + "-" + A, W * 0.2, topH * 0.5 + 30, INK, "center", BOLD);
      ball(g, 14, topH - 4, 6, "p"); put(g, "โปรตอน " + p.Z, 24, topH + 1, RED, "left", SMALL);
      ball(g, 128, topH - 4, 6, "n"); put(g, "นิวตรอน " + p.N, 138, topH + 1, "#475569", "left", SMALL);
      var x0 = 34, x1 = W - 10, y0 = topH + 30, y1 = H - 36, cw = (x1 - x0) / 20, ch = (y1 - y0) / 31, z, i;
      function X(z) { return x0 + (z - 0.5) * cw; }
      function Y(n) { return y1 - (n + 0.5) * ch; }
      fillR(g, x0, y0, x1 - x0, y1 - y0, 4, "#fff");
      [5, 10, 15, 20].forEach(function (v) { line(g, X(v), y0, X(v), y1, "#EEF2F7", 1); });
      [10, 20, 30].forEach(function (v) { line(g, x0, Y(v), x1, Y(v), "#EEF2F7", 1); });
      for (z = 1; z <= 20; z++) STABLE[z].forEach(function (n) { g.fillStyle = "#334155"; g.fillRect(X(z) - cw / 2 + 0.5, Y(n) - ch / 2 + 0.5, cw - 1, Math.max(2, ch - 1)); });
      line(g, X(1), Y(1), X(20), Y(20), ORANGE, 1.5, [5, 4]);
      axes(g, x0, y0, x1, y1);
      [1, 5, 10, 15, 20].forEach(function (v) { put(g, String(v), X(v), y1 + 15, MUTED, "center", SMALL); });
      [0, 10, 20, 30].forEach(function (v) { put(g, String(v), x0 - 5, Y(v) + 5, MUTED, "right", SMALL); });
      put(g, "Z (โปรตอน)", (x0 + x1) / 2, H - 6, INK, "center", SMALL);
      put(g, "N (นิวตรอน)", 8, y0 - 7, INK, "left", SMALL);
      put(g, "■ เสถียร", W - 8, y0 - 7, "#334155", "right", SMALL);
      var pulse = s.paused ? 0 : Math.sin(blink * 5), px = X(p.Z), py = Y(p.N);
      glow(g, px, py, 14 + 3 * pulse, "192,51,111", 0.4); dot(g, px, py, 4.5 + pulse, RED); ring(g, px, py, 7 + pulse, "#fff", 1.5); ring(g, px, py, 8.5 + pulse, RED, 1.5);
      labelAt(g, "N = Z", X(18), Y(18) + 20, ORANGE, "left", SMALL);
      read("nzR1", "A = Z + N", A + " = " + p.Z + " + " + p.N);
      read("nzR2", "นิวตรอน/โปรตอน", (p.N / p.Z).toFixed(2));
      read("nzR3", "สถานะ", st.t);
    }
    function drawDecay(g, W, H) {
      var topH = Math.round(H * 0.4), a = cur(), N = a.A - a.Z, cx = W * 0.52, cy = topH * 0.55;
      var R = Math.min(topH * 0.38, W * 0.2), r = ballR(a.A, R, 12), sym = SYM[a.Z - 1];
      if (a.ex) { var pl = s.paused ? 0 : Math.sin(blink * 6) * 4; glow(g, cx, cy, R * 1.45 + pl, "245,158,11", 0.75); }
      nucleusBall(g, cx, cy, a.Z, N, r);
      nuclide(g, W * 0.15, topH * 0.5, sym, a.A + (a.ex ? "m" : ""), a.Z, 34);
      if (a.ex) put(g, "สถานะกระตุ้น", 8, topH - 6, "#B45309", "left", SMALL);
      if (em) {
        var u = em.u, ex = cx + 10 + u * (W - cx - 30), ey = cy - u * topH * 0.3, lab;
        if (em.mode === "a") { [[-5, -4, "a"], [5, -4, "a"], [-5, 5, "a"], [5, 5, "a"]].forEach(function (q) { ball(g, ex + q[0], ey + q[1], 7, "a"); }); lab = "α"; }
        else if (em.mode === "g") { wavy(g, cx + u * (W - cx - 60), ey, ex + 14, ey - 6, GOLD, 3.5, blink * 12); lab = "γ"; }
        else {
          ball(g, ex, ey, 7, em.mode === "bm" ? "e" : "pos"); lab = em.mode === "bm" ? "β⁻" : "β⁺";
          var nx = cx + 10 + u * (W - cx - 40), ny = cy + u * topH * 0.3;
          g.globalAlpha = 0.45; dot(g, nx, ny, 4, MUTED); line(g, cx + 10 + u * 0.6 * (W - cx - 40), cy + u * 0.6 * topH * 0.3, nx, ny, MUTED, 1.5, [3, 4]); g.globalAlpha = 1;
          labelAt(g, em.mode === "bm" ? "ν̄" : "ν", nx, ny + 20, MUTED, "center", SMALL);
        }
        labelAt(g, lab, ex, ey - 15, em.mode === "a" ? ORANGE : em.mode === "bm" ? BLUE : em.mode === "bp" ? PURPLE : "#B45309", "center", BOLD);
      }
      var v = view || (view = { z: a.Z, n: N });
      var x0 = 36, x1 = W - 8, y0 = topH + 28, y1 = H - 34, cw = (x1 - x0) / 13, ch = (y1 - y0) / 17, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      function X(z) { return mx + (z - v.z) * cw; }
      function Y(n) { return my - (n - v.n) * ch; }
      fillR(g, x0, y0, x1 - x0, y1 - y0, 4, "#fff");
      clipped(g, x0, y0, x1 - x0, y1 - y0, function () {
        var z, n;
        for (z = Math.floor(v.z) - 7; z <= v.z + 8; z++) for (n = Math.floor(v.n) - 9; n <= v.n + 10; n++) {
          if (z < 1 || n < 0) continue;
          g.fillStyle = Math.abs(z - bandZ(z + n)) <= 2 ? "#BBF7D0" : "#F8FAFC"; g.fillRect(X(z) - cw / 2 + 0.5, Y(n) - ch / 2 + 0.5, cw - 1, ch - 1);
        }
        path.forEach(function (b, i) {
          if (!i) return; var q = path[i - 1], col = b.mode === "a" ? ORANGE : b.mode === "bm" ? BLUE : b.mode === "bp" ? PURPLE : GOLD;
          if (b.mode === "g") ring(g, X(b.Z), Y(b.A - b.Z), 10, GOLD, 2.5); else arrow(g, X(q.Z), Y(q.A - q.Z), X(b.Z), Y(b.A - b.Z), col, 3);
        });
        path.forEach(function (b) { dot(g, X(b.Z), Y(b.A - b.Z), 3.5, INK); });
        ring(g, X(a.Z), Y(N), 7.5, RED, 2.5);
      });
      rrect(g, x0, y0, x1 - x0, y1 - y0, 4); g.strokeStyle = "#94A3B8"; g.lineWidth = 1; g.stroke();
      var k, step = cw < 24 ? 4 : 2;
      for (k = Math.ceil((v.z - 6) / step) * step; k <= v.z + 6; k += step) if (k >= 1 && X(k) > x0 + 8 && X(k) < x1 - 8) put(g, String(k), X(k), y1 + 15, MUTED, "center", SMALL);
      for (k = Math.ceil((v.n - 8) / 4) * 4; k <= v.n + 8; k += 4) if (k >= 0 && Y(k) > y0 + 6 && Y(k) < y1 - 4) put(g, String(k), x0 - 4, Y(k) + 5, MUTED, "right", SMALL);
      put(g, "Z", (x0 + x1) / 2, H - 6, INK, "center"); put(g, "N", 10, y0 - 7, INK, "left");
      put(g, "แถบเขียว = เสถียร (แนวประมาณ)", W - 8, y0 - 7, "#047857", "right", SMALL);
      var lx = X(a.Z); labelAt(g, sym + "-" + a.A + (a.ex ? "m" : ""), lx > W - 80 ? lx - 12 : lx + 12, Y(N) + 4, RED, lx > W - 80 ? "right" : "left", BOLD);
      if (msg) labelAt(g, msg.length > 34 ? "กดเริ่มใหม่หรือเลือกใหม่" : msg, W / 2, 16, RED, "center", SMALL);
      read("nzR1", "นิวเคลียสตอนนี้", START[p.start] && a.Z === START[p.start][0] && a.A === START[p.start][1] ? START[p.start][2] + "-" + a.A + (a.ex ? "m" : "") : sym + "-" + a.A);
      read("nzR2", "สลายไปแล้ว", (path.length - 1) + " / " + MAXSTEP + " ขั้น");
      read("nzR3", "Z และ N", "Z = " + a.Z + " · N = " + N);
      say("nzMsg", msg);
    }
    s = sim(cv, function () {
      var c = fitH(cv, 480, 1.55), g = c.g; stage(g, c.w, c.h);
      if (p.tab === "build") drawBuild(g, c.w, c.h); else drawDecay(g, c.w, c.h);
    });
    s.anim = true;
    s.step = function (dt) {
      if (s.paused) return; var d = dt * p.sp, k; blink += d;
      for (k in fly) { fly[k] += d / 0.3; if (fly[k] >= 1) delete fly[k]; }
      if (em) { em.u += d / 1.6; if (em.u >= 1) em = null; }
      if (view && path.length) { var a = cur(), f = Math.min(1, d * 5); view.z += (a.Z - view.z) * f; view.n += (a.A - a.Z - view.n) * f; }
    };
    player("nzPlay", s);
    restartPath(); sync(false);
    tabS = seg("nzTab", function (v) { p.tab = v; show("nzBuild", v === "build"); show("nzDecay", v === "decay"); show("nzEqBox", v === "decay"); s.draw(0); });
    keepTab("nzTab", tabS, function () { return p.tab; });
    sZ = slider("nzZ", function (v) { p.Z = Math.round(v); sync(true); s.draw(0); });
    sN = slider("nzN", function (v) { p.N = Math.round(v); sync(true); s.draw(0); });
    function setZN(z, n) { sZ.set(z); sN.set(n); }
    button("nzPp", function () { sZ.set(p.Z + 1); }); button("nzPm", function () { sZ.set(p.Z - 1); });
    button("nzNp", function () { sN.set(p.N + 1); }); button("nzNm", function () { sN.set(p.N - 1); });
    button("nzH", function () { setZN(1, hyd % 3); hyd++; });
    button("nzC", function () { setZN(6, 6 + car % 3); car++; });
    pick("nzStart", function (v) { p.start = v; restartPath(); s.draw(0); });
    button("nzA", function () { press("a"); }); button("nzBm", function () { press("bm"); }); button("nzBp", function () { press("bp"); }); button("nzG", function () { press("g"); });
    button("nzBack", function () { if (path.length > 1) { path.pop(); em = null; msg = ""; view = null; equations(); } else msg = "อยู่ที่นิวเคลียสตั้งต้นแล้ว"; s.draw(0); });
    slider("nzSp", function (v) { p.sp = v; });
    hook(cv, "_post", function () { hyd = 0; car = 0; types = []; fly = {}; sync(false); restartPath(); say("nzMsg", ""); s.draw(0); });
    show("nzBuild", true); show("nzDecay", false); show("nzEqBox", false); s.draw(0);
  })();

  // S2) mass defect balance and the binding-energy curve
  (function () {
    var cv = $("bmStage"); if (!cv) return;
    var p = { i: 4, step: 1, sp: 1 }, split = false, u = 0, flash = 0, s;
    function nm() { var r = BM[p.i]; return r[0] + "-" + r[2]; }
    function lines() {
      var r = BM[p.i], b = binding(r), N = r[2] - r[1], out = [
        "① มวลชิ้นส่วน = " + r[1] + " × 1.007825 + " + N + " × 1.008665 = " + b.parts.toFixed(6) + " u",
        "② Δm = " + b.parts.toFixed(6) + " − " + r[3].toFixed(6) + " = " + b.dm.toFixed(6) + " u",
        "③ E<sub>b</sub> = Δm × 931.5 MeV = " + b.eb.toFixed(2) + " MeV",
        "④ E<sub>b</sub>/A = " + b.eb.toFixed(2) + " ÷ " + r[2] + " = " + b.per.toFixed(3) + " MeV"];
      var el = $("bmCalc"); if (el) el.innerHTML = out.slice(0, p.step).map(function (t) { return "<li>" + t + "</li>"; }).join("");
    }
    s = sim(cv, function () {
      var c = fitH(cv, 480, 1.55), g = c.g, W = c.w, H = c.h, row = BM[p.i], Z = row[1], A = row[2], N = A - Z, b = binding(row);
      stage(g, W, H);
      var topH = Math.round(H * 0.52), px = W / 2, py = 56, L = Math.min(W * 0.29, 150), tilt = u * (0.07 + 0.13 * Math.min(1, b.dm / 1.8));
      var lx = px - L * Math.cos(tilt), ly = py + L * Math.sin(tilt), rx = px + L * Math.cos(tilt), ry = py - L * Math.sin(tilt), drop = 78, panW = Math.min(W * 0.38, 160);
      // stand and beam
      fillR(g, px - 4, py, 8, 98, 3, "#CBD5E1"); fillR(g, px - 28, py + 94, 56, 9, 4.5, "#94A3B8");
      line(g, lx, ly, rx, ry, "#475569", 6); dot(g, px, py, 8, "#334155"); dot(g, px, py, 3, GOLD);
      [[lx, ly], [rx, ry]].forEach(function (q) {
        line(g, q[0], q[1], q[0] - panW / 2 + 4, q[1] + drop, "#94A3B8", 1.2); line(g, q[0], q[1], q[0] + panW / 2 - 4, q[1] + drop, "#94A3B8", 1.2);
        dot(g, q[0], q[1], 4, "#334155"); fillR(g, q[0] - panW / 2, q[1] + drop, panW, 7, 3.5, "#64748B");
      });
      // the atom on the right pan
      var R = 30, r = ballR(A, R, 8), ax = rx, ay = ry + drop - R - 2;
      if (flash > 0) glow(g, ax, ay, 70, "245,158,11", 0.75 * Math.min(1, flash));
      ring(g, ax, ay, R + 5, "rgba(37,99,235,0.35)", 1.2); ball(g, ax + R + 5, ay, 3, "e");
      nucleusBall(g, ax, ay, Z, N, r);
      // the loose parts that fly to the left pan
      var br = 8, per, rows, i;
      for (; br > 1.8; br -= 0.25) { per = Math.floor((panW - 8) / (br * 2)); rows = Math.ceil(A / per); if (rows * br * 1.75 <= 62) break; }
      per = Math.max(1, Math.floor((panW - 8) / (br * 2)));
      if (u > 0) for (i = A - 1; i >= 0; i--) {
        var row_ = Math.floor(i / per), inRow = Math.min(per, A - row_ * per), tx = lx - inRow * br + br + (i % per) * br * 2, ty = ly + drop - br - row_ * br * 1.75;
        var sp = spot(i, r), q = Math.max(0, Math.min(1, u * 1.5 - (i / A) * 0.5)), e = q * q * (3 - 2 * q);
        var t = Math.floor((i + 1) * Z / A) > Math.floor(i * Z / A) ? "p" : "n";
        ball(g, ax + sp[0] + (tx - ax - sp[0]) * e, ay + sp[1] + (ty - ay - sp[1]) * e - Math.sin(Math.PI * e) * 55, br, t);
      }
      else { rrect(g, lx - panW / 2 + 8, ly + drop - 46, panW - 16, 40, 8); g.setLineDash([4, 4]); g.strokeStyle = "#94A3B8"; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); put(g, "กด “แยก”", lx, ly + drop - 21, MUTED, "center", SMALL); }
      var base = py + drop + Math.sin(0.2) * L + 24;
      put(g, "H-1 × " + Z + " + n × " + N, W * 0.25, base, INK, "center", BOLD);
      put(g, b.parts.toFixed(6) + " u", W * 0.25, base + 19, INK, "center", SMALL);
      put(g, "อะตอม " + nm(), W * 0.75, base, INK, "center", BOLD);
      put(g, row[3].toFixed(6) + " u", W * 0.75, base + 19, INK, "center", SMALL);
      put(g, "การเอียงของคานขยายเกินจริง", W / 2, base + 40, MUTED, "center", SMALL);
      if (flash > 0) { labelAt(g, p.step >= 3 ? "ต้องใส่พลังงาน Eb = " + b.eb.toFixed(2) + " MeV" : "ต้องใส่พลังงานยึดเหนี่ยว Eb", W / 2, 22, "#B45309", "center", BOLD); }
      else if (split) put(g, "แยกกันแล้ว มวลรวมมากกว่า", W / 2, 22, INK, "center", SMALL);
      // curve
      var x0 = 30, x1 = W - 14, y0 = topH + 32, y1 = H - 34;
      function X(a) { return x0 + a / 220 * (x1 - x0); }
      function Y(v) { return y1 - v / 9.5 * (y1 - y0); }
      fillR(g, x0, y0 - 8, x1 - x0, y1 - y0 + 8, 4, "#fff");
      [2, 4, 6, 8].forEach(function (v) { line(g, x0, Y(v), x1, Y(v), "#EEF2F7", 1); });
      axes(g, x0, y0 - 8, x1, y1);
      [0, 2, 4, 6, 8].forEach(function (v) { put(g, String(v), x0 - 5, Y(v) + 5, MUTED, "right", SMALL); });
      [0, 50, 100, 150, 200].forEach(function (a) { put(g, String(a), X(a), y1 + 16, MUTED, "center", SMALL); });
      put(g, "เลขมวล A", (x0 + x1) / 2, H - 6, INK, "center", SMALL);
      put(g, "Eb/A (MeV)", 8, y0 - 14, INK, "left", SMALL);
      g.strokeStyle = "#93C5FD"; g.lineWidth = 2.5; g.beginPath(); BM.forEach(function (m, i) { var x = X(m[2]), y = Y(binding(m).per); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      BM.forEach(function (m) { dot(g, X(m[2]), Y(binding(m).per), 3.5, "#94A3B8"); });
      var sx = X(A), sy = Y(b.per);
      line(g, sx, sy, sx, y1, RED, 1, [3, 3]); glow(g, sx, sy, 16, "192,51,111", 0.4); dot(g, sx, sy, 6.5, RED); ring(g, sx, sy, 6.5, "#fff", 1.5);
      labelAt(g, nm(), sx > W - 70 ? sx - 8 : sx + 8, sy + 24, RED, sx > W - 70 ? "right" : "left", BOLD);
      read("bmR1", null, p.step >= 2 ? b.dm.toFixed(6) + " u" : "ขั้น ②");
      read("bmR2", null, p.step >= 3 ? b.eb.toFixed(2) + " MeV" : "ขั้น ③");
      read("bmR3", null, p.step >= 4 ? b.per.toFixed(3) + " MeV" : "ขั้น ④");
    });
    s.anim = true;
    s.step = function (dt) {
      if (s.paused) return; var d = dt * p.sp;
      if (split && u < 1) { u = Math.min(1, u + d / 1.6); } else if (!split && u > 0) u = Math.max(0, u - d / 1.2);
      if (flash > 0) flash = Math.max(0, flash - d / 2.5);
    };
    player("bmPlay", s);
    function reset() { split = false; u = 0; flash = 0; }
    pick("bmN", function (v) { p.i = +v; reset(); lines(); s.draw(0); });
    var st = seg("bmStep", function (v) { p.step = +v; lines(); s.draw(0); });
    button("bmSplit", function () { split = true; flash = 1; if (s.paused) u = 1; s.draw(0); });
    button("bmJoin", function () { split = false; flash = 0; if (s.paused) u = 0; s.draw(0); });
    slider("bmSp", function (v) { p.sp = v; });
    hook(cv, "_post", function () { reset(); lines(); s.draw(0); });
    lines(); s.draw(0);
  })();

  // S3) radiation: in a field / shields / distance and time
  (function () {
    var cv = $("ryStage"); if (!cv) return;
    var p = { tab: "field", a: true, b: true, g: true, f: "B", bd: "in", ed: "top", k: 60, v: 100, mat: "paper", th: { paper: 0.1, al: 2, pb: 2 }, r: 1, t: 10, sh: false, sp: 1 };
    var phase = 0, parts = [], sparks = [], acc = 0, seen = { a: 0, b: 0, g: 0 }, carry = { a: 0.5, b: 0.5, g: 0.5 }, clicks = [], s, tabS;
    var NAME = { a: "α", b: "β", g: "γ" }, COL = { a: ORANGE, b: BLUE, g: "#D97706" }, KIND = { a: "a", b: "e" }, MAT = { paper: ["กระดาษ", "mm", 1], al: ["อะลูมิเนียม", "mm", 10], pb: ["ตะกั่ว", "cm", 10] };
    function size() { var W = cv.clientWidth || 300; return { W: W, H: Math.round(W * Math.min(1.4, 450 / W)) }; }
    function leadBox(g, y) { fillR(g, 6, y - 30, 40, 60, 7, "#475569"); fillR(g, 24, y - 5, 24, 10, 2, "#0F172A"); dot(g, 22, y, 6, GOLD); }
    function pathPts(type, W, H) {
      var o = RAD[type], sg = bendSign(p.f, p.f === "B" ? p.bd : p.ed, o.q), s_ = p.k / 100, v = p.v / 100, x = 48, y = H / 2, pts = [[x, y]], th = 0, n;
      for (n = 0; n < 600; n++) {
        if (p.f === "B" && sg) { th += sg * o.c * s_ / v / W * 3; x += Math.cos(th) * 3; y -= Math.sin(th) * 3; }
        else if (p.f === "E" && sg) { var m = o.c * s_ / (v * v) * (x - 48) / W, ds = 3 / Math.sqrt(1 + m * m); x += ds; y -= sg * 0.5 * o.c * s_ / (v * v) * (Math.pow(x - 48, 2) - Math.pow(x - ds - 48, 2)) / W; }
        else x += 3;
        if (x < 46 || x > W - 6 || y < 34 || y > H - 34 || Math.abs(th) > Math.PI * 1.15) break;
        pts.push([x, y]);
      }
      return pts;
    }
    function drawField(g, W, H) {
      var x, y, i, mid = H / 2;
      if (p.f === "B") for (x = 70; x < W - 12; x += 42) for (y = 52; y < H - 40; y += 42) { ring(g, x, y, 7, "#BFDBFE", 1.5); if (p.bd === "in") { line(g, x - 4, y - 4, x + 4, y + 4, "#BFDBFE", 1.5); line(g, x - 4, y + 4, x + 4, y - 4, "#BFDBFE", 1.5); } else dot(g, x, y, 2.5, "#93C5FD"); }
      if (p.f === "E") {
        var topPos = p.ed === "top";
        [[8, topPos], [H - 26, !topPos]].forEach(function (q) { fillR(g, 54, q[0], W - 62, 18, 5, q[1] ? RED : BLUE); var s2 = q[1] ? "+  +  +  +  +" : "−  −  −  −  −"; text(g, s2, (54 + W - 8) / 2, q[0] + 14, "#fff", "center", BOLD); });
        for (x = 80; x < W - 12; x += 56) arrow(g, x, topPos ? 38 : H - 38, x, topPos ? H - 38 : 38, "#E2E8F0", 2);
      }
      leadBox(g, mid);
      put(g, "ลำรังสี", 26, mid + 48, INK, "center", SMALL);
      if (p.f !== "E") put(g, p.f === "B" ? (p.bd === "in" ? "สนาม B ⊗ พุ่งเข้าจอ" : "สนาม B ⊙ พุ่งออกจากจอ") : "ไม่มีสนาม", 8, 20, INK, "left", BOLD);
      var ends = [];
      ["g", "a", "b"].forEach(function (t) {
        if (!p[t]) return; var pts = pathPts(t, W, H);
        g.strokeStyle = COL[t]; g.globalAlpha = 0.28; g.lineWidth = t === "a" ? 7 : 4; g.beginPath(); pts.forEach(function (q, n) { if (n) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); g.globalAlpha = 1;
        var gap = 11, off = (phase * (t === "a" ? 0.6 : t === "b" ? 1 : 1.2)) % gap;
        for (i = off; i < pts.length - 1; i += gap) {
          var q = pts[Math.floor(i)];
          if (t === "g") { var q2 = pts[Math.min(pts.length - 1, Math.floor(i) + 6)]; wavy(g, q[0], q[1], q2[0], q2[1], COL.g, 2, 0); }
          else ball(g, q[0], q[1], t === "a" ? 6 : 4, KIND[t]);
        }
        ends.push([t, pts[pts.length - 1], bendSign(p.f, p.f === "B" ? p.bd : p.ed, RAD[t].q) * (p.k > 0 ? 1 : 0)]);
      });
      var anyUp = ends.some(function (e) { return e[2] > 0; });
      ends.forEach(function (e) {
        var t = e[0], q = e[1], right = q[0] > W - 70, below = e[2] < 0 || (e[2] === 0 && anyUp);
        labelAt(g, t === "a" ? "α +2e" : t === "b" ? "β −e" : "γ ไม่มีประจุ", right ? W - 8 : q[0] + 6, q[1] + (below ? 24 : -11), t === "g" ? "#B45309" : COL[t], right ? "right" : "left", BOLD);
      });
      var moved = [], still = [];
      ["b", "a", "g"].forEach(function (t) { if (p[t]) (bendSign(p.f, p.f === "B" ? p.bd : p.ed, RAD[t].q) && p.k > 0 ? moved : still).push(NAME[t]); });
      read("ryR1", "เบนมากที่สุด", moved.length ? moved[0] : "ไม่มี");
      read("ryR2", "ไม่เบน", still.length ? still.join(" ") : "ไม่มี");
      readShow("ryR3", false);
    }
    function lanes(H) { return { a: H * 0.17, b: H * 0.37, g: H * 0.57 }; }
    function slab(W) { var m = MAT[p.mat], x = p.th[p.mat]; return { x: W * 0.46, w: x > 0 ? 4 + 42 * x / m[2] : 0 }; }
    function advanceShield(d) {
      var G = size(), W = G.W, L = lanes(G.H), S = slab(W), i; acc += d;
      while (acc >= 0.3) { acc -= 0.3; ["a", "b", "g"].forEach(function (t) { parts.push({ t: t, x: 48, hit: false }); }); }
      for (i = parts.length - 1; i >= 0; i--) {
        var q = parts[i], was = q.x; q.x += d * (q.t === "a" ? 90 : q.t === "b" ? 130 : 160);
        if (!q.hit && S.w > 0 && was < S.x && q.x >= S.x) {
          q.hit = true; carry[q.t] += through(p.mat, p.th[p.mat], q.t);
          if (carry[q.t] >= 1) carry[q.t] -= 1; else { sparks.push({ x: S.x + Math.random() * Math.min(8, S.w), y: L[q.t], age: 0 }); parts.splice(i, 1); continue; }
        }
        if (q.x > W - 36) { seen[q.t]++; parts.splice(i, 1); }
      }
      for (i = sparks.length - 1; i >= 0; i--) { sparks[i].age += d; if (sparks[i].age > 0.35) sparks.splice(i, 1); }
    }
    function drawShield(g, W, H) {
      var L = lanes(H), S = slab(W), m = MAT[p.mat], x = p.th[p.mat];
      ["a", "b", "g"].forEach(function (t) { line(g, 48, L[t], W - 34, L[t], "#E2E8F0", 1, [3, 5]); });
      fillR(g, 6, L.a - 22, 40, L.g - L.a + 44, 8, "#475569"); ["a", "b", "g"].forEach(function (t) { dot(g, 26, L[t], 6, GOLD); put(g, NAME[t], 52, L[t] - 12, t === "g" ? "#B45309" : COL[t], "left", BOLD); });
      if (S.w > 0) {
        var col = p.mat === "paper" ? ["#FEFCE8", "#EAB308"] : p.mat === "al" ? ["#E2E8F0", "#94A3B8"] : ["#64748B", "#334155"], gr = g.createLinearGradient(S.x, 0, S.x + S.w, 0);
        gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); fillR(g, S.x, L.a - 30, S.w, L.g - L.a + 60, 3, gr); rrect(g, S.x, L.a - 30, S.w, L.g - L.a + 60, 3); g.strokeStyle = col[1]; g.lineWidth = 1; g.stroke();
      } else line(g, S.x, L.a - 30, S.x, L.g + 30, "#94A3B8", 1.5, [4, 4]);
      put(g, m[0] + " " + num(x) + " " + m[1], Math.min(W - 60, S.x + S.w / 2), L.g + 48, INK, "center", BOLD);
      parts.forEach(function (q) { if (q.t === "g") wavy(g, q.x - 16, L.g, q.x, L.g, COL.g, 2, 0); else ball(g, q.x, L[q.t], q.t === "a" ? 6.5 : 4.5, KIND[q.t]); });
      sparks.forEach(function (q) { spark(g, q.x, q.y, q.age / 0.35, GOLD); });
      ["a", "b", "g"].forEach(function (t) { fillR(g, W - 34, L[t] - 17, 28, 34, 6, "#CBD5E1"); fillR(g, W - 30, L[t] - 13, 8, 26, 3, "#475569"); });
      var bw = (W - 28) / 3, y = H - 78;
      ["a", "b", "g"].forEach(function (t, i) {
        var bx = 8 + i * (bw + 6), pct = Math.round(through(p.mat, x, t) * 100);
        fillR(g, bx, y, bw, 68, 9, "#fff"); rrect(g, bx, y, bw, 68, 9); g.strokeStyle = COL[t]; g.lineWidth = 2; g.stroke();
        put(g, NAME[t] + " ทะลุ", bx + bw / 2, y + 17, INK, "center", SMALL);
        put(g, pct + "%", bx + bw / 2, y + 39, t === "g" ? "#B45309" : COL[t], "center", "600 20px Prompt, sans-serif");
        put(g, "นับได้ " + seen[t], bx + bw / 2, y + 60, MUTED, "center", SMALL);
        read("ryR" + (i + 1), NAME[t] + " ทะลุ (ประมาณ)", pct + "%"); readShow("ryR" + (i + 1), true);
      });
    }
    function geomD(W, H) { var sx = 28, y = H * 0.5; return { sx: sx, y: y, px: 78 + (p.r - 0.5) / 4.5 * (W - 108) }; }
    function advanceDist(d) {
      var G = size(), D = geomD(G.W, G.H), i; acc += d;
      while (acc >= 0.05) { acc -= 0.05; parts.push({ a: (Math.random() - 0.5) * (Math.random() < 0.5 ? 1.0 : 6.2), d: 8, hit: false }); }
      for (i = parts.length - 1; i >= 0; i--) {
        var q = parts[i], was = D.sx + q.d * Math.cos(q.a); q.d += d * 130; var x = D.sx + q.d * Math.cos(q.a), y = D.y + q.d * Math.sin(q.a);
        if (p.sh && !q.hit && was < 56 && x >= 56 && Math.abs(y - D.y) < 48) { q.hit = true; if (Math.random() > through("pb", 2, "g")) { parts.splice(i, 1); continue; } }
        if (x < -10 || x > G.W + 10 || y < -10 || y > G.H * 0.72) parts.splice(i, 1);
      }
      var rate = 6 * (p.sh ? through("pb", 2, "g") : 1) / (p.r * p.r);
      if (Math.random() < Math.min(1, rate * d)) clicks.push({ age: 0, dx: Math.random(), dy: Math.random() });
      for (i = clicks.length - 1; i >= 0; i--) { clicks[i].age += d; if (clicks[i].age > 0.4) clicks.splice(i, 1); }
    }
    function drawDist(g, W, H) {
      var D = geomD(W, H), y = D.y, px = D.px, val = dose(p.r, p.t, p.sh);
      [1, 2, 3, 4].forEach(function (k) { var rr = (k - 0.5) / 4.5 * (W - 108) + 78 - D.sx; clipped(g, 1, 30, W - 2, H * 0.72 - 30, function () { ring(g, D.sx, y, rr, "#E2E8F0", 1.2); }); });
      line(g, 8, y + 62, W - 8, y + 62, "#94A3B8", 2);
      parts.forEach(function (q) { var c = Math.cos(q.a), sn = Math.sin(q.a); wavy(g, D.sx + (q.d - 10) * c, y + (q.d - 10) * sn, D.sx + q.d * c, y + q.d * sn, "rgba(217,119,6,0.55)", 1.8, 0); });
      glow(g, D.sx, y, 28, "245,158,11", 0.7); dot(g, D.sx, y, 9, GOLD); ring(g, D.sx, y, 9, "#92400E", 2);
      if (p.sh) { fillR(g, 50, y - 48, 13, 96, 3, "#475569"); put(g, "ตะกั่ว 2 cm", 40, y - 56, INK, "left", SMALL); }
      // stick person
      ring(g, px, y - 22, 11, INK, 2.5); dot(g, px - 4, y - 24, 1.5, INK); dot(g, px + 4, y - 24, 1.5, INK);
      line(g, px, y - 11, px, y + 26, INK, 2.5); line(g, px - 16, y + 6, px, y - 3, INK, 2.5); line(g, px, y - 3, px + 16, y + 6, INK, 2.5);
      line(g, px, y + 26, px - 12, y + 60, INK, 2.5); line(g, px, y + 26, px + 12, y + 60, INK, 2.5);
      fillR(g, px - 24, y + 4, 13, 18, 3, "#334155"); dot(g, px - 17.5, y + 9, 3, clicks.length ? "#4ADE80" : "#14532D");
      clicks.forEach(function (q) { dot(g, px - 34 + q.dx * 40, y - 56 + q.dy * 18, 4 * (1 - q.age / 0.4) + 1, "#16A34A"); });
      arrow(g, D.sx, y + 78, px, y + 78, BLUE, 2); put(g, "r = " + p.r.toFixed(1) + " m", Math.max(60, (D.sx + px) / 2), y + 98, BLUE, "center", BOLD);
      put(g, "แหล่งรังสี γ", 8, 20, INK, "left", BOLD); put(g, "จุดเขียว = เครื่องนับ", W - 8, 20, "#15803D", "right", SMALL);
      var by = H - 42, bw = W - 24, f = Math.min(1, Math.sqrt(val / 2400));
      put(g, "ปริมาณที่ได้รับ (สัมพัทธ์) = " + num(val), 12, by - 8, INK, "left", BOLD);
      fillR(g, 12, by, bw, 16, 8, "#E2E8F0"); fillR(g, 12, by, Math.max(4, bw * f), 16, 8, val > 150 ? "#DC2626" : val > 50 ? ORANGE : GREEN);
      put(g, "(แถบย่อสเกล)", W - 12, by + 33, MUTED, "right", SMALL);
      read("ryR1", "ปริมาณ (สัมพัทธ์)", num(val));
      read("ryR2", "อัตราเทียบที่ 1 m", num(100 * (p.sh ? through("pb", 2, "g") : 1) / (p.r * p.r)) + "%");
      read("ryR3", "กำบังให้ผ่าน", p.sh ? Math.round(through("pb", 2, "g") * 100) + "%" : "100% (ไม่มี)");
      readShow("ryR3", true);
    }
    s = sim(cv, function () {
      var c = fitH(cv, 450, 1.4), g = c.g; stage(g, c.w, c.h);
      if (p.tab === "field") { readShow("ryR1", true); readShow("ryR2", true); drawField(g, c.w, c.h); }
      else if (p.tab === "shield") drawShield(g, c.w, c.h);
      else { readShow("ryR1", true); readShow("ryR2", true); drawDist(g, c.w, c.h); }
    });
    s.anim = true;
    function advance(d) { if (p.tab === "field") phase += d * 55 * p.v / 100; else if (p.tab === "shield") advanceShield(d); else advanceDist(d); }
    s.step = function (dt) { if (!s.paused) advance(dt * p.sp); };
    player("ryPlay", s);
    function clear(counts) { parts = []; sparks = []; clicks = []; acc = 0; if (counts) { seen = { a: 0, b: 0, g: 0 }; carry = { a: 0.5, b: 0.5, g: 0.5 }; } }
    function changed() { if (p.tab !== "field") { clear(true); if (s.paused) { var i; for (i = 0; i < 70; i++) advance(0.04); } } s.draw(0); }
    tabS = seg("ryTab", function (v) { p.tab = v; show("ryF", v === "field"); show("ryS", v === "shield"); show("ryD", v === "dist"); changed(); });
    keepTab("ryTab", tabS, function () { return p.tab; });
    check("ryA", function (v) { p.a = v; s.draw(0); }); check("ryB", function (v) { p.b = v; s.draw(0); }); check("ryG", function (v) { p.g = v; s.draw(0); });
    function fieldCtl() { show("ryBd", p.f === "B"); show("ryEd", p.f === "E"); }
    seg("ryField", function (v) { p.f = v; fieldCtl(); s.draw(0); });
    seg("ryBdir", function (v) { p.bd = v; s.draw(0); }); seg("ryEdir", function (v) { p.ed = v; s.draw(0); });
    slider("ryK", function (v) { p.k = v; s.draw(0); }); slider("ryV", function (v) { p.v = v; s.draw(0); });
    function matCtl() { ["paper", "al", "pb"].forEach(function (m) { show("ry_" + m, p.mat === m); }); }
    seg("ryMat", function (v) { p.mat = v; matCtl(); changed(); });
    slider("ryTp", function (v) { p.th.paper = v; changed(); }); slider("ryTa", function (v) { p.th.al = v; changed(); }); slider("ryTl", function (v) { p.th.pb = v; changed(); });
    slider("ryR", function (v) { p.r = v; s.draw(0); }); slider("ryT", function (v) { p.t = v; s.draw(0); });
    check("ryShield", function (v) { p.sh = v; s.draw(0); });
    slider("rySp", function (v) { p.sp = v; });
    hook(cv, "_post", function () { phase = 0; changed(); });
    fieldCtl(); matCtl(); show("ryF", true); show("ryS", false); show("ryD", false); s.draw(0);
  })();

  // S4) nuclear dice: half-life
  (function () {
    var cv = $("hlStage"); if (!cv) return;
    var p = { n0: 400, T: 4, g: "N", sp: 1 }, alive = [], born = [], left = 0, t = 0, clock = 0, hist = [], rand, s;
    function reset() {
      var i; alive = []; born = []; for (i = 0; i < p.n0; i++) { alive.push(1); born.push(-9); }
      left = p.n0; t = 0; clock = 0; hist = [[0, p.n0]]; rand = rng(Math.floor(Math.random() * 1e9)); if (s) s.draw(0);
    }
    function advance(dt) {   // dt in model seconds; points are recorded every T/16
      var h_ = p.T / 16;
      while (dt > 1e-9 && left > 0) {
        var nextMark = (Math.floor(t / h_ + 1e-6) + 1) * h_, d = Math.min(dt, nextMark - t);
        decayStep(alive, lambda(p.T), d, rand).forEach(function (i) { born[i] = clock; left--; });
        t += d; dt -= d; if (nextMark - t < 1e-6) { t = nextMark; hist.push([t, left]); }
      }
      if (hist.length > 700) hist = hist.filter(function (q, i) { return i % 2 === 0; });
    }
    s = sim(cv, function () {
      var c = fitH(cv, 480, 1.5), g = c.g, W = c.w, H = c.h, i, lam = lambda(p.T);
      stage(g, W, H);
      var gx = 10, gy = 30, gw = W - 20, gh = H * 0.46 - 30;
      var cols = Math.ceil(Math.sqrt(p.n0 * gw / gh)), rows = Math.ceil(p.n0 / cols), cell = Math.min(gw / cols, gh / rows), r = Math.max(1.5, cell * 0.42), ox = gx + (gw - cols * cell) / 2;
      for (i = 0; i < p.n0; i++) {
        var x = ox + (i % cols + 0.5) * cell, y = gy + (Math.floor(i / cols) + 0.5) * cell;
        ball(g, x, y, r, alive[i] ? "live" : "dead");
        if (!alive[i] && clock - born[i] < 0.4) spark(g, x, y, (clock - born[i]) / 0.4, GOLD);
      }
      put(g, "● ยังไม่สลาย", 10, 20, "#047857", "left", SMALL); put(g, "● สลายแล้ว", W - 10, 20, MUTED, "right", SMALL);
      var x0 = 44, x1 = W - 14, y0 = H * 0.46 + 34, y1 = H - 38, A = p.g === "A", top = p.n0 * (A ? lam : 1) * 1.08, tmax = Math.max(4 * p.T, t * 1.05);
      function X(v) { return x0 + v / tmax * (x1 - x0); }
      function Y(v) { return y1 - v / top * (y1 - y0); }
      fillR(g, x0, y0 - 8, x1 - x0, y1 - y0 + 8, 4, "#fff");
      for (i = 1; i <= 3; i++) line(g, X(i * p.T), y0 - 8, X(i * p.T), y1, "#94A3B8", 1.2, [4, 4]);
      axes(g, x0, y0 - 8, x1, y1);
      var N0 = p.n0 * (A ? lam : 1);
      [1, 0.5, 0.25].forEach(function (f) { line(g, x0, Y(N0 * f), x0 + 5, Y(N0 * f), INK, 1.5); put(g, num(N0 * f), x0 - 4, Y(N0 * f) + 5, MUTED, "right", SMALL); });
      put(g, "0", x0 - 4, y1 + 5, MUTED, "right", SMALL);
      for (i = 1; i <= 3; i++) if (X(i * p.T) - X((i - 1) * p.T) > 34) put(g, i === 1 ? "T½" : i + "T½", X(i * p.T), y1 + 16, MUTED, "center", SMALL);
      put(g, "เวลา (s)", x1, H - 8, INK, "right", SMALL);
      put(g, A ? "กัมมันตภาพ A (Bq)" : "จำนวนที่เหลือ N", 10, y0 - 15, INK, "left", BOLD);
      curve(g, x0, Math.floor(x1), function (px) { return Y(N0 * Math.pow(0.5, (px - x0) / (x1 - x0) * tmax / p.T)); }, BLUE, 2.5);
      var every = Math.max(1, Math.floor(hist.length / 90));
      hist.forEach(function (q, k) { if (k % every === 0) dot(g, X(q[0]), Y(q[1] * (A ? lam : 1)), 3, RED); });
      dot(g, X(t), Y(left * (A ? lam : 1)), 5.5, RED); ring(g, X(t), Y(left * (A ? lam : 1)), 5.5, "#fff", 1.5);
      labelAt(g, "— ทฤษฎี", x1, y0 + 10, BLUE, "right", SMALL); labelAt(g, "● ผลสุ่ม", x1, y0 + 30, RED, "right", SMALL);
      read("hlR1", null, t.toFixed(1) + " s");
      read("hlR2", null, (t / p.T).toFixed(2));
      read("hlR3", null, left + " / " + num(p.n0 * Math.pow(0.5, t / p.T)));
      read("hlR4", null, num(lam * left) + " Bq");
    });
    s.anim = true;
    s.step = function (dt) { if (s.paused) return; var d = dt * p.sp; clock += d; if (left > 0) advance(d); };
    player("hlPlay", s);
    slider("hlN", function (v) { p.n0 = Math.round(v); reset(); });
    slider("hlT", function (v) { p.T = v; reset(); });
    seg("hlG", function (v) { p.g = v; s.draw(0); });
    button("hlSkip", function () { advance(p.T); s.draw(0); });
    slider("hlSp", function (v) { p.sp = v; });
    hook(cv, "_post", reset);
    reset();
  })();

  // S5) chain reaction
  (function () {
    var cv = $("chStage"); if (!cv) return;
    var p = { n: 120, loss: 50, nu: 2, sp: 1 }, nuc = [], neu = [], absorbers = [], gens = [], total = 0, clock = 0, s;
    function size() { var W = cv.clientWidth || 300, H = Math.round(W * Math.min(1.5, 480 / W)); return { W: W, H: H, bx: 8, by: 30, bw: W - 16, bh: Math.round(H * 0.66) - 30 }; }
    // positions are stored as fractions of the box; jittered grid so that nuclei never overlap
    function build() {
      var G = size(), asp = G.bw / G.bh, cols = Math.ceil(Math.sqrt(p.n * asp)), rows = Math.ceil(p.n / cols), cells = [], i, j;
      for (i = 0; i < cols * rows; i++) cells.push(i);
      for (i = cells.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); var k = cells[i]; cells[i] = cells[j]; cells[j] = k; }
      nuc = cells.slice(0, p.n).map(function (c) { return { x: (c % cols + 0.3 + Math.random() * 0.4) / cols, y: (Math.floor(c / cols) + 0.3 + Math.random() * 0.4) / rows, st: 0, age: 0, cell: Math.min(1 / cols * G.bw, 1 / rows * G.bh), a: 0, gen: 0 }; });
      neu = []; absorbers = []; gens = []; total = 0; clock = 0;
    }
    function radius() { return nuc.length ? Math.max(3.2, Math.min(11, nuc[0].cell * 0.3)) : 6; }
    function emit(x, y, gen, canBeLost) {
      var G = size(), lost = canBeLost && Math.random() < p.loss / 100, live = nuc.filter(function (q) { return q.st === 0; }), a = Math.random() * TAU;
      if (!lost && live.length) { var q = live[Math.floor(Math.random() * live.length)]; a = Math.atan2(q.y * G.bh - y * G.bh, q.x * G.bw - x * G.bw); }
      neu.push({ x: x, y: y, vx: Math.cos(a), vy: Math.sin(a), gen: gen, lost: lost, left: lost ? 18 + Math.random() * 40 : 900, trail: 0 });
    }
    function fire() {
      var live = nuc.filter(function (q) { return q.st === 0; }); if (!live.length) return;
      if (!neu.length) { gens = []; }
      emit(0.001, 0.2 + Math.random() * 0.6, 1, false);
    }
    function advance(d) {
      var G = size(), r = radius(), i, j, v = 150; clock += d;
      for (i = neu.length - 1; i >= 0; i--) {
        var n = neu[i], steps = Math.ceil(v * d / 3) || 1, gone = false, k;
        for (k = 0; k < steps && !gone; k++) {
          var m = v * d / steps; n.x += n.vx * m / G.bw; n.y += n.vy * m / G.bh; n.left -= m; n.trail += m;
          if (n.x < 0 || n.x > 1) { n.vx = -n.vx; n.x = Math.max(0, Math.min(1, n.x)); }
          if (n.y < 0 || n.y > 1) { n.vy = -n.vy; n.y = Math.max(0, Math.min(1, n.y)); }
          if (n.lost) { if (n.left <= 0) { absorbers.push({ x: n.x, y: n.y, age: 0 }); gone = true; } continue; }
          if (n.left <= 0) { gone = true; break; }
          for (j = 0; j < nuc.length; j++) {
            var q = nuc[j];
            if (q.st === 0 && Math.abs((q.x - n.x) * G.bw) < r + 2 && Math.hypot((q.x - n.x) * G.bw, (q.y - n.y) * G.bh) < r + 2) { q.st = 1; q.age = 0; q.gen = n.gen; q.a = Math.random() * TAU; gone = true; total++; gens[n.gen - 1] = (gens[n.gen - 1] || 0) + 1; break; }
          }
        }
        if (gone) neu.splice(i, 1);
      }
      nuc.forEach(function (q) {
        if (q.st === 1) { q.age += d; if (q.age >= 0.25) { q.st = 2; q.age = 0; var c; for (c = 0; c < p.nu && neu.length < 700; c++) emit(q.x, q.y, q.gen + 1, true); } }
        else if (q.st === 2) q.age += d;
      });
      for (i = absorbers.length - 1; i >= 0; i--) { absorbers[i].age += d; if (absorbers[i].age > 1) absorbers.splice(i, 1); }
    }
    s = sim(cv, function () {
      var c = fitH(cv, 480, 1.5), g = c.g, W = c.w, H = c.h, G = size();
      stage(g, W, H);
      if (!nuc.length) build();
      fillR(g, G.bx, G.by, G.bw, G.bh, 10, "#fff"); rrect(g, G.bx, G.by, G.bw, G.bh, 10); g.strokeStyle = "#CBD5E1"; g.lineWidth = 1.5; g.stroke();
      var r = radius(), X = function (v) { return G.bx + v * G.bw; }, Y = function (v) { return G.by + v * G.bh; };
      clipped(g, G.bx, G.by, G.bw, G.bh, function () {
        nuc.forEach(function (q) {
          var x = X(q.x), y = Y(q.y);
          if (q.st === 0) { ball(g, x, y, r, "n"); var k; for (k = 0; k < 7; k++) { var sp = spot(k, r * 0.3); ball(g, x + sp[0], y + sp[1], r * 0.34, k % 2 ? "n" : "p"); } }
          else if (q.st === 1) { var sh = Math.sin(q.age * 90) * 2.5; glow(g, x, y, r * 2.4, "245,158,11", 0.7); ball(g, x + sh, y, r * 1.1, "p"); }
          else {
            var d = r * 0.7 + Math.min(1, q.age / 0.6) * r * 1.2, dx = Math.cos(q.a) * d, dy = Math.sin(q.a) * d;
            if (q.age < 0.3) glow(g, x, y, r * 4 * (1 + q.age), "251,191,36", 0.8 * (1 - q.age / 0.3));
            g.globalAlpha = q.age < 1.2 ? 1 : Math.max(0.28, 1 - (q.age - 1.2));
            ball(g, x + dx, y + dy, r * 0.66, "f1"); ball(g, x - dx, y - dy, r * 0.6, "f2"); g.globalAlpha = 1;
          }
        });
        absorbers.forEach(function (a) { g.globalAlpha = 1 - a.age; dot(g, X(a.x), Y(a.y), 9, "rgba(100,116,139,0.25)"); ring(g, X(a.x), Y(a.y), 9, MUTED, 1.2); g.globalAlpha = 1; });
        neu.forEach(function (n) { var x = X(n.x), y = Y(n.y), L = Math.min(14, n.trail); line(g, x - n.vx * L, y - n.vy * L, x, y, "rgba(71,85,105,0.35)", 2); ball(g, x, y, 3.5, "n"); ring(g, x, y, 3.8, "#334155", 1); });
      });
      put(g, "นิวเคลียสหนัก", 10, 20, INK, "left", BOLD); put(g, "● นิวตรอน", W - 10, 20, "#475569", "right", SMALL);
      if (absorbers.length) { var a = absorbers[absorbers.length - 1]; labelAt(g, "ตัวดูดนิวตรอน", X(a.x), Y(a.y) - 14, "#475569", "center", SMALL); }
      if (!total && !neu.length) labelAt(g, "กด “ยิงนิวตรอน 1 ตัว”", W / 2, G.by + G.bh / 2, RED, "center", BOLD);
      var y0 = G.by + G.bh + 42, y1 = H - 24, show_ = Math.max(8, Math.min(14, gens.length)), first = Math.max(0, gens.length - show_), bw = (W - 20) / show_, max = 1, i;
      for (i = first; i < gens.length; i++) max = Math.max(max, gens[i] || 0);
      put(g, "จำนวนฟิชชันในแต่ละรุ่น", 10, y0 - 19, INK, "left", SMALL);
      line(g, 10, y1, W - 10, y1, INK, 1.5);
      for (i = 0; i < show_; i++) {
        var k = first + i, val = gens[k] || 0, hh = val / max * (y1 - y0), x = 10 + i * bw;
        if (val) { fillR(g, x + 2, y1 - hh, bw - 4, hh, 3, ORANGE); put(g, String(val), x + bw / 2, y1 - hh - 4, INK, "center", "12px Prompt, sans-serif"); }
        put(g, String(k + 1), x + bw / 2, y1 + 16, MUTED, "center", "12px Prompt, sans-serif");
      }
      var kk = kChain(p.nu, p.loss / 100);
      read("chR1", null, gens.length ? String(gens.length) : "—");
      read("chR2", null, total + " ครั้ง");
      read("chR3", null, kk.toFixed(2) + " · " + kState(kk));
      read("chR4", null, num(total * 200, 4) + " MeV");
    });
    s.anim = true;
    s.step = function (dt) { if (!s.paused) advance(dt * p.sp); };
    player("chPlay", s);
    slider("chN", function (v) { p.n = Math.round(v); build(); s.draw(0); });
    slider("chL", function (v) { p.loss = v; s.draw(0); });
    seg("chNu", function (v) { p.nu = +v; s.draw(0); });
    button("chFire", function () { fire(); s.run(); s.draw(0); });
    slider("chSp", function (v) { p.sp = v; });
    hook(cv, "_post", function () { build(); s.draw(0); });
    build(); s.draw(0);
  })();

  // S6) cloud chamber / annihilation
  (function () {
    var cv = $("ccStage"); if (!cv) return;
    var p = { tab: "track", kind: "ep", dir: "in", B: 0.5, K: 5, lead: false, loss: false, ang: 0, sp: 1 }, t = 0, an = null, s, tabS;
    function size() { var W = cv.clientWidth || 300, H = Math.round(W * Math.min(1.4, 450 / W)); return { W: W, H: H }; }
    function track(W, H) {
      var o = PART[p.kind], rel = radiusRel(p.kind, p.K, p.B), base = W / 3, turn = turnSign(o.q, p.dir), x = W * 0.27, y = H * (p.B <= 0 ? 0.5 : turn > 0 ? 0.8 : 0.2);
      var th = 0, mom = 1, ds = 2, pts = [[x, y, 1]], lx = W * 0.5, total = 0, n;
      for (n = 0; n < 1500; n++) {
        var was = x; if (rel !== Infinity) { var d = turn * ds / (rel * base * mom); th += d; total += Math.abs(d); }
        x += Math.cos(th) * ds; y -= Math.sin(th) * ds;
        if (p.lead && (was - lx) * (x - lx) < 0) mom *= 0.5;
        if (p.loss) mom *= Math.exp(-ds / (base * 5));
        if (x < 6 || x > W - 6 || y < 32 || y > H - 8 || mom < 0.07 || total > (p.loss || p.lead ? TAU * 6 : TAU)) break;
        pts.push([x, y, mom]);
      }
      return pts;
    }
    function drawTrack(g, W, H) {
      var o = PART[p.kind], x, y, i;
      for (x = 28; x < W - 10; x += 46) for (y = 52; y < H - 12; y += 46) if (p.B > 0) { g.globalAlpha = 0.3 + 0.7 * p.B; ring(g, x, y, 6, "#BFDBFE", 1.3); if (p.dir === "in") { line(g, x - 3.5, y - 3.5, x + 3.5, y + 3.5, "#BFDBFE", 1.3); line(g, x - 3.5, y + 3.5, x + 3.5, y - 3.5, "#BFDBFE", 1.3); } else dot(g, x, y, 2, "#93C5FD"); g.globalAlpha = 1; }
      if (p.lead) { fillR(g, W * 0.5 - 4, 34, 8, H - 44, 3, "#475569"); }
      var pts = track(W, H), draw = 2.4, hold = 1.6, fade = 3, u = s.paused && t === 0 ? 1 : Math.min(1, t / draw), count = Math.max(1, Math.floor(u * pts.length));
      var alpha = t > draw + hold ? Math.max(0, 1 - (t - draw - hold) / fade) : 1, col = p.kind === "em" ? "30,64,175" : p.kind === "ep" ? "109,40,217" : p.kind === "p" ? "162,28,86" : "194,65,12", wide = p.kind === "a" ? 3.4 : p.kind === "p" ? 2.6 : 1.8;
      var start = pts[0];
      for (i = 0; i < count; i += 2) {
        var q = pts[i], h1 = Math.sin(i * 12.9898) * 43758.5453, h2 = Math.sin(i * 78.233) * 24634.6345, jx = (h1 - Math.floor(h1) - 0.5) * wide * 2, jy = (h2 - Math.floor(h2) - 0.5) * wide * 2;
        var age = count > 1 ? 1 - i / count : 0;
        dot(g, q[0] + jx, q[1] + jy, wide * (0.8 + 0.7 * age), "rgba(" + col + "," + (alpha * (0.85 - 0.35 * age)).toFixed(3) + ")");
        dot(g, q[0] - jy * 0.7, q[1] - jx * 0.7, wide * 0.55, "rgba(" + col + "," + (alpha * 0.4).toFixed(3) + ")");
      }
      var head = pts[count - 1];
      if (u < 1) ball(g, head[0], head[1], 6, p.kind === "em" ? "e" : p.kind === "ep" ? "pos" : p.kind === "p" ? "p" : "a");
      arrow(g, start[0] - 40, start[1], start[0] - 6, start[1], INK, 2.5);
      put(g, o.name + " เข้ามา", Math.max(6, start[0] - 44), start[1] + (start[1] > H * 0.5 ? 20 : -12), INK, "left", BOLD);
      put(g, p.B <= 0 ? "ไม่มีสนาม B" : p.dir === "in" ? "สนาม B ⊗ เข้าจอ" : "สนาม B ⊙ ออกจากจอ", 8, 20, INK, "left", BOLD);
      if (p.lead) labelAt(g, "แผ่นตะกั่ว", W * 0.5 + 8, H * 0.5, "#334155", "left", SMALL);
      var rel = radiusRel(p.kind, p.K, p.B), turn = turnSign(o.q, p.dir);
      read("ccR1", "ประจุ", o.q === 2 ? "+2e" : o.q > 0 ? "+e" : "−e");
      read("ccR2", "รัศมีเริ่ม (สัมพัทธ์)", rel === Infinity ? "เส้นตรง" : num(rel));
      read("ccR3", "ทิศเลี้ยว", rel === Infinity ? "ไม่เลี้ยว" : turn > 0 ? "ทวนเข็มนาฬิกา" : "ตามเข็มนาฬิกา");
      readShow("ccR3", true);
    }
    function drawAnn(g, W, H) {
      var cx = W / 2, cy = H / 2, a = p.ang * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a), R = Math.min(W, H) * 0.4, u = an ? an.t : 0;
      line(g, cx - dx * R, cy - dy * R, cx + dx * R, cy + dy * R, "#CBD5E1", 1.2, [4, 5]);
      if (u < 1.4) {
        var d = R * (1 - (u / 1.4) * (u / 1.4) * 0.97);
        glow(g, cx - dx * d, cy - dy * d, 24, "37,99,235", 0.35); glow(g, cx + dx * d, cy + dy * d, 24, "124,58,237", 0.35);
        ball(g, cx - dx * d, cy - dy * d, 12, "e"); ball(g, cx + dx * d, cy + dy * d, 12, "pos");
        text(g, "−", cx - dx * d, cy - dy * d + 6, "#fff", "center", "600 18px Prompt, sans-serif"); text(g, "+", cx + dx * d, cy + dy * d + 6, "#fff", "center", "600 18px Prompt, sans-serif");
        if (d > R * 0.25) { labelAt(g, "e⁻", cx - dx * d, cy - dy * d - 20, BLUE, "center", BOLD); labelAt(g, "e⁺", cx + dx * d, cy + dy * d + 30, PURPLE, "center", BOLD); }
      } else {
        var w = u - 1.4, gx = Math.cos(an.out), gy = Math.sin(an.out), far = Math.min(Math.min(W / 2 - 14, H / 2 - 44), w * 130), tail = Math.max(0, far - 58);
        if (w < 0.5) glow(g, cx, cy, 30 + w * 140, "251,191,36", 0.9 * (1 - w / 0.5));
        [1, -1].forEach(function (k) { wavy(g, cx + k * gx * tail, cy + k * gy * tail, cx + k * gx * far, cy + k * gy * far, GOLD, 3.5, w * 14); arrow(g, cx + k * gx * far, cy + k * gy * far, cx + k * gx * (far + 12), cy + k * gy * (far + 12), "#B45309", 3); labelAt(g, "γ", cx + k * gx * far - gy * 20, cy + k * gy * far + gx * 20 + 5, "#B45309", "center", BOLD); });
        ring(g, cx, cy, 5, "#94A3B8", 1.5);
      }
      put(g, !an ? "กด “ปล่อยให้ชนกัน”" : u < 1.4 ? "กำลังวิ่งเข้าหากัน" : "ประลัยกันเป็นแกมมา 2 ตัว", 8, 20, INK, "left", BOLD);
      put(g, "คิดขณะชนกันช้ามาก", W / 2, H - 10, MUTED, "center", SMALL);
      var E = (0.000549 * 931.5).toFixed(3);
      read("ccR1", "พลังงาน γ แต่ละตัว", "≈ " + E + " MeV");
      read("ccR2", "ประจุรวม", "ก่อน 0 = หลัง 0");
      readShow("ccR3", false);
    }
    s = sim(cv, function () {
      var c = fitH(cv, 450, 1.4), g = c.g; stage(g, c.w, c.h);
      if (p.tab === "track") drawTrack(g, c.w, c.h); else drawAnn(g, c.w, c.h);
    });
    s.anim = true;
    s.step = function (dt) {
      if (s.paused) return; var d = dt * p.sp;
      if (p.tab === "track") { t += d; if (t > 7.4) t = 0.001; }
      else if (an) an.t = Math.min(3.4, an.t + d);
    };
    player("ccPlay", s);
    function again() { t = 0; s.draw(0); }
    tabS = seg("ccTab", function (v) { p.tab = v; show("ccT", v === "track"); show("ccN", v === "ann"); again(); });
    keepTab("ccTab", tabS, function () { return p.tab; });
    seg("ccP", function (v) { p.kind = v; again(); }); seg("ccDir", function (v) { p.dir = v; again(); });
    slider("ccB", function (v) { p.B = v; again(); }); slider("ccK", function (v) { p.K = v; again(); });
    check("ccLead", function (v) { p.lead = v; again(); }); check("ccLoss", function (v) { p.loss = v; again(); });
    slider("ccA", function (v) { p.ang = v; an = null; s.draw(0); });
    button("ccGo", function () { an = { t: 0, out: p.ang * Math.PI / 180 * -1 + 0.7 + Math.random() * 1.7 }; s.run(); s.draw(0); });
    slider("ccSp", function (v) { p.sp = v; });
    hook(cv, "_post", function () { t = 0; an = null; s.draw(0); });
    show("ccT", true); show("ccN", false); s.draw(0);
  })();

  // S7) put quarks together
  (function () {
    var cv = $("qkStage"); if (!cv) return;
    var p = { slots: 3, sp: 1 }, list = [null, null, null], off = [], phase = 0, drag = null, geo = null, s;
    function clear() { list = []; off = []; var i; for (i = 0; i < p.slots; i++) { list.push(null); off.push({ x: 0, y: 0, vx: 0, vy: 0 }); } drag = null; }
    function filled() { return list.filter(function (q) { return q; }); }
    function layout(W, H) {
      var cx = W / 2, cy = H * 0.5, R = Math.min(W * 0.38, H * 0.37), br = Math.max(26, Math.min(36, W * 0.095)), d = R * 0.55;
      var home = p.slots === 3 ? [[cx - d * 0.9, cy - d * 0.55], [cx + d * 0.9, cy - d * 0.55], [cx, cy + d * 0.92]] : [[cx - d, cy], [cx + d, cy]];
      return { cx: cx, cy: cy, R: R, br: br, home: home, W: W, H: H };
    }
    function pos(i) { return [geo.home[i][0] + off[i].x, geo.home[i][1] + off[i].y]; }
    function spring(g, a, b) {
      var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, s0 = geo.br * 0.9, len = L - 2 * s0, i; if (len < 4) return;
      var turns = 7, amp = 8 * Math.max(0.45, Math.min(1.1, geo.R / L));
      g.strokeStyle = "#16A34A"; g.lineWidth = 2.5; g.beginPath();
      for (i = 0; i <= 140; i++) {
        var u = i / 140, w = u * turns * TAU, env = Math.min(1, Math.min(u, 1 - u) * 8), along = s0 + u * len + Math.cos(w + phase * 5) * 4.5 * env, side = Math.sin(w + phase * 5) * amp * env;
        var x = a[0] + ux * along - uy * side, y = a[1] + uy * along + ux * side;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    function bead(g, x, y, q, r) {
      var anti = q === q.toUpperCase(), base = q.toLowerCase();
      ball(g, x, y, r, base === "u" ? "p" : "e");
      if (anti) { g.setLineDash([6, 4]); ring(g, x, y, r + 4, base === "u" ? "#7A1E46" : "#1E3A8A", 2.5); g.setLineDash([]); }
      text(g, base, x, y + r * 0.14, "#fff", "center", "600 " + Math.round(r * 0.9) + "px Prompt, sans-serif");
      if (anti) line(g, x - r * 0.28, y - r * 0.7, x + r * 0.28, y - r * 0.7, "#fff", 2.5);
      text(g, frac(QK[q]), x, y + r * 0.66, "#fff", "center", "500 13px Prompt, sans-serif");
    }
    s = sim(cv, function () {
      var c = fitH(cv, 430, 1.2), g = c.g, W = c.w, H = c.h, i, j;
      stage(g, W, H); geo = layout(W, H);
      var f = filled(), had = hadron(f, p.slots);
      glow(g, geo.cx, geo.cy, geo.R * 1.15, had.ok ? "15,157,106" : "100,116,139", 0.16);
      g.setLineDash([5, 5]); ring(g, geo.cx, geo.cy, geo.R, had.ok ? "#0F9D6A" : "#94A3B8", 1.8); g.setLineDash([]);
      for (i = 0; i < p.slots; i++) for (j = i + 1; j < p.slots; j++) if (list[i] && list[j]) spring(g, pos(i), pos(j));
      for (i = 0; i < p.slots; i++) {
        var q = pos(i);
        if (list[i]) bead(g, q[0], q[1], list[i], geo.br);
        else { g.setLineDash([4, 5]); ring(g, q[0], q[1], geo.br, "#94A3B8", 2); g.setLineDash([]); text(g, "?", q[0], q[1] + 8, "#94A3B8", "center", "600 24px Prompt, sans-serif"); }
      }
      put(g, p.slots === 3 ? "3 ช่อง (แบริออน)" : "2 ช่อง (มีซอน)", 8, 20, INK, "left", BOLD);
      var msg = !f.length ? "กดปุ่มควาร์กเพื่อเติม" : had.ok ? had.name.replace(" p̄", "") + "  ประจุ " + frac(thirds(f)) : had.name;
      put(g, msg, W / 2, H - 30, had.ok ? "#047857" : f.length === p.slots ? RED : INK, "center", BOLD);
      put(g, "เส้นขดเขียว = กลูออน", W / 2, H - 9, "#15803D", "center", SMALL);
      if (drag && drag.far) labelAt(g, "ดึงแยกไม่ออก", W / 2, 44, RED, "center", BOLD);
      read("qkR1", null, f.length ? frac(thirds(f)) + " e" : "—");
      var nameEl = $("qkR2"), html = had.name.replace("p̄", '<span class="bar">p</span>');
      if (nameEl.getAttribute("data-n") !== had.name) { nameEl.setAttribute("data-n", had.name); nameEl.innerHTML = html; }
      read("qkR3", null, had.type);
    });
    s.anim = true;
    s.step = function (dt) {
      if (s.paused) return; var d = dt * p.sp; phase += d;
      off.forEach(function (o, i) {
        if (drag && drag.i === i) return;
        var n = 4, k; for (k = 0; k < n; k++) { var h_ = d / n; o.vx += (-180 * o.x - 11 * o.vx) * h_; o.vy += (-180 * o.y - 11 * o.vy) * h_; o.x += o.vx * h_; o.y += o.vy * h_; }
      });
    };
    player("qkPlay", s);
    draggable(cv, {
      hit: function (x, y) {
        if (!geo) return null; var i;
        for (i = 0; i < p.slots; i++) if (list[i]) { var q = pos(i); if (Math.hypot(x - q[0], y - q[1]) <= geo.br + 5) return { i: i, x: x, y: y }; }
        return null;
      },
      grab: function (h_) { drag = { i: h_.i, moved: 0, far: false, sx: h_.x, sy: h_.y, ox: off[h_.i].x, oy: off[h_.i].y }; off[h_.i].vx = off[h_.i].vy = 0; },
      move: function (h_, x, y) {
        if (!drag) return; var o = off[drag.i], home = geo.home[drag.i];
        drag.moved = Math.max(drag.moved, Math.hypot(x - drag.sx, y - drag.sy));
        var dx = drag.ox + x - drag.sx, dy = drag.oy + y - drag.sy, L = Math.hypot(dx, dy), max = geo.R * 0.85, soft = L < 1 ? 0 : max * Math.tanh(L / max) / L;
        o.x = Math.max(geo.br + 4 - home[0], Math.min(geo.W - geo.br - 4 - home[0], dx * soft));
        o.y = Math.max(geo.br + 4 - home[1], Math.min(geo.H - geo.br - 4 - home[1], dy * soft));
        drag.far = L > max * 0.55; s.draw(0);
      },
      end: function () {
        if (!drag) return; var i = drag.i;
        if (drag.moved < 9) { list[i] = null; off[i] = { x: 0, y: 0, vx: 0, vy: 0 }; }
        else if (s.paused) off[i] = { x: 0, y: 0, vx: 0, vy: 0 };
        drag = null; s.draw(0);
      }
    });
    var segS = seg("qkSlots", function (v) { p.slots = +v; clear(); s.draw(0); });
    keepTab("qkSlots", segS, function () { return String(p.slots); });
    function add(q) { var i = list.indexOf(null); if (i >= 0) list[i] = q; say("qkMsg", i >= 0 ? "" : "ช่องเต็มแล้ว แตะลูกปัดเพื่อเอาออก หรือกดล้าง"); s.draw(0); }
    button("qkU", function () { add("u"); }); button("qkD", function () { add("d"); }); button("qkAu", function () { add("U"); }); button("qkAd", function () { add("D"); });
    button("qkClear", function () { clear(); say("qkMsg", ""); s.draw(0); });
    slider("qkSp", function (v) { p.sp = v; });
    hook(cv, "_post", function () { clear(); say("qkMsg", ""); s.draw(0); });
    clear(); s.draw(0);
  })();

  // ---------- redraw and animation loop ----------
  var last = 0, rt = 0;
  function all() { sims.forEach(function (s) { s.draw(s.t); }); }
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(all, 60); });
  all();
  if (!reduce) requestAnimationFrame(function loop(now) {
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    sims.forEach(function (s) { if (!s.anim || !s.seen) return; s.t += dt; if (s.step) s.step(dt); s.draw(s.t); });
    requestAnimationFrame(loop);
  });
  else sims.forEach(function (s) { if (s.step) s.step(0); s.draw(s.t); });
})();
