/* Chapter 13 simulations v2, in handout order: el charging, cl Coulomb, ef field, pm particle in field, vp potential, cp capacitor RC, cs combinations.
   Every range input has a synced number input (id + "n"); each section.sim has a [data-reset] button. */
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

  // =====================================================================
  // 1) rubbing, induction step by step, leaf electroscope
  (function () {
    var cv = $("elStage"); if (!cv) return;
    var M = ["แก้ว", "เส้นผม", "เปอร์สเปกซ์", "ไนลอน", "ผ้าสักหลาด", "ผ้าไหม", "ผ้าฝ้าย", "อำพัน", "พีวีซี", "เทฟลอน"];
    var KI = 4, NETS = [0, 0, 1, 1, 1], STEPS = [[false, false], [true, false], [true, true], [true, false], [false, false]];
    var p = { mode: "rub", a: 0, b: 5, n: 4, s: -1, rod: false, gnd: false, net: 0, step: 0, flow: null, es: -1, d: 15, esc: 0 };
    var s = sim(cv, function (t) {
      var c = fit(cv, p.mode === "rub" ? 0.72 : 0.8), g = c.g, W = c.w, H = c.h;
      if (p.mode === "rub") drawRub(g, W, H, t); else if (p.mode === "ind") drawInd(g, W, H, t); else drawEsc(g, W, H);
    });
    s.anim = true;
    function signTxt(v) { return v > 0 ? "บวก" : v < 0 ? "ลบ" : "เป็นกลาง"; }
    function drawRub(g, W, H, t) {
      var same = p.a === p.b, aLoses = p.a < p.b, tr = same ? 0 : Math.min(4, Math.ceil(p.n / 2.5));
      [[p.a, W * 0.05, aLoses], [p.b, W * 0.53, !aLoses]].forEach(function (o) {
        var x0 = o[1], bw = W * 0.42, top = H * 0.2, bh = H * 0.42, ne = same ? 4 : o[2] ? 4 - tr : 4 + tr, k;
        g.fillStyle = o[0] < 5 ? "#E0F2FE" : "#FCE7F3"; g.fillRect(x0, top, bw, bh); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x0, top, bw, bh);
        text(g, M[o[0]], x0 + bw / 2, top - 10, INK, "center", BOLD);
        for (k = 0; k < 4; k++) charge(g, x0 + bw * (k + 0.5) / 4, top + bh * 0.2, 1, 8);
        for (k = 0; k < ne; k++) charge(g, x0 + bw * ((k % 4) + 0.5) / 4, top + bh * (0.5 + 0.3 * Math.floor(k / 4)), -1, 8);
        var net = 4 - ne;
        text(g, net > 0 ? "เป็น + (เสีย " + net + " e⁻)" : net < 0 ? "เป็น − (ได้ " + (-net) + " e⁻)" : "เป็นกลาง", x0 + bw / 2, top + bh + 22, net > 0 ? RED : net < 0 ? BLUE : MUTED, "center", BOLD);
      });
      if (!same) {
        var from = aLoses ? W * 0.26 : W * 0.74, to = aLoses ? W * 0.74 : W * 0.26, y = H * 0.86, u = reduce ? 0.55 : (t * 0.6) % 1;
        g.strokeStyle = "#BFDBFE"; g.lineWidth = 2; g.beginPath(); g.moveTo(from, y); g.quadraticCurveTo(W / 2, y + 18, to, y); g.stroke();
        var x = (1 - u) * (1 - u) * from + 2 * u * (1 - u) * W / 2 + u * u * to, yy = (1 - u) * (1 - u) * y + 2 * u * (1 - u) * (y + 18) + u * u * y;
        charge(g, x, yy, -1, 8); text(g, "e⁻ ย้าย", W / 2, y - 6, BLUE, "center");
      } else text(g, "วัสดุชนิดเดียวกัน ไม่มีการถ่ายโอน", W / 2, H * 0.88, MUTED, "center");
      var ra = same ? 0 : aLoses ? 1 : -1;
      setRead("elA", M[p.a] + " เป็น", signTxt(ra)); setRead("elB", M[p.b] + " เป็น", signTxt(-ra)); setRead("elC", "ประจุรวมสองชิ้น", "0 (อนุรักษ์ประจุ)");
      $("elNote").textContent = same ? "ถูวัสดุชนิดเดียวกัน อิเล็กตรอนไม่ย้าย" :
        M[p.a] + " อยู่ลำดับ " + (p.a + 1) + " · " + M[p.b] + " อยู่ลำดับ " + (p.b + 1) + " ลำดับต้นเสีย e⁻ ง่ายกว่า " + M[Math.min(p.a, p.b)] + " จึงเป็นบวก (ถูมากขึ้น ประจุมากขึ้น)";
    }
    function drawInd(g, W, H, t) {
      var cx = W * 0.6, cy = H * 0.4, R = Math.min(50, W * 0.15), i, s0 = p.s;
      g.fillStyle = "#94A3B8"; g.fillRect(cx - 3, cy + R, 6, H * 0.78 - cy - R); g.fillRect(cx - 30, H * 0.78, 60, 7);
      text(g, "ฐานฉนวน", cx - 36, H * 0.78 + 8, MUTED, "right");
      dot(g, cx, cy, R, "#E2E8F0"); ring(g, cx, cy, R, INK, 2.5); text(g, "ทรงกลมโลหะ", cx, cy - R - 8, INK, "center");
      var gx = Math.min(W - 26, cx + R + 40), gy = H * 0.8, wx = cx + R * 0.72, wy = cy + R * 0.7;
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
      if (p.gnd) { g.moveTo(wx, wy); g.lineTo(gx, wy); g.lineTo(gx, gy); } else { g.moveTo(gx, gy - 26); g.lineTo(gx, gy); }
      g.stroke();
      line(g, gx - 13, gy, gx + 13, gy, INK, 3); line(g, gx - 8, gy + 6, gx + 8, gy + 6, INK, 3); line(g, gx - 3, gy + 12, gx + 3, gy + 12, INK, 3);
      text(g, p.gnd ? "ต่อดิน" : "ดิน", gx, gy + 30, MUTED, "center");
      if (p.rod) {
        var rx1 = cx - R - 16, rx0 = Math.max(6, rx1 - W * 0.3);
        g.fillStyle = s0 < 0 ? "#BFDBFE" : "#FBCFE8"; g.fillRect(rx0, cy - 10, rx1 - rx0, 20); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(rx0, cy - 10, rx1 - rx0, 20);
        for (i = 0; i < 3; i++) charge(g, rx0 + (rx1 - rx0) * (i + 0.5) / 3, cy, s0, 7);
        text(g, s0 < 0 ? "แท่งประจุลบ" : "แท่งประจุบวก", (rx0 + rx1) / 2, cy + 30, INK, "center");
      } else text(g, "ไม่มีแท่ง", W * 0.16, cy + 5, MUTED, "center");
      var net = p.net, rr = R - 12;
      function arc(n, sign, a0, a1) { for (var k = 0; k < n; k++) { var a = n === 1 ? (a0 + a1) / 2 : a0 + (a1 - a0) * k / (n - 1); charge(g, cx + rr * Math.cos(a), cy + rr * Math.sin(a), sign, 7); } }
      if (p.rod) {
        arc(KI, -s0, Math.PI - 0.75, Math.PI + 0.75);
        var f = net + s0 * KI; if (f) arc(Math.abs(f), f, -0.75, 0.75);
      } else if (net) { for (i = 0; i < Math.abs(net); i++) { var a = -Math.PI / 2 + i * TAU / Math.abs(net); charge(g, cx + rr * Math.cos(a), cy + rr * Math.sin(a), net, 7); } }
      // moving electrons in the ground wire right after the connection
      if (p.flow && p.gnd) {
        var age = t - p.flow.t, down = p.flow.d > 0;
        if (!reduce && age >= 0 && age < 2) {
          for (i = 0; i < 3; i++) {
            var u = Math.min(1, Math.max(0, age * 0.8 - i * 0.18)); if (down === false) u = 1 - u;
            var segA = gx - wx, segB = gy - wy, d = u * (segA + segB), x = d < segA ? wx + d : gx, y = d < segA ? wy : wy + (d - segA);
            charge(g, x, y, -1, 6);
          }
        }
        arrow(g, gx + 12, down ? wy + 8 : gy - 8, gx + 12, down ? gy - 8 : wy + 8, BLUE, 2.5);
        text(g, down ? "e⁻ ลงดิน" : "e⁻ ขึ้นจากดิน", gx - 8, (wy + gy) / 2 + 4, BLUE, "right");
      }
      var lab = p.step >= 0 ? (p.step === 0 ? "เริ่มต้น" : p.step + " จาก 4") : "ลองเอง";
      setRead("elA", "ขั้นที่", lab); setRead("elB", "ประจุสุทธิทรงกลม", signTxt(net)); setRead("elC", "สายดิน", p.gnd ? "ต่ออยู่" : "ไม่ได้ต่อ");
      var neg = s0 < 0, T = [
        "เริ่ม: ทรงกลมโลหะเป็นกลาง ตั้งบนฐานฉนวน (วาดเฉพาะประจุที่แยกหรือเหลือ)",
        "ขั้น 1: นำแท่งเข้าใกล้ (ไม่แตะ) ด้านใกล้เป็น" + (neg ? "บวก" : "ลบ") + " ด้านไกลเป็น" + (neg ? "ลบ" : "บวก") + " ประจุรวมยังเป็นศูนย์",
        "ขั้น 2: ต่อสายดิน " + (neg ? "อิเล็กตรอนด้านไกลถูกแท่งผลักลงดิน" : "อิเล็กตรอนจากดินถูกแท่งดูดขึ้นมา"),
        "ขั้น 3: ปลดสายดินขณะแท่งยังอยู่ ประจุที่เหลือถูกตรึงไว้ ทางกลับไม่มีแล้ว",
        "ขั้น 4: นำแท่งออก ประจุกระจายทั่วผิว ทรงกลมเป็น" + (neg ? "บวก" : "ลบ") + " ตรงข้ามกับแท่ง"];
      $("elNote").textContent = p.step >= 0 ? T[p.step] : (net ? "ทรงกลมมีประจุ" + signTxt(net) : "ทรงกลมเป็นกลาง") + " · ลำดับนี้ต่างจาก 4 ขั้นในบทเรียน ลองเทียบผลดู";
      $("elPrev").disabled = p.step <= 0; $("elNext").disabled = p.step === 4;
      $("elNear").textContent = p.rod ? "นำแท่งออก" : "นำแท่งเข้าใกล้"; $("elGnd").textContent = p.gnd ? "ปลดสายดิน" : "ต่อสายดิน";
    }
    function goStep(k) {
      var old = p.net; p.step = k; p.rod = STEPS[k][0]; p.gnd = STEPS[k][1]; p.net = -p.s * KI * NETS[k];
      p.flow = p.net !== old && p.gnd ? { d: p.net > old ? 1 : -1, t: s.t } : (p.gnd ? p.flow : null);
      s.draw(s.t);
    }
    function toggle(rod, gnd) {
      var old = p.net; p.rod = rod; p.gnd = gnd;
      if (gnd) p.net = rod ? -p.s * KI : 0;
      p.flow = p.net !== old ? { d: p.net > old ? 1 : -1, t: s.t } : (gnd ? p.flow : null);
      p.step = -1;
      for (var k = 0; k < 5; k++) if (STEPS[k][0] === p.rod && STEPS[k][1] === p.gnd && p.net === -p.s * KI * NETS[k]) { p.step = k; break; }
      s.draw(s.t);
    }
    function drawEsc(g, W, H) {
      var cx = W * 0.6, dy = H * 0.36, ly = H * 0.6, L = H * 0.2, near = p.d >= 15 ? 0 : Math.pow((15 - p.d) / 14, 1.5), i;
      var qd = p.esc / 2 - p.es * 3 * near, ql = p.esc / 2 + p.es * 3 * near, ang = Math.min(0.85, 0.05 + 0.17 * Math.abs(ql));
      g.fillStyle = "#F1F5F9"; g.fillRect(cx - 62, dy + 18, 124, H * 0.94 - dy - 18); g.strokeStyle = MUTED; g.lineWidth = 2; g.strokeRect(cx - 62, dy + 18, 124, H * 0.94 - dy - 18);
      line(g, cx, dy, cx, ly, "#94A3B8", 5);
      g.fillStyle = "#CBD5E1"; g.beginPath(); g.ellipse(cx, dy, 38, 8, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      var tips = [-1, 1].map(function (k) { return [cx + k * L * Math.sin(ang), ly + L * Math.cos(ang)]; });
      g.lineCap = "round"; tips.forEach(function (tp) { line(g, cx, ly, tp[0], tp[1], GOLD, 5); }); g.lineCap = "butt";
      var nd = Math.min(4, Math.round(Math.abs(qd))), nl = Math.min(4, Math.round(Math.abs(ql)));
      for (i = 0; i < nd; i++) charge(g, cx - 27 + i * 18, dy, qd, 7);
      for (i = 0; i < nl; i++) { var tp = tips[i % 2], f = 0.85 - 0.3 * Math.floor(i / 2); charge(g, cx + (tp[0] - cx) * f, ly + (tp[1] - ly) * f, ql, 7); }
      var ry = dy - 18 - (p.d - 1) / 14 * (dy - 44);
      if (p.d < 15) {
        g.fillStyle = p.es < 0 ? "#BFDBFE" : "#FBCFE8"; g.fillRect(cx - 52, ry - 9, 104, 18); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(cx - 52, ry - 9, 104, 18);
        for (i = 0; i < 4; i++) charge(g, cx - 39 + i * 26, ry, p.es, 7);
        text(g, p.es < 0 ? "แท่งลบ" : "แท่งบวก", cx - 58, ry + 5, INK, "right");
      } else text(g, "แท่งอยู่ไกล", cx - 58, 26, MUTED, "right");
      text(g, "จานโลหะ", cx - 44, dy + 5, MUTED, "right"); text(g, "แผ่นโลหะบาง", cx - 68, ly + L * 0.75, MUTED, "right");
      setRead("elA", "จานโลหะ", signTxt(Math.round(qd * 2) / 2)); setRead("elB", "แผ่นโลหะบาง", signTxt(Math.round(ql * 2) / 2));
      setRead("elC", "แผ่นโลหะ", ang > 0.45 ? "กางมาก" : ang > 0.15 ? "กางเล็กน้อย" : "หุบ");
      $("elNote").textContent = p.esc === 0 ? "อิเล็กโทรสโคปเป็นกลาง ประจุแค่แยกที่อยู่ (เหนี่ยวนำ) เลื่อนแท่งออก แผ่นโลหะก็หุบ"
        : "อิเล็กโทรสโคปมีประจุ" + signTxt(p.esc) + "จากการแตะ ลองนำแท่งชนิดเดียวกันเข้าใกล้ (กางมากขึ้น) หรือต่างชนิด (หุบลง)";
    }
    function show() { ["rub", "ind", "esc"].forEach(function (m) { $("el_" + m).hidden = p.mode !== m; }); s.draw(s.t); }
    seg("elMode", function (v) { p.mode = v; show(); });
    pick("elM1", function (v) { p.a = +v; s.draw(s.t); });
    pick("elM2", function (v) { p.b = +v; s.draw(s.t); });
    slider("elN", function (v) { p.n = v; s.draw(s.t); });
    seg("elSign", function (v) { p.s = +v; goStep(0); });
    button("elPrev", function () { goStep(Math.max(0, p.step - 1)); });
    button("elNext", function () { goStep(p.step < 0 ? 0 : Math.min(4, p.step + 1)); });
    button("elNear", function () { toggle(!p.rod, p.gnd); });
    button("elGnd", function () { toggle(p.rod, !p.gnd); });
    var dS = slider("elD", function (v) { p.d = v; s.draw(s.t); });
    seg("elSign2", function (v) { p.es = +v; s.draw(s.t); });
    button("elTouch", function () { p.esc = Math.max(-4, Math.min(4, p.esc + 2 * p.es)); dS.set(15); });
    button("elGnd2", function () { p.esc = 0; s.draw(s.t); });
    hook(cv, "_pre", function () { p.esc = 0; });
    show();
  })();

  // =====================================================================
  // 2) Coulomb's law with up to three charges (x in m, y up)
  (function () {
    var cv = $("clStage"); if (!cv) return;
    var D = [{ x: -0.5, y: 0, q: 2 }, { x: 0.5, y: 0, q: -3 }, { x: 0, y: 0.5, q: 1 }];
    var c = clone(D), on3 = false, tgt = 0, geo = null, BX = 1.15, BY = 0.62, sR, sT;
    function forces(i) {
      var fx = 0, fy = 0, parts = [];
      c.forEach(function (o, j) {
        if (j === i || (j === 2 && !on3)) return;
        var dx = c[i].x - o.x, dy = c[i].y - o.y, r = Math.max(0.05, Math.hypot(dx, dy)), f = K * c[i].q * o.q * 1e-12 / (r * r);
        parts.push({ j: j, x: f * dx / r, y: f * dy / r }); fx += f * dx / r; fy += f * dy / r;
      });
      return { x: fx, y: fy, parts: parts };
    }
    function r12() { return Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y); }
    var s = sim(cv, function () {
      var cc = fit(cv, 1.08), g = cc.g, W = cc.w, H = cc.h, H1 = W * 0.6, u = Math.min(W / 2.5, H1 / 1.45), ox = W / 2, oy = H1 / 2 + 2;
      function X(x) { return ox + x * u; } function Y(y) { return oy - y * u; }
      geo = { X: X, Y: Y, u: u, ox: ox, oy: oy };
      grid(g, X, Y, -BX - 0.1, BX + 0.1, -BY - 0.1, BY + 0.1, 0.25);
      text(g, "1 ช่อง = 0.25 m", 6, H1 - 2, MUTED);
      var n = on3 ? 3 : 2, F = forces(tgt), all = F.parts.map(function (p) { return Math.hypot(p.x, p.y); }), Fm = Math.hypot(F.x, F.y), mx = Math.max.apply(null, all.concat([Fm]));
      var sc = mx > 0 ? Math.min(u * 0.75, 80) / mx : 0, x0 = X(c[tgt].x), y0 = Y(c[tgt].y);
      for (var i = 0; i < n; i++) if (i === tgt) ring(g, X(c[i].x), Y(c[i].y), 19, GOLD, 3);
      if (F.parts.length === 2 && Fm > 0) {
        var a = F.parts[0], b = F.parts[1];
        line(g, x0 + a.x * sc, y0 - a.y * sc, x0 + F.x * sc, y0 - F.y * sc, "#94A3B8", 1.2, [4, 4]);
        line(g, x0 + b.x * sc, y0 - b.y * sc, x0 + F.x * sc, y0 - F.y * sc, "#94A3B8", 1.2, [4, 4]);
      }
      F.parts.forEach(function (p) { arrow(g, x0, y0, x0 + p.x * sc, y0 - p.y * sc, SRC[p.j], 2.5, [6, 4]); });
      if (Fm > 0) arrow(g, x0, y0, x0 + F.x * sc, y0 - F.y * sc, GREEN, 4);
      for (i = 0; i < n; i++) { charge(g, X(c[i].x), Y(c[i].y), c[i].q, 13); tag(g, "q" + sub(i + 1), X(c[i].x), Y(c[i].y) + 30, i === tgt ? INK : SRC[i], "center", BOLD); }
      // F vs r graph for the pair q1, q2
      var gx = 46, gr = W - 12, gt = H1 + 28, gb = H - 30, rmax = 1.5, F12 = function (r) { return K * Math.abs(c[0].q * c[1].q) * 1e-12 / (r * r); };
      var ymax = F12(0.3) || 1;
      line(g, gx, gb, gr, gb, MUTED, 1.5); line(g, gx, gb, gx, gt, MUTED, 1.5);
      text(g, "F₁₂ (N)", gx + 4, gt - 8, INK, "left", BOLD); text(g, "r (m)", gr, gb + 26, MUTED, "right");
      [0.5, 1, 1.5].forEach(function (r) { var x = gx + r / rmax * (gr - gx); line(g, x, gb, x, gb + 4, MUTED, 1); text(g, r.toFixed(1), x, gb + 16, MUTED, "center"); });
      text(g, num(ymax, 2), gx - 4, gt + 5, MUTED, "right"); text(g, "0", gx - 4, gb, MUTED, "right"); line(g, gx - 3, gt, gx, gt, MUTED, 1);
      if (F12(1) > 0) {
        g.save(); g.beginPath(); g.rect(gx, gt - 2, gr - gx, gb - gt + 2); g.clip();
        g.strokeStyle = BLUE; g.lineWidth = 2.5; g.beginPath();
        for (var px = gx + 2; px <= gr; px += 2) { var rr = (px - gx) / (gr - gx) * rmax, yy = gb - F12(rr) / ymax * (gb - gt); if (px === gx + 2) g.moveTo(px, yy); else g.lineTo(px, yy); }
        g.stroke(); g.restore();
        var R = r12(), Fx = gx + Math.min(R, rmax) / rmax * (gr - gx), Fy = gb - Math.min(1, F12(R) / ymax) * (gb - gt);
        line(g, Fx, gb, Fx, Fy, GOLD, 1.2, [4, 3]); dot(g, Fx, Fy, 6, GOLD); ring(g, Fx, Fy, 6, INK, 1.5);
      } else text(g, "q₁ หรือ q₂ เป็นศูนย์ จึงไม่มีแรง", (gx + gr) / 2, (gt + gb) / 2, MUTED, "center");
      var f12 = F12(Math.max(0.05, r12()));
      setRead("clF", "แรงลัพธ์บน q" + sub(tgt + 1), num(Fm) + " N");
      setRead("clD", null, Fm > 0 ? deg(F.x, F.y) : "—");
      setRead("clP", null, f12 ? num(f12) + " N " + (c[0].q * c[1].q > 0 ? "ผลัก" : "ดูด") : "0 (ไม่มีแรง)");
      setRead("clRr", null, num(r12(), 3) + " m");
    });
    function clampPos(o) { o.x = Math.max(-BX, Math.min(BX, o.x)); o.y = Math.max(-BY, Math.min(BY, o.y)); }
    function apart(i) { // keep at least 0.1 m from the other charges
      c.forEach(function (o, j) {
        if (j === i || (j === 2 && !on3)) return;
        var dx = c[i].x - o.x, dy = c[i].y - o.y, r = Math.hypot(dx, dy);
        if (r < 0.1) { if (r < 1e-6) { dx = 1; dy = 0; r = 1; } c[i].x = o.x + dx / r * 0.1; c[i].y = o.y + dy / r * 0.1; }
      });
      clampPos(c[i]);
    }
    function setR(r) {
      var dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      if (Math.abs(uy) * r > 2 * BY) { ux = ux >= 0 ? 1 : -1; uy = 0; }
      var mx = (c[0].x + c[1].x) / 2, my = (c[0].y + c[1].y) / 2;
      c[0].x = mx - ux * r / 2; c[0].y = my - uy * r / 2; c[1].x = mx + ux * r / 2; c[1].y = my + uy * r / 2;
      var sx = 0, sy = 0;
      [c[0], c[1]].forEach(function (o) { if (o.x > BX) sx = Math.min(sx, BX - o.x); if (o.x < -BX) sx = Math.max(sx, -BX - o.x); if (o.y > BY) sy = Math.min(sy, BY - o.y); if (o.y < -BY) sy = Math.max(sy, -BY - o.y); });
      [c[0], c[1]].forEach(function (o) { o.x += sx; o.y += sy; });
    }
    function setT(i) { tgt = i; if (sT) sT.mark(String(i)); }
    var qs = [0, 1, 2].map(function (i) { return slider("clQ" + (i + 1), function (v) { c[i].q = v; s.draw(0); }); });
    sR = slider("clR", function (v) { setR(v); s.draw(0); });
    sT = seg("clT", function (v) { var i = +v; if (i === 2 && !on3) i = 0; setT(i); s.draw(0); });
    function set3(v) { on3 = v; $("clQ3w").hidden = !v; sT.btn("2").disabled = !v; if (!v && tgt === 2) setT(0); s.draw(0); }
    check("clOn3", set3);
    hook(cv, "_pre", function () { c = clone(D); tgt = 0; });
    draggable(cv, {
      hit: function (x, y, touch) {
        if (!geo) return null; var best = null, bd = touch ? 26 : 17;
        for (var i = 0; i < (on3 ? 3 : 2); i++) { var d = Math.hypot(geo.X(c[i].x) - x, geo.Y(c[i].y) - y); if (d < bd) { bd = d; best = { i: i }; } }
        return best;
      },
      grab: function (h) { setT(h.i); s.draw(0); },
      move: function (h, x, y) { c[h.i].x = (x - geo.ox) / geo.u; c[h.i].y = (geo.oy - y) / geo.u; apart(h.i); sR.show(r12()); s.draw(0); },
      key: function (dx, dy) { c[tgt].x += dx * 0.05; c[tgt].y += dy * 0.05; apart(tgt); sR.show(r12()); s.draw(0); }
    });
    set3(false);
  })();

  // =====================================================================
  // 3) electric field of up to four charges, probe P, neutral points (x -3..3 m)
  (function () {
    var cv = $("efStage"); if (!cv) return;
    var D = [{ x: -1, y: 0, q: 2 }, { x: 1, y: 0, q: -2 }], SPOTS = [[0, -1.2], [-2, 1.2], [2, -1.2], [0, 1.6], [-2, -1.2], [2, 1.2]];
    var c = clone(D), P = { x: 0, y: 1 }, sel = 0, each = true, neu = true, geo = null, cache = { key: "", pts: [] }, BX = 2.9, BY = 2;
    var sQ, sX, sY;
    function E(x, y) {
      var ex = 0, ey = 0;
      for (var i = 0; i < c.length; i++) { var dx = x - c[i].x, dy = y - c[i].y, r2 = Math.max(dx * dx + dy * dy, 4e-4), r = Math.sqrt(r2), e = K * c[i].q * 1e-6 / (r2 * r); ex += e * dx; ey += e * dy; }
      return [ex, ey];
    }
    function neutrals() {
      var key = JSON.stringify(c); if (key === cache.key) return cache.pts;
      var nx = 57, ny = 35, x0 = -3.5, x1 = 3.5, y0 = -2.2, y1 = 2.2, mag = [], i, j, out = [];
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var e = E(x0 + (x1 - x0) * i / (nx - 1), y0 + (y1 - y0) * j / (ny - 1)); mag.push(Math.hypot(e[0], e[1])); }
      for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) {
        var m = mag[j * nx + i], lo = true;
        for (var a = -1; a <= 1 && lo; a++) for (var b = -1; b <= 1; b++) if ((a || b) && mag[(j + b) * nx + i + a] < m) { lo = false; break; }
        if (!lo) continue;
        var x = x0 + (x1 - x0) * i / (nx - 1), y = y0 + (y1 - y0) * j / (ny - 1);
        for (var k = 0; k < 50; k++) {
          var f = E(x, y), h = 1e-5, fx = E(x + h, y), fy = E(x, y + h), A = (fx[0] - f[0]) / h, B = (fy[0] - f[0]) / h, C2 = (fx[1] - f[1]) / h, D2 = (fy[1] - f[1]) / h, det = A * D2 - B * C2;
          if (!det) break;
          var dx = (D2 * f[0] - B * f[1]) / det, dy = (-C2 * f[0] + A * f[1]) / det, st = Math.hypot(dx, dy);
          if (st > 0.2) { dx *= 0.2 / st; dy *= 0.2 / st; }
          x -= dx; y -= dy; if (st < 1e-9) break;
        }
        var ok = Math.abs(x) <= 3.05 && Math.abs(y) <= 2.2, sc = 0, ff = E(x, y);
        c.forEach(function (o) { var r2 = (x - o.x) * (x - o.x) + (y - o.y) * (y - o.y); if (r2 < 0.02) ok = false; sc += K * Math.abs(o.q) * 1e-6 / Math.max(r2, 1e-6); });
        if (ok && Math.hypot(ff[0], ff[1]) < 1e-6 * sc && !out.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 0.05; })) out.push([x, y]);
      }
      cache = { key: key, pts: out }; return out;
    }
    function trace(x, y, dir) {
      var pts = [[x, y]];
      for (var k = 0; k < 520; k++) {
        var e = E(x, y), m = Math.hypot(e[0], e[1]); if (!m) break;
        var mxp = x + dir * 0.0175 * e[0] / m, myp = y + dir * 0.0175 * e[1] / m, e2 = E(mxp, myp), m2 = Math.hypot(e2[0], e2[1]); if (!m2) break;
        x += dir * 0.035 * e2[0] / m2; y += dir * 0.035 * e2[1] / m2; pts.push([x, y]);
        if (Math.abs(x) > 3.6 || Math.abs(y) > 2.6) return { pts: pts, end: -1 };
        for (var i = 0; i < c.length; i++) if (k > 3 && Math.hypot(x - c[i].x, y - c[i].y) < 0.09) return { pts: pts, end: i };
      }
      return { pts: pts, end: -1 };
    }
    var s = sim(cv, function () {
      var cc = fit(cv, 0.74), g = cc.g, W = cc.w, H = cc.h, u = W / 6.1, ox = W / 2, oy = H / 2;
      function X(x) { return ox + x * u; } function Y(y) { return oy - y * u; }
      geo = { X: X, Y: Y, u: u, ox: ox, oy: oy };
      grid(g, X, Y, -3, 3, -2.2, 2.2, 1);
      var anyPos = c.some(function (o) { return o.q > 0; });
      c.forEach(function (o, i) {
        if (!o.q) return; var pos = o.q > 0;
        if (!pos && anyPos && c.filter(function (z) { return z.q > 0; }).reduce(function (s2, z) { return s2 + z.q; }, 0) >= -c.filter(function (z) { return z.q < 0; }).reduce(function (s2, z) { return s2 + z.q; }, 0)) return;
        var n = Math.max(6, Math.min(16, Math.round(Math.abs(o.q) * 4)));
        for (var k = 0; k < n; k++) {
          var a = (k + 0.5) / n * TAU, tr = trace(o.x + 0.1 * Math.cos(a), o.y + 0.1 * Math.sin(a), pos ? 1 : -1);
          if (!pos && tr.end >= 0 && c[tr.end].q > 0) continue;
          g.strokeStyle = "#A8B4C6"; g.lineWidth = 1.3; g.beginPath();
          tr.pts.forEach(function (v, j) { if (j) g.lineTo(X(v[0]), Y(v[1])); else g.moveTo(X(v[0]), Y(v[1])); }); g.stroke();
          var j = Math.min(Math.floor(tr.pts.length * 0.4), 24);
          if (j > 0 && j + 1 < tr.pts.length) { var A = tr.pts[j], B = tr.pts[j + 1]; if (!pos) { var T2 = A; A = B; B = T2; } var an = Math.atan2(Y(B[1]) - Y(A[1]), X(B[0]) - X(A[0])); arrow(g, X(A[0]) - 5 * Math.cos(an), Y(A[1]) - 5 * Math.sin(an), X(A[0]) + 5 * Math.cos(an), Y(A[1]) + 5 * Math.sin(an), "#7C8CA3", 1.2); }
        }
      });
      var NP = neu ? neutrals() : [];
      NP.forEach(function (p) { var x = X(p[0]), y = Y(p[1]); dot(g, x, y, 9, "rgba(255,255,255,0.9)"); line(g, x - 6, y - 6, x + 6, y + 6, INK, 2.5); line(g, x - 6, y + 6, x + 6, y - 6, INK, 2.5); });
      var on = c.some(function (o) { return Math.hypot(P.x - o.x, P.y - o.y) < 0.15; }), e = E(P.x, P.y), m = Math.hypot(e[0], e[1]);
      if (!on && m > 0) {
        var parts = c.map(function (o, i) { var dx = P.x - o.x, dy = P.y - o.y, r2 = dx * dx + dy * dy, r = Math.sqrt(r2), f = K * o.q * 1e-6 / (r2 * r); return [f * dx, f * dy, i]; });
        var mx = Math.max.apply(null, parts.map(function (p) { return Math.hypot(p[0], p[1]); }).concat([m])), sc = Math.min(70, u * 0.9) / mx, px = X(P.x), py = Y(P.y);
        if (each && c.length > 1) parts.forEach(function (p) { if (p[0] || p[1]) arrow(g, px, py, px + p[0] * sc, py - p[1] * sc, SRC[p[2] % 4], 2.2, [5, 4]); });
        if (m * sc > 3) arrow(g, px, py, px + e[0] * sc, py - e[1] * sc, GREEN, 4);
      }
      c.forEach(function (o, i) { if (i === sel) ring(g, X(o.x), Y(o.y), 17, GOLD, 3); charge(g, X(o.x), Y(o.y), o.q, 12); tag(g, "q" + sub(i + 1), X(o.x) + 15, Y(o.y) + 22, c.length > 1 && each ? SRC[i % 4] : INK, "left", BOLD); });
      dot(g, X(P.x), Y(P.y), 7, GOLD); ring(g, X(P.x), Y(P.y), 7, INK, 1.5); if (sel === "P") ring(g, X(P.x), Y(P.y), 13, GOLD, 3);
      tag(g, "P", X(P.x) - 10, Y(P.y) - 10, INK, "right", BOLD);
      setRead("efE", null, on ? "—" : num(m) + " N/C");
      setRead("efD", null, on ? "P อยู่บนประจุ" : m < 1e-6 * K * 1e-6 ? "ไม่มีทิศ (สนามเป็นศูนย์)" : deg(e[0], e[1]));
      setRead("efN", null, !neu ? "ซ่อนอยู่" : !NP.length ? "ไม่มีในกรอบภาพ" : NP.length === 1 ? "(" + NP[0][0].toFixed(2) + ", " + NP[0][1].toFixed(2) + ") m" : NP.length + " จุด (ดู ×)");
      var st = sel === "P" ? "ตัวที่เลือก: จุด P" : "ตัวที่เลือก: q" + sub(sel + 1) + " = " + num(c[sel].q) + " μC";
      $("efSelT").textContent = st + " · มีประจุ " + c.length + " ตัว (สูงสุด 4)";
      $("efAddP").disabled = $("efAddN").disabled = c.length >= 4; $("efDel").disabled = c.length <= 1 || sel === "P";
    });
    function selectQ(i) { sel = i; if (i !== "P") sQ.show(c[i].q); }
    function add(q) {
      if (c.length >= 4) return;
      var spot = SPOTS.filter(function (p) { return !c.some(function (o) { return Math.hypot(o.x - p[0], o.y - p[1]) < 0.6; }) && Math.hypot(P.x - p[0], P.y - p[1]) > 0.4; })[0] || [0, -1.5];
      c.push({ x: spot[0], y: spot[1], q: q }); selectQ(c.length - 1); s.draw(0);
    }
    sQ = slider("efQ", function (v) { if (sel !== "P" && c[sel]) c[sel].q = v; s.draw(0); });
    sX = slider("efX", function (v) { P.x = v; s.draw(0); });
    sY = slider("efY", function (v) { P.y = v; s.draw(0); });
    check("efEach", function (v) { each = v; s.draw(0); });
    check("efNeu", function (v) { neu = v; s.draw(0); });
    button("efAddP", function () { add(1); });
    button("efAddN", function () { add(-1); });
    button("efDel", function () { if (sel === "P" || c.length <= 1) return; c.splice(sel, 1); selectQ(0); s.draw(0); });
    hook(cv, "_pre", function () { c = clone(D); sel = 0; });
    hook(cv, "_post", function () { selectQ(0); s.draw(0); });
    function clampP(o) { o.x = Math.max(-BX, Math.min(BX, o.x)); o.y = Math.max(-BY, Math.min(BY, o.y)); }
    draggable(cv, {
      hit: function (x, y, touch) {
        if (!geo) return null; var best = null, bd = touch ? 26 : 16, d = Math.hypot(geo.X(P.x) - x, geo.Y(P.y) - y);
        if (d < bd) { bd = d; best = { p: true }; }
        c.forEach(function (o, i) { var dd = Math.hypot(geo.X(o.x) - x, geo.Y(o.y) - y); if (dd < bd) { bd = dd; best = { i: i }; } });
        return best;
      },
      grab: function (h) { selectQ(h.p ? "P" : h.i); s.draw(0); },
      move: function (h, x, y) {
        var o = h.p ? P : c[h.i]; o.x = (x - geo.ox) / geo.u; o.y = (geo.oy - y) / geo.u; clampP(o);
        if (h.p) { sX.show(P.x); sY.show(P.y); } s.draw(0);
      },
      tap: function (x, y) { P.x = (x - geo.ox) / geo.u; P.y = (geo.oy - y) / geo.u; clampP(P); sX.show(P.x); sY.show(P.y); selectQ("P"); s.draw(0); },
      key: function (dx, dy) { var o = sel === "P" ? P : c[sel]; o.x += dx * 0.1; o.y += dy * 0.1; clampP(o); if (sel === "P") { sX.show(P.x); sY.show(P.y); } s.draw(0); }
    });
    selectQ(0); s.draw(0);
  })();

  // =====================================================================
  // 4) charged particle between parallel plates (top plate +), plates 10 cm long
  (function () {
    var cv = $("pmStage"); if (!cv) return;
    var p = { m: 1, z: -1, V: 100, d: 4, v0: 10, start: "mid" }, L = 0.10, sol = null, sP, sM, sZ, busy = false;
    function solve() {
      // y axis points up and the field points down (top plate +), so F_y = -qE and a_y = -qE/m
      var q = p.z * E0, m = p.m * ME, d = p.d / 100, E = p.V / d, a = -q * E / m, v = p.v0 * 1e6;
      var y0 = p.start === "plate" && a !== 0 ? (a > 0 ? -d / 2 : d / 2) : 0;
      var tHit = a > 0 ? Math.sqrt(2 * (d / 2 - y0) / a) : a < 0 ? Math.sqrt(2 * (y0 + d / 2) / -a) : Infinity, tX = v > 0 ? L / v : Infinity, t = Math.min(tHit, tX);
      var vy = isFinite(t) ? a * t : 0, dy = isFinite(t) ? 0.5 * a * t * t : 0;
      return { q: q, m: m, d: d, E: E, a: a, v: v, y0: y0, tHit: tHit, tX: tX, t: t, vy: vy, vf: Math.hypot(v, vy), dy: dy, hit: tHit < tX };
    }
    var s = sim(cv, function (t) {
      var cc = fit(cv, 0.82), g = cc.g, W = cc.w, H = cc.h, S = sol = solve(), i;
      var sc = Math.min((W - 44) / L, (H - 78) / 0.10), x0 = (W - L * sc) / 2, x1 = x0 + L * sc, cy = H / 2 + 4, yt = cy - S.d / 2 * sc, yb = cy + S.d / 2 * sc;
      g.fillStyle = RED; g.fillRect(x0, yt - 8, x1 - x0, 8); g.fillStyle = BLUE; g.fillRect(x0, yb, x1 - x0, 8);
      for (i = 0; i < 5; i++) { var xx = x0 + (i + 0.5) * (x1 - x0) / 5; text(g, "+", xx, yt - 11, RED, "center", BOLD); text(g, "−", xx, yb + 22, BLUE, "center", BOLD); }
      if (yb - yt > 24 && p.V > 0) for (i = 0; i < 4; i++) { var xa = x0 + (i + 0.5) * (x1 - x0) / 4; g.globalAlpha = 0.35; arrow(g, xa, yt + 4, xa, yb - 4, MUTED, 1.5); g.globalAlpha = 1; }
      text(g, "ΔV = " + num(p.V) + " V", x0, 16, INK, "left", BOLD); text(g, "d = " + num(p.d) + " cm", x1, 16, INK, "right", BOLD);
      text(g, "L = 10 cm", (x0 + x1) / 2, H - 6, MUTED, "center");
      function pos(tt) { return [x0 + S.v * tt * sc, cy - (S.y0 + 0.5 * S.a * tt * tt) * sc]; }
      var moves = isFinite(S.t) && S.t > 0;
      if (moves) {
        g.setLineDash([5, 4]); g.strokeStyle = GREEN; g.lineWidth = 2; g.beginPath();
        for (i = 0; i <= 80; i++) { var q2 = pos(S.t * i / 80); if (i) g.lineTo(q2[0], q2[1]); else g.moveTo(q2[0], q2[1]); }
        g.stroke(); g.setLineDash([]);
        if (!S.hit) { var e1 = pos(S.t), e2 = pos(S.t * 0.98); arrow(g, e1[0], e1[1], e1[0] + (e1[0] - e2[0]) * 3, e1[1] + (e1[1] - e2[1]) * 3, GREEN, 2); }
      }
      var f = reduce ? 1 : Math.min(1, (t * 0.45) % 1.3), w = moves ? pos(S.t * f) : pos(0);
      if (p.z) {
        var dirF = S.a > 0 ? -1 : S.a < 0 ? 1 : 0;
        if (dirF) { arrow(g, w[0], w[1] + dirF * 11, w[0], w[1] + dirF * 38, "#0F766E", 3); text(g, "F", w[0] + 8, w[1] + dirF * 28 + 4, "#0F766E", "left", BOLD); }
      }
      charge(g, w[0], w[1], p.z, 9);
      if (S.v > 0 && f < 0.05 || (reduce && S.v > 0)) { var s0 = pos(0); arrow(g, s0[0] + 2, s0[1], s0[0] + 30, s0[1], INK, 2); text(g, "v₀", s0[0] + 16, s0[1] - 8, INK, "center"); }
      var out = !moves ? (p.z === 0 ? "ไม่มีแรง ไม่เคลื่อนที่ (v₀ = 0)" : "อยู่นิ่ง (ไม่มีสนาม และ v₀ = 0)") : S.hit ? (S.a > 0 ? "ชนแผ่นบวก (บน)" : "ชนแผ่นลบ (ล่าง)") : "ลอดออกจากแผ่นได้";
      if (p.z && !moves && S.v === 0 && S.a === 0) out = "ไม่มีสนาม และ v₀ = 0 จึงอยู่นิ่ง";
      setRead("pmT", null, moves ? num(S.t) + " s" : "—");
      setRead("pmVf", null, moves ? num(S.vf) + " m/s" : "0");
      setRead("pmY", null, moves ? num(Math.abs(S.dy) * 100) + " cm " + (S.dy > 0 ? "ขึ้น" : S.dy < 0 ? "ลง" : "") : "0");
      setRead("pmH", null, out);
      var W2 = 0.5 * S.m * S.vy * S.vy;
      $("pmNote").textContent = "E = ΔV/d = " + num(S.E) + " V/m · ความเร่ง " + num(Math.abs(S.a)) + " m/s² · งานของสนาม = ΔEk = " + num(W2) + " J" + (p.z ? " (= |q|·E·Δy)" : "");
    });
    s.anim = true;
    function preset() { var e = p.m === 1 && p.z === -1, pr = p.m === 1836 && p.z === 1; sP.mark(e ? "e" : pr ? "p" : "c"); }
    sP = seg("pmP", function (v) {
      if (v === "e") { busy = true; sM.set(1); sZ.set(-1); busy = false; } else if (v === "p") { busy = true; sM.set(1836); sZ.set(1); busy = false; }
      if (v !== "c") preset(); s.t = 0; s.draw(0);
    });
    sM = slider("pmM", function (v) { p.m = Math.max(1, v); if (!busy && sP) preset(); s.t = 0; s.draw(0); });
    sZ = slider("pmZ", function (v) { p.z = Math.round(v); if (!busy && sP) preset(); s.t = 0; s.draw(0); });
    slider("pmV", function (v) { p.V = v; s.t = 0; s.draw(0); });
    slider("pmD", function (v) { p.d = v; s.t = 0; s.draw(0); });
    slider("pmS", function (v) { p.v0 = v; s.t = 0; s.draw(0); });
    seg("pmStart", function (v) { p.start = v; s.t = 0; s.draw(0); });
    window.__ch13pm = function () { return solve(); };
  })();

  // =====================================================================
  // 5) potential of two charges, equipotentials, work from A to B
  (function () {
    var cv = $("vpStage"); if (!cv) return;
    var D = [{ x: -1, y: 0, q: 3 }, { x: 1, y: 0, q: -3 }], DA = { x: -2, y: 1 }, DB = { x: 2, y: 1 };
    var c = clone(D), A = { x: DA.x, y: DA.y }, B = { x: DB.x, y: DB.y }, qt = 1, which = "A", lines = true, geo = null, sX, sY, sPick, BX = 2.9, BY = 2;
    var LEV = [1, 2, 4, 8, 16, 32, 64, 128, 256].map(function (v) { return v * 1000; });
    function V(x, y) { var v = 0; c.forEach(function (o) { v += K * o.q * 1e-6 / Math.max(0.03, Math.hypot(x - o.x, y - o.y)); }); return v; }
    var s = sim(cv, function () {
      var cc = fit(cv, 0.74), g = cc.g, W = cc.w, H = cc.h, u = W / 6.1, ox = W / 2, oy = H / 2;
      function X(x) { return ox + x * u; } function Y(y) { return oy - y * u; }
      geo = { X: X, Y: Y, u: u, ox: ox, oy: oy };
      grid(g, X, Y, -3, 3, -2.2, 2.2, 1);
      if (lines) {
        var nx = 96, ny = Math.round(nx * H / W), vals = [], i, j, xs = function (i) { return (i / nx * W - ox) / u; }, ys = function (j) { return (oy - j / ny * H) / u; };
        for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) vals.push(V(xs(i), ys(j)));
        var lev = LEV.concat(LEV.map(function (v) { return -v; }));
        if (c[0].q * c[1].q < 0) lev.push(0);
        lev.forEach(function (L) {
          g.strokeStyle = L > 0 ? "rgba(192,51,111,0.75)" : L < 0 ? "rgba(37,99,235,0.75)" : "#334155"; g.lineWidth = L === 0 ? 1.6 : 1.3;
          if (L === 0) g.setLineDash([5, 4]);
          g.beginPath();
          for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
            var v = [vals[j * (nx + 1) + i], vals[j * (nx + 1) + i + 1], vals[(j + 1) * (nx + 1) + i + 1], vals[(j + 1) * (nx + 1) + i]];
            var P0 = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
            for (var k = 0; k < 4; k++) { var a = v[k] - L, b = v[(k + 1) % 4] - L; if ((a < 0) !== (b < 0)) { var t = a / (a - b), p0 = P0[k], p1 = P0[(k + 1) % 4]; pts.push([(p0[0] + (p1[0] - p0[0]) * t) * W / nx, (p0[1] + (p1[1] - p0[1]) * t) * H / ny]); } }
            if (pts.length >= 2) { g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); }
            if (pts.length === 4) { g.moveTo(pts[2][0], pts[2][1]); g.lineTo(pts[3][0], pts[3][1]); }
          }
          g.stroke(); g.setLineDash([]);
        });
      }
      arrow(g, X(A.x), Y(A.y), X(B.x), Y(B.y), "#475569", 1.8, [6, 4]);
      c.forEach(function (o, i) { charge(g, X(o.x), Y(o.y), o.q, 12); tag(g, "q" + sub(i + 1), X(o.x), Y(o.y) + 28, INK, "center", BOLD); });
      [[A, "A"], [B, "B"]].forEach(function (pp) { var o = pp[0]; dot(g, X(o.x), Y(o.y), 8, GOLD); ring(g, X(o.x), Y(o.y), 8, INK, 1.5); if (which === pp[1]) ring(g, X(o.x), Y(o.y), 14, GOLD, 3); tag(g, pp[1], X(o.x) + 12, Y(o.y) - 10, INK, "left", BOLD); });
      var va = V(A.x, A.y), vb = V(B.x, B.y), w = qt * 1e-6 * (va - vb);
      setRead("vpVA", null, num(va) + " V"); setRead("vpVB", null, num(vb) + " V");
      setRead("vpW", null, num(w) + " J"); setRead("vpU", null, num(-w) + " J");
    });
    function sync() { var o = which === "A" ? A : B; sX.show(o.x); sY.show(o.y); }
    slider("vpQ1", function (v) { c[0].q = v; s.draw(0); });
    slider("vpQ2", function (v) { c[1].q = v; s.draw(0); });
    slider("vpQt", function (v) { qt = v; s.draw(0); });
    sPick = seg("vpPick", function (v) { which = v; sync(); s.draw(0); });
    sX = slider("vpX", function (v) { (which === "A" ? A : B).x = v; s.draw(0); });
    sY = slider("vpY", function (v) { (which === "A" ? A : B).y = v; s.draw(0); });
    check("vpLines", function (v) { lines = v; s.draw(0); });
    hook(cv, "_pre", function () { c = clone(D); A = { x: DA.x, y: DA.y }; B = { x: DB.x, y: DB.y }; which = "A"; });
    hook(cv, "_post", function () { sync(); s.draw(0); });
    function clampP(o) { o.x = Math.max(-BX, Math.min(BX, o.x)); o.y = Math.max(-BY, Math.min(BY, o.y)); }
    draggable(cv, {
      hit: function (x, y, touch) {
        if (!geo) return null; var best = null, bd = touch ? 26 : 16;
        [[A, "A"], [B, "B"]].concat(c.map(function (o, i) { return [o, i]; })).forEach(function (pp) { var d = Math.hypot(geo.X(pp[0].x) - x, geo.Y(pp[0].y) - y); if (d < bd) { bd = d; best = pp[1]; } });
        return best === null ? null : { k: best };
      },
      grab: function (h) { if (h.k === "A" || h.k === "B") { which = h.k; sPick.mark(h.k); sync(); } s.draw(0); },
      move: function (h, x, y) { var o = h.k === "A" ? A : h.k === "B" ? B : c[h.k]; o.x = (x - geo.ox) / geo.u; o.y = (geo.oy - y) / geo.u; clampP(o); if (typeof h.k === "string") sync(); s.draw(0); },
      key: function (dx, dy) { var o = which === "A" ? A : B; o.x += dx * 0.1; o.y += dy * 0.1; clampP(o); sync(); s.draw(0); }
    });
    sync(); s.draw(0);
    window.__ch13vp = function (x, y) { return V(x, y); };
  })();

  // =====================================================================
  // 6) RC charging and discharging
  (function () {
    var cv = $("cpStage"); if (!cv) return;
    var p = { R: 1000, C: 1000, V: 6, on: true, v0: 0, t: 0, ph: 0 };
    function tau() { return p.R * p.C * 1e-6; }
    function target() { return p.on ? p.V : 0; }
    function vc(t) { return target() + (p.v0 - target()) * Math.exp(-t / tau()); }
    function restart() { p.v0 = vc(p.t); p.t = reduce ? 6 * tau() : 0; }
    var s = sim(cv, function () {
      var cc = fit(cv, 1.0), g = cc.g, W = cc.w, H = cc.h, T = tau(), v = vc(p.t), I = Math.abs(target() - v) / p.R, I0 = Math.max(Math.abs(target() - p.v0) / p.R, 1e-12), i;
      // circuit: capacitor on the top wire, resistor on the top right, battery or bulb on the bottom wire
      var L = 26, Rr = W - 26, top = 40, bot = H * 0.4, cx = W * 0.32, rx = W * 0.68, bx = W / 2;
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
      g.moveTo(cx - 7, top); g.lineTo(L, top); g.lineTo(L, bot); g.lineTo(bx - 14, bot);
      g.moveTo(bx + 14, bot); g.lineTo(Rr, bot); g.lineTo(Rr, top); g.lineTo(rx + 22, top);
      g.moveTo(rx - 22, top); g.lineTo(cx + 7, top); g.stroke();
      g.beginPath(); for (i = 0; i <= 8; i++) { var zx = rx - 22 + i * 44 / 8, zy = top + (i === 0 || i === 8 ? 0 : (i % 2 ? -7 : 7)); if (i) g.lineTo(zx, zy); else g.moveTo(zx, zy); } g.stroke();
      text(g, "R = " + num(p.R) + " Ω", rx, top - 14, INK, "center", BOLD);
      line(g, cx - 7, top - 18, cx - 7, top + 18, INK, 4); line(g, cx + 7, top - 18, cx + 7, top + 18, INK, 4);
      text(g, "C", cx, top - 24, INK, "center", BOLD);
      var nq = Math.round(Math.min(1, Math.abs(v) / 12) * 5);
      for (i = 0; i < nq; i++) { dot(g, cx - 14, top - 14 + i * 7, 3, RED); dot(g, cx + 14, top - 14 + i * 7, 3, BLUE); }
      if (nq) { text(g, "+", cx - 22, top + 30, RED, "center", BOLD); text(g, "−", cx + 22, top + 30, BLUE, "center", BOLD); }
      if (p.on) {
        line(g, bx - 6, bot - 14, bx - 6, bot + 14, RED, 2.5); line(g, bx + 6, bot - 8, bx + 6, bot + 8, RED, 5); line(g, bx - 14, bot, bx - 6, bot, INK, 2.5); line(g, bx + 6, bot, bx + 14, bot, INK, 2.5);
        text(g, "แบตเตอรี่ " + num(p.V) + " V", bx, bot + 30, RED, "center", BOLD);
      } else {
        var br = Math.min(1, I / I0);
        dot(g, bx, bot, 20, "rgba(253,230,138," + (0.9 * br) + ")"); dot(g, bx, bot, 12, br > 0.05 ? "rgba(251,191,36," + (0.35 + 0.65 * br) + ")" : "#fff"); ring(g, bx, bot, 12, INK, 2);
        line(g, bx - 8, bot - 8, bx + 8, bot + 8, INK, 1.5); line(g, bx - 8, bot + 8, bx + 8, bot - 8, INK, 1.5); line(g, bx - 14, bot, bx - 12, bot, INK, 2.5); line(g, bx + 12, bot, bx + 14, bot, INK, 2.5);
        text(g, "หลอดไฟ", bx, bot + 34, INK, "center", BOLD);
      }
      // moving electrons, speed follows the current
      if (I / I0 > 0.02) {
        var per = 2 * (Rr - L) + 2 * (bot - top), ph = p.ph;
        for (i = 0; i < 12; i++) {
          var d = ((i / 12 + ph) % 1 + 1) % 1 * per, x, y;
          if (d < Rr - L) { x = L + d; y = top; } else if (d < Rr - L + bot - top) { x = Rr; y = top + d - (Rr - L); } else if (d < 2 * (Rr - L) + bot - top) { x = Rr - (d - (Rr - L) - (bot - top)); y = bot; } else { x = L; y = bot - (d - 2 * (Rr - L) - (bot - top)); }
          if (y === top && Math.abs(x - cx) < 12) continue;
          if (y === bot && Math.abs(x - bx) < 16) continue;
          dot(g, x, y, 3, BLUE);
        }
      }
      // graph of ΔV against time, 0..5τ
      var gx = 40, gr = W - 12, gt = H * 0.6, gb = H - 26, vmax = 12;
      text(g, "ΔV (V)", gx, gt - 12, INK, "left", BOLD);
      var rate = 5 * T / 6, sp = rate < 1 ? "ภาพช้าลง ×" + num(1 / rate, 2) : "ภาพเร็วขึ้น ×" + num(rate, 2);
      text(g, sp, gr, gt - 12, MUTED, "right");
      line(g, gx, gb, gr, gb, MUTED, 1.5); line(g, gx, gb, gx, gt, MUTED, 1.5);
      [0, 6, 12].forEach(function (vv) { var yy = gb - vv / vmax * (gb - gt); text(g, String(vv), gx - 5, yy + 4, MUTED, "right"); line(g, gx - 3, yy, gx, yy, MUTED, 1); });
      for (i = 1; i <= 5; i++) { var tx = gx + i / 5 * (gr - gx); line(g, tx, gb, tx, gb + 4, MUTED, 1); text(g, i === 1 ? "τ" : i + "τ", tx, gb + 17, MUTED, "center"); }
      function Yv(vv) { return gb - vv / vmax * (gb - gt); }
      g.strokeStyle = "rgba(37,99,235,0.3)"; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.beginPath();
      for (i = 0; i <= 100; i++) { var tt = 5 * T * i / 100; if (i) g.lineTo(gx + i / 100 * (gr - gx), Yv(vc(tt))); else g.moveTo(gx, Yv(vc(0))); }
      g.stroke(); g.setLineDash([]);
      var tEnd = Math.min(p.t, 5 * T), n = Math.max(1, Math.round(100 * tEnd / (5 * T)));
      g.strokeStyle = BLUE; g.lineWidth = 2.5; g.beginPath();
      for (i = 0; i <= n; i++) { var t2 = tEnd * i / n; if (i) g.lineTo(gx + t2 / (5 * T) * (gr - gx), Yv(vc(t2))); else g.moveTo(gx, Yv(vc(0))); }
      g.stroke(); dot(g, gx + tEnd / (5 * T) * (gr - gx), Yv(vc(tEnd)), 5, BLUE);
      var Q = p.C * 1e-6 * v;
      setRead("cpV", null, num(v) + " V"); setRead("cpQ", null, num(Q * 1e6) + " μC");
      setRead("cpI", null, num(I * 1000) + " mA"); setRead("cpU", null, num(0.5 * p.C * 1e-6 * v * v * 1000) + " mJ"); setRead("cpT", null, num(T) + " s");
    });
    s.anim = true;
    s.step = function (dt) { var T = tau(); if (p.t < 6 * T) p.t = Math.min(6 * T, p.t + dt * 5 * T / 6); var I = Math.abs(target() - vc(p.t)) / p.R, I0 = Math.max(Math.abs(target() - p.v0) / p.R, 1e-12); p.ph += (p.on ? -1 : 1) * dt * 0.35 * Math.min(1, I / I0); };
    slider("cpR", function (v) { restart(); p.R = v; s.draw(0); });
    slider("cpC", function (v) { restart(); p.C = v; s.draw(0); });
    slider("cpB", function (v) { restart(); p.V = v; s.draw(0); });
    seg("cpSw", function (v) { restart(); p.on = v === "1"; s.draw(0); });
    hook(cv, "_pre", function () { p.v0 = 0; p.t = 0; p.on = true; });
    hook(cv, "_post", function () { p.v0 = 0; p.t = reduce ? 6 * tau() : 0; s.draw(0); });
    p.v0 = 0; p.t = reduce ? 6 * tau() : 0;
    var pa = 100, pd = 1;
    function pp() { var Cp = 8.85e-12 * pa * 1e-4 / (pd * 1e-3); $("cpPP").textContent = "C = ε₀A/d = " + num(Cp * 1e12) + " pF (อากาศคั่น ε₀ = 8.85×10⁻¹² F/m) เล็กกว่าตัวเก็บประจุในวงจรนี้มาก ตัวจริงจึงใช้แผ่นบางม้วนหรือพับซ้อนกันและใช้ฉนวนพิเศษ"; }
    slider("cpA", function (v) { pa = v; pp(); });
    slider("cpG", function (v) { pd = v; pp(); });
    window.__ch13cp = function () { return { v: vc(p.t), tau: tau(), t: p.t }; };
  })();

  // =====================================================================
  // 7) series, parallel and mixed capacitor circuits with a table of Q, ΔV, U
  (function () {
    var cv = $("csStage"); if (!cv) return;
    var p = { top: "m1", n: 3, c: [6, 2, 4, 3], V: 12 };
    function tree() {
      var L = function (i) { return { t: "c", i: i }; }, S = function () { return { t: "s", k: [].slice.call(arguments) }; }, Pp = function () { return { t: "p", k: [].slice.call(arguments) }; };
      var idx = []; for (var i = 0; i < p.n; i++) idx.push(L(i));
      return { s: { t: "s", k: idx }, p: { t: "p", k: idx }, m1: S(L(0), Pp(L(1), L(2))), m2: Pp(S(L(0), L(1)), L(2)), m3: S(Pp(L(0), L(1)), Pp(L(2), L(3))), m4: Pp(S(L(0), L(1)), S(L(2), L(3))) }[p.top];
    }
    function count() { return p.top === "s" || p.top === "p" ? p.n : p.top === "m1" || p.top === "m2" ? 3 : 4; }
    function eq(b) { if (b.t === "c") return p.c[b.i]; var v = b.k.map(eq); return b.t === "p" ? v.reduce(function (a, x) { return a + x; }, 0) : 1 / v.reduce(function (a, x) { return a + 1 / x; }, 0); }
    function assign(b, V, out) { if (b.t === "c") { out[b.i] = { C: p.c[b.i], V: V, Q: p.c[b.i] * V }; return; } if (b.t === "p") b.k.forEach(function (k) { assign(k, V, out); }); else { var Q = eq(b) * V; b.k.forEach(function (k) { assign(k, Q / eq(k), out); }); } }
    var LW = 66, LH = 70, PAD = 16, GAP = 6;
    function size(b) { if (b.t === "c") return [LW, LH]; var z = b.k.map(size); return b.t === "s" ? [z.reduce(function (a, v) { return a + v[0]; }, 0), Math.max.apply(null, z.map(function (v) { return v[1]; }))] : [Math.max.apply(null, z.map(function (v) { return v[0]; })) + 2 * PAD, z.reduce(function (a, v) { return a + v[1]; }, 0) + GAP * (z.length - 1)]; }
    function draw(g, b, x, y, res) { // y is the centre line, block spans x..x+w
      var z = size(b);
      if (b.t === "c") {
        var m = x + z[0] / 2;
        line(g, x, y, m - 6, y, INK, 2.5); line(g, m + 6, y, x + z[0], y, INK, 2.5);
        line(g, m - 6, y - 15, m - 6, y + 15, INK, 4); line(g, m + 6, y - 15, m + 6, y + 15, INK, 4);
        text(g, "C" + sub(b.i + 1), m, y - 21, INK, "center", BOLD); text(g, num(p.c[b.i]) + " μF", m, y + 31, "#475569", "center");
        return;
      }
      if (b.t === "s") { var cx = x; b.k.forEach(function (k) { var w = size(k)[0]; draw(g, k, cx, y, res); cx += w; }); return; }
      var cy = y - z[1] / 2, ys = [];
      b.k.forEach(function (k) {
        var s2 = size(k), yc = cy + s2[1] / 2; ys.push(yc);
        line(g, x, yc, x + PAD + (z[0] - 2 * PAD - s2[0]) / 2, yc, INK, 2.5);
        draw(g, k, x + PAD + (z[0] - 2 * PAD - s2[0]) / 2, yc, res);
        line(g, x + PAD + (z[0] - 2 * PAD + s2[0]) / 2, yc, x + z[0], yc, INK, 2.5);
        cy += s2[1] + GAP;
      });
      line(g, x, ys[0], x, ys[ys.length - 1], INK, 2.5); line(g, x + z[0], ys[0], x + z[0], ys[ys.length - 1], INK, 2.5);
    }
    var s = sim(cv, function () {
      var b = tree(), z = size(b), w0 = cv.clientWidth || 300, ratio = (z[1] + 92) / w0, cc = fit(cv, Math.max(0.5, ratio)), g = cc.g, W = cc.w, H = cc.h;
      var Ceq = eq(b), res = []; assign(b, p.V, res);
      var x0 = (W - z[0]) / 2, yc = 16 + z[1] / 2, L = Math.max(8, x0 - 22), R = Math.min(W - 8, x0 + z[0] + 22), bot = H - 30, bx = W / 2;
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, yc); g.lineTo(L, yc); g.lineTo(L, bot); g.lineTo(bx - 6, bot); g.moveTo(bx + 6, bot); g.lineTo(R, bot); g.lineTo(R, yc); g.lineTo(x0 + z[0], yc); g.stroke();
      draw(g, b, x0, yc, res);
      line(g, bx - 6, bot - 14, bx - 6, bot + 14, RED, 2.5); line(g, bx + 6, bot - 8, bx + 6, bot + 8, RED, 5);
      text(g, num(p.V) + " V", bx + 16, bot + 22, RED, "left", BOLD);
      var Qt = Ceq * p.V, Ut = 0.5 * Ceq * p.V * p.V;
      setRead("csC", null, num(Ceq) + " μF"); setRead("csQ", null, num(Qt) + " μC"); setRead("csU", null, num(Ut) + " μJ");
      var rows = res.map(function (r, i) { return "<tr><th scope=\"row\">C" + sub(i + 1) + "</th><td>" + num(r.C) + "</td><td>" + num(r.Q) + "</td><td>" + num(r.V) + "</td><td>" + num(0.5 * r.Q * r.V) + "</td></tr>"; }).join("");
      $("csTab").innerHTML = "<thead><tr><th scope=\"col\">ตัว</th><th scope=\"col\">C (μF)</th><th scope=\"col\">Q (μC)</th><th scope=\"col\">ΔV (V)</th><th scope=\"col\">U (μJ)</th></tr></thead><tbody>" + rows +
        "<tr><th scope=\"row\">รวม</th><td>" + num(Ceq) + "</td><td>" + num(Qt) + "</td><td>" + num(p.V) + "</td><td>" + num(Ut) + "</td></tr></tbody>";
    });
    function vis() { var n = count(); for (var i = 1; i <= 4; i++) $("csW" + i).hidden = i > n; $("csNw").hidden = !(p.top === "s" || p.top === "p"); }
    seg("csTop", function (v) { p.top = v; vis(); s.draw(0); });
    seg("csN", function (v) { p.n = +v; vis(); s.draw(0); });
    [0, 1, 2, 3].forEach(function (i) { slider("csC" + (i + 1), function (v) { p.c[i] = v; s.draw(0); }); });
    slider("csV", function (v) { p.V = v; s.draw(0); });
    vis();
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
