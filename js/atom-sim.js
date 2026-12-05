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
  function wl(nm, a) {
    var r = 0, g = 0, b = 0;
    if (nm < 380 || nm > 750) return "rgba(150,150,150," + (a == null ? 1 : a) + ")";
    if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
    return "rgba(" + Math.round(r * 255) + "," + Math.round(g * 255) + "," + Math.round(b * 255) + "," + (a == null ? 1 : a) + ")";
  }
  function axes(g, x0, y0, x1, y1) { line(g, x0, y1, x1, y1, INK, 1.5); line(g, x0, y0, x0, y1, INK, 1.5); }

  // 1) blackbody
  (function () {
    var cv = $("bbStage"); if (!cv) return;
    var p = { T: 5000, cl: false };
    function B(nm, T) { var l = nm * 1e-9; return 1 / Math.pow(l, 5) / (Math.exp(h * c0 / (l * 1.381e-23 * T)) - 1); }
    var s = sim(cv, function () {
      var c = fit(cv, 0.85), g = c.g, W = c.w, H = c.h, x0 = 24, x1 = W - 8, y0 = 10, y1 = H - 36, top = B(2.898e6 / p.T, p.T) * 1.12, x;
      function X(nm) { return x0 + nm / 2500 * (x1 - x0); }
      for (x = 380; x < 750; x += 5) { g.fillStyle = wl(x, 0.28); g.fillRect(X(x), y0, X(x + 5) - X(x) + 1, y1 - y0); }
      axes(g, x0, y0, x1, y1);
      function plot(T, col, w) { curve(g, x0 + 2, Math.floor(x1), function (px) { return y1 - Math.min(1, B((px - x0) / (x1 - x0) * 2500, T) / top) * (y1 - y0); }, col, w); }
      [3000, 4000, 5000, 6000].forEach(function (T) { plot(T, GRID, 1.5); });
      plot(p.T, RED, 3);
      if (p.cl) { g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); curve(g, x0 + 4, Math.floor(x1), function (px) { var l = (px - x0) / (x1 - x0) * 2500e-9; return y1 - 2 * c0 * 1.381e-23 * p.T / Math.pow(l, 4) / (2 * h * c0 * c0) / top * (y1 - y0); }, INK, 2); g.restore(); tag(g, "ฟิสิกส์แบบฉบับ", X(900), y0 + 30, INK, "left"); }
      var pk = 2.898e6 / p.T; line(g, X(pk), y0, X(pk), y1, RED, 1, [4, 4]);
      [0, 500, 1000, 1500, 2000, 2500].forEach(function (v) { text(g, String(v), Math.min(X(v), W - 16), y1 + 15, MUTED, "center"); });
      text(g, "ความยาวคลื่น (nm)", (x0 + x1) / 2, H - 4, INK, "center"); text(g, "ความเข้ม (สเกลปรับตามยอด)", x0 + 4, y0 + 10, INK);
      var rgb = [0, 0, 0]; for (x = 400; x <= 700; x += 10) { var m = wl(x).match(/\d+/g), k = B(x, p.T); rgb[0] += k * m[0]; rgb[1] += k * m[1]; rgb[2] += k * m[2]; }
      var mx = Math.max(rgb[0], rgb[1], rgb[2]); dot(g, W - 40, y0 + 62, 24, "rgb(" + rgb.map(function (v) { return Math.round(v / mx * 255); }).join(",") + ")"); ring(g, W - 40, y0 + 62, 24, INK, 1.5); text(g, "สีโดยประมาณ", W - 8, y0 + 102, INK, "right");
      setRead("bbT", null, p.T + " K"); setRead("bbL", null, num(pk) + " nm"); setRead("bbB", null, pk > 750 ? "อินฟราเรด" : pk < 380 ? "อัลตราไวโอเลต" : "แสงที่มองเห็น");
    });
    slider("bbK", function (v) { p.T = v; s.draw(0); }); check("bbC", function (v) { p.cl = v; s.draw(0); });
  })();

  // 2) Bohr hydrogen
  (function () {
    var cv = $("boStage"); if (!cv) return;
    var p = { a: 5, b: 2 }, t = 0;
    function E(n) { return -13.6 / (n * n); }
    var s = sim(cv, function () {
      var c = fit(cv, 1.25), g = c.g, W = c.w, H = c.h, cx = W / 2, cy = H * 0.3, R = H * 0.27, big = Math.max(p.a, p.b), n, u = Math.min(1, (t % 3) / 1.2);
      for (n = 1; n <= big; n++) { ring(g, cx, cy, Math.max(11 + n, R * (n * n) / (big * big)), n === p.a || n === p.b ? BLUE : GRID, n === p.a || n === p.b ? 2 : 1); }
      dot(g, cx, cy, 5, RED);
      var lv = u < 0.5 ? p.a : p.b, r = Math.max(11 + lv, R * lv * lv / (big * big)), ang = t * 2.5;
      dot(g, cx + r * Math.cos(ang), cy + r * Math.sin(ang), 6, BLUE);
      var same = p.a === p.b, dE = Math.abs(E(p.a) - E(p.b)), lam = same ? 0 : 1240 / dE, col = lam >= 380 && lam <= 750 ? wl(lam) : lam > 750 ? "#991B1B" : "#7C3AED";
      var emit = p.a > p.b; if (!same && (emit ? u >= 0.5 : u < 0.5)) { var q = emit ? Math.min(1, (t % 3 - 0.6) / 1.4) : u * 2, d = emit ? r + q * (W * 0.45 - r) : W * 0.45 - q * (W * 0.45 - r); curve(g, Math.round(cx + d - 28), Math.round(cx + d + 12), function (px) { return cy + 5 * Math.sin(px * 0.8); }, col, 2.5); }
      tag(g, same ? "เลือก n ให้ต่างกัน" : p.a > p.b ? "เปล่งโฟตอนออก" : "ดูดกลืนโฟตอนเข้า", 8, 16, INK, "left", BOLD);
      var y0 = H * 0.62, y1 = H - 10;
      function Y(e) { var k = Math.round(Math.sqrt(-13.6 / e)); return y1 - [0, 0.52, 0.68, 0.8, 0.9, 1][k - 1] * (y1 - y0); }
      for (n = 1; n <= 6; n++) { var yy = Y(E(n)); line(g, 40, yy, W - 70, yy, n === p.a || n === p.b ? BLUE : MUTED, n === p.a || n === p.b ? 2.5 : 1); if (n < 4 || n === p.a || n === p.b) { text(g, "n=" + n, 4, yy + 4, INK); text(g, (n === 2 ? "−3.40" : num(E(n))) + " eV", W - 4, yy + 4, INK, "right"); } }
      if (!same) arrow(g, W * 0.45, Y(E(p.a)), W * 0.45, Y(E(p.b)), col, 4);
      var low = Math.min(p.a, p.b);
      tag(g, "ขนาดวงไม่ตามสัดส่วน", W - 8, H * 0.57, MUTED, "right");
      setRead("boE", null, same ? "0" : num(dE) + " eV"); setRead("boL", null, same ? "—" : num(lam, 4) + " nm"); setRead("boS", null, same ? "—" : (low === 1 ? "ไลแมน (UV)" : low === 2 ? "บัลเมอร์" : low === 3 ? "พาสเชน (IR)" : "อินฟราเรด"));
      $("boNote").textContent = "รัศมีวงของระดับเริ่ม r = " + num(0.529 * p.a * p.a) + "×10⁻¹⁰ m · ระดับสุดท้าย " + num(0.529 * p.b * p.b) + "×10⁻¹⁰ m";
    });
    s.anim = true; s.step = function (dt) { t += dt; };
    slider("boA", function (v) { p.a = v; t = 0; s.draw(0); }); slider("boB", function (v) { p.b = v; t = 0; s.draw(0); });
  })();

  var METAL = { cs: ["ซีเซียม", 2.1], k: ["โพแทสเซียม", 2.3], na: ["โซเดียม", 2.4], ca: ["แคลเซียม", 2.9], al: ["อะลูมิเนียม", 4.2], cu: ["ทองแดง", 4.8], au: ["ทองคำ", 5.3], pt: ["แพลทินัม", 5.5] };

  // 3) photoelectric experiment
  (function () {
    var cv = $("peStage"); if (!cv) return;
    var p = { m: "na", l: 350, I: 60, V: 0 }, t = 0;
    function state() { var Ep = 1240 / p.l, W = METAL[p.m][1], K = Ep - W; function cur(V) { return K <= 0 ? 0 : p.I * Math.sqrt(Math.max(0, Math.min(1, (V + K) / (K + 1)))); } return { Ep: Ep, K: K, cur: cur }; }
    var s = sim(cv, function () {
      var c = fit(cv, 1.2), g = c.g, W = c.w, H = c.h, o = state(), i;
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(10, H * 0.1, W - 20, H * 0.32);
      g.fillStyle = "#9CA3AF"; g.fillRect(24, H * 0.13, 10, H * 0.26); g.fillStyle = "#D97706"; g.fillRect(W - 34, H * 0.13, 10, H * 0.26);
      text(g, "แผ่นโลหะ", 14, H * 0.47, INK); text(g, "ขั้วแอโนด (ขั้วรับ) " + (p.V >= 0 ? "(+)" : "(−)"), W - 14, H * 0.47, INK, "right");
      var col = p.l >= 380 && p.l <= 750 ? wl(p.l) : p.l < 380 ? "#7C3AED" : "#B91C1C";
      for (i = 0; i < 3; i++) if (p.I > 0) arrow(g, W * 0.45 + i * 34, 6, 40 + i * 4, H * (0.17 + i * 0.08), col, 1 + p.I / 40);
      if (o.K > 0) { var n = Math.round(p.I / 8); for (i = 0; i < n; i++) { var u = (t * 0.35 * (0.5 + Math.sqrt(o.K) * 0.4) + i / n) % 1, K = o.K * (0.35 + 0.65 * ((i * 7 % 10) / 9)), reach = p.V >= 0 ? 1 : Math.min(1, K / -p.V), d = reach >= 1 ? u : reach * (u < 0.5 ? u * 2 : 2 - u * 2); dot(g, 38 + d * (W - 76), H * (0.15 + 0.22 * ((i * 5 % 11) / 11)), 4, BLUE); } }
      else tag(g, "ไม่มีอิเล็กตรอนหลุด", W / 2, H * 0.28, RED, "center", BOLD);
      var x0 = 30, x1 = W - 10, y0 = H * 0.56, y1 = H - 30; function X(V) { return x0 + (V + 8) / 11 * (x1 - x0); } function Y(I) { return y1 - I / 100 * (y1 - y0); }
      line(g, x0, y1, x1, y1, INK, 1.5); line(g, X(0), y0, X(0), y1, MUTED, 1);
      curve(g, x0, Math.floor(x1), function (px) { return Y(o.cur((px - x0) / (x1 - x0) * 11 - 8)); }, BLUE, 2.5);
      dot(g, X(p.V), Y(o.cur(p.V)), 6, RED);
      if (o.K > 0 && o.K <= 8) { line(g, X(-o.K), y1 - 30, X(-o.K), y1, RED, 1.5, [3, 3]); tag(g, "−Vs", X(-o.K), y1 - 34, RED, "center"); }
      [-8, -6, -4, -2, 0, 2].forEach(function (v) { text(g, String(v), X(v), y1 + 15, MUTED, "center"); });
      text(g, "ความต่างศักย์ (V)", (x0 + x1) / 2, H - 2, INK, "center"); text(g, "กระแส", 4, y0 - 4, INK);
      setRead("peE", null, num(o.Ep) + " eV"); setRead("peK", null, o.K > 0 ? num(o.K) + " eV (Vs " + num(o.K) + " V)" : "ไม่หลุด"); setRead("peI", null, num(o.cur(p.V), 2) + " หน่วย");
    });
    s.anim = true; s.step = function (dt) { t += dt; };
    pick("peM", function (v) { p.m = v; s.draw(0); }); slider("peL", function (v) { p.l = v; s.draw(0); }); slider("peN", function (v) { p.I = v; s.draw(0); }); var sv = slider("peV", function (v) { p.V = v; s.draw(0); });
    button("peStop", function () { var K = state().K; sv.set(K > 0 ? -Math.min(8, Math.ceil(K * 20) / 20) : 0); });
  })();

  // 4) Ek-f graph
  (function () {
    var cv = $("grStage"); if (!cv) return;
    var p = { a: "k", b: "al", f: 12 };
    var s = sim(cv, function () {
      var c = fit(cv, 1.05), g = c.g, W = c.w, H = c.h, x0 = 36, x1 = W - 8, y0 = 10, y1 = H - 34;
      function X(f) { return x0 + f / 20 * (x1 - x0); } function Y(e) { return y1 - (e + 6) / 12.5 * (y1 - y0); }
      var he = h * 1e14 / qe;
      line(g, x0, Y(0), x1, Y(0), INK, 1.5); line(g, x0, y0, x0, y1, INK, 1.5);
      [-4, -2, 0, 2, 4, 6].forEach(function (e) { text(g, String(e), x0 - 5, Y(e) + 4, MUTED, "right"); });
      [5, 10, 15, 20].forEach(function (f) { text(g, String(f), Math.min(X(f), W - 10), y1 + 15, MUTED, "center"); });
      text(g, "f (×10¹⁴ Hz)", (x0 + x1) / 2, H - 3, INK, "center"); text(g, "Ek สูงสุด (eV)", x0 + 6, y0 + 10, INK);
      var out = [];
      [[p.a, BLUE], [p.b, RED]].forEach(function (m) { var Wf = METAL[m[0]][1], f0 = Wf / he; line(g, X(0), Y(-Wf), X(f0), Y(0), m[1], 1.5, [5, 4]); line(g, X(f0), Y(0), X(20), Y(he * 20 - Wf), m[1], 3); dot(g, X(f0), Y(0), 4, m[1]); dot(g, X(0), Y(-Wf), 4, m[1]); var K = he * p.f - Wf; if (K > 0) dot(g, X(p.f), Y(K), 6, m[1]); out.push([K, f0]); });
      line(g, X(p.f), y0, X(p.f), y1, MUTED, 1, [3, 3]);
      setRead("grA", METAL[p.a][0] + " (น้ำเงิน)", out[0][0] > 0 ? num(out[0][0]) + " eV" : "ไม่หลุด"); setRead("grB", METAL[p.b][0] + " (แดง)", out[1][0] > 0 ? num(out[1][0]) + " eV" : "ไม่หลุด");
      setRead("grF", null, num(out[0][1]) + " / " + num(out[1][1]));
    });
    pick("grM1", function (v) { p.a = v; s.draw(0); }); pick("grM2", function (v) { p.b = v; s.draw(0); }); slider("grQ", function (v) { p.f = v; s.draw(0); });
  })();

  // 5) electrons build up a double-slit pattern
  (function () {
    var cv = $("dsStage"); if (!cv) return;
    var p = { v: 2, d: 3, rate: 40 }, hits = [], acc = 0;
    function intensity(x) { var u = x * p.v * p.d / 6, a = Math.cos(Math.PI * u * 3), e = x * 2.2; return a * a * Math.exp(-e * e); }
    function add(n) { var k = 0; while (k < n && hits.length < 4000) { var x = Math.random() * 2 - 1; if (Math.random() < intensity(x)) { hits.push([x, Math.random()]); k++; } } }
    var s = sim(cv, function () {
      var c = fit(cv, 0.95), g = c.g, W = c.w, H = c.h, sh = H * 0.6, i, bins = [], N = 60;
      g.fillStyle = "#111827"; g.fillRect(0, 0, W, sh);
      for (i = 0; i < N; i++) bins.push(0);
      g.fillStyle = "#86EFAC";
      hits.forEach(function (q) { g.fillRect((q[0] + 1) / 2 * (W - 4) + 1, 4 + q[1] * (sh - 8), 2, 2); bins[Math.min(N - 1, Math.floor((q[0] + 1) / 2 * N))]++; });
      var m = Math.max.apply(null, bins.concat([1]));
      for (i = 0; i < N; i++) { g.fillStyle = BLUE; var bh = bins[i] / m * (H - sh - 32); g.fillRect(i * W / N, H - 20 - bh, W / N - 1, bh); }
      text(g, "จำนวนอิเล็กตรอนที่ตกในแต่ละตำแหน่ง", W / 2, H - 3, INK, "center");
      var lam = h / (9.11e-31 * p.v * 1e6);
      setRead("dsN", null, hits.length + " ตัว"); setRead("dsL", null, num(lam * 1e9) + " nm"); setRead("dsS", null, num(1 / (p.v * p.d / 6) / 3 * 100, 2) + " หน่วย");
    });
    s.anim = true; s.step = function (dt) { acc += dt * p.rate; var n = Math.floor(acc); acc -= n; add(n); };
    function clear() { hits = []; s.draw(0); }
    slider("dsV", function (v) { p.v = v; clear(); }); slider("dsD", function (v) { p.d = v; clear(); }); slider("dsR", function (v) { p.rate = v; });
    button("dsBurst", function () { add(500); s.draw(0); }); button("dsClear", clear);
    hook($("dsV"), "_rs", clear);
  })();

  // 6) de Broglie wavelength
  (function () {
    var cv = $("dbStage"); if (!cv) return;
    var OB = { e: ["อิเล็กตรอน", 9.11e-31], p: ["โปรตอน", 1.67e-27], d: ["ฝุ่น", 1e-9], f: ["ลูกฟุตบอล", 0.43], m: ["คน", 60] };
    var p = { o: "e", lv: 5 };
    var s = sim(cv, function () {
      var c = fit(cv, 0.75), g = c.g, W = c.w, H = c.h, v = Math.pow(10, p.lv), m = OB[p.o][1], lam = h / (m * v), y = H * 0.55;
      function X(e) { return 14 + (e + 40) / 36 * (W - 28); }
      line(g, 14, y, W - 14, y, INK, 2);
      [[-34, "10⁻³⁴"], [-24, "10⁻²⁴"], [-14, "10⁻¹⁴"], [-4, "10⁻⁴ m"]].forEach(function (k) { line(g, X(k[0]), y - 5, X(k[0]), y + 5, INK, 1.5); text(g, k[1], Math.min(X(k[0]), W - 24), y + 20, MUTED, "center"); });
      [[-14.8, "นิวเคลียส", 38], [-10, "อะตอม", 56], [-6.3, "คลื่นแสง", 38]].forEach(function (k) { line(g, X(k[0]), y, X(k[0]), y + k[2] - 12, GREEN, 1.5, [3, 3]); text(g, k[1], X(k[0]), y + k[2], GREEN, "center"); });
      var x = X(Math.max(-40, Math.min(-4, Math.log10(lam)))); arrow(g, x, y - 46, x, y - 4, RED, 4); tag(g, "λ ของ" + OB[p.o][0] + (lam < 1e-40 ? " (< 10⁻⁴⁰ m)" : ""), Math.max(60, Math.min(W - 60, x)), y - 54, RED, "center", BOLD);
      setRead("dbP", null, num(m * v) + " kg·m/s"); setRead("dbL", null, num(lam) + " m"); setRead("dbW", null, lam > 1e-11 ? "สังเกตการเลี้ยวเบนได้" : "เล็กเกินจะสังเกต");
      $("dbNote").textContent = "อัตราเร็ว " + num(v) + " m/s" + (v > 3e7 ? " (เร็วมากแล้ว สูตรอย่างง่ายเริ่มคลาดเคลื่อน)" : "");
    });
    pick("dbO", function (v) { p.o = v; s.draw(0); }); slider("dbV", function (v) { p.lv = v; s.draw(0); });
  })();

  // 7) gas spectra
  (function () {
    var cv = $("gsStage"); if (!cv) return;
    var EL = { H: ["ไฮโดรเจน", [410.2, 434.1, 486.1, 656.3]], He: ["ฮีเลียม", [447.1, 501.6, 587.6, 667.8, 706.5]], Na: ["โซเดียม", [589.0, 589.6]], Hg: ["ปรอท", [404.7, 435.8, 546.1, 577.0, 579.1]] };
    var p = { el: "H", mode: "e" }, hidden = null;
    var s = sim(cv, function () {
      var c = fit(cv, 0.75), g = c.g, W = c.w, H = c.h, x;
      function X(nm) { return 8 + (nm - 380) / 370 * (W - 16); }
      function strip(y, mode, lines, label) {
        g.fillStyle = "#111827"; g.fillRect(8, y, W - 16, H * 0.2);
        if (mode !== "e") for (x = 380; x < 750; x += 2) { g.fillStyle = wl(x); g.fillRect(X(x), y, X(x + 2) - X(x) + 1, H * 0.2); }
        (lines || []).forEach(function (l) { g.fillStyle = mode === "e" ? wl(l) : "#000"; g.fillRect(X(l) - 1.5, y, 3, H * 0.2); });
        text(g, label, 8, y - 5, INK, "left", BOLD);
      }
      var el = hidden || p.el;
      strip(22, "c", null, "สเปกตรัมต่อเนื่อง");
      strip(22 + H * 0.32, p.mode, EL[el][1], (p.mode === "e" ? "เปล่งออก: " : "ดูดกลืน: ") + (hidden ? "ธาตุปริศนา" : EL[el][0]));
      strip(22 + H * 0.64, "e", EL[p.el][1], "เทียบกับ: " + EL[p.el][0] + " (เปล่งออก)");
      [400, 500, 600, 700].forEach(function (v) { text(g, v + " nm", X(v), H - 2, MUTED, "center"); });
      setRead("gsN", null, EL[el][1].length + " เส้น"); setRead("gsL", null, EL[el][1].join(", ") + (el === "Na" ? " (สองเส้นชิดกันมากจนเห็นเป็นเส้นเดียว)" : "")); setRead("gsQ", null, !hidden ? "—" : hidden === p.el ? "ตรงกัน!" : "ยังไม่ตรง");
    });
    seg("gsEl", function (v) { p.el = v; s.draw(0); }); seg("gsMode", function (v) { p.mode = v; s.draw(0); });
    button("gsRand", function () { var k = Object.keys(EL).filter(function (e) { return e !== p.el; }); hidden = k[Math.floor(Math.random() * k.length)]; s.draw(0); });
    button("gsShow", function () { hidden = null; s.draw(0); });
    hook($("gsEl"), "_rs", function () { hidden = null; s.draw(0); });
  })();

  // 8) energy quanta
  (function () {
    var cv = $("qnStage"); if (!cv) return;
    var p = { f: 4, n: 3 };
    var s = sim(cv, function () {
      var c = fit(cv, 0.95), g = c.g, W = c.w, H = c.h, x0 = 30, y1 = H - 40, step = h * p.f * 1e14, top = h * 10e14 * 8.8, i;
      function Y(E) { return y1 - E / top * (H - 44); }
      line(g, x0, 8, x0, y1, INK, 1.5); line(g, x0, y1, W - 8, y1, INK, 1.5);
      var cw = (W - x0 - 20) / 2;
      for (i = 0; i <= 8; i++) { line(g, x0 + 6, Y(i * step), x0 + cw, Y(i * step), i === p.n ? RED : BLUE, i === p.n ? 4 : 2); if (i === p.n || i === 0) text(g, "n=" + i, x0 + cw + 2, Y(i * step) + 4, i === p.n ? RED : INK); }
      var gr = g.createLinearGradient(0, y1, 0, Y(8 * step)); gr.addColorStop(0, "#FEF3C7"); gr.addColorStop(1, "#FDBA74"); g.fillStyle = gr; g.fillRect(x0 + cw + 44, Y(8 * step), Math.max(10, cw - 40), y1 - Y(8 * step));
      text(g, "แบบพลังค์: เป็นขั้น", x0 + 6, H - 8, INK); text(g, "แบบฉบับ: ค่าใดก็ได้", W - 6, H - 8, INK, "right"); text(g, "พลังงาน", 2, 12, INK);
      setRead("qnE", null, num(step) + " J"); setRead("qnV", null, num(step / qe) + " eV"); setRead("qnT", null, num(p.n * step) + " J");
    });
    slider("qnF", function (v) { p.f = v; s.draw(0); }); slider("qnN", function (v) { p.n = v; s.draw(0); });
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
