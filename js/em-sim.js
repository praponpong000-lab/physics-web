/* Chapter 15 simulations: charge in B (r = mv/qB), AC sine wave, transformer,
   Faraday/Lenz induction (magnet and coil), DC motor torque (M = NIAB cos a). */
(function () {
  "use strict";
  // a missing element (e.g. an old cached page) gets a detached stand-in so one sim cannot break the others
  var $ = function (id) { return document.getElementById(id) || document.createElement("output"); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", RED = "#c0336f", BLUE = "#2563EB", GOLD = "#D97706",
    GREEN = "#0d8458", NCOL = "#DC2626", SCOL = "#2563EB", COPPER = "#B45309", FONT = "Prompt, sans-serif";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var draws = [];
  function redrawAll() { draws.forEach(function (f) { f(); }); }
  var rz = 0;
  window.addEventListener("resize", function () {
    if (!rz) rz = requestAnimationFrame(function () { rz = 0; redrawAll(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawAll);

  // ---------- helpers ----------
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
  // text on a rounded label; y is the vertical centre. Returns the box.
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
  function arrow(g, x1, y1, x2, y2, col, lw, hs) {
    var a = Math.atan2(y2 - y1, x2 - x1); lw = lw || 3; hs = hs || 10;
    g.strokeStyle = col; g.lineWidth = lw;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - hs * 0.7 * Math.cos(a), y2 - hs * 0.7 * Math.sin(a)); g.stroke();
    head(g, x2, y2, a, col, hs);
  }
  function slider(id, cb, fmt) {
    var el = $(id), out = $(id + "o");
    function show(v) { out.textContent = fmt ? fmt(v) : String(v); }
    el.addEventListener("input", function () { show(+el.value); cb(+el.value, true); });
    show(+el.value); cb(+el.value, false);
    return { el: el, set: function (v) { el.value = v; show(v); } };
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
  // animation loop that only runs while switched on and while the canvas is on screen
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

  // ---------- 1) charge circling in a uniform B ----------
  // F = qv x B. B into page: positive charge turns counter-clockwise; negative clockwise. B out of page: reversed.
  (function () {
    var cv = document.getElementById("cqStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.86 : 0.62; });
    var m = 1.67e-27, q = 1.6e-19, s = { v: 3, B: 0.5, sign: 1, dir: 1, ang: 0.9 };
    function draw() {
      var g = st.begin(), W = st.w, H = st.h, top = 30;
      var rot = s.sign * s.dir; // +1 = counter-clockwise on screen
      g.strokeStyle = g.fillStyle = "#CBD5E1"; g.lineWidth = 1.6;
      for (var x = 16; x < W - 4; x += 30) for (var y = top + 14; y < H - 4; y += 30) {
        g.beginPath();
        if (s.dir > 0) { g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); }
        else { g.arc(x, y, 5, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
      }
      var r = m * s.v * 1e6 / (q * s.B);
      var cx = W / 2, cy = top + (H - top) / 2;
      var Rmax = Math.min(W / 2 - 26, (H - top) / 2 - 24);
      var R = Rmax * (s.v / s.B) / 10;          // drawn to scale: r is proportional to v/B
      g.strokeStyle = "rgba(217,119,6,.5)"; g.lineWidth = 2; g.setLineDash([5, 5]);
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.setLineDash([]);
      var a = -rot * s.ang;
      g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath();
      if (rot > 0) g.arc(cx, cy, R, a, a + 1.5); else g.arc(cx, cy, R, a - 1.5, a);
      g.stroke();
      g.fillStyle = MUTED; g.beginPath(); g.arc(cx, cy, 2.5, 0, 7); g.fill();
      var px = cx + R * Math.cos(a), py = cy + R * Math.sin(a);
      var tx = rot * Math.sin(a), ty = -rot * Math.cos(a);
      var vl = 40, fl = clamp(R - 8, 14, 34);
      arrow(g, px, py, px + vl * tx, py + vl * ty, BLUE, 3);
      arrow(g, px, py, px - fl * Math.cos(a), py - fl * Math.sin(a), RED, 3);
      g.fillStyle = s.sign > 0 ? RED : BLUE; g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill();
      txt(g, s.sign > 0 ? "+" : "−", px, py + 5, "#fff", "center", 15, true);
      txt(g, "v", px + (vl + 11) * tx, py + (vl + 11) * ty + 5, BLUE, "center", 15, true);
      txt(g, "F", px - (fl + 11) * Math.cos(a), py - (fl + 11) * Math.sin(a) + 5, RED, "center", 15, true);
      var b1 = pill(g, s.dir > 0 ? "× คือ B พุ่งเข้ากระดาษ" : "• คือ B พุ่งออกจากกระดาษ", 4, 13, { align: "left", stroke: GRID });
      font(g, 12, true);
      var t2 = rot > 0 ? "หมุนทวนเข็มนาฬิกา" : "หมุนตามเข็มนาฬิกา", w2 = g.measureText(t2).width + 12;
      var row2 = W - 4 - w2 < b1.x + b1.w + 6;
      pill(g, t2, W - 4, row2 ? 37 : 13, { align: "right", col: GOLD, bold: true, stroke: GRID });
      var T = 2 * Math.PI * m / (q * s.B);
      $("cqR").textContent = (r * 100).toFixed(1) + " cm";
      $("cqT").textContent = (T * 1e9).toFixed(0) + " ns";
      $("cqF").textContent = (q * s.v * 1e6 * s.B * 1e13).toFixed(1) + " ×10⁻¹³ N";
    }
    var loop = looper(cv, function (dt) { s.ang += dt * 3.2 * s.B; draw(); });
    seg("cqS", function (v) { s.sign = Number(v); draw(); });
    seg("cqD", function (v) { s.dir = Number(v); draw(); });
    slider("cqV", function (v) { s.v = v; draw(); });
    slider("cqB", function (v) { s.B = v; draw(); });
    var btn = playBtn("cqPlay", function (on) { loop.set(on); });
    draws.push(draw);
    if (!reduce) { btn.set(true); loop.set(true); }
  })();

  // ---------- 2) AC voltage v = Vm sin(wt) ----------
  (function () {
    var cv = document.getElementById("acStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.78 : 0.5; });
    var s = { Vm: 310, f: 50, t: 5 }, TMAX = 40, tSl;
    function draw() {
      var g = st.begin(), W = st.w, H = st.h, x0 = 46, x1 = W - 10, top = 10, bot = H - 46;
      var mid = (top + bot) / 2, A = (bot - top) / 2 - 2;
      var Y = function (v) { return mid - v / 420 * A; };
      var X = function (ms) { return x0 + ms / TMAX * (x1 - x0); };
      var w = 2 * Math.PI * s.f / 1000; // rad per ms
      g.strokeStyle = GRID; g.lineWidth = 1; g.beginPath();
      for (var k = 1; k <= 4; k++) { g.moveTo(X(k * 10), top); g.lineTo(X(k * 10), bot); }
      g.stroke();
      g.strokeStyle = "#94A3B8"; g.lineWidth = 1.5; g.beginPath();
      g.moveTo(x0, mid); g.lineTo(x1, mid); g.moveTo(x0, top); g.lineTo(x0, bot); g.stroke();
      var vr = s.Vm / Math.SQRT2;
      [[s.Vm, RED], [vr, BLUE], [-s.Vm, RED]].forEach(function (l) {
        g.strokeStyle = l[1]; g.lineWidth = 1.5; g.setLineDash([5, 4]);
        g.beginPath(); g.moveTo(x0, Y(l[0])); g.lineTo(x1, Y(l[0])); g.stroke();
      });
      g.setLineDash([]);
      var lVm = Y(s.Vm), lR = Y(vr);
      if (lR - lVm < 15) { var c = (lR + lVm) / 2; lVm = c - 7.5; lR = c + 7.5; }
      txt(g, "Vm", x0 - 5, lVm + 4, RED, "right", 12, true);
      txt(g, "Vrms", x0 - 5, lR + 4, BLUE, "right", 12, true);
      txt(g, "−Vm", x0 - 5, Y(-s.Vm) + 4, RED, "right", 12, true);
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
      for (var p = 0; p <= x1 - x0; p++) {
        var yy = Y(s.Vm * Math.sin(w * p / (x1 - x0) * TMAX));
        if (!p) g.moveTo(x0, yy); else g.lineTo(x0 + p, yy);
      }
      g.stroke();
      var vNow = s.Vm * Math.sin(w * s.t), xc = X(s.t), yc = Y(vNow);
      g.strokeStyle = GOLD; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xc, top); g.lineTo(xc, bot); g.stroke();
      g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x0, yc); g.lineTo(xc, yc); g.stroke(); g.setLineDash([]);
      g.fillStyle = GOLD; g.beginPath(); g.arc(xc, yc, 7, 0, 7); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke();
      var right = xc < (x0 + x1) / 2, ly = clamp(yc + (vNow >= 0 ? 18 : -18), top + 10, bot - 10);
      pill(g, "v = " + vNow.toFixed(0) + " V", xc + (right ? 10 : -10), ly, { align: right ? "left" : "right", col: GOLD, bold: true, stroke: GRID });
      var Tms = 1000 / s.f, xb = X(Tms), yb = bot + 14;
      g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath();
      g.moveTo(x0, yb - 5); g.lineTo(x0, yb + 5); g.moveTo(x0, yb); g.lineTo(xb, yb); g.moveTo(xb, yb - 5); g.lineTo(xb, yb + 5); g.stroke();
      pill(g, "1 คาบ T = " + Tms.toFixed(0) + " ms", (x0 + xb) / 2, yb, { px: 11, clamp: [x0 + 4, x1] });
      for (k = 0; k <= 4; k++) txt(g, k === 4 ? "40 ms" : String(k * 10), X(k * 10), H - 5, MUTED, k === 4 ? "right" : "center", 11);
      $("acR").textContent = vr.toFixed(1) + " V";
      $("acT").textContent = Tms.toFixed(1) + " ms";
      $("acNow").textContent = vNow.toFixed(0) + " V";
      $("acInfo").textContent = "ω = 2πf = " + (2 * s.f) + "π ≈ " + (2 * Math.PI * s.f).toFixed(0) + " rad/s · v = Vm sin ωt";
    }
    var loop = looper(cv, function (dt) {
      s.t += dt * 10; if (s.t > TMAX) s.t -= TMAX;   // slowed down 100 times
      tSl.set(Math.round(s.t * 2) / 2); draw();
    });
    slider("acV", function (v) { s.Vm = v; draw(); });
    slider("acF", function (v) { s.f = v; draw(); });
    tSl = slider("acTm", function (v, user) { s.t = v; if (user) { btn.set(false); loop.set(false); } draw(); }, function (v) { return v.toFixed(1); });
    var btn = playBtn("acPlay", function (on) { loop.set(on); });
    draws.push(draw);
    if (!reduce) { btn.set(true); loop.set(true); }
  })();

  // ---------- 3) transformer ----------
  (function () {
    var cv = document.getElementById("tfStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.9 : 0.58; });
    var s = { n1: 1000, n2: 500, eta: 100, ph: 0.9 };
    function draw() {
      var g = st.begin(), W = st.w, H = st.h;
      var E1 = 220, E2 = E1 * s.n2 / s.n1, I2 = E2 / 100, P2 = E2 * I2, P1 = P2 / (s.eta / 100), I1 = P1 / E1;
      var x = W * 0.22, w = W * 0.56, y = 34, h = H - 34 - 60, t = clamp(W * 0.065, 20, 32), midY = y + h / 2;
      g.fillStyle = "#CBD5E1"; rrect(g, x, y, w, h, 6); g.fill();
      g.fillStyle = "#fff"; g.fillRect(x + t, y + t, w - 2 * t, h - 2 * t);
      // magnetic flux in the core: alternates direction with the AC
      var fl = Math.sin(s.ph), dir = fl >= 0 ? 0 : Math.PI;
      g.globalAlpha = 0.25 + 0.75 * Math.abs(fl);
      [-0.28, 0.28].forEach(function (k) {
        head(g, W / 2 + k * w + (fl >= 0 ? 5 : -5), y + t / 2, dir, GREEN, 9);
        head(g, W / 2 + k * w + (fl >= 0 ? -5 : 5), y + h - t / 2, dir + Math.PI, GREEN, 9);
      });
      g.globalAlpha = 1;
      txt(g, "Φ", W / 2, y + t / 2 + 5, GREEN, "center", 13, true);
      function coil(xl, n, col) {
        var k = Math.max(1, Math.round(n / 100)), top = y + t + 6, len = h - 2 * t - 12;
        g.strokeStyle = col; g.lineWidth = 3;
        for (var i = 0; i < k; i++) {
          var yy = top + (i + 0.5) * len / k;
          g.beginPath(); g.moveTo(xl - 7, yy + 3); g.lineTo(xl + t + 7, yy - 3); g.stroke();
        }
        return { a: top + 0.5 * len / k, b: top + (k - 0.5) * len / k };
      }
      var c1 = coil(x, s.n1, RED), c2 = coil(x + w - t, s.n2, BLUE);
      var sx = W * 0.075, lx = W * 0.925, R = Math.min(12, W * 0.035);
      g.lineWidth = 2;
      g.strokeStyle = RED; g.beginPath();
      g.moveTo(x - 7, c1.a + 3); g.lineTo(sx, c1.a + 3); g.lineTo(sx, midY - R);
      g.moveTo(x - 7, c1.b + 3); g.lineTo(sx, c1.b + 3); g.lineTo(sx, midY + R); g.stroke();
      g.strokeStyle = BLUE; g.beginPath();
      g.moveTo(x + w + 7, c2.a - 3); g.lineTo(lx, c2.a - 3); g.lineTo(lx, midY - R);
      g.moveTo(x + w + 7, c2.b - 3); g.lineTo(lx, c2.b - 3); g.lineTo(lx, midY + R); g.stroke();
      // AC source
      g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(sx, midY, R, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(sx - R * 0.6, midY);
      g.bezierCurveTo(sx - R * 0.3, midY - R * 0.7, sx, midY - R * 0.7, sx, midY);
      g.bezierCurveTo(sx, midY + R * 0.7, sx + R * 0.3, midY + R * 0.7, sx + R * 0.6, midY); g.stroke();
      // lamp as the load; glow grows with output power
      var b = clamp(P2 / 500, 0, 1);
      if (b > 0.01) {
        var gr = g.createRadialGradient(lx, midY, R * 0.5, lx, midY, R + 18 * b);
        gr.addColorStop(0, "rgba(251,191,36," + (0.85 * b + 0.1) + ")"); gr.addColorStop(1, "rgba(251,191,36,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(lx, midY, R + 18 * b, 0, 7); g.fill();
      }
      g.fillStyle = "rgb(255," + Math.round(255 - 60 * b) + "," + Math.round(230 - 200 * b) + ")";
      g.strokeStyle = INK; g.beginPath(); g.arc(lx, midY, R, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(lx - R * 0.5, midY + R * 0.3); g.lineTo(lx - R * 0.2, midY - R * 0.3); g.lineTo(lx + R * 0.2, midY + R * 0.3); g.lineTo(lx + R * 0.5, midY - R * 0.3); g.stroke();
      // labels
      var xl1 = x + t / 2, xl2 = x + w - t / 2;
      pill(g, "ขดลวดปฐมภูมิ", xl1, 15, { col: RED, bold: true, clamp: [2, W / 2 - 2] });
      pill(g, "ขดลวดทุติยภูมิ", xl2, 15, { col: BLUE, bold: true, clamp: [W / 2 + 2, W - 2] });
      txt(g, s.n2 > s.n1 ? "หม้อแปลงขึ้น" : s.n2 < s.n1 ? "หม้อแปลงลง" : "แรงดันเท่าเดิม", W / 2, midY - 2, INK, "center", 14, true);
      txt(g, "N₂/N₁ = " + (s.n2 / s.n1).toFixed(2), W / 2, midY + 17, MUTED, "center", 12);
      var yr = H - 36;
      txt(g, "E₁ = 220 V", clamp(xl1, 46, W / 2 - 46), yr, RED, "center", 13, true);
      txt(g, "N₁ = " + s.n1 + " รอบ", clamp(xl1, 46, W / 2 - 46), yr + 19, INK, "center", 12);
      txt(g, "E₂ = " + (E2 < 100 ? E2.toFixed(1) : E2.toFixed(0)) + " V", clamp(xl2, W / 2 + 46, W - 46), yr, BLUE, "center", 13, true);
      txt(g, "N₂ = " + s.n2 + " รอบ", clamp(xl2, W / 2 + 46, W - 46), yr + 19, INK, "center", 12);
      $("tfE").textContent = E2.toFixed(1) + " V";
      $("tfI2").textContent = I2.toFixed(2) + " A";
      $("tfI1").textContent = I1.toFixed(2) + " A";
      $("tfInfo").textContent = "กำลังด้านทุติยภูมิ P₂ = " + P2.toFixed(0) + " W · กำลังที่ดึงจากด้านปฐมภูมิ P₁ = " + P1.toFixed(0) + " W";
    }
    var loop = looper(cv, function (dt) { s.ph += dt * 2.5; draw(); });
    slider("tfN1", function (v) { s.n1 = v; draw(); });
    slider("tfN2", function (v) { s.n2 = v; draw(); });
    slider("tfEta", function (v) { s.eta = v; draw(); });
    var btn = playBtn("tfPlay", function (on) { loop.set(on); });
    draws.push(draw);
    if (!reduce) { btn.set(true); loop.set(true); }
  })();

  // ---------- 4) Faraday and Lenz: bar magnet and coil with a galvanometer ----------
  // Coil axis = +x (to the right). Flux per turn is measured along +x.
  // emf = -N dPhi/dt. emf < 0 means the induced field points -x (left), so the coil's left end is an N pole.
  // The helix is drawn so that, going along the wire from its left end to its right end, each front half-turn goes UP.
  // Induced field -x  <=>  current goes UP on the front of the coil  <=>  current leaves the coil's right end.
  (function () {
    var cv = document.getElementById("flStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.76 : 0.5; });
    var PHI = 4e-4, s = { pol: 1, u: 0.1, N: 100, emf: 0, needle: 0, phi: 0, auto: false, at: 0, drag: null, msg: "" };
    var lastPhi = null, geo = { tip: 0, tail: 0, cy: 0, mh: 0, sc: 1 }, xSl, btn, loop;
    function sm(x) { return x * x * (3 - 2 * x); }
    function flux(u) { // average flux per turn (Wb), signed along +x
      var p = -6 + 10 * u, sum = 0; // magnet tip position (cm); coil spans 0..8 cm
      for (var i = 0; i < 16; i++) {
        var d = (i + 0.5) / 16 * 8 - p;
        sum += d <= 0 ? 1 : 1 / (1 + Math.pow(d / 2, 3));
      }
      return s.pol * PHI * sum / 16;
    }
    function draw() {
      var g = st.begin(), W = st.w, H = st.h;
      var cy = Math.round(H * 0.37), r = Math.min(30, H * 0.13), cL = W * 0.52, Lp = W * 0.34, cR = cL + Lp, sc = Lp / 8;
      var ML = W * 0.24, mh = Math.min(13, r * 0.45);
      var tip = cL + (-6 + 10 * s.u) * sc, tail = tip - ML;
      geo = { tip: tip, tail: tail, cy: cy, mh: mh, sc: sc };
      var nT = Math.round(s.N / 25), p = Lp / nT, i, xa;
      var on = Math.abs(s.emf) > 8e-4, up = s.emf < 0;
      // back halves of the turns (behind the magnet)
      g.strokeStyle = "rgba(180,83,9,.35)"; g.lineWidth = 2;
      for (i = 0; i < nT; i++) { xa = cL + i * p; g.beginPath(); g.moveTo(xa + p / 2, cy - r); g.lineTo(xa + p, cy + r); g.stroke(); }
      // magnet
      var half = ML / 2, face = s.pol > 0 ? "N" : "S", back = s.pol > 0 ? "S" : "N";
      g.fillStyle = back === "N" ? NCOL : SCOL; g.fillRect(tail, cy - mh, half, 2 * mh);
      g.fillStyle = face === "N" ? NCOL : SCOL; g.fillRect(tail + half, cy - mh, half, 2 * mh);
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(tail, cy - mh, ML, 2 * mh);
      txt(g, back, tail + half / 2, cy + 5, "#fff", "center", 14, true);
      txt(g, face, tail + 1.5 * half, cy + 5, "#fff", "center", 14, true);
      // front halves
      g.strokeStyle = COPPER; g.lineWidth = 3.2;
      for (i = 0; i < nT; i++) { xa = cL + i * p; g.beginPath(); g.moveTo(xa, cy + r); g.lineTo(xa + p / 2, cy - r); g.stroke(); }
      if (on) {
        var ang = Math.atan2(-2 * r, p / 2) + (up ? 0 : Math.PI), every = 1;
        for (i = 0; i < nT; i += every) { xa = cL + i * p; head(g, xa + p / 4 + 2.5 * Math.cos(ang), cy + 2.5 * Math.sin(ang), ang, RED, 9); }
      }
      // induced magnetic field of the coil and its poles
      if (on) {
        var yb = cy - r - 15, lp = up ? "N" : "S", rp = up ? "S" : "N";
        if (up) arrow(g, cR - 13, yb, cL + 13, yb, GREEN, 2.5, 8); else arrow(g, cL + 13, yb, cR - 13, yb, GREEN, 2.5, 8);
        pill(g, lp, cL, yb, { col: "#fff", bg: lp === "N" ? NCOL : SCOL, bold: true });
        pill(g, rp, cR, yb, { col: "#fff", bg: rp === "N" ? NCOL : SCOL, bold: true });
      }
      // galvanometer and leads
      var gx = (cL + cR) / 2, gy = H - 12, Rg = clamp(gy - (cy + r) - 24, 20, 36);
      g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.moveTo(cL, cy + r); g.lineTo(cL, gy); g.lineTo(gx - Rg, gy); g.stroke();
      g.beginPath(); g.moveTo(cR, cy + r); g.lineTo(cR, gy); g.lineTo(gx + Rg, gy); g.stroke();
      if (on) {
        var ym = (cy + r + gy) / 2;
        head(g, cL, ym + (up ? -5 : 5), up ? -Math.PI / 2 : Math.PI / 2, RED, 10);
        head(g, cR, ym + (up ? 5 : -5), up ? Math.PI / 2 : -Math.PI / 2, RED, 10);
      }
      g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.arc(gx, gy, Rg, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = MUTED; g.lineWidth = 1.5;
      for (var k = -4; k <= 4; k++) {
        var ta = -Math.PI / 2 + k * 55 / 4 * Math.PI / 180, r1 = Rg * (k === 0 ? 0.68 : 0.78);
        g.beginPath(); g.moveTo(gx + r1 * Math.cos(ta), gy + r1 * Math.sin(ta)); g.lineTo(gx + Rg * 0.92 * Math.cos(ta), gy + Rg * 0.92 * Math.sin(ta)); g.stroke();
      }
      var na = -Math.PI / 2 + s.needle * 55 * Math.PI / 180;
      g.strokeStyle = RED; g.lineWidth = 2.5; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Rg * 0.86 * Math.cos(na), gy + Rg * 0.86 * Math.sin(na)); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(gx, gy, 3.5, 0, 7); g.fill();
      txt(g, "G", gx - Rg * 0.55, gy - 3, INK, "center", 12, true);
      if (tip < cL - 6 && !s.auto) pill(g, "ลากแม่เหล็กได้", tail + ML / 2, cy + mh + 16, { px: 11, col: MUTED, clamp: [2, cL - 4] });
      // read-outs and the Lenz explanation
      $("flPhi").textContent = (Math.abs(s.phi) * 1e4).toFixed(2) + " ×10⁻⁴ Wb";
      $("flEmf").textContent = (Math.abs(s.emf) * 1000).toFixed(1) + " mV";
      $("flPole").textContent = on ? "ขั้ว " + (up ? "N" : "S") : "ไม่มี";
      var msg;
      if (!on) msg = "แม่เหล็กอยู่นิ่ง ฟลักซ์ไม่เปลี่ยน จึงไม่มีกระแสเหนี่ยวนำ เข็มชี้ 0";
      else if (s.emf * s.pol < 0) msg = "ขั้ว " + face + " เคลื่อนเข้าหาขดลวด ฟลักซ์เพิ่มขึ้น กระแสเหนี่ยวนำทำให้ปลายซ้ายของขดลวดเป็นขั้ว " + face + " ผลักต้านแม่เหล็กไว้ (กฎของเลนซ์)";
      else msg = "ขั้ว " + face + " เคลื่อนออกจากขดลวด ฟลักซ์ลดลง กระแสเหนี่ยวนำทำให้ปลายซ้ายของขดลวดเป็นขั้ว " + back + " ดึงรั้งแม่เหล็กไว้ (กฎของเลนซ์)";
      if (msg !== s.msg) { s.msg = msg; $("flWhy").textContent = msg; }
    }
    function step(dt) {
      if (s.auto) {
        s.at += dt;
        var ph = (s.at % 5) / 5, e = ph < 0.3 ? sm(ph / 0.3) : ph < 0.5 ? 1 : ph < 0.8 ? 1 - sm((ph - 0.5) / 0.3) : 0;
        s.u += clamp(0.05 + 0.9 * e - s.u, -1.2 * dt, 1.2 * dt);
        xSl.set(Math.round(s.u * 100));
      }
      var phi = flux(s.u);
      if (dt > 0) {
        if (lastPhi !== null) s.emf += (-s.N * (phi - lastPhi) / dt - s.emf) * (1 - Math.exp(-dt / 0.08));
        lastPhi = phi;
        s.needle += (clamp(s.emf / 0.06, -1, 1) - s.needle) * (1 - Math.exp(-dt / 0.07));
      }
      s.phi = phi;
      draw();
      if (!s.auto && !s.drag && dt > 0 && Math.abs(s.emf) < 5e-5 && Math.abs(s.needle) < 0.002) {
        s.emf = 0; s.needle = 0; loop.set(false); draw();
      }
    }
    loop = looper(cv, step);
    function stopAuto() { if (s.auto) { s.auto = false; btn.set(false); } }
    function wake() { loop.set(true); }
    seg("flS", function (v) { s.pol = Number(v); lastPhi = flux(s.u); s.phi = lastPhi; s.emf = 0; draw(); });
    xSl = slider("flX", function (v, user) { if (!user) return; s.u = v / 100; stopAuto(); wake(); });
    slider("flN", function (v) { s.N = v; draw(); });
    btn = playBtn("flPlay", function (on) {
      s.auto = on; if (on) s.at = s.u > 0.5 ? 1.5 : 4; wake();
    });
    function pos(e) { var rc = cv.getBoundingClientRect(); return { x: e.clientX - rc.left, y: e.clientY - rc.top }; }
    function onMagnet(p) { return p.x > geo.tail - 12 && p.x < geo.tip + 12 && Math.abs(p.y - geo.cy) < geo.mh + 18; }
    cv.addEventListener("pointerdown", function (e) {
      var p = pos(e); if (!onMagnet(p)) return;
      s.drag = { x: p.x, u: s.u }; stopAuto();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      wake(); e.preventDefault();
    });
    cv.addEventListener("pointermove", function (e) {
      var p = pos(e);
      if (!s.drag) { cv.style.cursor = onMagnet(p) ? "grab" : ""; return; }
      s.u = clamp(s.drag.u + (p.x - s.drag.x) / (10 * geo.sc), 0, 1); xSl.set(Math.round(s.u * 100));
    });
    function end() { s.drag = null; }
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    s.phi = flux(s.u); lastPhi = s.phi;
    draws.push(draw);
    draw();
    if (!reduce) { btn.set(true); s.auto = true; s.at = 4; wake(); }
  })();

  // ---------- 5) DC motor seen end-on ----------
  // B points right (N pole left, S pole right). F = I L x B: current out of page -> force up, into page -> force down.
  // The commutator always sends current OUT of the page in the side that is on the right,
  // so the torque is always counter-clockwise. Torque M = N I A B cos(alpha), alpha = angle between coil plane and B.
  (function () {
    var cv = document.getElementById("mtStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 1.1 : 0.72; });
    var N = 50, L = 0.1, Wd = 0.05, A = L * Wd;
    var s = { I: 2, B: 0.3, th: 20 * Math.PI / 180, om: 0, flashUntil: 0, side: true, msg: "" }, aSl, btn, loop;
    function M(th) { return N * s.I * A * s.B * Math.abs(Math.cos(th)); }
    function draw() {
      var g = st.begin(), W = st.w, H = st.h, Hv = Math.round(H * 0.62);
      var top = 26, cx = W / 2, cy = top + (Hv - top) / 2, half = (Hv - top) / 2 - 4;
      var pw = Math.max(24, W * 0.075), ph = Math.min(half, 80), k;
      // field lines from N to S
      g.strokeStyle = "#CBD5E1"; g.lineWidth = 1.5;
      for (k = -2; k <= 2; k++) {
        var yy = cy + k * ph / 2.5;
        g.beginPath(); g.moveTo(pw + 8, yy); g.lineTo(W - pw - 8, yy); g.stroke();
        head(g, pw + 8 + (W - 2 * pw - 16) * 0.2, yy, 0, "#CBD5E1", 8);
        head(g, W - pw - 12, yy, 0, "#CBD5E1", 8);
      }
      g.fillStyle = NCOL; rrect(g, 4, cy - ph, pw, 2 * ph, 6); g.fill();
      g.fillStyle = SCOL; rrect(g, W - 4 - pw, cy - ph, pw, 2 * ph, 6); g.fill();
      txt(g, "N", 4 + pw / 2, cy + 6, "#fff", "center", 18, true);
      txt(g, "S", W - 4 - pw / 2, cy + 6, "#fff", "center", 18, true);
      var r = Math.min((W - 2 * pw) / 2 - 44, half * 0.48), Fmax = half - r - 8;
      var Fl = Fmax * (0.35 + 0.65 * s.I * s.B / 1.5);
      var c = Math.cos(s.th), sn = Math.sin(s.th);
      var A1 = { x: cx + r * c, y: cy - r * sn, ring: GOLD }, B1 = { x: cx - r * c, y: cy + r * sn, ring: "#64748B" };
      var aRight = c >= 0, R = aRight ? A1 : B1, Lf = aRight ? B1 : A1;
      var beta = Math.atan2(cy - R.y, R.x - cx), alpha = Math.abs(beta) * 180 / Math.PI;
      // reference (B direction) and angle alpha
      g.strokeStyle = "#94A3B8"; g.lineWidth = 1.2; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + r + 16, cy); g.stroke(); g.setLineDash([]);
      if (alpha > 1) {
        g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 22, Math.min(0, -beta), Math.max(0, -beta)); g.stroke();
        if (alpha >= 18) txt(g, "α", cx + 34 * Math.cos(beta / 2), cy - 34 * Math.sin(beta / 2) + 5, GOLD, "center", 14, true);
      }
      // moment arm of the right-hand side
      var off = beta > 0 ? 12 : -12;
      if (Math.abs(R.x - cx) > 3) {
        g.strokeStyle = GREEN; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy + off); g.lineTo(R.x, cy + off); g.stroke();
        g.lineWidth = 1.2; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(R.x, R.y); g.lineTo(R.x, cy + off); g.stroke(); g.setLineDash([]);
      }
      // coil (edge-on), axle
      g.strokeStyle = COPPER; g.lineWidth = 5; g.beginPath(); g.moveTo(A1.x, A1.y); g.lineTo(B1.x, B1.y); g.stroke();
      g.fillStyle = "#94A3B8"; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
      // forces: constant size, always vertical
      arrow(g, R.x, R.y - 12, R.x, R.y - 12 - Fl, RED, 3, 10);
      arrow(g, Lf.x, Lf.y + 12, Lf.x, Lf.y + 12 + Fl, RED, 3, 10);
      txt(g, "F", R.x + 9, R.y - 12 - Fl + 10, RED, "left", 14, true);
      txt(g, "F", Lf.x - 9, Lf.y + 12 + Fl, RED, "right", 14, true);
      [[R, true], [Lf, false]].forEach(function (o) {
        var p = o[0];
        g.fillStyle = "#fff"; g.strokeStyle = p.ring; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 10, 0, 7); g.fill(); g.stroke();
        g.fillStyle = g.strokeStyle = INK; g.lineWidth = 2;
        if (o[1]) { g.beginPath(); g.arc(p.x, p.y, 3.2, 0, 7); g.fill(); }
        else { g.beginPath(); g.moveTo(p.x - 4.5, p.y - 4.5); g.lineTo(p.x + 4.5, p.y + 4.5); g.moveTo(p.x + 4.5, p.y - 4.5); g.lineTo(p.x - 4.5, p.y + 4.5); g.stroke(); }
      });
      if (Math.abs(R.x - cx) > 40) pill(g, "แขนโมเมนต์", (cx + R.x) / 2 + 6, cy + off + (off > 0 ? 13 : -13), { px: 11, col: GREEN });
      var now = (window.performance && performance.now()) || Date.now();
      if (now < s.flashUntil) pill(g, "คอมมิวเทเตอร์กลับทิศกระแส", 4, 12, { align: "left", col: "#fff", bg: GOLD, bold: true });
      else pill(g, "แรงคู่ควบทำให้หมุนทวนเข็มนาฬิกา", 4, 12, { align: "left", col: INK, stroke: GRID });
      // torque graph M vs rotation angle
      var gt = Hv + 28, gb = H - 22, gx0 = 40, gx1 = W - 10, Mtop = 0.4;
      var X = function (deg) { return gx0 + deg / 360 * (gx1 - gx0); }, Y = function (m) { return gb - m / Mtop * (gb - gt); };
      g.strokeStyle = GRID; g.lineWidth = 1; g.beginPath();
      [90, 180, 270, 360].forEach(function (d) { g.moveTo(X(d), gt); g.lineTo(X(d), gb); }); g.stroke();
      g.strokeStyle = "#94A3B8"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx0, gt - 4); g.lineTo(gx0, gb); g.lineTo(gx1, gb); g.stroke();
      txt(g, "โมเมนต์ M (N·m) กับมุมที่หมุน", 4, gt - 13, MUTED, "left", 11);
      txt(g, "0.4", gx0 - 4, Y(0.4) + 4, MUTED, "right", 11);
      txt(g, "0.2", gx0 - 4, Y(0.2) + 4, MUTED, "right", 11);
      txt(g, "0", gx0 - 4, gb + 4, MUTED, "right", 11);
      [0, 90, 180, 270, 360].forEach(function (d) { txt(g, d + "°", X(d), H - 6, MUTED, d === 360 ? "right" : "center", 11); });
      g.strokeStyle = RED; g.lineWidth = 2.5; g.beginPath();
      for (k = 0; k <= 180; k++) { var dd = k * 2, yv = Y(M(dd * Math.PI / 180)); if (!k) g.moveTo(X(dd), yv); else g.lineTo(X(dd), yv); }
      g.stroke();
      var deg = ((s.th * 180 / Math.PI) % 360 + 360) % 360, Mn = M(s.th);
      g.fillStyle = GOLD; g.beginPath(); g.arc(X(deg), Y(Mn), 6, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke();
      $("mtAl").textContent = alpha.toFixed(0) + "°";
      $("mtM").textContent = Mn.toFixed(3) + " N·m";
      $("mtF").textContent = (N * s.I * L * s.B).toFixed(1) + " N";
      var msg = alpha > 89.5 ? "ระนาบขดลวดตั้งฉากกับ B แรงทั้งสองผ่านแกนหมุน แขนโมเมนต์เป็นศูนย์ M = 0 คอมมิวเทเตอร์กลับทิศกระแสที่ตำแหน่งนี้ ถ้าหยุดนิ่งตรงนี้มอเตอร์จะเริ่มหมุนเองไม่ได้"
        : alpha < 0.5 ? "ระนาบขดลวดขนานกับ B แขนโมเมนต์ยาวที่สุด M มากที่สุด = NIAB"
        : "แรง F ขนาดเท่าเดิมทุกตำแหน่ง แต่แขนโมเมนต์สั้นลงเมื่อ α มากขึ้น จึงได้ M = NIAB cos α";
      if (msg !== s.msg) { s.msg = msg; $("mtWhy").textContent = msg; }
    }
    function checkSwap() {
      var side = Math.cos(s.th) >= 0;
      if (side !== s.side) { s.side = side; s.flashUntil = ((window.performance && performance.now()) || Date.now()) + 1400; }
    }
    loop = looper(cv, function (dt) {
      s.om += (12 * M(s.th) - 0.8 * s.om) * dt; s.th += s.om * dt;
      if (s.th > 2 * Math.PI) s.th -= 2 * Math.PI;
      checkSwap();
      aSl.set(Math.round(s.th * 180 / Math.PI) % 360); draw();
    });
    slider("mtI", function (v) { s.I = v; draw(); });
    slider("mtB", function (v) { s.B = v; draw(); });
    aSl = slider("mtAng", function (v, user) {
      s.th = v * Math.PI / 180;
      if (user) { btn.set(false); loop.set(false); s.om = 0; checkSwap(); } else s.side = Math.cos(s.th) >= 0;
      draw();
      if (user) setTimeout(draw, 1500); // clear the commutator note after it expires
    }, function (v) { return v + "°"; });
    btn = playBtn("mtPlay", function (on) { loop.set(on); if (!on) draw(); });
    draws.push(draw);
    if (!reduce) { btn.set(true); loop.set(true); }
  })();
})();
