/* Chapter 8 (M.5) simulations 2-6, drawn in the same look as shm-sim.js.
   T = 2π√(ℓ/g), T = 2π√(m/k), ω = 2πf, x = A sin(ωt+φ), v = Aω cos(ωt+φ), a = -ω²x. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var C = { x: "#2457c5", v: "#0d8458", a: "#c0336f", ink: "#0F172A", grid: "#E2E8F0", muted: "#64748B", c: "#FF5A5F", soft: "#FFE3E4", blue: "#DCE7FB", skin: "#FFD9B3" };
  var TAU = 2 * Math.PI, D = Math.PI / 180;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sims = [];

  /* ---------- helpers (same as simulation 1) ---------- */
  function fit(cv, ratio) {
    var w = cv.clientWidth || 320, d = window.devicePixelRatio || 1;
    cv.width = w * d; cv.height = w * ratio * d; cv.style.height = (w * ratio) + "px";
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: w * ratio };
  }
  function line(g, x1, y1, x2, y2, col, w, dash) {
    g.strokeStyle = col; g.lineWidth = w || 2; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
  }
  function dot(g, x, y, r, fill, stroke, w) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 2; g.stroke(); }
  }
  function text(g, s, x, y, col, font, align) {
    g.fillStyle = col; g.font = font || "13px Prompt, sans-serif"; g.textAlign = align || "left"; g.fillText(s, x, y); g.textAlign = "left";
  }
  function block(g, x, y, w, h, fill) {
    g.fillStyle = fill; g.strokeStyle = C.ink; g.lineWidth = 2.5; g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, 8); else g.rect(x, y, w, h);
    g.fill(); g.stroke();
  }
  function wall(g, ty, W) { g.fillStyle = "#CBD5E1"; g.fillRect(4, ty - 46, 8, 52); line(g, 4, ty + 6, W - 6, ty + 6, C.ink, 2); }
  function spring(g, sx, ex, yy) {
    g.strokeStyle = C.muted; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, yy);
    for (var i = 1; i <= 14; i++) g.lineTo(sx + (ex - sx) * i / 14, yy + (i === 14 ? 0 : (i % 2 ? -9 : 9)));
    g.stroke();
  }
  function arrow(g, x1, y, x2, col, lab) {
    if (Math.abs(x2 - x1) < 3) return;
    var s = Math.sign(x2 - x1);
    line(g, x1, y, x2, y, col, 3);
    g.fillStyle = col; g.beginPath(); g.moveTo(x2, y); g.lineTo(x2 - 9 * s, y - 6); g.lineTo(x2 - 9 * s, y + 6); g.fill();
    text(g, lab, x2 + (s > 0 ? 4 : -14), y + 5, col, "600 14px Mitr, sans-serif");
  }
  /* rows of curves against time; rows = [{label, col, fns:[{f, col, dash}]}] with f(t) in -1..1 */
  function graph(cv, ratio, rows, span, now, ticks) {
    var o = fit(cv, ratio), g = o.g, W = o.w, H = o.h - 14, L = 26, R = o.w - 8, rh = H / rows.length;
    var X = function (t) { return L + (R - L) * t / span; };
    rows.forEach(function (r, k) {
      var y0 = rh * k + rh / 2, amp = rh * 0.38;
      line(g, L, y0, R, y0, C.grid, 1);
      for (var q = 1; q <= 8; q++) line(g, L + (R - L) * q / 8, y0 - amp, L + (R - L) * q / 8, y0 + amp, C.grid, 1);
      text(g, r.label, 6, y0 + 5, r.col, "600 15px Mitr, sans-serif");
      r.fns.forEach(function (fn) {
        g.strokeStyle = fn.col; g.lineWidth = 2.5; g.setLineDash(fn.dash || []); g.beginPath();
        for (var i = 0; i <= 300; i++) {
          var t = span * i / 300, v = fn.f(t);
          if (v === null) break;
          if (i) g.lineTo(X(t), y0 - v * amp); else g.moveTo(X(t), y0 - v * amp);
        }
        g.stroke(); g.setLineDash([]);
      });
      r.fns.forEach(function (fn) { var v = fn.nodot ? null : fn.f(now); if (v !== null) dot(g, X(now), y0 - v * amp, 5.5, "#fff", fn.col, 2.5); });
    });
    line(g, X(now), 4, X(now), H, C.ink, 1, [3, 3]);
    ticks.forEach(function (m) { text(g, m[0], X(m[1]), o.h - 2, C.muted, "12px Prompt, sans-serif", m[1] >= span ? "right" : "center"); });
  }
  function fmt(n, d) { var s = n.toFixed(d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
  function put(id, s) { $(id).textContent = s; }

  /* ---------- engine ---------- */
  var looping = false, last = 0;
  function kick() { if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(loop); } }
  function loop(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), any = false; last = now;
    sims.forEach(function (s) { if (s.run && s.seen) { any = true; s.step(dt); s.draw(); } });
    if (any && !document.hidden) requestAnimationFrame(loop); else looping = false;
  }
  function setRun(s, r) {
    s.run = r;
    var b = $(s.id + "Play");
    if (b) { b.textContent = r ? "หยุด" : "เล่น"; b.setAttribute("aria-pressed", String(r)); }
    if (r) kick();
  }
  function add(s) {
    s.t = 0; s.run = false; s.seen = false; sims.push(s);
    if (!s.step) s.step = function (dt) { s.t += dt; };
    if ($(s.id + "Play")) $(s.id + "Play").addEventListener("click", function () { s.user = true; setRun(s, !s.run); });
    if ($(s.id + "Step")) $(s.id + "Step").addEventListener("click", function () { s.user = true; setRun(s, false); s.step(s.period() / 8); s.draw(); });
    $(s.id + "Reset").addEventListener("click", function () { s.user = true; setRun(s, false); s.t = 0; if (s.reset) s.reset(); s.draw(); });
  }
  function slider(id, unit, dec, fn) {
    var el = $(id);
    function set() { put(id + "o", (+el.value).toFixed(dec) + " " + unit); fn(+el.value); }
    el.addEventListener("input", set); set();
  }
  function seg(id, fn) {
    var bs = $(id).querySelectorAll("button");
    Array.prototype.forEach.call(bs, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(bs, function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        fn(+b.getAttribute("data-v"));
      });
    });
  }

  /* ---------- 2. simple pendulum ---------- */
  var pd = { id: "pd", L: 1, g: 9.8 }, TH = 10;
  pd.period = function () { return TAU * Math.sqrt(pd.L / pd.g); };
  pd.draw = function () {
    var T = this.period(), th = function (t) { return Math.cos(TAU * t / T); };
    var o = fit($("pdCv"), 0.72), g = o.g, W = o.w, H = o.h, cx = W / 2, len = (H - 50) * (0.35 + 0.65 * this.L / 2);
    var a = 2 * TH * D * th(this.t), bx = cx + len * Math.sin(a), by = 18 + len * Math.cos(a);
    line(g, cx - 40, 16, cx + 40, 16, "#CBD5E1", 8);
    line(g, cx, 18, cx, 18 + len + 20, C.ink, 1.5, [3, 4]);
    line(g, cx, 18, bx, by, C.muted, 2.5);
    dot(g, bx, by, 14, C.soft, C.ink, 2.5);
    text(g, "ℓ = " + this.L.toFixed(2) + " m", 8, 18, C.muted);
    text(g, "มุมในภาพขยายให้เห็นชัด", 8, H - 6, C.muted, "12px Prompt, sans-serif");
    graph($("pdGr"), 0.5, [{ label: "θ", col: C.x, fns: [{ f: th, col: C.x }] }], 6, this.t % 6, [["2 s", 2], ["4 s", 4], ["6 s", 6]]);
    put("pdTh", fmt(TH * th(this.t), 1) + "°"); put("pdT", T.toFixed(2) + " s"); put("pdF", (1 / T).toFixed(2) + " Hz");
    put("pdTt", this.t.toFixed(2) + " s"); put("pdW", (TAU / T).toFixed(2) + " rad/s"); put("pdN", (this.t / T).toFixed(1) + " รอบ");
  };

  /* ---------- 3. mass-spring period ---------- */
  var sp = { id: "sp", m: 1, k: 40 };
  sp.TA = TAU * Math.sqrt(1 / 40);
  sp.TB = function () { return TAU * Math.sqrt(sp.m / sp.k); };
  sp.period = function () { return sp.TA; };
  sp.draw = function () {
    var TA = this.TA, TB = this.TB(), xa = function (t) { return Math.cos(TAU * t / TA); }, xb = function (t) { return Math.cos(TAU * t / TB); };
    var o = fit($("spCv"), 0.72), g = o.g, W = o.w, H = o.h, cx = W / 2, amp = W * 0.22;
    [["A", xa, 1, C.blue, H * 0.42], ["B", xb, this.m, C.soft, H * 0.87]].forEach(function (r) {
      var px = cx + amp * r[1](sp.t), ty = r[4], bw = 36 + 7 * r[2];
      wall(g, ty, W);
      line(g, cx, ty - 52, cx, ty + 8, C.ink, 1.5, [3, 4]);
      spring(g, 12, px - bw / 2, ty - 18);
      block(g, px - bw / 2, ty - 38, bw, 38, r[3]);
      text(g, r[0], px, ty - 14, C.ink, "600 15px Mitr, sans-serif", "center");
    });
    graph($("spGr"), 0.62, [{ label: "A", col: C.x, fns: [{ f: xa, col: C.x }] }, { label: "B", col: C.c, fns: [{ f: xb, col: C.c }] }],
      4, this.t % 4, [["1 s", 1], ["2 s", 2], ["3 s", 3], ["4 s", 4]]);
    put("spTa", TA.toFixed(2) + " s"); put("spTb", TB.toFixed(2) + " s"); put("spR", (TB / TA).toFixed(2) + " เท่า");
    put("spTt", this.t.toFixed(2) + " s"); put("spFa", (1 / TA).toFixed(2) + " Hz"); put("spFb", (1 / TB).toFixed(2) + " Hz");
  };

  /* ---------- 4. initial phase ---------- */
  var ph = { id: "ph", p: 2 }; /* phase of B in units of π/4 */
  var PHN = ["0", "π/4", "π/2", "3π/4", "π", "5π/4", "3π/2", "7π/4"];
  ph.period = function () { return 2; };
  ph.draw = function () {
    var w = TAU / 2, phi = this.p * Math.PI / 4, fa = function (t) { return Math.sin(w * t); }, fb = function (t) { return Math.sin(w * t + phi); };
    var o = fit($("phCv"), 0.72), g = o.g, W = o.w, H = o.h, cx = W / 2, r = Math.min(W * 0.26, H * 0.31), cy = r + 16;
    g.strokeStyle = C.grid; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    var ty = H - 34;
    line(g, cx - r - 30, ty, cx + r + 30, ty, C.ink, 2);
    [cx - r, cx + r].forEach(function (e) { line(g, e, ty - 14, e, ty + 8, C.a, 1.5, [3, 4]); });
    line(g, cx, ty - 14, cx, ty + 8, C.ink, 1.5, [3, 4]);
    [["A", 0, C.x], ["B", phi, C.c]].forEach(function (p, i) {
      var th = w * ph.t + p[1], px = cx + r * Math.sin(th), py = cy - r * Math.cos(th);
      line(g, cx, cy, px, py, p[2], 2);
      line(g, px, py, px, ty, C.muted, 1, [4, 4]);
      dot(g, px, py, 10, p[2], C.ink);
      text(g, p[0], px, py + 4, "#fff", "600 12px Mitr, sans-serif", "center");
      dot(g, px, ty, i ? 6 : 9, p[2], C.ink);
    });
    text(g, "−A", cx - r, ty + 24, C.a, "12px Prompt, sans-serif", "center");
    text(g, "+A", cx + r, ty + 24, C.a, "12px Prompt, sans-serif", "center");
    text(g, "สมดุล", cx, ty + 24, C.ink, "12px Prompt, sans-serif", "center");
    graph($("phGr"), 0.5, [{ label: "x", col: C.ink, fns: [{ f: fa, col: C.x }, { f: fb, col: C.c, dash: [7, 5] }] }],
      4, this.t % 4, [["T/2", 1], ["T", 2], ["3T/2", 3], ["2T", 4]]);
    put("phXa", fmt(0.2 * fa(this.t), 2) + " m"); put("phXb", fmt(0.2 * fb(this.t), 2) + " m"); put("phD", PHN[this.p] + " rad");
    put("phTt", this.t.toFixed(2) + " s"); put("phDeg", this.p * 45 + "°");
  };

  /* ---------- 5. v and a against x ---------- */
  var va = { id: "va", A: 0.20, w: Math.PI, th: Math.PI / 6 };
  va.period = function () { return 2; };
  va.step = function (dt) { va.th += va.w * dt; va.show(); };
  va.show = function () { var x = va.A * Math.sin(va.th); $("vaX").value = x; put("vaXo", fmt(x, 2) + " m"); };
  va.reset = function () { va.th = Math.PI / 6; va.show(); va.dirButtons(); };
  va.dirButtons = function () {
    var d = Math.cos(va.th) >= 0 ? "1" : "-1";
    Array.prototype.forEach.call($("vaD").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === d)); });
  };
  va.draw = function () {
    var A = this.A, w = this.w, x = A * Math.sin(this.th), v = A * w * Math.cos(this.th), a = -w * w * x;
    var o = fit($("vaCv"), 0.55), g = o.g, W = o.w, H = o.h, cx = W / 2, r = W * 0.28, px = cx + r * x / A, ty = H - 26;
    wall(g, ty, W);
    spring(g, 12, px - 23, ty - 18);
    block(g, px - 23, ty - 38, 46, 38, C.soft);
    line(g, cx, ty - 56, cx, ty + 8, C.ink, 1.5, [3, 4]);
    [cx - r, cx + r].forEach(function (e) { line(g, e, ty - 56, e, ty + 8, C.a, 1.5, [3, 4]); });
    text(g, "−A", cx - r, ty + 22, C.a, "12px Prompt, sans-serif", "center");
    text(g, "+A", cx + r, ty + 22, C.a, "12px Prompt, sans-serif", "center");
    text(g, "สมดุล", cx, ty + 22, C.ink, "12px Prompt, sans-serif", "center");
    arrow(g, px, ty - 58, px + v / (A * w) * 48, C.v, "v");
    arrow(g, px, ty - 76, px + a / (A * w * w) * 48, C.a, "a");
    var q = fit($("vaGr"), 0.62), h = q.g, half = q.w / 2, rx = half * 0.36, ry = q.h * 0.34, y0 = q.h / 2 + 10;
    [["v กับ x", C.v, half * 0.5], ["a กับ x", C.a, half * 1.5]].forEach(function (p, i) {
      var x0 = p[2];
      text(h, p[0], x0, 16, p[1], "600 15px Mitr, sans-serif", "center");
      line(h, x0 - rx - 10, y0, x0 + rx + 10, y0, C.muted, 1); line(h, x0, y0 - ry - 10, x0, y0 + ry + 10, C.muted, 1);
      text(h, "x", x0 + rx + 10, y0 - 5, C.muted, "12px Prompt, sans-serif", "right");
      h.strokeStyle = p[1]; h.lineWidth = 2.5; h.beginPath();
      if (i === 0) h.ellipse(x0, y0, rx, ry, 0, 0, TAU); else { h.moveTo(x0 - rx, y0 - ry); h.lineTo(x0 + rx, y0 + ry); }
      h.stroke();
      dot(h, x0 + rx * x / A, i === 0 ? y0 - ry * v / (A * w) : y0 + ry * x / A, 6, "#fff", C.ink);
    });
    put("vaXr", fmt(x, 2) + " m"); put("vaV", fmt(v, 2) + " m/s"); put("vaA", fmt(a, 2) + " m/s²");
  };

  /* ---------- 6. push the swing (resonance) ----------
     damped oscillator. The friend stands at -θ. A push while the swing moves away (ω ≥ 0) adds 6° of
     amplitude; a push while it is still coming back takes 6° off. Simplified on purpose so it is playable. */
  var sw = { id: "sw", i: 0, stars: [0, 0, 0] };
  var LEV = [2.0, 1.2, 3.5], GOAL = 30, KICK = 6, DAMP = 0.02, REACH = 3;
  sw.w0 = function () { return Math.sqrt(9.8 / LEV[sw.i]); };
  sw.period = function () { return TAU / sw.w0(); };
  sw.amp = function () { var w = sw.w0(); return Math.sqrt(sw.q * sw.q + Math.pow(sw.u / w, 2)); };
  sw.reset = function () {
    sw.q = 0; sw.u = 0; sw.boost = 0; sw.t = 0; sw.n = 0; sw.good = 0; sw.lastPush = -99; sw.hand = 0; sw.won = false; sw.hist = [[0, 0]];
    sw.say("กดปุ่ม “ผลัก!” ครั้งแรกได้เลย แล้วคอยดูว่าควรกดครั้งต่อไปตอนไหน");
  };
  sw.say = function (m, ok) { var e = $("swMsg"); e.textContent = m; e.style.background = ok === true ? "#E7F8EF" : ok === false ? "#FFF4E5" : "#EEF6FF"; };
  sw.step = function (dt) {
    var w = sw.w0(), n = Math.ceil(dt / 0.005), h = n ? dt / n : 0;
    for (var i = 0; i < n; i++) { sw.u += (-w * w * sw.q - 2 * DAMP * sw.u) * h; sw.q += sw.u * h; }
    if (sw.boost) {
      var d = (sw.boost > 0 ? 1 : -1) * Math.min(Math.abs(sw.boost), 20 * dt), A = sw.amp();
      var k = Math.max(0, A + d) / (A || 1); sw.q *= k; sw.u *= k; sw.boost -= d;
      if (Math.abs(sw.boost) < 0.01) sw.boost = 0;
    }
    sw.t += dt; sw.hand = Math.max(0, sw.hand - dt * 3);
    sw.hist.push([sw.t, sw.q]);
    sw.check();
    while (sw.hist.length > 2 && sw.hist[0][0] < sw.t - 12) sw.hist.shift();
  };
  sw.push = function () {
    if (sw.t - sw.lastPush < 0.6 * sw.period() && sw.n) { sw.say("เพิ่งผลักไป รอให้ชิงช้าแกว่งกลับมาก่อน", false); return; }
    sw.hand = 1;
    if (sw.q > REACH) { sw.say("ชิงช้าอยู่ไกลเกินมือ ผลักไม่ถึง", false); return; }
    var A = sw.amp(), withIt = sw.u >= -0.5;
    sw.n++; sw.lastPush = sw.t;
    if (A < 0.5) { sw.q = 0; sw.u = KICK * sw.w0(); }
    else sw.boost = withIt ? KICK : -KICK;
    if (!withIt) sw.say("ผลักสวนทางกับชิงช้า แกว่งเตี้ยลง", false);
    else sw.say("ได้จังหวะ! แกว่งสูงขึ้น", true);
  };
  sw.check = function () {
    if (!sw.won && sw.amp() >= GOAL - 0.5) {
      sw.won = true;
      var s = sw.n <= 7 ? 3 : sw.n <= 10 ? 2 : 1;
      sw.stars[sw.i] = Math.max(sw.stars[sw.i], s);
      sw.badge();
      sw.say("★".repeat(s) + " ถึงเป้าแล้ว ผลัก " + sw.n + " ครั้ง แรงผลักเบา ๆ ที่ตรงกับความถี่ธรรมชาติทำให้แกว่งสูงได้ (การสั่นพ้อง)" + (sw.i < 2 ? " ลองด่านต่อไป" : ""), true);
    }
  };
  sw.badge = function () {
    Array.prototype.forEach.call($("swLv").querySelectorAll("button"), function (b, i) { b.textContent = "ด่าน " + (i + 1) + (sw.stars[i] ? " " + "★".repeat(sw.stars[i]) : ""); });
  };
  sw.draw = function () {
    var o = fit($("swCv"), 0.72), g = o.g, W = o.w, H = o.h, cx = W * 0.56, py = 16, len = (H - 60) * (0.55 + 0.45 * LEV[sw.i] / 3.5), th = sw.q * D;
    line(g, cx - 46, py, cx + 46, py, "#CBD5E1", 8);
    line(g, 6, H - 8, W - 6, H - 8, C.ink, 2);
    [-1, 1].forEach(function (s) { line(g, cx, py, cx + s * len * Math.sin(GOAL * D), py + len * Math.cos(GOAL * D), C.a, 1.5, [3, 5]); });
    var sx = cx + len * Math.sin(th), sy = py + len * Math.cos(th);
    line(g, cx, py, sx, sy, C.muted, 2.5);
    g.save(); g.translate(sx, sy); g.rotate(-th);
    line(g, -13, 0, 13, 0, C.ink, 5);
    line(g, 0, -3, 0, -22, C.c, 10); line(g, 0, -3, 15, 4, C.ink, 4); line(g, 15, 4, 17, 16, C.ink, 4);
    dot(g, 0, -33, 10, C.skin, C.ink);
    g.restore();
    /* the friend who pushes, standing on the left */
    var px = cx - len * Math.sin(GOAL * D) - 26, hy = py + len - 34, reach = 14 + 20 * sw.hand;
    line(g, px, hy, px, hy + 30, C.x, 12); line(g, px, hy + 30, px - 8, H - 10, C.ink, 4); line(g, px, hy + 30, px + 8, H - 10, C.ink, 4);
    line(g, px, hy + 6, px + reach, hy + 10, C.skin, 5);
    dot(g, px, hy - 14, 11, C.skin, C.ink);
    text(g, "เชือกยาว " + LEV[sw.i].toFixed(1) + " m", 8, 18, C.muted);
    text(g, "เป้า " + GOAL + "°", W - 8, 18, C.a, "600 14px Mitr, sans-serif", "right");
    var t0 = Math.max(0, sw.t - 12);
    var at = function (t) {
      var T = t0 + t, hs = sw.hist;
      if (T > sw.t + 1e-9) return null;
      var lo = 0, hi = hs.length - 1;
      while (lo < hi) { var m = (lo + hi) >> 1; if (hs[m][0] < T) lo = m + 1; else hi = m; }
      return Math.max(-1, Math.min(1, hs[lo][1] / 40));
    };
    var goal = function () { return GOAL / 40; }, neg = function () { return -GOAL / 40; };
    graph($("swGr"), 0.5, [{ label: "θ", col: C.x, fns: [{ f: goal, col: C.a, dash: [3, 5], nodot: 1 }, { f: neg, col: C.a, dash: [3, 5], nodot: 1 }, { f: at, col: C.x }] }],
      12, sw.t - t0, [["เวลา (12 วินาทีล่าสุด)", 6]]);
    put("swQ", fmt(sw.q, 0) + "°"); put("swM", fmt(sw.amp(), 0) + "°"); put("swN", sw.n + " ครั้ง");
  };

  /* ---------- wire up ---------- */
  [pd, sp, ph, va, sw].forEach(add);
  slider("pdL", "m", 2, function (v) { pd.L = v; pd.t = 0; pd.draw(); });
  seg("pdG", function (v) { pd.g = v; pd.t = 0; pd.draw(); });
  slider("spM", "kg", 1, function (v) { sp.m = v; sp.t = 0; sp.draw(); });
  slider("spK", "N/m", 0, function (v) { sp.k = v; sp.t = 0; sp.draw(); });
  seg("phP", function (v) { ph.p = v; ph.draw(); });
  $("vaX").addEventListener("input", function (e) {
    va.user = true; setRun(va, false);
    var a = Math.asin(Math.max(-1, Math.min(1, +e.target.value / va.A)));
    va.th = Math.cos(va.th) >= 0 ? a : Math.PI - a;
    put("vaXo", fmt(+e.target.value, 2) + " m"); va.draw();
  });
  seg("vaD", function (d) { var a = Math.asin(Math.sin(va.th)); va.th = d > 0 ? a : Math.PI - a; va.draw(); });
  var vaDraw = va.draw; va.draw = function () { if (va.run) va.dirButtons(); vaDraw.call(va); };
  va.show();
  seg("swLv", function (i) { sw.i = i; sw.reset(); sw.draw(); });
  $("swPush").addEventListener("click", function () { sw.user = true; sw.seen = true; if (!sw.run) setRun(sw, true); sw.push(); sw.draw(); });
  sw.reset();

  var auto = { pd: 1, sp: 1, ph: 1, va: 1 };
  function see(s, v) {
    s.seen = v;
    if (!v) return;
    if (auto[s.id] && !s.user && !reduce) setRun(s, true); else { s.draw(); if (s.run) kick(); }
  }
  sims.forEach(function (s) { s.draw(); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { sims.forEach(function (s) { if (s.id === e.target.id) see(s, e.isIntersecting); }); });
    });
    sims.forEach(function (s) { io.observe($(s.id)); });
  } else sims.forEach(function (s) { see(s, true); });
  window.addEventListener("resize", function () { sims.forEach(function (s) { s.draw(); }); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sims.forEach(function (s) { s.draw(); }); });
})();
