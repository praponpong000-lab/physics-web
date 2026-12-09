/* Chapter 19 sims: bb blackbody, bo Bohr, pe photoelectric, gr Ek-f, ds double slit, db de Broglie, gs gas spectra, qn quanta. */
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

  // 1) blackbody
  (function () {
    var cv = $("bbStage"); if (!cv) return;
    var p = { T: 5000, ax: 2500, sc: "fix", ref: true, cl: false }, sweep = false, u = 0, sT = null, s;
    var playBtn = $("bbPlay");
    function B(nm, T) { var l = nm * 1e-9; return 1 / Math.pow(l, 5) / (Math.exp(h * c0 / (l * 1.381e-23 * T)) - 1); }
    function peakB(T) { return B(2.898e6 / T, T); }
    s = sim(cv, function () {
      var c = fitH(cv, 430, 1.1), g = c.g, W = c.w, H = c.h, x0 = 22, x1 = W - 16, y0 = 30, y1 = H - 82, x, T = p.T;
      var top = (p.sc === "peak" ? peakB(T) : peakB(Math.max(T, 6000))) * 1.14, pk = 2.898e6 / T;
      stage(g, W, H);
      function X(nm) { return x0 + nm / p.ax * (x1 - x0); }
      function Y(v) { return y1 - v / top * (y1 - y0); }
      for (x = 380; x < 750; x += 5) { g.fillStyle = wl(x, 0.22); g.fillRect(X(x), y0, X(x + 5) - X(x) + 0.6, y1 - y0); }
      var step = p.ax === 4000 ? 1000 : 500, v;
      for (v = step; v <= p.ax; v += step) line(g, X(v), y0, X(v), y1, "#EEF2F7", 1);
      axes(g, x0, y0, x1, y1);
      function plot(Tc, col, w, mul, dash) { if (dash) g.setLineDash(dash); curve(g, x0 + 1, Math.floor(x1), function (px) { return Math.max(y0 - 20, Y(B((px - x0) / (x1 - x0) * p.ax, Tc) * (mul || 1))); }, col, w); g.setLineDash([]); }
      var mul = 1;
      clipped(g, x0, y0, x1 - x0, y1 - y0 + 2, function () {
        if (p.ref) [3000, 4000, 5000, 6000].forEach(function (Tc) { plot(Tc, "#94A3B8", 1.5); });
        plot(T, RED, 3);
        var frac = peakB(T) / top;
        if (frac < 0.05) { var want = 0.4 / frac, base = Math.pow(10, Math.floor(Math.log10(want))); mul = base * (want / base >= 5 ? 5 : want / base >= 2 ? 2 : 1); plot(T, RED, 1.5, mul, [6, 4]); }
        if (p.cl) { g.setLineDash([7, 4]); curve(g, x0 + 2, Math.floor(x1), function (px) { var l = (px - x0) / (x1 - x0) * p.ax * 1e-9; return Math.max(y0 - 20, Y(1.381e-23 * T / (h * c0 * Math.pow(l, 4)))); }, INK, 2); g.setLineDash([]); }
      });
      put(g, p.sc === "peak" ? "ความเข้ม (ปรับตามยอด)" : "ความเข้ม (สเกลคงที่)", 10, 20, INK);
      for (v = 0; v <= p.ax; v += step) put(g, String(v), Math.max(x0, Math.min(X(v), W - 20)), y1 + 17, MUTED, "center", SMALL);
      put(g, "ความยาวคลื่น (nm)", (x0 + x1) / 2, y1 + 36, INK, "center");
      var rgb = [0, 0, 0]; for (x = 400; x <= 700; x += 10) { var m = wl(x).match(/\d+/g), k = B(x, T); rgb[0] += k * m[0]; rgb[1] += k * m[1]; rgb[2] += k * m[2]; }
      var mx = Math.max(rgb[0], rgb[1], rgb[2]);
      fillR(g, W / 2 - 80, H - 33, 60, 22, 7, "rgb(" + rgb.map(function (q) { return Math.round(q / mx * 255); }).join(",") + ")"); rrect(g, W / 2 - 80, H - 33, 60, 22, 7); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
      put(g, "สีโดยประมาณ", W / 2 - 10, H - 17, INK, "left");
      if (pk <= p.ax) { line(g, X(pk), y0, X(pk), y1, RED, 1.5, [4, 4]); labelAt(g, "λmax = " + num(pk, 4) + " nm", X(pk) + 5, y0 + 14, RED, "left"); }
      else labelAt(g, "ยอดอยู่นอกแกน →", x1, y0 + 14, RED, "right");
      if (p.cl) { var l4 = Math.pow(1.381e-23 * T / (h * c0 * top * (1 - 52 / (y1 - y0))), 0.25) * 1e9; labelAt(g, "ฟิสิกส์แบบฉบับ", X(Math.min(l4, p.ax * 0.9)) + 6, y0 + 52, INK, "left"); }
      if (mul > 1) labelAt(g, "เส้นประแดง: ขยาย ×" + num(mul), x1, y1 - 0.55 * (y1 - y0), RED, "right", SMALL);
      if (p.ref) [6000, 5000, 4000, 3000].forEach(function (Tc) { var lp = 2.898e6 / Tc, yy = Y(peakB(Tc)); if (lp < p.ax && yy > y0 + 12 && yy < y1 - 8) labelAt(g, Tc + " K", X(lp) + 8, yy - 2, MUTED, "left", SMALL); });
      setRead("bbT", null, T + " K"); setRead("bbL", null, num(pk, 4) + " nm"); setRead("bbB", null, (pk > 750 ? "อินฟราเรด" : pk < 380 ? "อัลตราไวโอเลต" : "แสงที่มองเห็น") + (pk > p.ax ? " (นอกแกน)" : ""));
    });
    function mark() { if (playBtn) { playBtn.textContent = sweep ? "หยุด" : "เล่น: ค่อย ๆ เพิ่มอุณหภูมิ"; playBtn.setAttribute("aria-pressed", sweep ? "true" : "false"); } }
    s.anim = true;
    s.step = function (dt) { if (!sweep) return; u = Math.min(8, u + dt); p.T = Math.round((1000 + u / 8 * 9000) / 100) * 100; sT.show(p.T); if (u >= 8) { sweep = false; mark(); } };
    sT = slider("bbK", function (v) { p.T = v; sweep = false; u = 0; mark(); s.draw(0); });
    seg("bbAx", function (v) { p.ax = +v; s.draw(0); }); seg("bbSc", function (v) { p.sc = v; s.draw(0); });
    check("bbRef", function (v) { p.ref = v; s.draw(0); }); check("bbC", function (v) { p.cl = v; s.draw(0); });
    button("bbPlay", function () { sweep = !sweep; if (sweep && (u <= 0 || u >= 8)) { u = 0; p.T = 1000; sT.show(1000); } mark(); s.draw(0); });
    hook(playBtn, "_rs", function () { sweep = false; u = 0; mark(); s.draw(0); });
    mark();
  })();

  // 2) Bohr hydrogen
  (function () {
    var cv = $("boStage"); if (!cv) return;
    var p = { mode: "jump", a: 5, b: 2, s: 1, E: 10.2, real: false, sp: 1 }, t = 0, ang = -0.6, shot = null, ph = null, s;
    function E(n) { return -13.6 / (n * n); }
    function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function nearest() { var best = null, m; for (m = p.s + 1; m <= 6; m++) { var d = E(m) - E(p.s); if (!best || Math.abs(p.E - d) < Math.abs(p.E - best.d)) best = { m: m, d: d }; } best.ok = Math.abs(p.E - best.d) <= 0.03; return best; }
    function geom() {
      var W = cv.clientWidth || 300, H = Math.round(W * Math.min(1.3, 450 / W)), top = H * 0.53;
      return { W: W, H: H, top: top, cx: W / 2, cy: top / 2 + 14, R: Math.min(W / 2 - 14, top / 2 - 22) };
    }
    function levelNow() {
      if (p.mode === "jump") return { from: p.a, to: p.b, u: ease((t - 1.2) / 0.4) };
      if (!shot || !shot.n.ok || shot.stage === "in") return { from: p.s, to: p.s, u: 0 };
      if (shot.stage === "up") return { from: p.s, to: shot.n.m, u: ease(shot.t / 0.4) };
      return { from: shot.n.m, to: p.s, u: ease(shot.t / 0.4) };
    }
    function bigN() { if (p.mode === "jump") return Math.max(2, p.a, p.b); return shot && shot.n.ok ? shot.n.m : Math.max(2, p.s); }
    function radius(n, G) { var big = bigN(); return p.real ? Math.max(3, G.R * n * n / (big * big)) : G.R * (0.17 + 0.83 * (n - 1) / 5); }
    function elec(G) { var L = levelNow(), r = radius(L.from, G) + (radius(L.to, G) - radius(L.from, G)) * L.u; return { r: r, x: G.cx + r * Math.cos(ang), y: G.cy + r * Math.sin(ang), n: L.u < 0.5 ? L.from : L.to }; }
    function wavelet(g, x, y, dx, dy, col) { var i; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); for (i = 0; i <= 40; i++) { var k = 5.5 * Math.sin(i * Math.PI / 6), px = x - dx * (40 - i) - dy * k, py = y - dy * (40 - i) + dx * k; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
    s = sim(cv, function () {
      var c = fitH(cv, 450), g = c.g, W = c.w, H = c.h, G = geom(), n, big = bigN(), L = levelNow(), e = elec(G);
      stage(g, W, H);
      var hiA = p.mode === "jump" ? p.a : p.s, hiB = p.mode === "jump" ? p.b : (shot && shot.n.ok ? shot.n.m : p.s);
      for (n = 1; n <= (p.real ? big : 6); n++) ring(g, G.cx, G.cy, radius(n, G), n === hiA || n === hiB ? BLUE : "#CBD5E1", n === hiA || n === hiB ? 2 : 1.5);
      dot(g, G.cx, G.cy, p.real ? 3 : 6, RED);
      dot(g, e.x, e.y, 10, "rgba(37,99,235,0.22)"); dot(g, e.x, e.y, 6, BLUE);
      var same = p.a === p.b, dE = Math.abs(E(p.a) - E(p.b)), lam = same ? 0 : 1240 / dE;
      if (p.mode === "jump") {
        if (!same && p.a > p.b && t >= 1.6 && ph) { var d = (t - 1.6) * 140; wavelet(g, ph.x + ph.dx * (d + 40), ph.y + ph.dy * (d + 40), ph.dx, ph.dy, lightCol(lam)); }
        if (!same && p.a < p.b && t < 1.2) { var q = t / 1.2; wavelet(g, q * e.x, G.cy + q * (e.y - G.cy), 1, 0, lightCol(lam)); }
      } else if (shot) {
        var col = lightCol(1240 / p.E);
        if (shot.stage === "in" && shot.n.ok) { var q2 = Math.min(1, shot.x / G.cx); wavelet(g, q2 * e.x, G.cy + q2 * (e.y - G.cy), 1, 0, col); }
        if (!shot.n.ok && shot.x < W + 40) wavelet(g, shot.x, G.cy, 1, 0, col);
        if (shot.stage === "down" && shot.t > 0.4 && ph) { var d2 = (shot.t - 0.4) * 140; wavelet(g, ph.x + ph.dx * (d2 + 40), ph.y + ph.dy * (d2 + 40), ph.dx, ph.dy, lightCol(1240 / shot.n.d)); }
      }
      put(g, p.real ? "รัศมีตามสัดส่วน r ∝ n²" : "ขนาดวงไม่ตามสัดส่วน", W - 8, G.top + 12, MUTED, "right", SMALL);
      if (p.mode === "jump") labelAt(g, same ? "เลือก n ให้ต่างกัน" : p.a > p.b ? "เปล่งโฟตอนออก" : "ดูดกลืนโฟตอนเข้า", 8, 20, INK, "left", BOLD);
      else if (!shot) labelAt(g, "กด “ยิง” เพื่อยิงโฟตอน", 8, 20, INK, "left", BOLD);
      else if (!shot.done) labelAt(g, "โฟตอนกำลังเข้าหาอะตอม", 8, 20, INK, "left", BOLD);
      else if (shot.n.ok) labelAt(g, shot.stage === "down" || shot.stage === "end" ? "กลับลง แล้วปล่อยโฟตอน" : "ดูดกลืน: ขึ้นไป n = " + shot.n.m, 8, 20, GREEN, "left", BOLD);
      else { labelAt(g, "ไม่ตรงกับผลต่างระดับใดที่แสดง", 8, 18, RED, "left", SMALL); labelAt(g, "→ ไม่ถูกดูดกลืน", 8, 36, RED, "left", SMALL); }
      var y0 = G.top + 32, y1 = H - 14, POS = [0, 0.45, 0.62, 0.74, 0.87, 1];
      function Y(k) { return y1 - POS[k - 1] * (y1 - y0); }
      for (n = 1; n <= 6; n++) {
        var on = n === hiA || n === hiB, yy = Y(n);
        line(g, 46, yy, W - 100, yy, on ? BLUE : "#94A3B8", on ? 3 : 1.5);
        put(g, "n=" + n, 8, yy + 5, on ? BLUE : INK, "left");
        if (n <= 3 || on) put(g, (n === 2 ? "−3.40" : num(E(n))) + " eV", W - 8, yy + 5, on ? BLUE : INK, "right");
      }
      if (p.mode === "jump") { if (!same) arrow(g, W * 0.45, Y(p.a), W * 0.45, Y(p.b), lightCol(lam), 4); }
      else if (shot && shot.n.ok && shot.stage !== "in") { var down = shot.stage === "down" || shot.stage === "end"; arrow(g, W * 0.45, Y(down ? shot.n.m : p.s), W * 0.45, Y(down ? p.s : shot.n.m), lightCol(1240 / shot.n.d), 4); }
      dot(g, W * 0.57, Y(L.from) + (Y(L.to) - Y(L.from)) * L.u - 6, 6, BLUE);
      var third = $("boS").parentNode;
      if (p.mode === "jump") {
        third.hidden = false;
        var low = Math.min(p.a, p.b);
        setRead("boE", "พลังงานโฟตอน", same ? "0" : num(dE) + " eV"); setRead("boL", "ความยาวคลื่น", same ? "—" : num(lam, 4) + " nm"); setRead("boS", "อนุกรม", same ? "—" : (low === 1 ? "ไลแมน (UV)" : low === 2 ? "บัลเมอร์" : low === 3 ? "พาสเชน (IR)" : "อินฟราเรด"));
        $("boNote").textContent = "รัศมีวงของระดับเริ่ม r = " + num(0.529 * p.a * p.a) + "×10⁻¹⁰ m · ระดับสุดท้าย " + num(0.529 * p.b * p.b) + "×10⁻¹⁰ m";
      } else {
        third.hidden = true;
        var done = shot && shot.done;
        setRead("boE", "ผลต่างระดับที่ใกล้ที่สุด", done ? num(shot.n.d, 4) + " eV" : "—"); setRead("boL", "ผล", done ? (shot.n.ok ? "ดูดกลืน" : "ไม่ดูดกลืน") : "ยังไม่ได้ยิง");
        $("boNote").textContent = "ยิงโฟตอน " + p.E.toFixed(2) + " eV ใส่อิเล็กตรอนที่ n = " + p.s;
      }
    });
    function restart() { t = 0; shot = null; ph = null; ang = -0.6; s.draw(0); }
    function radial(G) { var e = elec(G); ph = { x: e.x, y: e.y, dx: Math.cos(ang), dy: Math.sin(ang) }; }
    s.anim = true;
    s.step = function (dt) {
      if (s.paused) return;
      var d = dt * p.sp, G = geom(), n = elec(G).n;
      ang += d * Math.max(0.12, 6 / (n * n * n));
      if (p.mode === "jump") {
        var was = t; t += d;
        if (was < 1.6 && t >= 1.6) radial(G);
        if (t > 4.2) t = 0;
      } else if (shot) {
        if (shot.stage === "in") {
          shot.x += d * 140;
          if (shot.x >= G.cx) { shot.done = true; if (shot.n.ok) { shot.stage = "up"; shot.t = 0; } else shot.stage = "pass"; }
        } else if (shot.stage === "pass") shot.x += d * 140;
        else {
          var before = shot.t; shot.t += d;
          if (shot.stage === "up" && shot.t >= 1.6) { shot.stage = "down"; shot.t = 0; }
          else if (shot.stage === "down" && before < 0.4 && shot.t >= 0.4) radial(G);
          else if (shot.stage === "down" && shot.t > 2.6) shot.stage = "end";
        }
      }
    };
    player("boPlay", s);
    function show() { $("boJump").hidden = p.mode !== "jump"; $("boShoot").hidden = p.mode !== "shoot"; }
    seg("boMode", function (v) { p.mode = v; show(); restart(); });
    slider("boA", function (v) { p.a = v; restart(); }); slider("boB", function (v) { p.b = v; restart(); });
    slider("boN", function (v) { p.s = v; restart(); }); slider("boP", function (v) { p.E = v; restart(); });
    check("boTrue", function (v) { p.real = v; s.draw(0); }); slider("boSp", function (v) { p.sp = v; });
    button("boFire", function () { ang = -0.6; ph = null; shot = { n: nearest(), stage: "in", x: 0, t: 0, done: false }; s.run(); s.draw(0); });
    show(); s.draw(0);
  })();

  var METAL = { cs: ["ซีเซียม", 2.1], k: ["โพแทสเซียม", 2.3], na: ["โซเดียม", 2.4], ca: ["แคลเซียม", 2.9], al: ["อะลูมิเนียม", 4.2], cu: ["ทองแดง", 4.8], au: ["ทองคำ", 5.3], pt: ["แพลทินัม", 5.5] };

  // 3) photoelectric experiment
  (function () {
    var cv = $("peStage"); if (!cv) return;
    var p = { m: "na", l: 350, I: 60, V: 0, ph: true, sp: 1 }, photons = [], els = [], acc = 0, ghost = null, first = true, s;
    function K() { return 1240 / p.l - METAL[p.m][1]; }
    function cur(V, I, k) { return k <= 0 ? 0 : I * Math.sqrt(Math.max(0, Math.min(1, (V + k) / (k + 1)))); }
    function geom() { var W = cv.clientWidth || 300, H = Math.round(W * Math.min(1.3, 440 / W)); return { W: W, H: H, x0: 30, x1: W - 30, top: 14, bot: H * 0.4 }; }
    function advance(d) {
      var G = geom(), L = G.x1 - G.x0, C = 90, i;
      acc += d * p.I / 100 * 8;
      while (acc >= 1) {
        acc -= 1;
        var tx = G.x0 + 2, ty = G.top + 14 + Math.random() * (G.bot - G.top - 26), sx = G.W * (0.45 + Math.random() * 0.4), sy = G.top - 6, len = Math.hypot(tx - sx, ty - sy);
        photons.push({ x: sx, y: sy, dx: (tx - sx) / len, dy: (ty - sy) / len, left: len, ty: ty });
      }
      for (i = photons.length - 1; i >= 0; i--) {
        var q = photons[i], m = d * 220; q.x += q.dx * m; q.y += q.dy * m; q.left -= m;
        if (q.left <= 0) { photons.splice(i, 1); var k = K(); if (k > 0) els.push({ d: 0, y: q.ty, v: C * Math.sqrt((1 - Math.random()) * k) }); }
      }
      var a = C * C * p.V / (2 * L);
      for (i = els.length - 1; i >= 0; i--) { var e = els[i]; e.d += e.v * d + a * d * d / 2; e.v += a * d; if (e.d >= L || (e.d <= 0 && e.v < 0)) els.splice(i, 1); }
      while (els.length + photons.length > 60) { if (els.length) els.shift(); else photons.shift(); }
    }
    function prefill() { var i; photons = []; els = []; acc = 0; for (i = 0; i < 45; i++) advance(0.05); }
    s = sim(cv, function () {
      var c = fitH(cv, 440), g = c.g, W = c.w, H = c.h, G = geom(), k = K(), Ep = 1240 / p.l, i, col = lightCol(p.l);
      stage(g, W, H);
      fillR(g, 10, G.top, W - 20, G.bot - G.top, 22, "#fff"); rrect(g, 10, G.top, W - 20, G.bot - G.top, 22); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      fillR(g, 20, G.top + 8, 10, G.bot - G.top - 16, 3, "#94A3B8"); fillR(g, W - 30, G.top + 8, 10, G.bot - G.top - 16, 3, GOLD);
      if (p.I > 0) {
        if (p.ph) photons.forEach(function (q) { line(g, q.x - q.dx * 11, q.y - q.dy * 11, q.x, q.y, col, 2); dot(g, q.x, q.y, 3.5, col); });
        else for (i = 0; i < 3; i++) arrow(g, W * 0.5 + i * 34, G.top - 8, 32 + i * 4, G.top + 24 + i * (G.bot - G.top - 34) / 3, col, 1 + p.I / 40);
      }
      els.forEach(function (e) { dot(g, G.x0 + 4 + e.d * (G.x1 - G.x0 - 8) / (G.x1 - G.x0), e.y, 4, BLUE); });
      put(g, "แผ่นโลหะ", 10, G.bot + 19, INK, "left");
      put(g, "ขั้วรับ " + (p.V > 0 ? "(+)" : p.V < 0 ? "(−)" : "(0 V)"), W - 10, G.bot + 19, INK, "right");
      if (k <= 0) labelAt(g, "ไม่มีอิเล็กตรอนหลุด", W / 2, (G.top + G.bot) / 2 + 5, RED, "center", BOLD);
      var x0 = 22, x1 = W - 12, y0 = G.bot + 52, y1 = H - 42;
      function X(V) { return x0 + (V + 8) / 11 * (x1 - x0); } function Y(I) { return y1 - I / 100 * (y1 - y0 - 14); }
      [-8, -6, -4, -2, 0, 2].forEach(function (v) { line(g, X(v), y0, X(v), y1, "#EEF2F7", 1); });
      line(g, x0, y1, x1, y1, INK, 1.5); line(g, X(0), y0, X(0), y1, INK, 1.5);
      if (ghost && ghost.age < 3) { g.globalAlpha = Math.max(0, 1 - ghost.age / 3); curve(g, x0, Math.floor(x1), function (px) { return Y(cur((px - x0) / (x1 - x0) * 11 - 8, ghost.I, ghost.k)); }, "#64748B", 2); g.globalAlpha = 1; }
      curve(g, x0, Math.floor(x1), function (px) { return Y(cur((px - x0) / (x1 - x0) * 11 - 8, p.I, k)); }, BLUE, 3);
      dot(g, X(p.V), Y(cur(p.V, p.I, k)), 6, RED);
      [-8, -6, -4, -2, 0, 2].forEach(function (v) { put(g, String(v), X(v), y1 + 17, MUTED, "center", SMALL); });
      put(g, "ความต่างศักย์ (V)", (x0 + x1) / 2, H - 8, INK, "center");
      put(g, "กระแส", 8, y0 - 8, INK, "left");
      if (k > 0 && k <= 8) { line(g, X(-k), y1 - 26, X(-k), y1, RED, 1.5, [3, 3]); labelAt(g, "−Vs", X(-k), y1 - 30, RED, "center"); }
      if (k > 0 && p.I > 0) labelAt(g, "กระแสอิ่มตัว", x1, Math.max(y0 - 8, Y(p.I) - 8), BLUE, "right", SMALL);
      var f = c0 / (p.l * 1e-9) / 1e14;
      setRead("peE", null, Ep.toFixed(2) + " eV (f = " + f.toFixed(2) + "×10¹⁴ Hz)");
      setRead("peK", null, k > 0 ? k.toFixed(2) + " eV (Vs " + k.toFixed(2) + " V)" : "ไม่หลุด");
      setRead("peI", null, num(cur(p.V, p.I, k), 2) + " หน่วย");
    });
    s.anim = true;
    s.step = function (dt) { if (ghost) ghost.age += dt; if (!s.paused) advance(dt * p.sp); };
    player("pePlay", s);
    function changed(clear) { if (clear) { photons = []; els = []; } if (s.paused) prefill(); s.draw(0); }
    pick("peM", function (v) { p.m = v; ghost = null; changed(true); });
    slider("peL", function (v) { p.l = v; ghost = null; changed(true); });
    slider("peN", function (v) { if (!first && v !== p.I && (!ghost || ghost.age > 0.6)) ghost = { I: p.I, k: K(), age: 0 }; p.I = v; first = false; changed(false); });
    var sv = slider("peV", function (v) { p.V = v; changed(false); });
    check("pePh", function (v) { p.ph = v; s.draw(0); }); slider("peSp", function (v) { p.sp = v; });
    button("peStop", function () { var k = K(); sv.set(k > 0 ? -Math.min(8, Math.ceil(k * 100 - 1e-9) / 100) : 0); });
    hook($("peM"), "_post", function () { ghost = null; changed(true); });
    prefill(); s.draw(0);
  })();

  // 4) Ek-f graph
  (function () {
    var cv = $("grStage"); if (!cv) return;
    var p = { a: "k", b: "al", c: "none", f: 12, ext: true }, geo = null, s, sf;
    s = sim(cv, function () {
      var c = fitH(cv, 440, 1.2), g = c.g, W = c.w, H = c.h, x0 = 34, x1 = W - 14, y0 = 28, y1 = H - 42;
      function X(f) { return x0 + f / 20 * (x1 - x0); } function Y(e) { return y1 - (e + 6) / 12.5 * (y1 - y0); }
      geo = { x0: x0, x1: x1, y0: y0, y1: y1, X: X };
      var he = h * 1e14 / qe;
      stage(g, W, H);
      [-4, -2, 2, 4, 6].forEach(function (e) { line(g, x0, Y(e), x1, Y(e), "#EEF2F7", 1); });
      [5, 10, 15, 20].forEach(function (f) { line(g, X(f), y0, X(f), y1, "#EEF2F7", 1); });
      line(g, x0, Y(0), x1, Y(0), INK, 1.5); line(g, x0, y0, x0, y1, INK, 1.5);
      [-6, -4, -2, 0, 2, 4, 6].forEach(function (e) { put(g, e === 0 ? "0" : num(e), x0 - 5, Y(e) + 5, MUTED, "right", SMALL); });
      [0, 5, 10, 15, 20].forEach(function (f) { put(g, String(f), Math.min(X(f), W - 14), y1 + 18, MUTED, "center", SMALL); });
      put(g, "f (×10¹⁴ Hz)", (x0 + x1) / 2, H - 8, INK, "center"); put(g, "Ek สูงสุด (eV)", 10, 19, INK, "left");
      var list = [[p.a, BLUE], [p.b, RED]]; if (p.c !== "none") list.push([p.c, GREEN]);
      var out = list.map(function (m) { var Wf = METAL[m[0]][1]; return { W: Wf, f0: Wf / he, K: he * p.f - Wf, col: m[1], name: METAL[m[0]][0] }; });
      line(g, X(p.f), y0, X(p.f), y1, MUTED, 1.5, [3, 3]);
      out.forEach(function (o) {
        if (p.ext) { line(g, X(0), Y(-o.W), X(o.f0), Y(0), o.col, 1.5, [5, 4]); dot(g, X(0), Y(-o.W), 4, o.col); }
        line(g, X(o.f0), Y(0), X(20), Y(he * 20 - o.W), o.col, 3); dot(g, X(o.f0), Y(0), 4, o.col);
      });
      var a = out[0], fa = Math.min(a.f0 + 2, 15), ya = Y(he * fa - a.W), yb = Y(he * (fa + 5) - a.W);
      line(g, X(fa), ya, X(fa + 5), ya, a.col, 1.5); line(g, X(fa + 5), ya, X(fa + 5), yb, a.col, 1.5);
      out.forEach(function (o) {
        if (o.K > 0) { dot(g, X(p.f), Y(o.K), 6, o.col); ring(g, X(p.f), Y(o.K), 6, "#fff", 1.5); }
        else { dot(g, X(p.f), Y(0), 6, "#fff"); ring(g, X(p.f), Y(0), 6, o.col, 2.5); }
      });
      out.forEach(function (o) { labelAt(g, "f₀", X(o.f0) + 2, Y(0) + 19, o.col, "left"); });
      if (p.ext) out.forEach(function (o) { labelAt(g, "−W", X(0) + 7, Y(-o.W) + 5, o.col, "left"); });
      labelAt(g, "ความชัน = h", X(fa + 2.5) - 4, (ya + yb) / 2 - 16, a.col, "right");
      if (out.some(function (o) { return o.K <= 0; })) labelAt(g, "ไม่หลุด", X(p.f), Y(0) - 12, INK, "center");
      var NAMES = ["น้ำเงิน", "แดง", "เขียว"];
      ["grA", "grB", "grC"].forEach(function (id, i) { var o = out[i]; $(id).parentNode.hidden = !o; if (o) setRead(id, "Ek " + o.name + " (" + NAMES[i] + ")", o.K > 0 ? o.K.toFixed(2) + " eV" : "ไม่หลุด"); });
      setRead("grF", null, out.map(function (o) { return o.f0.toFixed(2); }).join(" / "));
    });
    pick("grM1", function (v) { p.a = v; s.draw(0); }); pick("grM2", function (v) { p.b = v; s.draw(0); }); pick("grM3", function (v) { p.c = v; s.draw(0); });
    sf = slider("grQ", function (v) { p.f = v; s.draw(0); });
    check("grExt", function (v) { p.ext = v; s.draw(0); });
    draggable(cv, {
      hit: function (x, y) { return geo && Math.abs(x - geo.X(p.f)) <= 22 && y >= geo.y0 && y <= geo.y1 ? "f" : null; },
      move: function (_, x) { sf.set(Math.round(Math.max(0, Math.min(20, (x - geo.x0) / (geo.x1 - geo.x0) * 20)) * 10) / 10); },
      key: function (dx) { if (dx) sf.set(Math.round((p.f + dx * 0.1) * 10) / 10); }
    });
    s.draw(0);
  })();

  // 5) electrons build up a double-slit pattern
  (function () {
    var cv = $("dsStage"); if (!cv) return;
    var p = { v: 2, d: 3, rate: 40, slits: "2", prob: false, sp: 1 }, hits = [], acc = 0, clock = 1, s;
    function intensity(x) { var u = x * p.v * p.d / 6, a = p.slits === "2" ? Math.cos(Math.PI * u * 3) : 1, e = x * 2.2; return a * a * Math.exp(-e * e); }
    function add(n, born) { var k = 0; while (k < n && hits.length < 4000) { var x = Math.random() * 2 - 1; if (Math.random() < intensity(x)) { hits.push([x, Math.random(), born]); k++; } } }
    s = sim(cv, function () {
      var c = fitH(cv, 420, 1.15), g = c.g, W = c.w, H = c.h, i, bins = [], N = 60;
      var side = Math.min(120, W * 0.25), sx = side + 4, sw = W - sx - 8, sh = H * 0.56, hb = H - 28, ht = sh + 14;
      stage(g, W, H);
      var mid = side / 2 + 2;
      put(g, "ปืน e⁻", mid, 22, INK, "center", SMALL);
      fillR(g, mid - 13, 30, 26, 22, 5, "#94A3B8"); arrow(g, mid, 56, mid, 92, GREEN, 2.5);
      var wy = 108; g.fillStyle = INK;
      if (p.slits === "2") { var gap = 5 + p.d * 2.2; g.fillRect(6, wy, mid - 6 - gap / 2 - 3, 7); g.fillRect(mid - gap / 2 + 3, wy, gap - 6, 7); g.fillRect(mid + gap / 2 + 3, wy, side - 2 - (mid + gap / 2 + 3), 7); }
      else { g.fillRect(6, wy, mid - 10, 7); g.fillRect(mid + 4, wy, side - 6 - mid, 7); }
      put(g, p.slits === "2" ? "ช่องคู่" : "ช่องเดียว", mid, wy + 25, INK, "center", SMALL);
      arrow(g, mid, wy + 34, mid, wy + 64, GREEN, 2.5);
      fillR(g, 10, wy + 70, side - 16, 8, 3, "#111827"); put(g, "ฉาก", mid, wy + 98, INK, "center", SMALL);
      fillR(g, sx, 8, sw, sh - 8, 8, "#111827");
      for (i = 0; i < N; i++) bins.push(0);
      hits.forEach(function (q) {
        var x = sx + 3 + (q[0] + 1) / 2 * (sw - 6), y = 12 + q[1] * (sh - 18), age = clock - q[2];
        if (age < 0.3) dot(g, x, y, 1.5 + 3 * (1 - age / 0.3), "rgba(220,252,231," + (1 - age / 0.6) + ")");
        else { g.fillStyle = "#4ADE80"; g.fillRect(x - 1, y - 1, 2, 2); }
        bins[Math.min(N - 1, Math.floor((q[0] + 1) / 2 * N))]++;
      });
      var tot = 0, expect = []; for (i = 0; i < N; i++) { var v = intensity((i + 0.5) / N * 2 - 1); expect.push(v); tot += v; }
      var scale = Math.max(1, hits.length) / tot;
      var m = Math.max.apply(null, bins.concat(p.prob ? expect.map(function (q) { return q * scale; }) : [], [1]));
      for (i = 0; i < N; i++) { g.fillStyle = BLUE; var bh = bins[i] / m * (hb - ht); g.fillRect(sx + i * sw / N, hb - bh, Math.max(1, sw / N - 1), bh); }
      line(g, sx, hb, sx + sw, hb, INK, 1.5);
      if (p.prob) { g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); for (i = 0; i <= 240; i++) { var y2 = hb - intensity(i / 240 * 2 - 1) * scale / m * (hb - ht); if (i) g.lineTo(sx + i / 240 * sw, y2); else g.moveTo(sx, y2); } g.stroke(); labelAt(g, "ความน่าจะเป็น", W - 8, ht + 12, "#B45309", "right", SMALL); }
      put(g, "จำนวนที่ตกในแต่ละตำแหน่ง", sx + sw / 2, H - 8, INK, "center", SMALL);
      var lam = h / (9.11e-31 * p.v * 1e6);
      setRead("dsN", null, hits.length + " ตัว"); setRead("dsL", null, num(lam * 1e9) + " nm"); setRead("dsS", null, p.slits === "2" ? num(1 / (p.v * p.d / 6) / 3 * 100) + " หน่วย" : "— (ช่องเดียว)");
    });
    s.anim = true;
    s.step = function (dt) { if (s.paused) return; clock += dt; acc += dt * p.rate * p.sp; var n = Math.floor(acc); acc -= n; add(n, clock); };
    player("dsPlay", s);
    function clear() { hits = []; s.draw(0); }
    slider("dsV", function (v) { p.v = v; clear(); }); slider("dsD", function (v) { p.d = v; clear(); }); slider("dsR", function (v) { p.rate = v; }); slider("dsSp", function (v) { p.sp = v; });
    seg("dsSl", function (v) { p.slits = v; clear(); }); check("dsP", function (v) { p.prob = v; s.draw(0); });
    button("dsBurst", function () { add(500, clock - 1); s.draw(0); }); button("dsClear", clear);
    hook($("dsV"), "_post", clear);
  })();

  // 6) de Broglie wavelength
  (function () {
    var cv = $("dbStage"); if (!cv) return;
    var OB = { e: ["อิเล็กตรอน", 9.11e-31, 3e7], p: ["โปรตอน", 1.67e-27, 3e7], d: ["ฝุ่น", 1e-9, 100], f: ["ลูกฟุตบอล", 0.43, 50], m: ["คน", 60, 12] };
    var p = { o: "e", v: 1e5 }, msg = "", at = null, goal = -9, sl6 = null, s, box = $("dbVm");
    function sync(skip) { if (sl6) sl6.show(Math.log10(p.v)); if (box && !skip) box.value = +p.v.toPrecision(4); }
    function setV(v, skip) {
      var max = OB[p.o][2]; msg = "";
      if (v > max * 1.0001) msg = " (ปรับลงเป็นค่าสูงสุดที่สมเหตุผลของ" + OB[p.o][0] + " คือ " + num(max) + " m/s)";
      p.v = Math.max(1, Math.min(max, v)); sync(skip); s.draw(0);
    }
    s = sim(cv, function () {
      var c = fitH(cv, 360, 1.1), g = c.g, W = c.w, H = c.h, v = p.v, m = OB[p.o][1], lam = h / (m * v), y = H * 0.32;
      function X(e) { return 16 + (e + 40) / 36 * (W - 34); }
      stage(g, W, H);
      goal = Math.max(-40, Math.min(-4, Math.log10(lam))); if (at === null || RM) at = goal;
      line(g, 16, y, W - 18, y, INK, 2);
      [[-34, "10⁻³⁴"], [-24, "10⁻²⁴"], [-14, "10⁻¹⁴"], [-4, "10⁻⁴ m"]].forEach(function (k) { line(g, X(k[0]), y - 6, X(k[0]), y + 6, INK, 1.5); put(g, k[1], Math.min(X(k[0]), W - 30), y + 23, MUTED, "center", SMALL); });
      [[-14.8, "นิวเคลียส", 44], [-10, "อะตอม", 63], [-6.3, "คลื่นแสง", 82]].forEach(function (k) { line(g, X(k[0]), y + 28, X(k[0]), y + k[2] - 13, GREEN, 1.5, [3, 3]); line(g, X(k[0]), y - 4, X(k[0]), y + 4, GREEN, 3); labelAt(g, k[1], X(k[0]), y + k[2], GREEN, "center"); });
      var x = X(at); arrow(g, x, y - 46, x, y - 5, RED, 5);
      labelAt(g, "λ ของ" + OB[p.o][0] + (lam < 1e-40 ? " (< 10⁻⁴⁰ m)" : ""), x, y - 54, RED, "center", BOLD);
      var top = H * 0.62;
      if (lam > 1e-12 && lam < 1e-8) {
        fillR(g, 10, top, W - 20, H - top - 10, 10, "#fff");
        put(g, "λ เทียบกับขนาดอะตอม (~10⁻¹⁰ m)", W / 2, top + 19, INK, "center", SMALL);
        var a = 1e-10, big = Math.min(150, W - 150), lpx, apx;
        if (lam >= a) { lpx = big; apx = Math.max(3, Math.min(48, big * a / lam)); lpx = apx * lam / a; } else { apx = 44; lpx = Math.max(4, 44 * lam / a); }
        var cy = top + (H - top) / 2 + 4, x0 = 24 + apx + 22, x1 = W - 18, px;
        dot(g, 24 + apx / 2, cy, apx / 2, "rgba(15,157,106,0.3)"); ring(g, 24 + apx / 2, cy, apx / 2, GREEN, 2);
        g.strokeStyle = RED; g.lineWidth = 2; g.beginPath(); for (px = x0; px <= x1; px += 0.5) { var yy = cy - 13 * Math.sin(2 * Math.PI * (px - x0) / lpx); if (px === x0) g.moveTo(px, yy); else g.lineTo(px, yy); } g.stroke();
        if (lpx <= x1 - x0) { line(g, x0, cy + 20, x0 + lpx, cy + 20, INK, 1.5); line(g, x0, cy + 16, x0, cy + 24, INK, 1.5); line(g, x0 + lpx, cy + 16, x0 + lpx, cy + 24, INK, 1.5); put(g, "λ", x0 + lpx / 2, cy + 37, INK, "center", SMALL); }
      }
      setRead("dbP", null, num(m * v) + " kg·m/s"); setRead("dbL", null, num(lam) + " m"); setRead("dbW", null, lam > 1e-11 ? "สังเกตการเลี้ยวเบนได้" : "เล็กเกินจะสังเกต");
      $("dbNote").textContent = "อัตราเร็ว " + num(v) + " m/s" + msg;
    });
    s.anim = true; s.step = function (dt) { if (at !== null) at += (goal - at) * Math.min(1, dt / 0.09); };
    sl6 = slider("dbV", function (v) { setV(Math.pow(10, v)); });
    pick("dbO", function (v) { p.o = v; setV(p.v); });
    if (box) {
      box.addEventListener("input", function () { var v = parseFloat(box.value); if (isFinite(v) && v >= 1 && v <= OB[p.o][2]) setV(v, true); });
      box.addEventListener("change", function () { var v = parseFloat(box.value); setV(isFinite(v) ? v : p.v); });
    }
    hook($("dbO"), "_post", function () { p.o = "e"; setV(1e5); });
    sync(); s.draw(0);
  })();

  // 7) gas spectra
  (function () {
    var cv = $("gsStage"); if (!cv) return;
    var EL = { H: ["ไฮโดรเจน", [410.2, 434.1, 486.1, 656.3]], He: ["ฮีเลียม", [447.1, 501.6, 587.6, 667.8, 706.5]], Na: ["โซเดียม", [589.0, 589.6]], Hg: ["ปรอท", [404.7, 435.8, 546.1, 577.0, 579.1]] };
    var p = { el: "H", mode: "e", num: false, z: 1, lo: 380 }, hidden = null, grab = null, s;
    function span() { return 370 / p.z; }
    function clampLo(v) { return Math.max(380, Math.min(750 - span(), v)); }
    s = sim(cv, function () {
      var c = fit(cv, 372 / (cv.clientWidth || 300)), g = c.g, W = c.w, H = c.h, x, BH = 48, x0 = 10, ww = W - 20;
      function X(nm) { return x0 + (nm - p.lo) / span() * ww; }
      stage(g, W, H);
      function strip(y, mode, lines, label) {
        put(g, label, x0, y - 7, INK, "left", BOLD);
        g.save(); rrect(g, x0, y, ww, BH, 7); g.clip();
        g.fillStyle = "#111827"; g.fillRect(x0, y, ww, BH);
        if (mode !== "e") { var st = span() / 185; for (x = p.lo; x < p.lo + span(); x += st) { g.fillStyle = wl(x); g.fillRect(X(x), y, ww / 185 + 1, BH); } }
        var ls = lines || [], gap = 99, i; for (i = 1; i < ls.length; i++) gap = Math.min(gap, (ls[i] - ls[i - 1]) / span() * ww);
        var lw = p.z >= 3 ? Math.max(0.7, Math.min(3, gap * 0.45)) : 3;
        ls.forEach(function (l) { g.fillStyle = mode === "e" ? wl(l) : "#000"; g.fillRect(X(l) - lw / 2, y, lw, BH); });
        g.restore();
      }
      var el = hidden || p.el;
      strip(26, "c", null, "สเปกตรัมต่อเนื่อง");
      strip(103, p.mode, EL[el][1], (p.mode === "e" ? "เปล่งออก: " : "ดูดกลืน: ") + (hidden ? "ธาตุปริศนา" : EL[el][0]));
      if (p.num) EL[el][1].forEach(function (l) { if (l >= p.lo && l <= p.lo + span()) { line(g, X(l), 151, X(l), 156, MUTED, 1); labelAt(g, l.toFixed(1), X(l), 169, INK, "center", SMALL); } });
      if (p.mode === "a") { put(g, "เส้นมืดแบบนี้เห็นเมื่อแก๊สเย็นกว่า", W / 2, 214, MUTED, "center", SMALL); put(g, "แหล่งแสง เช่น บรรยากาศดาว", W / 2, 232, MUTED, "center", SMALL); }
      strip(265, "e", EL[p.el][1], "เทียบกับ: " + EL[p.el][0] + " (เปล่งออก)");
      var step = p.z >= 3 ? 25 : p.z >= 2 ? 50 : 100, v;
      for (v = Math.ceil(p.lo / step) * step; v <= p.lo + span() + 0.01; v += step) { line(g, X(v), 314, X(v), 318, MUTED, 1); put(g, String(v), Math.max(18, Math.min(W - 18, X(v))), 332, MUTED, "center", SMALL); }
      for (x = 380; x < 750; x += 5) { g.fillStyle = wl(x); g.fillRect(x0 + (x - 380) / 370 * ww, 340, 5 / 370 * ww + 0.6, 8); }
      rrect(g, x0 + (p.lo - 380) / 370 * ww, 337, span() / 370 * ww, 14, 3); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      put(g, "ช่วง " + Math.round(p.lo) + "–" + Math.round(p.lo + span()) + " nm" + (p.z > 1 ? " (ลากเพื่อเลื่อน)" : ""), W / 2, H - 6, INK, "center", SMALL);
      setRead("gsN", null, EL[el][1].length + " เส้น"); setRead("gsL", null, EL[el][1].join(", ") + (el === "Na" && p.z < 3 ? " (สองเส้นชิดกันมากจนเห็นเป็นเส้นเดียว)" : "")); setRead("gsQ", null, !hidden ? "—" : hidden === p.el ? "ตรงกัน!" : "ยังไม่ตรง");
    });
    seg("gsEl", function (v) { p.el = v; s.draw(0); }); seg("gsMode", function (v) { p.mode = v; s.draw(0); });
    check("gsNum", function (v) { p.num = v; s.draw(0); });
    slider("gsZ", function (v) {
      var mid = p.lo + span() / 2, wasFull = p.z === 1; p.z = v;
      if (wasFull && v > 1) { var ls = EL[hidden || p.el][1]; mid = (ls[0] + ls[ls.length - 1]) / 2; }   // first zoom: centre on the element's lines
      p.lo = clampLo(mid - span() / 2); s.draw(0);
    });
    draggable(cv, {
      hit: function (x, y) { return p.z > 1 && y >= 20 && y <= 355 ? "pan" : null; },
      grab: function () { grab = null; },
      move: function (_, x) { if (grab === null) grab = [x, p.lo]; p.lo = clampLo(grab[1] - (x - grab[0]) / ((cv.clientWidth || 300) - 20) * span()); s.draw(0); },
      end: function () { grab = null; },
      key: function (dx) { if (dx) { p.lo = clampLo(p.lo + dx * span() / 20); s.draw(0); } }
    });
    button("gsRand", function () { var k = Object.keys(EL).filter(function (e) { return e !== p.el; }); hidden = k[Math.floor(Math.random() * k.length)]; s.draw(0); });
    button("gsShow", function () { hidden = null; s.draw(0); });
    hook($("gsEl"), "_post", function () { hidden = null; p.lo = 380; s.draw(0); });
    s.draw(0);
  })();

  // 8) energy quanta
  (function () {
    var cv = $("qnStage"); if (!cv) return;
    var p = { f: 4, n: 3 }, run = false, u = null, s, btn = $("qnPlay");
    function mark() { if (btn) { btn.textContent = run ? "หยุด" : "เล่น: เติมพลังงานทีละก้อน"; btn.setAttribute("aria-pressed", run ? "true" : "false"); } }
    s = sim(cv, function () {
      var c = fitH(cv, 420, 1.15), g = c.g, W = c.w, H = c.h, x0 = 52, y0 = 40, y1 = H - 68, step = h * p.f * 1e14, top = h * 10e14 * 8, i;
      function Y(E) { return y1 - E / top * (y1 - y0); }
      stage(g, W, H);
      var half = (W - x0 - 8) / 2, bw = (half - 6) / 8, xr0 = x0 + half + 8, xr1 = W - 12;
      line(g, x0, 28, x0, y1, INK, 1.5);
      for (i = 1; i <= 8; i++) { var bx = x0 + 3 + (i - 1) * bw; fillR(g, bx + 1, Y(i * step), bw - 2, y1 - Y(i * step), 4, i === p.n ? RED : BLUE); put(g, String(i), bx + bw / 2, y1 + 17, i === p.n ? RED : MUTED, "center", SMALL); }
      var gr = g.createLinearGradient(0, y1, 0, Y(8 * step)); gr.addColorStop(0, "#FEF3C7"); gr.addColorStop(1, GOLD);
      g.fillStyle = gr; g.beginPath(); g.moveTo(xr0, y1); g.lineTo(xr1, y1); g.lineTo(xr1, Y(8 * step)); g.closePath(); g.fill();
      line(g, x0, y1, W - 8, y1, MUTED, 2.5);
      var hx = x0 + 3 + bw / 2;
      line(g, x0 + 4, Y(2 * step), x0 + 3 + 2 * bw, Y(2 * step), INK, 1, [3, 3]);
      line(g, hx, Y(step), hx, Y(2 * step), INK, 1.5); line(g, hx - 4, Y(step), hx + 4, Y(step), INK, 1.5); line(g, hx - 4, Y(2 * step), hx + 4, Y(2 * step), INK, 1.5);
      labelAt(g, "hf", hx, Y(2 * step) - 16, INK, "center", BOLD);
      var done = u === null ? p.n : Math.min(p.n, u / 0.6), lv = Math.floor(done + 1e-9), fr = Math.max(0, done - lv);
      function spot(k) { return [k === 0 ? x0 - 2 : x0 + 3 + (k - 0.5) * bw, Y(k * step) - 7]; }
      var A = spot(lv), Bp = fr > 0 ? spot(lv + 1) : A, hop = Math.sin(Math.PI * fr) * 16;
      dot(g, A[0] + (Bp[0] - A[0]) * fr, A[1] + (Bp[1] - A[1]) * fr - hop, 6.5, GREEN);
      var Ec = done * step, rx = xr0 + Ec / (8 * step) * (xr1 - xr0);
      dot(g, rx - 4, Y(Ec) - 6, 6.5, GREEN);
      put(g, "พลังงาน", 8, 20, INK, "left");
      put(g, "E = 0", x0 - 8, y1 + 5, MUTED, "right", SMALL);
      put(g, "แบบพลังค์", x0 + half / 2, y1 + 39, INK, "center"); put(g, "เป็นขั้น", x0 + half / 2, y1 + 58, MUTED, "center", SMALL);
      put(g, "แบบฉบับ", (xr0 + xr1) / 2, y1 + 39, INK, "center"); put(g, "ค่าใดก็ได้", (xr0 + xr1) / 2, y1 + 58, MUTED, "center", SMALL);
      setRead("qnE", null, num(step) + " J"); setRead("qnV", null, num(step / qe) + " eV"); setRead("qnT", null, num(p.n * step) + " J");
    });
    s.anim = true;
    s.step = function (dt) { if (!run) return; u += dt; if (u >= p.n * 0.6) { u = null; run = false; mark(); } };
    function stop() { run = false; u = null; mark(); s.draw(0); }
    slider("qnF", function (v) { p.f = v; stop(); }); slider("qnN", function (v) { p.n = v; stop(); });
    button("qnPlay", function () { run = !run; if (run && u === null) u = 0; mark(); s.draw(0); });
    hook(btn, "_rs", stop);
    mark();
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
