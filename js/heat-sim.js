/* Chapter 16 simulations: heating curve of water, gas particles in a piston, work on a P-V graph,
   mixing hot water with cold water or ice until thermal equilibrium. */
(function () {
  "use strict";
  // a missing element (e.g. an old cached page) gets a detached stand-in so one sim cannot break the others
  var $ = function (id) { return document.getElementById(id) || document.createElement("output"); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", RED = "#c0336f", BLUE = "#2563EB", GOLD = "#D97706",
    HOT = "#DC2626", FONT = "Prompt, sans-serif";
  var CW = 4186, CI = 2100, CS = 2010, LF = 333000, LV = 2256000; // water, ice, steam (J/kg K) and latent heats (J/kg)
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var draws = [];
  function redrawAll() { draws.forEach(function (f) { f(); }); }
  var rz = 0;
  window.addEventListener("resize", function () {
    if (!rz) rz = requestAnimationFrame(function () { rz = 0; redrawAll(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawAll);

  // ---------- helpers (same as the chapter 15 file) ----------
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function stage(cv, ratio) {
    var st = { w: 0, h: 0, d: 0 };
    st.begin = function () {
      var w = cv.clientWidth || 300, d = Math.min(window.devicePixelRatio || 1, 2);
      var h = Math.round(w * (typeof ratio === "function" ? ratio(w) : ratio));
      if (w !== st.w || h !== st.h || d !== st.d) {
        cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + "px";
        st.w = w; st.h = h; st.d = d;
      }
      var g = cv.getContext("2d");
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash([]); g.globalAlpha = 1;
      return g;
    };
    return st;
  }
  function font(g, px, bold) { g.font = (bold ? "600 " : "") + px + "px " + FONT; }
  function txt(g, s, x, y, col, align, px, bold) {
    font(g, px || 12, bold); g.fillStyle = col || INK; g.textAlign = align || "left"; g.fillText(s, x, y);
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function pill(g, text, x, y, o) {
    o = o || {}; var px = o.px || 12; font(g, px, o.bold);
    var w = g.measureText(text).width + 12, h = px + 9;
    var bx = o.align === "left" ? x : o.align === "right" ? x - w : x - w / 2;
    if (o.clamp) bx = clamp(bx, o.clamp[0], o.clamp[1] - w);
    g.fillStyle = o.bg || "rgba(255,255,255,.93)"; rrect(g, bx, y - h / 2, w, h, h / 2); g.fill();
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = 1.5; g.stroke(); }
    g.fillStyle = o.col || INK; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(text, bx + 6, y + 1);
    g.textBaseline = "alphabetic";
    return { x: bx, y: y - h / 2, w: w, h: h };
  }
  function head(g, x, y, a, col, hs) {
    hs = hs || 9; g.fillStyle = col; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x - hs * Math.cos(a - 0.45), y - hs * Math.sin(a - 0.45));
    g.lineTo(x - hs * Math.cos(a + 0.45), y - hs * Math.sin(a + 0.45)); g.closePath(); g.fill();
  }
  function slider(id, cb, fmt) {
    var el = $(id), out = $(id + "o");
    function show(v) { out.textContent = fmt ? fmt(v) : String(v); }
    el.addEventListener("input", function () { show(+el.value); cb(+el.value, true); });
    show(+el.value); cb(+el.value, false);
    return { el: el, set: function (v) { el.value = v; show(v); }, show: show };
  }
  function seg(id, cb) {
    var all = document.querySelectorAll("#" + id + " button");
    Array.prototype.forEach.call(all, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(all, function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        cb(b.getAttribute("data-v"));
      });
    });
  }
  function looper(cv, step) {
    var c = { on: false, vis: true, last: 0, raf: 0 };
    function frame(t) {
      c.raf = 0;
      if (!c.on || !c.vis) { c.last = 0; return; }
      var dt = c.last ? Math.min(0.05, (t - c.last) / 1000) : 0; c.last = t;
      step(dt); kick();
    }
    function kick() { if (c.on && c.vis && !c.raf) c.raf = requestAnimationFrame(frame); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        c.vis = es[es.length - 1].isIntersecting; if (!c.vis) c.last = 0; kick();
      }).observe(cv);
    }
    c.set = function (on) { c.on = on; if (!on) c.last = 0; kick(); };
    return c;
  }
  function playBtn(id, onToggle) {
    var b = $(id), on = false;
    function set(v) { on = v; b.textContent = v ? "หยุด" : "เล่น"; b.setAttribute("aria-pressed", v ? "true" : "false"); }
    b.addEventListener("click", function () { set(!on); onToggle(on); });
    set(false);
    return { set: set, get: function () { return on; } };
  }
  // colour for a temperature: blue (cold) to red (hot)
  function tcol(T, light) {
    var k = clamp((T + 10) / 110, 0, 1), h = (215 + 145 * k) % 360;
    return "hsl(" + h.toFixed(0) + ",80%," + (light ? 72 : 55) + "%)";
  }

  // ---------- 1) heating curve: 1 kg-scaled ice at -20 C to steam at 120 C ----------
  (function () {
    var cv = document.getElementById("hcStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.84 : 0.55; });
    var PARTS = [
      { q: CI * 20, a: -20, b: 0, name: "น้ำแข็งร้อนขึ้น", col: "#3B82F6" },
      { q: LF, a: 0, b: 0, name: "กำลังหลอมเหลว", col: "#8B5CF6" },
      { q: CW * 100, a: 0, b: 100, name: "น้ำร้อนขึ้น", col: "#0891B2" },
      { q: LV, a: 100, b: 100, name: "กำลังเดือด", col: "#EA580C" },
      { q: CS * 20, a: 100, b: 120, name: "ไอน้ำร้อนขึ้น", col: "#64748B" }];
    var TOT = 0; PARTS.forEach(function (p) { TOT += p.q; });
    var s = { m: 1, P: 1000, pct: 30, tm: 0 }, pSl, btn, loop;
    function where(q) {
      var acc = 0;
      for (var i = 0; i < PARTS.length; i++) {
        var p = PARTS[i];
        if (q <= acc + p.q || i === PARTS.length - 1) { var f = clamp((q - acc) / p.q, 0, 1); return { i: i, f: f, T: p.a + (p.b - p.a) * f }; }
        acc += p.q;
      }
    }
    function draw() {
      var g = st.begin(), W = st.w, H = st.h, x0 = 38, x1 = W - 8, top = 18, y0 = H - 26;
      var X = function (q) { return x0 + q / TOT * (x1 - x0); };
      var Y = function (t) { return y0 - (t + 20) / 150 * (y0 - top); };
      var now = s.pct / 100 * TOT, at = where(now), part = PARTS[at.i];
      g.lineWidth = 1;
      [-20, 0, 100, 120].forEach(function (t) {
        g.strokeStyle = GRID; g.beginPath(); g.moveTo(x0, Y(t)); g.lineTo(x1, Y(t)); g.stroke();
        txt(g, String(t), x0 - 5, Y(t) + 4, MUTED, "right", 11);
      });
      g.strokeStyle = "#94A3B8"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, top - 6); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
      txt(g, "T (°C)", 4, 11, MUTED, "left", 11);
      txt(g, "ความร้อนที่ให้ Q →", x1, H - 6, MUTED, "right", 11);
      // whole path (dashed) then the part already heated (coloured)
      var acc = 0;
      g.strokeStyle = "#CBD5E1"; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(0), Y(-20));
      PARTS.forEach(function (p) { acc += p.q; g.lineTo(X(acc), Y(p.b)); }); g.stroke(); g.setLineDash([]);
      acc = 0;
      PARTS.forEach(function (p) {
        var qa = acc; acc += p.q; if (now <= qa) return;
        var qe = Math.min(now, acc), te = p.a + (p.b - p.a) * (qe - qa) / p.q;
        g.strokeStyle = p.col; g.lineWidth = 4; g.beginPath(); g.moveTo(X(qa), Y(p.a)); g.lineTo(X(qe), Y(te)); g.stroke();
      });
      txt(g, "หลอมเหลว", X(PARTS[0].q) + 4, Y(0) + 15, PARTS[1].col, "left", 11, true);
      txt(g, "น้ำร้อนขึ้น", X(PARTS[0].q + LF + CW * 50) + 8, Y(50) + 4, PARTS[2].col, "left", 11, true);
      txt(g, "เดือด (ช่วงยาวที่สุด)", X(PARTS[0].q + LF + CW * 100 + LV / 2), Y(100) - 8, PARTS[3].col, "center", 11, true);
      g.fillStyle = part.col; g.beginPath(); g.arc(X(now), Y(at.T), 7, 0, 7); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke();
      // beaker showing the state of the water
      var bw = Math.min(78, W * 0.24), bh = bw * 1.05, bx = x1 - bw - 6, by = y0 - 14 - bh, bot = by + bh;
      var ice = at.i === 0 ? 1 : at.i === 1 ? 1 - at.f : 0, liq = at.i === 1 ? at.f : at.i === 2 ? 1 : at.i === 3 ? 1 - at.f : 0;
      // flame (size follows the heater power)
      var fh = 4 + 8 * s.P / 3000;
      for (var k = 0; k < 3; k++) {
        var fx = bx + bw * (0.3 + 0.2 * k), flick = reduce ? 0 : Math.sin(s.tm * 9 + k * 2) * 1.5;
        g.fillStyle = "#F59E0B"; g.beginPath(); g.moveTo(fx - 4, y0 - 1); g.quadraticCurveTo(fx - 4, y0 - fh * 0.6, fx, y0 - fh - 2 - flick); g.quadraticCurveTo(fx + 4, y0 - fh * 0.6, fx + 4, y0 - 1); g.closePath(); g.fill();
      }
      var lh = (bh - 10) * 0.7 * liq;
      if (lh > 0.5) {
        g.fillStyle = tcol(at.T, true); g.fillRect(bx + 2, bot - lh, bw - 4, lh);
      }
      if (at.i === 3 || (at.i === 2 && at.f > 0.9)) { // bubbles
        g.strokeStyle = "#fff"; g.lineWidth = 1.5;
        for (k = 0; k < 7; k++) {
          var yb = bot - 3 - ((s.tm * 28 + k * 17) % Math.max(lh - 4, 1)), xb = bx + 8 + (k * 23 % (bw - 16));
          if (lh > 6) { g.beginPath(); g.arc(xb, yb, 2.5, 0, 7); g.stroke(); }
        }
      }
      if (ice > 0.01) {
        var side = 17 * Math.cbrt(ice) * bw / 78, surf = lh > side * 0.6 ? bot - lh - side * 0.25 : bot - side;
        for (k = 0; k < 3; k++) {
          var cxi = bx + bw * (0.22 + 0.28 * k) - side / 2;
          g.fillStyle = "#E0F2FE"; g.strokeStyle = "#38BDF8"; g.lineWidth = 1.5;
          rrect(g, cxi, surf - (k === 1 ? 3 : 0), side, side, 3); g.fill(); g.stroke();
        }
      }
      if (at.i >= 3) { // steam puffs, rising
        var n = at.i === 4 ? 6 : 4;
        g.fillStyle = "rgba(148,163,184,.45)";
        for (k = 0; k < n; k++) {
          var ph = ((s.tm * 0.6 + k / n) % 1), yy = at.i === 4 ? bot - 8 - ph * (bh - 16) : by - ph * 26 + 6;
          g.beginPath(); g.arc(bx + bw * (0.25 + 0.5 * ((k * 0.37) % 1)), yy, 5 + 3 * ph, 0, 7); g.fill();
        }
      }
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
      g.moveTo(bx - 3, by); g.lineTo(bx, by + 2); g.lineTo(bx, bot - 5); g.quadraticCurveTo(bx, bot, bx + 5, bot);
      g.lineTo(bx + bw - 5, bot); g.quadraticCurveTo(bx + bw, bot, bx + bw, bot - 5); g.lineTo(bx + bw, by + 2); g.lineTo(bx + bw + 3, by); g.stroke();
      pill(g, part.name, bx - 6, by + bh / 2, { align: "right", col: part.col, bold: true, stroke: GRID });
      var Q = now * s.m, t = Q / s.P;
      $("hcT").textContent = at.T.toFixed(0) + " °C";
      $("hcQ").textContent = (Q / 1000).toFixed(0) + " kJ";
      $("hcTime").textContent = t < 120 ? t.toFixed(0) + " s" : (t / 60).toFixed(1) + " นาที";
    }
    loop = looper(cv, function (dt) {
      s.tm += dt;
      if (btn.get()) {
        s.pct += s.P * dt * 150 / (s.m * TOT) * 100;   // time runs 150 times faster than real time
        if (s.pct >= 100) { s.pct = 100; btn.set(false); }
        pSl.set(Math.round(s.pct));
      }
      draw();
      if (!btn.get()) loop.set(false);
    });
    pSl = slider("hcPct", function (v, user) { s.pct = v; if (user && btn) { btn.set(false); } draw(); });
    slider("hcM", function (v) { s.m = v; draw(); });
    slider("hcP", function (v) { s.P = v; draw(); });
    btn = playBtn("hcPlay", function (on) {
      if (on && s.pct >= 100) { s.pct = 0; pSl.set(0); }
      loop.set(on);
    });
    draws.push(draw);
    draw();
  })();

  // ---------- 2) gas particles in a piston ----------
  (function () {
    var cv = document.getElementById("gsStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.72 : 0.5; });
    var s = { T: 300, V: 5, n: 0.2 }, dots = [], hits = [], btn, loop;
    function gauss() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); }
    for (var i = 0; i < 100; i++) {
      var a = Math.random() * 2 * Math.PI, g1 = gauss(), g2 = gauss(), g3 = gauss();
      dots.push({ x: Math.random(), y: Math.random(), dx: Math.cos(a), dy: Math.sin(a), sp: Math.sqrt((g1 * g1 + g2 * g2 + g3 * g3) / 3) });
    }
    function draw(dt) {
      var g = st.begin(), W = st.w, H = st.h, left = 12, top = 30, bot = H - 10, bh = bot - top, maxW = W - 64, bw = maxW * s.V / 10, rr = 3.5;
      var k;
      for (k = 0; k <= 10; k += 2) {
        var xr = left + maxW * k / 10;
        g.strokeStyle = "#94A3B8"; g.lineWidth = 1; g.beginPath(); g.moveTo(xr, top - 9); g.lineTo(xr, top - 3); g.stroke();
        txt(g, k === 10 ? "10 ลิตร" : String(k), xr, top - 13, MUTED, k === 10 ? "left" : "center", 11);
      }
      g.fillStyle = tcol((s.T - 100) / 5 - 10, true); g.globalAlpha = 0.35; g.fillRect(left, top, bw, bh); g.globalAlpha = 1;
      g.strokeStyle = INK; g.lineWidth = 3; g.beginPath();
      g.moveTo(left + maxW + 14, top); g.lineTo(left, top); g.lineTo(left, bot); g.lineTo(left + maxW + 14, bot); g.stroke();
      var count = Math.round(s.n * 200), base = 70 * Math.sqrt(s.T / 300);
      for (i = 0; i < count; i++) {
        var d = dots[i], v = base * d.sp;
        if (dt) {
          d.x += d.dx * v * dt / Math.max(bw - 2 * rr, 4); d.y += d.dy * v * dt / (bh - 2 * rr);
          if (d.x < 0) { d.x = -d.x; d.dx = Math.abs(d.dx); }
          if (d.x > 1) { d.x = 2 - d.x; d.dx = -Math.abs(d.dx); if (hits.length < 60) hits.push({ y: d.y, age: 0 }); }
          if (d.y < 0) { d.y = -d.y; d.dy = Math.abs(d.dy); }
          if (d.y > 1) { d.y = 2 - d.y; d.dy = -Math.abs(d.dy); }
          d.x = clamp(d.x, 0, 1); d.y = clamp(d.y, 0, 1);
        }
        var u = d.sp * Math.sqrt(s.T / 300); // speed compared with the rms speed at 300 K
        g.fillStyle = "hsl(" + ((220 + 140 * clamp((u - 0.4) / 1.4, 0, 1)) % 360).toFixed(0) + ",80%,50%)";
        g.beginPath(); g.arc(left + rr + d.x * (bw - 2 * rr), top + rr + d.y * (bh - 2 * rr), rr, 0, 7); g.fill();
      }
      // piston, rod and the flashes where molecules hit it
      var px = left + bw;
      g.fillStyle = "#94A3B8"; g.strokeStyle = INK; g.lineWidth = 1.5;
      g.fillRect(px, top + 2, 10, bh - 4); g.strokeRect(px, top + 2, 10, bh - 4);
      g.fillRect(px + 10, top + bh / 2 - 4, W - 10 - px - 10, 8);
      g.fillRect(W - 12, top + bh / 2 - 16, 8, 32); g.strokeRect(W - 12, top + bh / 2 - 16, 8, 32);
      g.strokeStyle = "#F97316"; g.lineWidth = 3;
      hits = hits.filter(function (h) {
        if (!dt) return false;
        h.age += dt; if (h.age > 0.25) return false;
        g.globalAlpha = 1 - h.age / 0.25; var yy = top + rr + h.y * (bh - 2 * rr);
        g.beginPath(); g.moveTo(px - 1, yy - 6); g.lineTo(px - 1, yy + 6); g.stroke(); return true;
      });
      g.globalAlpha = 1;
      var P = s.n * 8.31 * s.T / (s.V * 1e-3);
      $("gsP").textContent = (P / 1000).toFixed(1) + " kPa";
      $("gsE").textContent = (1.5 * 1.38e-23 * s.T * 1e21).toFixed(2) + " ×10⁻²¹ J";
      $("gsV").textContent = Math.sqrt(3 * 8.31 * s.T / 0.028).toFixed(0) + " m/s";
    }
    loop = looper(cv, function (dt) { draw(dt); });
    slider("gsT", function (v) { s.T = v; draw(0); });
    slider("gsVol", function (v) { s.V = v; draw(0); });
    slider("gsN", function (v) { s.n = v; draw(0); });
    btn = playBtn("gsPlay", function (on) { loop.set(on); });
    draws.push(function () { draw(0); });
    if (!reduce) { btn.set(true); loop.set(true); }
  })();

  // ---------- 3) P-V graph; W = work done BY the gas, Q = dU + W, monatomic gas dU = 3/2 (P2V2 - P1V1) ----------
  (function () {
    var cv = document.getElementById("pvStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.82 : 0.55; });
    var P1 = 200, V1 = 2, s = { mode: "p", V2: 4, P2: 300, u: 1 }, loop;
    function at(u) {
      if (s.mode === "p") return { V: V1 + (s.V2 - V1) * u, P: P1 };
      if (s.mode === "t") { var V = V1 + (s.V2 - V1) * u; return { V: V, P: P1 * V1 / V }; }
      return { V: V1, P: P1 + (s.P2 - P1) * u };
    }
    function result() {
      var e = at(1), Wk = s.mode === "p" ? P1 * (e.V - V1) : s.mode === "t" ? P1 * V1 * Math.log(e.V / V1) : 0;
      var dU = 1.5 * (e.P * e.V - P1 * V1); if (Math.abs(dU) < 1e-6) dU = 0;
      if (Math.abs(Wk) < 1e-6) Wk = 0;
      return { e: e, W: Wk, dU: dU, Q: dU + Wk };
    }
    function draw() {
      var g = st.begin(), W = st.w, H = st.h, x0 = 42, y0 = H - 30, x1 = W - 8, top = 14;
      var X = function (v) { return x0 + v / 4.4 * (x1 - x0); }, Y = function (p) { return y0 - p / 440 * (y0 - top); };
      var r = result(), cur = at(s.u), k, N = 60;
      // area under the path travelled so far = work
      if (s.mode !== "v" && Math.abs(cur.V - V1) > 1e-6) {
        g.fillStyle = cur.V > V1 ? "rgba(245,158,11,.35)" : "rgba(37,99,235,.25)";
        g.beginPath(); g.moveTo(X(V1), y0);
        for (k = 0; k <= N; k++) { var q = at(s.u * k / N); g.lineTo(X(q.V), Y(q.P)); }
        g.lineTo(X(cur.V), y0); g.closePath(); g.fill();
      }
      g.strokeStyle = GRID; g.lineWidth = 1; g.beginPath();
      [100, 200, 300, 400].forEach(function (p) { g.moveTo(x0, Y(p)); g.lineTo(x1, Y(p)); }); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, top - 6); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
      [1, 2, 3, 4].forEach(function (v) { txt(g, String(v), X(v), y0 + 15, MUTED, "center", 11); });
      [100, 200, 300, 400].forEach(function (p) { txt(g, String(p), x0 - 5, Y(p) + 4, MUTED, "right", 11); });
      txt(g, "V (ลิตร)", x1, H - 4, MUTED, "right", 11);
      txt(g, "P (kPa)", x0 + 6, top + 2, MUTED, "left", 11);
      // full path dashed, travelled part solid
      g.strokeStyle = "#F0A3C0"; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath();
      for (k = 0; k <= N; k++) { q = at(k / N); if (!k) g.moveTo(X(q.V), Y(q.P)); else g.lineTo(X(q.V), Y(q.P)); }
      g.stroke(); g.setLineDash([]);
      g.strokeStyle = RED; g.lineWidth = 3; g.beginPath();
      for (k = 0; k <= N; k++) { q = at(s.u * k / N); if (!k) g.moveTo(X(q.V), Y(q.P)); else g.lineTo(X(q.V), Y(q.P)); }
      g.stroke();
      var e = r.e, moved = Math.abs(X(e.V) - X(V1)) + Math.abs(Y(e.P) - Y(P1)) > 4;
      if (moved && s.u > 0.55) {
        var a1 = at(0.47), a2 = at(0.53);
        head(g, X(a2.V), Y(a2.P), Math.atan2(Y(a2.P) - Y(a1.P), X(a2.V) - X(a1.V)), RED, 11);
      }
      // states 1 and 2
      g.fillStyle = INK; g.beginPath(); g.arc(X(V1), Y(P1), 6, 0, 7); g.fill();
      txt(g, "1", X(V1), Y(P1) - 10, INK, "center", 13, true);
      if (moved) {
        var close = Math.abs(X(e.V) - X(V1)) < 18 && Math.abs(Y(e.P) - Y(P1)) < 18;
        g.fillStyle = "#fff"; g.strokeStyle = RED; g.lineWidth = 2; g.beginPath(); g.arc(X(e.V), Y(e.P), 6, 0, 7); g.fill(); g.stroke();
        txt(g, "2", X(e.V) + (close ? 14 : 0), Y(e.P) + (close ? 5 : -10), RED, "center", 13, true);
      } else txt(g, "2", X(V1) + 14, Y(P1) + 5, RED, "center", 13, true);
      g.fillStyle = GOLD; g.beginPath(); g.arc(X(cur.V), Y(cur.P), 5, 0, 7); g.fill();
      // label inside the area
      if (s.mode !== "v" && s.u > 0.99 && Math.abs(X(e.V) - X(V1)) > 46) {
        var pm = Math.min(P1, e.P), lab = r.W > 0 ? "W > 0" : "W < 0";
        pill(g, lab, (X(V1) + X(e.V)) / 2, y0 - 0.45 * (y0 - Y(pm)), { col: r.W > 0 ? "#B45309" : BLUE, bold: true });
      }
      // small cylinder: piston follows V, gas colour follows T (T is proportional to PV)
      var bx = X(3.05), bw = x1 - bx, by = top, bh = Math.max(36, Y(330) - top);
      var cw = bw - 12, ch = Math.min(28, bh - 20), cx = bx + 2, cy = by + 2;
      var fr = clamp(cur.V / 4.4, 0.1, 1), Tk = cur.P * cur.V / (P1 * V1);
      g.fillStyle = tcol(-10 + 55 * Tk, true); g.fillRect(cx, cy, cw * fr, ch);
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + cw + 4, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + ch); g.lineTo(cx + cw + 4, cy + ch); g.stroke();
      g.fillStyle = "#94A3B8"; g.fillRect(cx + cw * fr, cy + 1, 5, ch - 2); g.fillRect(cx + cw * fr + 5, cy + ch / 2 - 2, cw * (1 - fr) + 8, 4);
      var qtxt = r.Q > 0.5 ? "Q เข้า" : r.Q < -0.5 ? "Q ออก" : "Q = 0", ttxt = r.dU > 0.5 ? "T เพิ่ม" : r.dU < -0.5 ? "T ลด" : "T คงที่";
      txt(g, qtxt + " · " + ttxt, cx, cy + ch + 14, r.Q > 0.5 ? HOT : r.Q < -0.5 ? BLUE : MUTED, "left", 11, true);
      $("pvW").textContent = r.W.toFixed(0) + " J";
      $("pvU").textContent = r.dU.toFixed(0) + " J";
      $("pvQ").textContent = r.Q.toFixed(0) + " J";
      var why;
      if (s.mode === "v") why = r.Q === 0 ? "ปริมาตรคงตัวและความดันไม่เปลี่ยน จึงไม่มีอะไรเปลี่ยน" : "ปริมาตรคงตัว แก๊สไม่ทำงาน (W = 0) ความร้อนทั้งหมดไปเปลี่ยนพลังงานภายใน Q = ΔU";
      else if (r.W === 0) why = "V₂ = V₁ ไม่มีการเปลี่ยนแปลง ลองเลื่อน V₂";
      else if (s.mode === "t") why = "อุณหภูมิคงตัว ΔU = 0 " + (r.W > 0 ? "ความร้อนที่ได้รับทั้งหมดกลายเป็นงานที่แก๊สทำ Q = W" : "งานที่ทำต่อแก๊สออกไปเป็นความร้อนทั้งหมด Q = W (ติดลบ)");
      else why = r.W > 0 ? "ความดันคงตัว แก๊สขยายตัวทำงาน W = PΔV และร้อนขึ้น จึงต้องรับความร้อน Q = ΔU + W มากกว่างาน" : "ความดันคงตัว แก๊สถูกอัด (W ติดลบ) และเย็นลง จึงคายความร้อนออก";
      $("pvWhy").textContent = why;
      $("pvV2").disabled = s.mode === "v"; $("pvP2").disabled = s.mode !== "v";
    }
    loop = looper(cv, function (dt) { s.u = Math.min(1, s.u + dt / 1.8); draw(); if (s.u >= 1) loop.set(false); });
    function animate() { s.u = 0; draw(); loop.set(true); }
    seg("pvMode", function (v) { s.mode = v; if (reduce) { s.u = 1; draw(); } else animate(); });
    slider("pvV2", function (v) { s.V2 = v; s.u = 1; loop.set(false); draw(); });
    slider("pvP2", function (v) { s.P2 = v; s.u = 1; loop.set(false); draw(); });
    $("pvPlay").addEventListener("click", animate);
    draws.push(draw);
  })();

  // ---------- 4) mixing hot water with cold water or ice ----------
  // Enthalpy measured from ice at 0 C: ice H = m c_ice T (T <= 0); water H = m (L + c_w T).
  // Equilibrium from total H: H < 0 all ice; 0 <= H <= mL mixture at 0 C; otherwise all water.
  (function () {
    var cv = document.getElementById("mxStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 600 ? 0.98 : 0.5; });
    var s = { kind: "w", mh: 0.4, Th: 80, mc: 0.4, Tc: 20, u: 1 }, sim = null, uSl, btn, loop, tcSl;
    function Hof(m, T, solid) { return solid ? m * CI * T : m * (LF + CW * T); }
    function Tof(H, m) {
      if (H < 0) return { T: H / (m * CI), ice: m };
      if (H <= m * LF) return { T: 0, ice: m - H / LF };
      return { T: (H - m * LF) / (m * CW), ice: 0 };
    }
    function run() {
      var ice = s.kind === "i", Hh0 = Hof(s.mh, s.Th, false), Hc0 = Hof(s.mc, s.Tc, ice);
      var dt = 0.02 * Math.min(s.mh * CW, s.mc * (ice ? CI : CW)); // heat flow rate = 1 W/K x temperature difference
      function go(stride, out) {
        var Hh = Hh0, Hc = Hc0, n = 0, a, b;
        for (;;) {
          a = Tof(Hh, s.mh); b = Tof(Hc, s.mc);
          var done = Math.abs(a.T - b.T) < 0.15 || n > 400000;
          if (out && (n % stride === 0 || done)) out.push({ t: n * dt, h: a.T, c: b.T, ice: a.ice + b.ice });
          if (done) return n;
          var dQ = (a.T - b.T) * dt; Hh -= dQ; Hc += dQ; n++;
        }
      }
      var n = go(0, null), pts = [];
      go(Math.max(1, Math.ceil(n / 360)), pts);
      var fin = Tof(Hh0 + Hc0, s.mh + s.mc), Q;
      if (fin.T !== 0) Q = Hh0 - Hof(s.mh, fin.T, fin.T < 0);
      else Q = Math.max(s.mh * CW * s.Th, ice ? -Hc0 : 0); // at 0 C: hot water gives all its sensible heat, more if some of it freezes
      sim = { pts: pts, tEnd: n * dt, fin: fin, Q: Q, ice: ice };
    }
    function sample(t) {
      var p = sim.pts, l = p[p.length - 1];
      if (t >= sim.tEnd) return { t: t, h: l.h, c: l.c, ice: l.ice };
      var lo = 0, hi = p.length - 1;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (p[mid].t <= t) lo = mid; else hi = mid; }
      var a = p[lo], b = p[hi], f = (t - a.t) / ((b.t - a.t) || 1);
      return { t: t, h: a.h + (b.h - a.h) * f, c: a.c + (b.c - a.c) * f, ice: a.ice + (b.ice - a.ice) * f };
    }
    function draw() {
      if (!sim) run();
      var g = st.begin(), W = st.w, H = st.h, stacked = W < 600;
      var Rb = stacked ? { x: 0, y: 0, w: W, h: Math.round(H * 0.42) } : { x: 0, y: 0, w: W * 0.36, h: H };
      var Rg = stacked ? { x: 0, y: Rb.h + 6, w: W, h: H - Rb.h - 6 } : { x: W * 0.37, y: 0, w: W * 0.63, h: H };
      var tmax = sim.tEnd * 1.12, now = sample(s.u * tmax), k;
      // beaker with two thermometers
      var bw = Math.min(Rb.w * 0.42, 120), bh = Math.min(Rb.h - 40, bw), bcx = Rb.x + Rb.w / 2, bx = bcx - bw / 2, by = Rb.y + 30, bot = by + bh;
      var liq = s.mh + s.mc - now.ice, lh = Math.max(2, (bh - 6) * 0.85 * liq / 2);
      var gr = g.createLinearGradient(0, bot - lh, 0, bot);
      gr.addColorStop(0, tcol(now.h, true)); gr.addColorStop(1, tcol(now.c, true));
      g.fillStyle = gr; g.fillRect(bx + 2, bot - lh, bw - 4, lh);
      if (sim.ice && now.ice > 0.002) {
        var nc = clamp(Math.round(s.mc / 0.1), 1, 10), side = 15 * bw / 120 * Math.cbrt(clamp(now.ice / s.mc, 0, 1.3));
        var perRow = Math.min(nc, 5), gap = (bw - 10) / perRow;
        for (k = 0; k < nc; k++) {
          var col = k % perRow, row = Math.floor(k / perRow), xc = bx + 5 + gap * (col + 0.5) - side / 2;
          var yc = (lh > side ? bot - lh - side * 0.3 : bot - side) + row * side * 0.8 * (lh > side ? 1 : -1);
          g.fillStyle = "#E0F2FE"; g.strokeStyle = "#38BDF8"; g.lineWidth = 1.5; rrect(g, xc, yc, side, side, 3); g.fill(); g.stroke();
        }
      }
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
      g.moveTo(bx - 3, by); g.lineTo(bx, by + 2); g.lineTo(bx, bot - 5); g.quadraticCurveTo(bx, bot, bx + 5, bot);
      g.lineTo(bx + bw - 5, bot); g.quadraticCurveTo(bx + bw, bot, bx + bw, bot - 5); g.lineTo(bx + bw, by + 2); g.lineTo(bx + bw + 3, by); g.stroke();
      function thermo(x, T, colr, name) {
        var t0 = by, t1 = bot - 8, yT = t1 - (clamp(T, -20, 100) + 20) / 120 * (t1 - t0);
        g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 1.5; rrect(g, x - 5, t0 - 4, 10, t1 - t0 + 8, 5); g.fill(); g.stroke();
        g.fillStyle = colr; g.fillRect(x - 2.5, yT, 5, t1 - yT + 4); g.beginPath(); g.arc(x, t1 + 8, 7.5, 0, 7); g.fill();
        g.strokeStyle = INK; g.beginPath(); g.arc(x, t1 + 8, 7.5, 0, 7); g.stroke();
        txt(g, name + " " + T.toFixed(0) + "°", x, Rb.y + 14, colr, "center", 12, true);
      }
      var tx = Math.min(bw / 2 + 34, Rb.w / 2 - 30);
      thermo(bcx - tx, now.h, HOT, "ร้อน");
      thermo(bcx + tx, now.c, BLUE, sim.ice ? "น้ำแข็ง" : "เย็น");
      // temperature-time graph
      var gx0 = Rg.x + 36, gx1 = Rg.x + Rg.w - 24, gt = Rg.y + 22, gb = Rg.y + Rg.h - 20;
      var X = function (t) { return gx0 + t / tmax * (gx1 - gx0); }, Y = function (T) { return gb - (T + 20) / 120 * (gb - gt); };
      var step = (gb - gt) / 6 < 15 ? 40 : 20;
      g.lineWidth = 1;
      for (var T = -20; T <= 100; T += step) {
        g.strokeStyle = T === 0 ? "#CBD5E1" : GRID; g.beginPath(); g.moveTo(gx0, Y(T)); g.lineTo(gx1, Y(T)); g.stroke();
        txt(g, String(T), gx0 - 5, Y(T) + 4, MUTED, "right", 11);
      }
      g.strokeStyle = "#94A3B8"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx0, gt - 6); g.lineTo(gx0, gb); g.lineTo(gx1, gb); g.stroke();
      txt(g, "อุณหภูมิ (°C)", Rg.x + 4, gt - 10, MUTED, "left", 11);
      txt(g, "เวลาหลังผสม →", gx1, gb + 15, MUTED, "right", 11);
      var yf = Y(sim.fin.T);
      g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(gx0, yf); g.lineTo(gx1, yf); g.stroke(); g.setLineDash([]);
      txt(g, "T", gx1 + 4, yf + 4, GOLD, "left", 12, true);
      [["h", HOT], ["c", BLUE]].forEach(function (c) {
        var p = sim.pts, i;
        g.strokeStyle = c[1]; g.globalAlpha = 0.22; g.lineWidth = 2.5; g.beginPath();
        for (i = 0; i < p.length; i++) { if (!i) g.moveTo(X(p[i].t), Y(p[i][c[0]])); else g.lineTo(X(p[i].t), Y(p[i][c[0]])); }
        g.lineTo(gx1, Y(sim.fin.T)); g.stroke(); g.globalAlpha = 1;
        g.lineWidth = 3; g.beginPath();
        for (i = 0; i < p.length && p[i].t <= now.t; i++) { if (!i) g.moveTo(X(p[i].t), Y(p[i][c[0]])); else g.lineTo(X(p[i].t), Y(p[i][c[0]])); }
        g.lineTo(X(now.t), Y(now[c[0]])); g.stroke();
        g.fillStyle = c[1]; g.beginPath(); g.arc(X(now.t), Y(now[c[0]]), 4.5, 0, 7); g.fill();
      });
      // read-outs
      var fin = sim.fin;
      $("mxT").textContent = fin.T.toFixed(1) + " °C";
      $("mxQ").textContent = (sim.Q / 1000).toFixed(1) + " kJ";
      $("mxI").textContent = sim.ice ? fin.ice.toFixed(2) + " kg" : "ไม่มี";
      var why;
      if (!sim.ice) why = "ความร้อนที่น้ำร้อนให้ = ความร้อนที่น้ำเย็นรับ = " + (sim.Q / 1000).toFixed(1) + " kJ จึงเขียนได้ว่า m₁c(T₁ − T) = m₂c(T − T₂)";
      else if (fin.T > 0) why = "ความร้อนจากน้ำร้อนพอทำให้น้ำแข็งร้อนขึ้นถึง 0 °C และละลายหมด แล้วน้ำที่ละลายได้ร้อนขึ้นต่อจนอุณหภูมิเท่ากันที่ " + fin.T.toFixed(1) + " °C";
      else if (fin.T < 0) why = "ทั้งหมดแข็งตัวเป็นน้ำแข็งที่ " + fin.T.toFixed(1) + " °C";
      else if (fin.ice > s.mc + 1e-4) why = "น้ำแข็งเย็นจัดและมีมาก น้ำร้อนเย็นลงถึง 0 °C แล้วยังต้องคายความร้อนต่อ น้ำบางส่วนจึงแข็งตัว น้ำแข็งเพิ่มเป็น " + fin.ice.toFixed(2) + " kg";
      else why = "ความร้อนจากน้ำร้อนไม่พอละลายน้ำแข็งทั้งหมด ส่วนผสมจึงหยุดที่ 0 °C และเหลือน้ำแข็ง " + fin.ice.toFixed(2) + " kg (ใช้ Q = mL กับส่วนที่ละลายเท่านั้น)";
      $("mxWhy").textContent = why;
    }
    function change() { sim = null; draw(); }
    loop = looper(cv, function (dt) {
      s.u = Math.min(1, s.u + dt / 6); uSl.set(Math.round(s.u * 100)); draw();
      if (s.u >= 1) { btn.set(false); loop.set(false); }
    });
    seg("mxK", function (v) {
      s.kind = v;
      var el = $("mxTc");
      if (v === "i") { el.min = -20; el.max = 0; s.Tc = -10; $("mxMcL").textContent = "มวลน้ำแข็ง (kg)"; $("mxTcL").textContent = "อุณหภูมิน้ำแข็ง (°C)"; }
      else { el.min = 0; el.max = 40; s.Tc = 20; $("mxMcL").textContent = "มวลน้ำเย็น (kg)"; $("mxTcL").textContent = "อุณหภูมิน้ำเย็น (°C)"; }
      tcSl.set(s.Tc); change();
    });
    slider("mxMh", function (v) { s.mh = v; change(); });
    slider("mxTh", function (v) { s.Th = v; change(); });
    slider("mxMc", function (v) { s.mc = v; change(); });
    tcSl = slider("mxTc", function (v) { s.Tc = v; change(); });
    uSl = slider("mxTm", function (v, user) { s.u = v / 100; if (user && btn) { btn.set(false); loop.set(false); } draw(); });
    btn = playBtn("mxPlay", function (on) {
      if (on && s.u >= 1) { s.u = 0; uSl.set(0); }
      loop.set(on);
    });
    draws.push(draw);
  })();
})();
