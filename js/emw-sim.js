/* Chapter 18 sims: an antenna, sp spectrum, po polaroid, md AM/FM, dg analog/digital, gp GPS, ct X-ray/CT, cl cells. */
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

  // 1) antenna and travelling E, B
  (function () {
    var cv = $("anStage"); if (!cv) return;
    var p = { f: 1, a: 1, play: true }, ph = 0;
    var s = sim(cv, function () {
      var c = fit(cv, 0.72), g = c.g, W = c.w, H = c.h, y = H * 0.5, x0 = 56, lam = 130 / p.f, A = H * 0.27 * p.a, x;
      var src = Math.sin(ph);
      g.fillStyle = "#F59E0B"; g.fillRect(24, y - 78, 12, 62); g.fillRect(24, y + 16, 12, 62); dot(g, 30, y, 13, RED); text(g, "~", 30, y + 6, "#fff", "center", BOLD);
      text(g, src >= 0 ? "−" : "+", 30, y - 86, INK, "center", BOLD); text(g, src >= 0 ? "+" : "−", 30, y + 96, INK, "center", BOLD);
      line(g, x0, y, W - 6, y, MUTED, 1.5);
      function v(px) { return Math.sin(ph - (px - x0) / lam * TAU); }
      for (x = x0; x < W - 8; x += 13) { var k = v(x); arrow(g, x, y, x, y - A * k, "#2563EB", 2); arrow(g, x, y, x - A * k * 0.45, y + A * k * 0.45, "#c0336f", 2); }
      curve(g, x0, Math.floor(W - 8), function (px) { return y - A * v(px); }, "#2563EB", 2);
      arrow(g, W - 80, 20, W - 10, 20, GREEN, 4); text(g, "c", W - 90, 25, GREEN, "right", BOLD);
      text(g, "E (ตั้ง)", x0, 18, "#2563EB", "left", BOLD); text(g, "B (เฉียง = ตั้งฉากกับจอ)", x0, H - 8, "#c0336f", "left", BOLD);
      setRead("anL", null, num(1 / p.f) + " เท่า"); setRead("anE", null, num(v(x0 + 90), 2)); setRead("anB", null, num(v(x0 + 90), 2));
    });
    s.anim = true; s.step = function (dt) { if (p.play) ph += dt * 2.2 * p.f; };
    slider("anF", function (v) { p.f = v; s.draw(0); }); slider("anA", function (v) { p.a = v; s.draw(0); });
    check("anPlay", function (v) { p.play = v; s.draw(0); });
  })();

  // 2) spectrum
  (function () {
    var cv = $("spStage"); if (!cv) return;
    var B = [[4, 9, "คลื่นวิทยุ", "#86EFAC", "กระจายเสียง ส่งข่าวสาร"], [9, 11, "ไมโครเวฟ", "#FDE047", "เตาไมโครเวฟ ดาวเทียม เรดาร์"], [11, 14.63, "อินฟราเรด", "#FB923C", "รีโมต กล้องความร้อน เส้นใยนำแสง"], [14.63, 14.88, "แสง", "#FFFFFF", "การมองเห็น เลเซอร์"], [14.88, 17, "อัลตราไวโอเลต", "#C4B5FD", "ฆ่าเชื้อ ตรวจเอกสาร สร้างวิตามินดี"], [17, 21, "รังสีเอกซ์", "#86C5A4", "ถ่ายภาพร่างกาย ตรวจกระเป๋า"], [21, 23, "รังสีแกมมา", "#F9A8D4", "ทำลายเซลล์มะเร็ง ถนอมอาหาร"]];
    var p = { e: 8, n: 1 };
    function band(e) { for (var i = 0; i < B.length; i++) if (e < B[i][1]) return B[i]; return B[B.length - 1]; }
    function len(m) { var u = [[1e3, "km"], [1, "m"], [1e-2, "cm"], [1e-3, "mm"], [1e-6, "μm"], [1e-9, "nm"], [1e-12, "pm"]]; for (var i = 0; i < u.length; i++) if (m >= u[i][0]) return num(m / u[i][0]) + " " + u[i][1]; return num(m) + " m"; }
    var s = sim(cv, function () {
      var c = fit(cv, 0.8), g = c.g, W = c.w, H = c.h, bh = (H - 8) / 7, b = band(p.e), light = b[2] === "แสง";
      B.slice().reverse().forEach(function (o, i) { var y = 4 + i * bh; g.fillStyle = o[3]; g.fillRect(70, y, W - 76, bh - 2); if (o === b) { g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(71, y + 1, W - 78, bh - 4); } text(g, o[2], 78, y + bh / 2 + 4, INK, "left", o === b ? BOLD : FONT);
        if (o[2] === "แสง") { ["#EF4444", "#F97316", "#EAB308", "#22C55E", "#3B82F6", "#8B5CF6"].forEach(function (col, k) { g.fillStyle = col; g.fillRect(W - 88 + k * 13, y + 5, 13, bh - 12); }); } });
      var i = B.indexOf(b), fr = (p.e - b[0]) / (b[1] - b[0]), yy = 4 + (6 - i) * bh + (1 - Math.min(1, Math.max(0, fr))) * (bh - 2);
      arrow(g, 30, yy, 68, yy, RED, 4);
      text(g, "f สูง ↑", 2, 16, MUTED); text(g, "f ต่ำ ↓", 2, H - 6, MUTED);
      var f = Math.pow(10, p.e), v = 3e8 / (light ? p.n : 1);
      setRead("spF", null, num(f) + " Hz"); setRead("spL", null, len(v / f)); setRead("spV", null, num(v) + " m/s");
      var over = p.e >= 17 && p.e <= 18 ? " · ช่วงนี้ซ้อนกันระหว่างอัลตราไวโอเลตกับรังสีเอกซ์" : "";
      $("spNote").textContent = b[2] + " · ใช้: " + b[4] + over + (p.n !== 1 && !light ? " · ตัวเลือกน้ำ/แก้วใช้ได้กับช่วงแสงเท่านั้น จึงแสดงค่าในสุญญากาศ" : "") + " (ขอบเขตเป็นค่าประมาณ)";
    });
    var se = slider("spE", function (v) { p.e = v; s.draw(0); }); seg("spN", function (v) { p.n = parseFloat(v); s.draw(0); });
    [["spAM", 6], ["spFM", 8], ["spMW", 9.39], ["spLT", 14.74], ["spXR", 19]].forEach(function (o) { button(o[0], function () { se.set(o[1]); }); });
  })();

  // 3) polaroids
  (function () {
    var cv = $("poStage"); if (!cv) return;
    var p = { a: 0, b: 0, one: true, two: true };
    function dbl(g, x, y, ang, r, col) { var dx = Math.sin(ang) * r, dy = -Math.cos(ang) * r; arrow(g, x, y, x + dx, y + dy, col, 2.5); arrow(g, x, y, x - dx, y - dy, col, 2.5); }
    var s = sim(cv, function () {
      var c = fit(cv, 0.8), g = c.g, W = c.w, H = c.h, y = H * 0.33, a = p.a * Math.PI / 180, b = p.b * Math.PI / 180;
      var I1 = p.one ? 0.5 : 1, I2 = p.two ? (p.one ? I1 * Math.pow(Math.cos(a - b), 2) : 0.5) : I1;
      var xs = [W * 0.1, W * 0.31, W * 0.5, W * 0.69, W * 0.89];
      line(g, xs[0], y, xs[4], y, "#FDE68A", 5);
      var k; for (k = 0; k < 4; k++) dbl(g, xs[0], y, k * Math.PI / 4, 24, "#2563EB");
      function sheet(x, ang, on, name) { g.globalAlpha = on ? 1 : 0.2; dot(g, x, y, 32, "#D1D5DB"); ring(g, x, y, 32, INK, 2); dbl(g, x, y, ang, 30, INK); text(g, name, x, y + 52, INK, "center", BOLD); g.globalAlpha = 1; }
      sheet(xs[1], a, p.one, "แผ่น 1"); sheet(xs[3], b, p.two, "แผ่น 2");
      if (p.one) dbl(g, xs[2], y, a, 22, "#2563EB"); else for (k = 0; k < 4; k++) dbl(g, xs[2], y, k * Math.PI / 4, 18, "#2563EB");
      var amp = Math.sqrt(I2) * 24;
      if (I2 > 0.001) { if (p.two) dbl(g, xs[4], y, b, amp, "#2563EB"); else if (p.one) dbl(g, xs[4], y, a, amp, "#2563EB"); else for (k = 0; k < 4; k++) dbl(g, xs[4], y, k * Math.PI / 4, 22, "#2563EB"); } else text(g, "ไม่มีแสง", xs[4], y + 4, MUTED, "center");
      var cy = H * 0.78; dot(g, W / 2, cy, H * 0.16, "#111827"); g.globalAlpha = I2; dot(g, W / 2, cy, H * 0.16, "#FDE047"); g.globalAlpha = 1; ring(g, W / 2, cy, H * 0.16, INK, 2);
      text(g, "ความสว่างที่ตาเห็น", W / 2, H - 3, INK, "center");
      setRead("poI", null, num(I2 * 100, 3) + "%"); var dd = Math.abs(p.a - p.b) % 180; setRead("poD", null, num(Math.min(dd, 180 - dd)) + "°"); setRead("poT", null, !p.one && !p.two ? "ไม่โพลาไรส์" : I2 < 0.001 ? "มืด" : "โพลาไรส์เชิงเส้น");
    });
    slider("poA", function (v) { p.a = v; s.draw(0); }); slider("poB", function (v) { p.b = v; s.draw(0); });
    check("po1", function (v) { p.one = v; s.draw(0); }); check("po2", function (v) { p.two = v; s.draw(0); });
  })();

  // 4) AM / FM
  (function () {
    var cv = $("mdStage"); if (!cv) return;
    var p = { mode: "am", fs: 1.5, as: 0.7, fc: 14, noise: 0, lim: false };
    function hum(u) { return Math.sin(u * 311.7) * 0.6 + Math.sin(u * 97.3) * 0.4; }
    var s = sim(cv, function () {
      var c = fit(cv, 1.05), g = c.g, W = c.w, H = c.h, rh = H / 4, n = Math.floor(W - 12);
      function sg(u) { return p.as * Math.sin(TAU * p.fs * u); }
      function md(u) { return p.mode === "am" ? (0.55 + 0.45 * sg(u)) * Math.sin(TAU * p.fc * u) : 0.75 * Math.sin(TAU * p.fc * u - p.as * p.fc * 0.45 / p.fs * Math.cos(TAU * p.fs * u)); }
      function rx(u) { return sg(u) + (p.mode === "am" ? 1 : p.lim ? 0.12 : 0.6) * p.noise * hum(u); }
      function mix(u) { var v = md(u) + (p.mode === "am" ? 0.5 : 0.35) * p.noise * hum(u); return p.mode === "fm" && p.lim ? Math.max(-0.5, Math.min(0.5, v)) : v; }
      $("mdLim").parentNode.hidden = p.mode !== "fm";
      [["1 สัญญาณเสียง", sg, "#2563EB"], ["2 คลื่นพาหะ", function (u) { return 0.75 * Math.sin(TAU * p.fc * u); }, MUTED], ["3 ผสมแล้ว (" + p.mode.toUpperCase() + ")" + (p.mode === "fm" && p.lim ? " ตัดยอดแล้ว" : ""), mix, "#7C3AED"], ["4 เสียงที่เครื่องรับได้", rx, GREEN]].forEach(function (o, i) {
        var mid = rh * i + rh * 0.6; line(g, 6, mid, W - 6, mid, GRID, 1); curve(g, 6, n, function (x) { return mid - o[1]((x - 6) / n) * rh * 0.34; }, o[2], 1.8); tag(g, o[0], 8, rh * i + 14, INK, "left", BOLD);
      });
      setRead("mdK", null, p.mode === "am" ? "แอมพลิจูด" : "ความถี่"); setRead("mdC", null, p.mode === "am" ? "ความถี่" : "แอมพลิจูด"); setRead("mdN", null, p.noise === 0 ? "ไม่มี" : p.mode === "am" ? "รบกวนมาก" : p.lim ? "รบกวนน้อย" : "รบกวนปานกลาง");
    });
    check("mdLim", function (v) { p.lim = v; s.draw(0); });
    seg("mdMode", function (v) { p.mode = v; s.draw(0); });
    slider("mdFs", function (v) { p.fs = v; s.draw(0); }); slider("mdAs", function (v) { p.as = v; s.draw(0); }); slider("mdFc", function (v) { p.fc = v; s.draw(0); }); slider("mdNo", function (v) { p.noise = v; s.draw(0); });
  })();

  // 5) analog vs digital with noise
  (function () {
    var cv = $("dgStage"); if (!cv) return;
    var p = { mode: "d", noise: 0.25, byte: 178, seed: 1 };
    function rnd(i) { var x = Math.sin(i * 12.9898 + p.seed * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }
    var s = sim(cv, function () {
      var c = fit(cv, 0.9), g = c.g, W = c.w, H = c.h, rh = H / 3, n = Math.floor(W - 12), bits = [], i, bad = 0;
      for (i = 7; i >= 0; i--) bits.push((p.byte >> i) & 1);
      var sc = rh * 0.28 / Math.max(1, (0.8 + p.noise * 1.2) / 1.35);
      function src(x) { var u = (x - 6) / n; return p.mode === "d" ? (bits[Math.min(7, Math.floor(u * 8))] ? 0.8 : -0.8) : 0.8 * Math.sin(u * TAU * 2.5); }
      function got(x) { return src(x) + p.noise * 1.2 * (rnd(Math.floor(x / 2)) * 0.8 + 0.2 * Math.sin(x * 0.7)); }
      var out = bits.map(function (b, k) { var r = got(Math.round(6 + (k + 0.5) * n / 8)) > 0 ? 1 : 0; if (r !== b) bad++; return r; });
      $("dgB").closest(".ctrl").hidden = p.mode !== "d";
      function rec(x) { return p.mode === "d" ? (out[Math.min(7, Math.floor((x - 6) / n * 8))] ? 0.8 : -0.8) : got(x); }
      [["ส่งออกจากต้นทาง", src, "#2563EB"], ["ถึงปลายทาง (มีสัญญาณรบกวน)", got, "#7C3AED"], [p.mode === "d" ? "กู้คืนแล้ว" : "นำไปใช้ได้เท่าที่รับมา", rec, GREEN]].forEach(function (o, k) {
        var mid = rh * k + rh * 0.58; line(g, 6, mid, W - 6, mid, GRID, 1); curve(g, 6, n, function (x) { return mid - o[1](x) * sc; }, o[2], 1.8); tag(g, o[0], 8, rh * k + 14, INK, "left", BOLD);
      });
      if (p.mode === "d") { var my = rh * 1 + rh * 0.58; line(g, 6, my, W - 6, my, RED, 1, [5, 4]); text(g, "เส้นตัดสิน 1/0", W - 6, rh + 14, RED, "right");
        for (i = 0; i < 8; i++) { var sx = Math.round(6 + (i + 0.5) * n / 8); dot(g, sx, my - got(sx) * sc, 4, out[i] === bits[i] ? INK : RED); } }
      if (p.mode === "d") for (i = 0; i < 8; i++) text(g, String(out[i]), 6 + (i + 0.5) * n / 8, H - 3, out[i] === bits[i] ? INK : RED, "center", BOLD);
      var errA = p.noise * 60;
      setRead("dgS", null, p.mode === "d" ? bits.join("") : "คลื่นต่อเนื่อง"); setRead("dgR", null, p.mode === "d" ? out.join("") : "เพี้ยนตามสัญญาณรบกวน"); setRead("dgE", null, p.mode === "d" ? bad + " บิตผิด" : p.noise === 0 ? "ตรงต้นฉบับ" : errA > 20 ? "เพี้ยนมาก" : "เพี้ยนเล็กน้อย");
    });
    seg("dgMode", function (v) { p.mode = v; s.draw(0); });
    slider("dgNo", function (v) { p.noise = v; s.draw(0); }); slider("dgB", function (v) { p.byte = v; s.draw(0); });
    button("dgNew", function () { p.seed++; s.draw(0); });
  })();

  // 6) GPS (2D)
  (function () {
    var cv = $("gpStage"); if (!cv) return;
    var SAT = [[0.14, 0.14], [0.86, 0.2], [0.5, 0.9]], COL = ["#2563EB", "#c0336f", "#0F9D6A"], p = { n: 3, x: 0.45, y: 0.48, err: 0, fix: false };
    function cl(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
    var s = sim(cv, function () {
      var c = fit(cv, 1), g = c.g, W = c.w, H = c.h, X = p.x * W, Y = p.y * H, fixed = p.fix && p.n === 3, e = fixed ? 0 : p.err;
      g.fillStyle = "#F0FDF4"; g.fillRect(0, 0, W, H);
      text(g, "มุมมองจากด้านบน", W - 6, H - 8, MUTED, "right");
      SAT.slice(0, p.n).forEach(function (o, i) { var sx = o[0] * W, sy = o[1] * H, d = Math.hypot(X - sx, Y - sy); ring(g, sx, sy, Math.max(1, d + e / 100 * W), COL[i], 2.5); line(g, sx, sy, X, Y, COL[i], 1, [4, 4]); g.fillStyle = COL[i]; g.fillRect(sx - 9, sy - 9, 18, 18); text(g, String(i + 1), sx, sy + 5, "#fff", "center", BOLD); });
      dot(g, X, Y, 9, RED); ring(g, X, Y, 15, RED, 2); tag(g, "เครื่องรับ (ลากได้)", X, Y - 20, INK, "center", BOLD);
      setRead("gpN", null, p.n + " ดวง");
      setRead("gpP", null, p.n === 1 ? "ที่ใดก็ได้บนวงกลม" : p.err && !fixed ? (p.fix ? "ดาวเทียมไม่พอแก้นาฬิกา" : p.n === 2 ? "2 จุดที่ผิดตำแหน่ง" : "วงไม่ตัดกันที่จุดเดียว") : p.n === 2 ? "เหลือ 2 จุด" : "เหลือจุดเดียว");
      setRead("gpD", null, SAT.slice(0, p.n).map(function (o) { return num(Math.hypot(p.x - o[0], p.y - o[1]) * 100 + e, 2); }).join(" / "));
    });
    slider("gpK", function (v) { p.n = v; s.draw(0); }); slider("gpE", function (v) { p.err = v; s.draw(0); }); check("gpFix", function (v) { p.fix = v; s.draw(0); });
    hook($("gpK"), "_rs", function () { p.x = 0.45; p.y = 0.48; s.draw(0); });
    draggable(cv, { hit: function (x, y) { return Math.hypot(x - p.x * cv.clientWidth, y - p.y * cv.clientHeight) < 30 ? "r" : null; },
      move: function (h, x, y) { p.x = cl(x / cv.clientWidth, 0.03, 0.97); p.y = cl(y / cv.clientHeight, 0.06, 0.97); s.draw(0); },
      key: function (dx, dy) { p.x = cl(p.x + dx * 0.02, 0.03, 0.97); p.y = cl(p.y - dy * 0.02, 0.06, 0.97); s.draw(0); } });
  })();

  // 7) X-ray and CT
  (function () {
    var cv = $("ctStage"); if (!cv) return;
    var p = { mode: "x", ang: 0, n: 36 };
    var OBJ = [[0, 0, 0.9, 0.5], [-0.35, -0.1, 0.22, 1], [0.35, 0.25, 0.2, 0.25], [0.25, -0.4, 0.16, 0]];
    function mu(x, y) { var v = 0; OBJ.forEach(function (o) { if (Math.hypot(x - o[0], y - o[1]) <= o[2]) v = o[3]; }); return v; }
    function proj(th, t) { var s = 0, u; for (u = -1; u <= 1; u += 0.05) s += mu(t * Math.cos(th) - u * Math.sin(th), t * Math.sin(th) + u * Math.cos(th)) * 0.05; return s; }
    function grey(v) { var k = Math.round(Math.max(0, Math.min(1, v)) * 255); return "rgb(" + k + "," + k + "," + k + ")"; }
    var memo = {};
    function recon(n) {
      if (memo[n]) return memo[n]; var N = 44, M = 61, img = [], i, j, a, k;
      var P = []; for (a = 0; a < n; a++) { var th = Math.PI * a / n, row = []; for (k = 0; k < M; k++) row.push(proj(th, -1 + 2 * k / (M - 1))); var f = row.map(function (v, k) { var s = v / 4, m; for (m = 1; m < M; m += 2) { var c = 1 / (Math.PI * Math.PI * m * m); s -= c * ((row[k - m] || 0) + (row[k + m] || 0)); } return s; }); P.push([th, f]); }
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var x = -1 + 2 * (i + 0.5) / N, y = -1 + 2 * (j + 0.5) / N, sum = 0; P.forEach(function (q) { var t = x * Math.cos(q[0]) + y * Math.sin(q[0]), k = Math.round((t + 1) / 2 * (M - 1)); sum += q[1][k] || 0; }); img.push(sum * Math.PI / n / (2 / (M - 1))); }
      return (memo[n] = img);
    }
    var s = sim(cv, function () {
      var c = fit(cv, 1), g = c.g, W = c.w, H = c.h, cx = W / 2, cy = H * 0.37, R = H * 0.29, th = p.ang * Math.PI / 180;
      g.fillStyle = "#111827"; g.fillRect(0, 0, W, H);
      if (p.mode === "x") {
        OBJ.forEach(function (o) { dot(g, cx + o[0] * R, cy + o[1] * R, o[2] * R, grey(0.1 + o[3] * 0.85)); });
        var k; for (k = -3; k <= 3; k++) { var t = k / 3.5, ox = t * Math.cos(th), oy = t * Math.sin(th); arrow(g, cx + (ox + 1.2 * Math.sin(th)) * R, cy + (oy - 1.2 * Math.cos(th)) * R, cx + (ox - 1.15 * Math.sin(th)) * R, cy + (oy + 1.15 * Math.cos(th)) * R, "#FDE047", 1.5); }
        g.save(); g.translate(cx, cy); g.rotate(th); for (k = 0; k < 80; k++) { var tt = -1 + 2 * (k + 0.5) / 80; g.fillStyle = grey(proj(th, tt) / 1.4); g.fillRect(-R + k * R / 40, 1.12 * R, R / 40 + 1, 0.18 * R); } g.strokeStyle = "#93C5FD"; g.lineWidth = 1; g.strokeRect(-R, 1.12 * R, 2 * R, 0.18 * R); g.restore();
        text(g, "เงาบนฉากรับ: ทุกส่วนตามแนวรังสี", cx, H - 24, "#fff", "center"); text(g, "รวมกันเป็นค่าเดียว", cx, H - 7, "#fff", "center");
      } else {
        var img = recon(p.n), N = 44, S = Math.min(W - 24, H - 46), px = S / N, i, j;
        for (j = 0; j < N; j++) for (i = 0; i < N; i++) { g.fillStyle = grey(0.1 + img[j * N + i] * 0.85); g.fillRect(cx - S / 2 + i * px, 10 + j * px, px + 1, px + 1); }
        var a; for (a = 0; a < p.n; a++) { var q = Math.PI * a / p.n - Math.PI / 2; dot(g, cx + Math.cos(q) * (S / 2 + 6), 10 + S / 2 + Math.sin(q) * (S / 2 + 6), 2, "#FDE047"); }
        text(g, "ภาพตัดขวางที่คอมพิวเตอร์สร้าง", cx, H - 8, "#fff", "center");
      }
      setRead("ctA", null, p.mode === "x" ? num(p.ang) + "°" : p.n + " ทิศ"); setRead("ctM", null, p.mode === "x" ? "ฉายทิศเดียว" : "ฉายกวาดรอบตัว"); setRead("ctO", null, p.mode === "x" ? "เงารวมทั้งแนว" : "เห็นตำแหน่งแต่ละส่วน");
      $("ctAng").closest(".ctrl").hidden = p.mode !== "x"; $("ctN").closest(".ctrl").hidden = p.mode !== "c"; $("ctRun").parentNode.hidden = p.mode !== "c";
    });
    seg("ctMode", function (v) { p.mode = v; s.draw(0); });
    slider("ctAng", function (v) { p.ang = v; s.draw(0); }); var sn = slider("ctN", function (v) { p.n = v; s.draw(0); }), timer = null;
    function stop() { clearInterval(timer); timer = null; }
    button("ctRun", function () { stop(); var L = [2, 4, 6, 9, 12, 18, 24, 36, 60, 90], k = 0; sn.set(L[0]); timer = setInterval(function () { k++; if (k >= L.length || p.mode !== "c") { stop(); return; } sn.set(L[k]); }, 600); });
    hook($("ctN"), "_rs", stop);
  })();

  // 8) cells and obstacles
  (function () {
    var cv = $("clStage"); if (!cv) return;
    var BS = [[0.18, 0.28], [0.52, 0.68], [0.84, 0.3]], M = [0.33, 0.74, 0.09], p = { w: "r", x: 0.15, y: 0.8, m: true };
    function cl(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
    var TINT = ["#DBEAFE", "#DCFCE7", "#FEF3C7"];
    var s = sim(cv, function () {
      var c = fit(cv, 0.8), g = c.g, W = c.w, H = c.h, X = p.x * W, Y = p.y * H, mx = M[0] * W, my = M[1] * H, mr = M[2] * W, ix, iy;
      function near(x, y) { var best = 0, bd = 1e9; BS.forEach(function (b, i) { var d = Math.hypot(x - b[0] * W, y - b[1] * H); if (d < bd) { bd = d; best = i; } }); return best; }
      function hidden(i) { if (!p.m) return false; var bx = BS[i][0] * W, by = BS[i][1] * H, dx = X - bx, dy = Y - by, t = cl(((mx - bx) * dx + (my - by) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(bx + t * dx - mx, by + t * dy - my) < mr; }
      for (ix = 0; ix < W; ix += 6) for (iy = 0; iy < H; iy += 6) { g.fillStyle = TINT[near(ix + 3, iy + 3)]; g.fillRect(ix, iy, 7, 7); }
      var first = near(X, Y), use = first;
      if (p.w === "m" && hidden(first)) { var bd = 1e9; BS.forEach(function (b, i) { var d = Math.hypot(X - b[0] * W, Y - b[1] * H); if (!hidden(i) && d < bd) { bd = d; use = i; } }); }
      var blocked = hidden(use), ok = !blocked || p.w === "r", moved = use !== first;
      BS.forEach(function (b, i) { var bx = b[0] * W, by = b[1] * H; arrow(g, bx, by + 12, bx, by - 14, INK, 3); text(g, "สถานี " + (i + 1), bx, by + 28, INK, "center", i === use ? BOLD : FONT); });
      var ux = BS[use][0] * W, uy = BS[use][1] * H;
      if (p.m) { dot(g, mx, my, mr, "#A8A29E"); text(g, "ภูเขา/ตึก", mx, my + mr + 15, INK, "center"); }
      line(g, ux, uy, X, Y, !ok ? RED : blocked ? "#D97706" : GREEN, 3, blocked ? [6, 5] : null);
      g.fillStyle = INK; g.fillRect(X - 9, Y - 15, 18, 30); g.fillStyle = "#93C5FD"; g.fillRect(X - 6, Y - 11, 12, 20); tag(g, "ลากโทรศัพท์", cl(X, 42, W - 42), Y - 20, INK, "center");
      setRead("clS", null, "สถานี " + (use + 1) + (moved ? " (ย้ายมา)" : "")); setRead("clB", null, blocked ? "มีสิ่งกีดขวาง" : "โล่ง"); setRead("clQ", null, !ok ? "สัญญาณขาด" : blocked ? "อ่อนลง" : "ดี");
    });
    seg("clW", function (v) { p.w = v; s.draw(0); }); check("clM", function (v) { p.m = v; s.draw(0); });
    hook($("clM"), "_rs", function () { p.x = 0.15; p.y = 0.8; s.draw(0); });
    draggable(cv, { hit: function (x, y) { return Math.hypot(x - p.x * cv.clientWidth, y - p.y * cv.clientHeight) < 32 ? "p" : null; },
      move: function (h, x, y) { p.x = cl(x / cv.clientWidth, 0.04, 0.96); p.y = cl(y / cv.clientHeight, 0.08, 0.94); s.draw(0); },
      key: function (dx, dy) { p.x = cl(p.x + dx * 0.03, 0.04, 0.96); p.y = cl(p.y - dy * 0.03, 0.08, 0.94); s.draw(0); } });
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
