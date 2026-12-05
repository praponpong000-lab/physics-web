/* Chapter 14 simulations: dv drift, cc colour code, wr wire resistance, oh Ohm, sp series/parallel, em internal resistance, bt batteries, pw power bill. */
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

  // ---------- shared circuit drawing ----------
  function wire(g, pts) { g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); }
  function res(g, x, y, label, under, w) { w = w || 46; g.fillStyle = "#FEF3C7"; g.fillRect(x - w / 2, y - 11, w, 22); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x - w / 2, y - 11, w, 22); text(g, label, x, y + 5, INK, "center"); if (under) text(g, under, x, y + 28, BLUE, "center"); }
  function cell(g, x, y, flip) { g.fillStyle = "#fff"; g.fillRect(x - 7, y - 3, 14, 6); var a = flip ? 7 : -7; line(g, x + a, y - 15, x + a, y + 15, RED, 2.5); line(g, x - a, y - 8, x - a, y + 8, INK, 6); }
  function flow(g, pts, t, I, col) {
    var seg = [], L = 0, i; for (i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    if (!I || !L) return; var u = ((t * Math.sign(I) * Math.min(90, 14 + Math.abs(I) * 22)) % 28 + 28) % 28;
    for (; u < L; u += 28) { var r = u; for (i = 0; i < seg.length; i++) { if (r <= seg[i]) { var k = r / seg[i]; dot(g, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, 3, col || GOLD); break; } r -= seg[i]; } }
  }
  function table(id, head, rows) { var el = $(id); if (!el) return; el.innerHTML = "<thead><tr>" + head.map(function (h) { return '<th scope="col">' + h + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody>"; }

  // 1) drift velocity
  (function () {
    var cv = $("dvStage"); if (!cv) return;
    var p = { I: 2, A: 1, n: 8.5, t: 10 }, off = 0;
    function v() { return p.I / (p.n * 1e28 * E0 * p.A * 1e-6); }
    var s = sim(cv, function () {
      var c = fit(cv, 0.62), g = c.g, W = c.w, H = c.h, th = 34 + Math.sqrt(p.A) * 28, y = H * 0.46 - th / 2, i;
      g.fillStyle = "#FDE7D3"; g.fillRect(10, y, W - 20, th); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(10, y, W - 20, th);
      var N = Math.round(8 + p.n * 3), sp = W - 40;
      for (i = 0; i < N; i++) { var x = 20 + (((i + 0.5) * sp / N - off) % sp + sp) % sp, yy = y + 9 + ((i * 0.618) % 1) * (th - 18); charge(g, x, yy, -1, 6); }
      line(g, W / 2, y - 8, W / 2, y + th + 8, GREEN, 2, [5, 4]); text(g, "พื้นที่หน้าตัด A", W / 2, y - 14, GREEN, "center");
      arrow(g, W * 0.62, 18, W * 0.9, 18, RED, 4); text(g, "กระแส I", W * 0.6, 23, RED, "right", BOLD);
      arrow(g, W * 0.4, H - 16, W * 0.12, H - 16, BLUE, 4); text(g, "อิเล็กตรอนลอยเลื่อน", W * 0.42, H - 11, BLUE, "left", BOLD);
      setRead("dvV", null, num(v() * 1000) + " mm/s"); setRead("dvQ", null, num(p.I * p.t) + " C"); setRead("dvN", null, num(p.I * p.t / E0) + " ตัว");
      $("dvNote").textContent = "ที่ความเร็วนี้ อิเล็กตรอนใช้เวลาประมาณ " + num(1 / v() / 60) + " นาที จึงเลื่อนไปได้ 1 เมตร (ภาพเร่งความเร็วให้มองเห็น)";
    });
    s.anim = true; s.step = function (dt) { off += dt * Math.min(140, v() * 1000 * 220); };
    slider("dvI", function (x) { p.I = x; s.draw(0); }); slider("dvA", function (x) { p.A = x; s.draw(0); });
    slider("dvn", function (x) { p.n = x; s.draw(0); }); slider("dvt", function (x) { p.t = x; s.draw(0); });
  })();

  // 2) colour code
  (function () {
    var cv = $("ccStage"); if (!cv) return;
    var N = ["ดำ", "น้ำตาล", "แดง", "ส้ม", "เหลือง", "เขียว", "น้ำเงิน", "ม่วง", "เทา", "ขาว", "ทอง", "เงิน"];
    var C = ["#111111", "#7C4A1E", "#DC2626", "#F97316", "#FACC15", "#16A34A", "#2563EB", "#7C3AED", "#6B7280", "#FFFFFF", "#C9A227", "#BFC3C8"];
    var TOL = { "1": 1, "2": 2, "3": 3, "4": 4, "10": 5, "11": 10, "-1": 20 };
    var p = { a: 1, b: 0, c: 2, d: 10 };
    function ohm(x) { return x >= 1e9 ? num(x / 1e9) + " GΩ" : x >= 1e6 ? num(x / 1e6) + " MΩ" : x >= 1e3 ? num(x / 1e3) + " kΩ" : num(x) + " Ω"; }
    var s = sim(cv, function () {
      var c = fit(cv, 0.55), g = c.g, W = c.w, H = c.h, y = H * 0.4;
      line(g, 6, y, W - 6, y, "#94A3B8", 5); g.fillStyle = "#E8CFA6"; g.fillRect(W * 0.14, y - 34, W * 0.72, 68); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(W * 0.14, y - 34, W * 0.72, 68);
      [[p.a, 0.22], [p.b, 0.35], [p.c, 0.48], [p.d, 0.72]].forEach(function (o, i) {
        var x = W * o[1]; if (o[0] >= 0) { g.fillStyle = C[o[0]]; g.fillRect(x, y - 33, W * 0.07, 66); g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(x, y - 33, W * 0.07, 66); }
        text(g, "แถบ " + (i + 1), x + W * 0.035, y + 52, MUTED, "center"); text(g, o[0] >= 0 ? N[o[0]] : "ไม่มี", x + W * 0.035, y + 70, INK, "center", BOLD);
      });
      var e = p.c === 10 ? -1 : p.c === 11 ? -2 : p.c, R = (10 * p.a + p.b) * Math.pow(10, e), tol = TOL[String(p.d)];
      setRead("ccR", null, ohm(R)); setRead("ccT", null, "± " + tol + "%"); setRead("ccG", null, ohm(R * (1 - tol / 100)) + " – " + ohm(R * (1 + tol / 100)));
    });
    var quiz = null, box = $("ccPick"), msg = $("ccMsg");
    function val() { var e = p.c === 10 ? -1 : p.c === 11 ? -2 : p.c; return (10 * p.a + p.b) * Math.pow(10, e); }
    function endQuiz() { quiz = null; if (box) { box.hidden = true; box.innerHTML = ""; } }
    var draw0 = s.draw;
    s.draw = function (t) { draw0(t); if (quiz) { setRead("ccR", null, "?"); setRead("ccT", null, "?"); setRead("ccG", null, "?"); } };
    var sels = ["cc1", "cc2", "cc3", "cc4"].map(function (id, k) {
      return pick(id, function (v) { p["abcd"[k]] = +v; if (quiz) { endQuiz(); if (msg) msg.textContent = ""; } s.draw(0); });
    });
    hook(sels[0], "_post", function () { endQuiz(); if (msg) msg.textContent = ""; s.draw(0); });
    button("ccQuiz", function () {
      var pk = function (n) { return Math.floor(Math.random() * n); };
      p.a = 1 + pk(9); p.b = pk(10); p.c = [0, 1, 2, 3, 4, 5, 10][pk(7)]; p.d = [10, 11, 10, 1, 2][pk(5)];
      [p.a, p.b, p.c, p.d].forEach(function (v, k) { sels[k].value = v; });
      var R = val(), wrong = [];
      [R * 10, R / 10, (10 * p.b + p.a) * R / (10 * p.a + p.b), R * 100, R / 100].forEach(function (x) {
        if (Math.abs(x - R) > 1e-9 * R && wrong.every(function (w) { return Math.abs(w - x) > 1e-9 * R; })) wrong.push(x);
      });
      var opts = [R].concat(wrong.slice(0, 3)).sort(function () { return Math.random() - 0.5; });
      quiz = { R: R, tries: 0 };
      box.innerHTML = ""; box.hidden = false;
      opts.forEach(function (o) {
        var b = document.createElement("button"); b.type = "button"; b.className = "btn btn-outline sm"; b.textContent = ohm(o);
        b.addEventListener("click", function () {
          if (!quiz) return; quiz.tries++;
          if (Math.abs(o - quiz.R) < 1e-9) { msg.textContent = "ถูกต้อง! " + ohm(quiz.R) + (quiz.tries > 1 ? " (ตอบครั้งที่ " + quiz.tries + ")" : "") + " กดสุ่มใหม่เพื่อเล่นต่อ"; endQuiz(); s.draw(0); }
          else { b.disabled = true; msg.textContent = "ยังไม่ถูก ลองดูแถบที่ 3 อีกครั้ง: บอกว่าต้องเติมศูนย์กี่ตัว"; }
        });
        box.appendChild(b);
      });
      msg.textContent = "อ่านแถบสีบนตัวต้านทาน แล้วเลือกค่าที่ถูก (ช่วงคลาดเคลื่อนดูได้หลังตอบ)";
      s.draw(0);
    });
  })();

  // 3) resistance of a wire
  (function () {
    var cv = $("wrStage"); if (!cv) return;
    var M = { ag: [1.6e-8, "#CBD5E1", "เงิน"], cu: [1.7e-8, "#E8915B", "ทองแดง"], al: [2.8e-8, "#B6C2CF", "อะลูมิเนียม"], w: [5.6e-8, "#8B93A1", "ทังสเตน"], ni: [1.1e-6, "#A8A29E", "นิโครม"] };
    var p = { m: "cu", L: 10, A: 1 };
    var s = sim(cv, function () {
      var c = fit(cv, 0.55), g = c.g, W = c.w, H = c.h, m = M[p.m], w = 40 + (W - 70) * p.L / 100, th = 8 + Math.sqrt(p.A) * 18, y = H * 0.45;
      g.fillStyle = m[1]; g.fillRect(16, y - th / 2, w, th); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(16, y - th / 2, w, th);
      line(g, 16, H - 28, 16 + w, H - 28, MUTED, 1.5); text(g, "L = " + num(p.L) + " m", 16 + w / 2, H - 10, INK, "center", BOLD);
      text(g, m[2] + " · A = " + num(p.A) + " mm²", W / 2, 22, INK, "center", BOLD);
      var R = m[0] * p.L / (p.A * 1e-6);
      setRead("wrR", null, num(R) + " Ω"); setRead("wrP", null, num(m[0]) + " Ω·m"); setRead("wrI", null, num(1.5 / R) + " A");
    });
    pick("wrM", function (v) { p.m = v; s.draw(0); }); slider("wrL", function (v) { p.L = v; s.draw(0); }); slider("wrA", function (v) { p.A = v; s.draw(0); });
  })();

  // 4) Ohm's law and I-V graph
  (function () {
    var cv = $("ohStage"); if (!cv) return;
    // fixed axes (0–24 V, 0–4 A) so a smaller R really looks steeper; lines leaving the box are clipped
    var p = { V: 6, R: 10, R2: 30, two: false, swap: false }, IM = 4, geo = null;
    var s = sim(cv, function () {
      var c = fit(cv, 0.8), g = c.g, W = c.w, H = c.h, x0 = 44, y0 = H - 36, gw = W - 58, gh = H - 62, k;
      // map (V, I) to the canvas; when swapped V is vertical
      function P(v, i) { return p.swap ? [x0 + gw * i / IM, y0 - gh * v / 24] : [x0 + gw * v / 24, y0 - gh * i / IM]; }
      geo = { P: P };
      for (k = 0; k <= 4; k++) {
        var a = P(k * 6, 0), b = P(0, IM * k / 4), vl = String(k * 6), il = num(IM * k / 4, 2);
        if (p.swap) { line(g, x0, a[1], x0 + gw, a[1], GRID, 1); line(g, b[0], y0, b[0], y0 - gh, GRID, 1); if (k) text(g, vl, x0 - 5, a[1] + 4, MUTED, "right"); text(g, il, b[0], y0 + 16, MUTED, "center"); }
        else { line(g, a[0], y0, a[0], y0 - gh, GRID, 1); line(g, x0, b[1], x0 + gw, b[1], GRID, 1); text(g, vl, a[0], y0 + 16, MUTED, "center"); if (k) text(g, il, x0 - 5, b[1] + 4, MUTED, "right"); }
      }
      line(g, x0, y0, x0 + gw, y0, INK, 2); line(g, x0, y0, x0, y0 - gh, INK, 2);
      text(g, p.swap ? "V (โวลต์)" : "I (A)", 4, 16, INK, "left", BOLD); text(g, p.swap ? "I (A)" : "V (โวลต์)", W - 6, H - 4, INK, "right", BOLD);
      g.save(); g.beginPath(); g.rect(x0, y0 - gh - 2, gw + 2, gh + 2); g.clip();
      function L(R, col) { var e = P(24, 24 / R), o = P(0, 0); line(g, o[0], o[1], e[0], e[1], col, 3); var d = P(p.V, p.V / R); dot(g, d[0], d[1], 7, col); }
      L(p.R, BLUE); if (p.two) L(p.R2, RED);
      g.restore();
      function lab(R, col, name) { var v = Math.min(22, IM * R * 0.9), q = P(v, v / R), rt = q[0] > W * 0.6; tag(g, name, q[0] + (rt ? -10 : 6), q[1] + (rt ? 4 : -8), col, rt ? "right" : "left", BOLD); }
      lab(p.R, BLUE, "R₁=" + num(p.R) + "Ω"); if (p.two) lab(p.R2, RED, "R₂=" + num(p.R2) + "Ω");
      if (p.V / p.R > IM || (p.two && p.V / p.R2 > IM)) tag(g, "กระแสเกิน 4 A จุดหลุดกรอบ", x0 + gw, y0 - gh + 14, MUTED, "right");
      setRead("ohI", null, num(p.V / p.R) + " A"); setRead("ohI2", null, p.two ? num(p.V / p.R2) + " A" : "—");
      setRead("ohS", "ความชันเส้น R₁", p.swap ? num(p.R) + " V/A (= R)" : num(1 / p.R) + " A/V (= 1/R)");
      var r = $("ohR2").closest(".ctrl"); r.hidden = !p.two;
    });
    var sv = slider("ohV", function (v) { p.V = v; s.draw(0); }); slider("ohR", function (v) { p.R = v; s.draw(0); }); slider("ohR2", function (v) { p.R2 = v; s.draw(0); });
    check("ohTwo", function (v) { p.two = v; s.draw(0); }); check("ohSwap", function (v) { p.swap = v; s.draw(0); });
    draggable(cv, { hit: function (x, y) { if (!geo || p.V / p.R > IM) return null; var d = geo.P(p.V, p.V / p.R); return Math.hypot(x - d[0], y - d[1]) < 28 ? "p" : null; },
      move: function (h, x, y) { var gw = cv.clientWidth - 58, gh = cv.clientHeight - 62, y0 = cv.clientHeight - 36, v = p.swap ? (y0 - y) / gh * 24 : (x - 44) / gw * 24; sv.set(Math.round(v * 2) / 2); } });
  })();

  // 5) series / parallel / mixed
  (function () {
    var cv = $("spStage"); if (!cv) return;
    var p = { mode: "s", R: [2, 3, 6], V: 12 };
    function solve() {
      var R = p.R, V = p.V, out, Rt, It;
      if (p.mode === "s") { Rt = R[0] + R[1] + R[2]; It = V / Rt; out = R.map(function (r) { return [It, It * r]; }); }
      else if (p.mode === "p") { Rt = 1 / (1 / R[0] + 1 / R[1] + 1 / R[2]); It = V / Rt; out = R.map(function (r) { return [V / r, V]; }); }
      else { var r23 = R[1] * R[2] / (R[1] + R[2]); Rt = R[0] + r23; It = V / Rt; var v2 = It * r23; out = [[It, It * R[0]], [v2 / R[1], v2], [v2 / R[2], v2]]; }
      return { Rt: Rt, It: It, o: out };
    }
    // the cell is drawn with + (long plate) on the left, so conventional current leaves to the left and returns from the right
    function bulb(g, x, y, P, Pm, label, under) {
      var k = Pm > 0 ? Math.min(1, P / Pm) : 0;
      if (k > 0.01) { var gr = g.createRadialGradient(x, y, 2, x, y, 10 + 26 * k); gr.addColorStop(0, "rgba(253,224,71," + (0.35 + 0.6 * k) + ")"); gr.addColorStop(1, "rgba(253,224,71,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 10 + 26 * k, 0, TAU); g.fill(); }
      dot(g, x, y, 11, k > 0.01 ? "rgb(255," + Math.round(250 - 60 * k) + "," + Math.round(200 - 190 * k) + ")" : "#F1F5F9"); ring(g, x, y, 11, INK, 2);
      line(g, x - 5, y + 4, x, y - 4, INK, 1.5); line(g, x, y - 4, x + 5, y + 4, INK, 1.5);
      tag(g, label, x, y - 16, INK, "center"); if (under) text(g, under, x, y + 28, BLUE, "center");
    }
    var s = sim(cv, function (t) {
      var c = fit(cv, 0.86), g = c.g, W = c.w, H = c.h, q = solve(), l = 18, r = W - 18, top = 34, bot = H - 34, mid = W / 2, lab = function (i) { return "R" + sub(i + 1) + "=" + num(p.R[i]) + "Ω"; }, und = function (i) { return num(q.o[i][0], 2) + " A"; };
      var Pm = Math.max.apply(null, q.o.map(function (o) { return o[0] * o[1]; }));
      function part(i, x, y, u, w) { if (p.bulb) bulb(g, x, y, q.o[i][0] * q.o[i][1], Pm, lab(i), u); else res(g, x, y, lab(i), u, w); }
      function pot(v, x, y, al) { if (p.pot) tag(g, num(v, 3) + " V", x, y, GREEN, al || "center", BOLD); }
      if (p.mode === "p") {
        var ys = [top, top + (bot - top) * 0.3, top + (bot - top) * 0.6];
        wire(g, [[mid + 8, bot], [r, bot], [r, top], [l, top], [l, bot], [mid - 8, bot]]); wire(g, [[l, ys[1]], [r, ys[1]]]); wire(g, [[l, ys[2]], [r, ys[2]]]);
        flow(g, [[mid - 8, bot], [l, bot], [l, ys[2]]], t, q.It); flow(g, [[l, ys[2]], [l, ys[1]]], t, q.o[0][0] + q.o[1][0]); flow(g, [[l, ys[1]], [l, ys[0]]], t, q.o[0][0]);
        flow(g, [[r, ys[0]], [r, ys[1]]], t, q.o[0][0]); flow(g, [[r, ys[1]], [r, ys[2]]], t, q.o[0][0] + q.o[1][0]); flow(g, [[r, ys[2]], [r, bot], [mid + 8, bot]], t, q.It);
        ys.forEach(function (y, i) { flow(g, [[l, y], [r, y]], t, q.o[i][0]); part(i, mid, y, und(i), 70); });
        pot(p.V, l + 4, ys[1] + (ys[2] - ys[1]) / 2, "left"); pot(0, r - 4, ys[1] + (ys[2] - ys[1]) / 2, "right");
      } else if (p.mode === "s") {
        var main = [[mid - 8, bot], [l, bot], [l, top], [r, top], [r, bot], [mid + 8, bot]];
        wire(g, main); flow(g, main, t, q.It);
        [0.2, 0.5, 0.8].forEach(function (f, i) { part(i, W * f, top, num(q.o[i][1], 2) + " V", 68); });
        if (p.pot) { pot(p.V, l + 4, (top + bot) / 2, "left"); pot(p.V - q.o[0][1], W * 0.35, top + 46); pot(p.V - q.o[0][1] - q.o[1][1], W * 0.65, top + 46); pot(0, r - 4, (top + bot) / 2, "right"); }
      } else {
        var jx = W * 0.45, y1 = top + 44, y2 = top + 88;
        wire(g, [[mid + 8, bot], [r, bot], [r, y2]]); wire(g, [[jx, top], [jx, y2], [r, y2], [r, top], [jx, top]]); wire(g, [[jx, y1], [l, y1], [l, bot], [mid - 8, bot]]);
        flow(g, [[mid - 8, bot], [l, bot], [l, y1], [jx, y1]], t, q.It);
        flow(g, [[jx, y1], [jx, top], [r, top], [r, y2]], t, q.o[1][0]); flow(g, [[jx, y1], [jx, y2], [r, y2]], t, q.o[2][0]); flow(g, [[r, y2], [r, bot], [mid + 8, bot]], t, q.It);
        part(0, W * 0.23, y1, und(0), 70); part(1, W * 0.72, top, und(1), 70); part(2, W * 0.72, y2, und(2), 70);
        pot(p.V, l + 4, (y1 + bot) / 2, "left"); pot(p.V - q.o[0][1], jx + 4, y1 + 5, "left"); pot(0, r - 4, (y2 + bot) / 2, "right");
      }
      cell(g, mid, bot); text(g, "+", mid - 14, bot - 10, RED, "center", BOLD); text(g, num(p.V) + " V", mid, bot + 28, RED, "center", BOLD);
      setRead("spR", null, num(q.Rt) + " Ω"); setRead("spI", null, num(q.It) + " A"); setRead("spP", null, num(p.V * q.It) + " W");
      table("spTab", ["ตัว", "R (Ω)", "I (A)", "V (V)", "P (W)"], q.o.map(function (o, i) { return ["R" + sub(i + 1), num(p.R[i]), num(o[0]), num(o[1]), num(o[0] * o[1])]; }));
    });
    s.anim = true;
    seg("spMode", function (v) { p.mode = v; s.draw(s.t); });
    [0, 1, 2].forEach(function (i) { slider("spR" + (i + 1), function (v) { p.R[i] = v; s.draw(s.t); }); });
    slider("spV", function (v) { p.V = v; s.draw(s.t); });
    check("spPot", function (v) { p.pot = v; s.draw(s.t); }); check("spBulb", function (v) { p.bulb = v; s.draw(s.t); });
  })();

  // 6) emf and internal resistance
  (function () {
    var cv = $("emStage"); if (!cv) return;
    var p = { E: 12, r: 1, R: 5, on: true, graph: false };
    function vi(g, W, H, I, V) {
      var x0 = 46, y0 = H - 34, gw = W - 64, gh = H - 62, Isc = p.r > 0 ? p.E / p.r : Infinity, Im = (p.r > 0 && Isc <= Math.max(I * 6, 1)) ? Isc * 1.1 : Math.max(I * 3, 1);
      function X(i) { return x0 + gw * i / Im; } function Y(v) { return y0 - gh * v / (p.E * 1.15); }
      line(g, x0, y0, x0 + gw, y0, INK, 2); line(g, x0, y0, x0, y0 - gh, INK, 2);
      text(g, "V ที่ขั้ว (V)", 4, 16, INK, "left", BOLD); text(g, "I (A)", W - 6, H - 6, INK, "right", BOLD);
      var ie = p.r > 0 ? Math.min(Im, Isc) : Im;
      line(g, X(0), Y(p.E), X(ie), Y(p.E - ie * p.r), RED, 3);
      text(g, "E = " + num(p.E), x0 + 6, Y(p.E) - 6, RED, "left", BOLD);
      if (p.r > 0 && Isc <= Im) text(g, "ลัดวงจร " + num(Isc) + " A", X(Isc), y0 + 16, RED, "right");
      line(g, X(I), y0, X(I), Y(V), MUTED, 1.5, [4, 3]); line(g, x0, Y(V), X(I), Y(V), MUTED, 1.5, [4, 3]);
      dot(g, X(I), Y(V), 7, BLUE); tag(g, "(" + num(I) + " A, " + num(V) + " V)", X(I) + (X(I) > W * 0.6 ? -10 : 10), Y(V) - 10, BLUE, X(I) > W * 0.6 ? "right" : "left", BOLD);
      tag(g, "ความชัน = −r", x0 + gw, y0 - gh + 12, MUTED, "right");
    }
    var s = sim(cv, function (t) {
      var c = fit(cv, 0.7), g = c.g, W = c.w, H = c.h, I = p.on ? p.E / (p.R + p.r) : 0, V = p.E - I * p.r, top = 40, bot = H - 54, l = 22, r = W - 22;
      setRead("emI", null, num(I) + " A"); setRead("emV", null, num(V) + " V"); setRead("emL", null, num(I * p.r) + " V");
      $("emNote").textContent = "E = " + num(p.E) + " V แบ่งเป็น ใช้ข้างนอก " + num(V) + " V + หายในแบตเตอรี่ " + num(I * p.r) + " V · กำลังที่ R ได้ " + num(I * I * p.R) + " W";
      if (p.graph) { vi(g, W, H, I, V); return; }
      var path = [[W * 0.36, bot], [l, bot], [l, top], [r, top], [r, bot], [W * 0.36, bot]];
      wire(g, path); flow(g, path, t, I);
      g.setLineDash([5, 4]); g.strokeStyle = MUTED; g.strokeRect(W * 0.2, bot - 24, W * 0.6, 48); g.setLineDash([]); text(g, "ภายในแบตเตอรี่", W / 2, bot + 42, MUTED, "center");
      cell(g, W * 0.34, bot); text(g, "E=" + num(p.E) + "V", W * 0.34, bot - 28, RED, "center", BOLD); res(g, W * 0.64, bot, "r=" + num(p.r) + "Ω", null, 62);
      res(g, W / 2, top, "R=" + num(p.R) + "Ω", "ตกคร่อม " + num(V) + " V", 74);
      if (!p.on) { g.fillStyle = "#fff"; g.fillRect(r - 6, H * 0.3, 12, 34); line(g, r, H * 0.3 + 34, r + 14, H * 0.3 + 4, INK, 3); text(g, "สวิตช์เปิด", r - 10, H * 0.42, RED, "right", BOLD); }
      setRead("emI", null, num(I) + " A"); setRead("emV", null, num(V) + " V"); setRead("emL", null, num(I * p.r) + " V");
      $("emNote").textContent = "E = " + num(p.E) + " V แบ่งเป็น ใช้ข้างนอก " + num(V) + " V + หายในแบตเตอรี่ " + num(I * p.r) + " V · กำลังที่ R ได้ " + num(I * I * p.R) + " W";
    });
    s.anim = true;
    slider("emE", function (v) { p.E = v; s.draw(s.t); }); slider("emr", function (v) { p.r = v; s.draw(s.t); }); slider("emR", function (v) { p.R = v; s.draw(s.t); });
    check("emOn", function (v) { p.on = v; s.draw(s.t); }); check("emGraph", function (v) { p.graph = v; s.draw(s.t); });
  })();

  // 7) battery connections
  (function () {
    var cv = $("btStage"); if (!cv) return;
    var p = { mode: "s", n: 3, k: 1, E: 1.5, r: 0.5, R: 5 };
    // signed net emf: positive when it pushes current out of the left (+) end, i.e. clockwise in the picture
    function sq() { var k = p.mode === "s" ? p.k : 0; return p.mode === "s" ? { E: (p.n - 2 * k) * p.E, r: p.n * p.r } : { E: p.E, r: p.r / p.n }; }
    var s = sim(cv, function (t) {
      var W0 = cv.clientWidth || 300, need = p.mode === "p" ? (110 + (p.n - 1) * 40 + 30) / W0 : 0.75;
      var c = fit(cv, Math.max(0.75, need)), g = c.g, W = c.w, H = c.h, q = sq(), I = q.E / (p.R + q.r), l = 20, r = W - 20, top = 36, i;
      if (p.mode === "s") {
        var bot = H - 56, path = [[l, bot], [l, top], [r, top], [r, bot], [l, bot]], sp = (r - l) / p.n, short = sp < 56; wire(g, path); flow(g, path, t, I);
        for (i = 0; i < p.n; i++) { var x = l + (r - l) * (i + 0.5) / p.n, f = i >= p.n - p.k; cell(g, x, bot, f); text(g, f ? (short ? "กลับ" : "กลับขั้ว") : (short ? "ถูก" : "ถูกขั้ว"), x, bot + 32, f ? RED : GREEN, "center"); }
      } else {
        var y0 = 110, gap = 40;
        wire(g, [[l, y0], [l, top], [r, top], [r, y0]]); for (i = 0; i < p.n; i++) { var y = y0 + i * gap; wire(g, [[l, y], [r, y]]); wire(g, [[l, y0], [l, y]]); wire(g, [[r, y0], [r, y]]); cell(g, W / 2, y); flow(g, [[r, y], [l, y]], t, I / p.n); }
        flow(g, [[l, y0], [l, top], [r, top], [r, y0]], t, I);
      }
      res(g, W / 2, top, "R=" + num(p.R) + "Ω", "I = " + num(Math.abs(I)) + " A", 74);
      setRead("btE", null, num(Math.abs(q.E)) + " V"); setRead("btr", null, num(q.r) + " Ω"); setRead("btI", null, num(Math.abs(I)) + " A" + (I < 0 ? " (กลับทิศ)" : ""));
      $("btk").closest(".ctrl").hidden = p.mode !== "s";
    });
    s.anim = true;
    seg("btMode", function (v) { p.mode = v; s.draw(s.t); });
    var sk;
    slider("btn", function (v) { p.n = v; if (p.k > v && sk) sk.set(v); s.draw(s.t); });
    sk = slider("btk", function (v) { p.k = Math.min(v, p.n); if (v > p.n) sk.show(p.n); s.draw(s.t); });
    slider("btEm", function (v) { p.E = v; s.draw(s.t); }); slider("btri", function (v) { p.r = v; s.draw(s.t); }); slider("btR", function (v) { p.R = v; s.draw(s.t); });
  })();

  // 8) power and electricity bill
  (function () {
    var cv = $("pwStage"); if (!cv) return;
    var A = [["แอร์", 1000, 8], ["พัดลม", 60, 8], ["ตู้เย็น", 100, 24], ["ทีวี", 100, 4], ["กาต้มน้ำ", 1500, 0.5], ["หลอด LED", 10, 6]];
    var p = { d: 30, price: 4, V: 220, a: A.map(function (a) { return { w: a[1], h: a[2], q: 1 }; }), i: 0 }, sw, sh, sq;
    var COL = ["#2563EB", "#0F9D6A", "#7C3AED", "#EA580C", "#c0336f", "#D97706"];
    var s = sim(cv, function () {
      var c = fit(cv, 0.8), g = c.g, W = c.w, H = c.h, e = p.a.map(function (a) { return a.w * a.q * a.h * p.d / 1000; }), tot = e.reduce(function (x, y) { return x + y; }, 0), mx = Math.max.apply(null, e) || 1, rowH = H / 6, W_ = p.a.reduce(function (x, a) { return x + (a.h > 0 ? a.w * a.q : 0); }, 0);
      e.forEach(function (v, i) { var y = i * rowH + 3; if (i === p.i) { g.fillStyle = "#EEF6FF"; g.fillRect(0, y - 2, W, rowH - 1); } text(g, A[i][0], 4, y + rowH / 2 + 2, INK, "left", i === p.i ? BOLD : FONT); g.fillStyle = COL[i]; g.fillRect(78, y + 5, Math.max(1, (W - 160) * v / mx), rowH - 16); text(g, num(v * p.price) + " บ.", W - 4, y + rowH / 2 + 2, INK, "right"); });
      setRead("pwE", null, num(tot) + " หน่วย"); setRead("pwB", null, num(tot * p.price) + " บาท"); setRead("pwI", null, num(W_ / p.V) + " A");
      $("pwNote").textContent = "กำลังรวมเมื่อเปิดพร้อมกัน " + num(W_) + " W ที่ " + num(p.V) + " V · แตะแถบในกราฟเพื่อเลือกเครื่องที่จะปรับ";
    });
    function load() { sw.show(p.a[p.i].w); sh.show(p.a[p.i].h); sq.show(p.a[p.i].q); s.draw(0); }
    var sel = pick("pwA", function (v) { p.i = +v; if (sq) load(); });
    sw = slider("pwW", function (v) { p.a[p.i].w = v; s.draw(0); });
    sh = slider("pwH", function (v) { p.a[p.i].h = v; s.draw(0); });
    sq = slider("pwQ", function (v) { p.a[p.i].q = v; s.draw(0); });
    slider("pwD", function (v) { p.d = v; s.draw(0); }); slider("pwC", function (v) { p.price = v; s.draw(0); });
    hook(sel, "_pre", function () { p.i = 0; p.a = A.map(function (a) { return { w: a[1], h: a[2], q: 1 }; }); });
    hook(sel, "_post", load);
    draggable(cv, { hit: function () { return null; }, tap: function (x, y) { p.i = Math.min(5, Math.max(0, Math.floor(y / cv.clientHeight * 6))); sel.value = p.i; load(); } });
  })();

  // 9) loop with two batteries: potential walk
  (function () {
    var cv = $("lpStage"); if (!cv) return;
    var p = { E1: 12, r1: 1, E2: 4, r2: 1, R: 6, mode: "o" };
    var s = sim(cv, function (t) {
      var c = fit(cv, 1.18), g = c.g, W = c.w, H = c.h, sg = p.mode === "a" ? 1 : -1;
      // clockwise is the direction E1 pushes (E1 drawn with + on the left, bottom wire)
      var I = (p.E1 + sg * p.E2) / (p.R + p.r1 + p.r2), l = 22, r = W - 22, top = 34, bot = 150;
      var path = [[W * 0.2, bot], [l, bot], [l, top], [r, top], [r, bot], [W * 0.2, bot]];
      wire(g, path); flow(g, path, t, I);
      res(g, W / 2, top, "R=" + num(p.R) + "Ω", null, 76);
      var xE1 = W * 0.16, xr1 = W * 0.36, xE2 = W * 0.6, xr2 = W * 0.82;
      cell(g, xE1, bot); res(g, xr1, bot, "r₁=" + num(p.r1), null, 52); cell(g, xE2, bot, sg < 0); res(g, xr2, bot, "r₂=" + num(p.r2), null, 52);
      text(g, "E₁=" + num(p.E1) + " V", xE1, bot + 32, RED, "center", BOLD); text(g, "E₂=" + num(p.E2) + " V", xE2, bot + 32, RED, "center", BOLD);
      // points along the walk in the clockwise direction: a (right of E1) → E1 → b → R → c → r2 → d → E2 → e → r1 → a
      var pts = [["a", xE1 + 18, bot + 12], ["b", l + 8, (top + bot) / 2], ["c", r - 8, (top + bot) / 2], ["d", (xE2 + xr2) / 2 + 6, bot - 14], ["e", (xr1 + xE2) / 2, bot - 14]];
      pts.forEach(function (q) { tag(g, q[0], q[1], q[2], INK, "center", BOLD); });
      if (Math.abs(I) > 1e-9) { var ax = W / 2 + 60, dir = I > 0 ? 1 : -1; arrow(g, ax - 22 * dir, top - 16, ax + 22 * dir, top - 16, RED, 3); text(g, "I", ax + 30, top - 11, RED, "left", BOLD); }
      // potential staircase
      var steps = [["+E₁", p.E1], ["−IR", -I * p.R], ["−Ir₂", -I * p.r2], [(sg > 0 ? "+" : "−") + "E₂", sg * p.E2], ["−Ir₁", -I * p.r1]];
      var vs = [0]; steps.forEach(function (st) { vs.push(vs[vs.length - 1] + st[1]); });
      var vmax = Math.max.apply(null, vs.concat([1])), vmin = Math.min.apply(null, vs.concat([0])), gy0 = bot + 86, gy1 = H - 26, gx0 = 34, gx1 = W - 12;
      function Y(v) { return gy1 - (gy1 - gy0) * (v - vmin) / (vmax - vmin); } function X(i) { return gx0 + (gx1 - gx0) * i / 5; }
      text(g, "ศักย์ (V) เดินตามเข็ม เริ่ม a = 0", 4, gy0 - 24, INK, "left", BOLD);
      line(g, gx0, Y(0), gx1, Y(0), GRID, 1.5);
      for (var i = 0; i < 5; i++) {
        var up = vs[i + 1] >= vs[i]; line(g, X(i), Y(vs[i]), X(i + 1), Y(vs[i + 1]), up ? RED : BLUE, 3.5);
        text(g, steps[i][0], (X(i) + X(i + 1)) / 2, H - 6, up ? RED : BLUE, "center");
      }
      ["a", "b", "c", "d", "e", "a"].forEach(function (n, i) { dot(g, X(i), Y(vs[i]), 4.5, INK); tag(g, n + " " + num(Math.abs(vs[i]) < 1e-9 ? 0 : vs[i], 3), X(i), Y(vs[i]) - 9, INK, i === 0 ? "left" : i === 5 ? "right" : "center"); });
      // terminal voltage of E2 = E2 − (current leaving its + terminal) × r2
      var out2 = sg > 0 ? I : -I, V2 = p.E2 - out2 * p.r2;
      setRead("lpI", null, num(Math.abs(I)) + " A"); setRead("lpV", null, num(Math.abs(I * p.R)) + " V"); setRead("lpT", null, num(V2) + " V");
      $("lpNote").textContent = Math.abs(I) < 1e-9 ? "แรงดันหักล้างกันพอดี ไม่มีกระแส" :
        "กระแสไหล" + (I > 0 ? "ตามเข็มนาฬิกา (ตามทิศที่ E₁ ดัน)" : "ทวนเข็มนาฬิกา (E₂ ชนะ)") + " · I = ΣE/ΣR = " + num(p.E1 + sg * p.E2) + "/" + num(p.R + p.r1 + p.r2) +
        (out2 < 0 ? " · E₂ ถูกดันกระแสย้อนเข้าขั้วบวก (ถูกอัดประจุ) V ขั้ว = E + Ir" : out2 > 0 ? " · E₂ จ่ายกระแสออก V ขั้ว = E − Ir" : "");
    });
    s.anim = true;
    seg("lpMode", function (v) { p.mode = v; s.draw(s.t); });
    slider("lpE1", function (v) { p.E1 = v; s.draw(s.t); }); slider("lpr1", function (v) { p.r1 = v; s.draw(s.t); });
    slider("lpE2", function (v) { p.E2 = v; s.draw(s.t); }); slider("lpr2", function (v) { p.r2 = v; s.draw(s.t); });
    slider("lpR", function (v) { p.R = v; s.draw(s.t); });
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
