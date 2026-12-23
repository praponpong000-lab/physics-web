/* Wave simulations for chapter 9.
   1) transverse / longitudinal wave: y = A sin(2π(x/λ − f t)), v = fλ (slide 43)
   2) superposition of two pulses: y = yA + yB (slide 64)
   3) two-source interference: |S1P − S2P| = nλ antinode, (n − ½)λ node (slide 99) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", C = "#FF7A3D", RED = "#c0336f", BLUE = "#2563EB";
  function fit(cv, ratio) {
    var w = cv.clientWidth, d = window.devicePixelRatio || 1;
    cv.width = Math.round(w * d); cv.height = Math.round(w * ratio * d); cv.style.height = (w * ratio) + "px";
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: w * ratio };
  }
  function fmt(x, n) { return x.toFixed(n == null ? 2 : n); }
  function seg(groupId, cb) {
    var btns = document.querySelectorAll("#" + groupId + " button");
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(btns, function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        cb(b.getAttribute("data-v"));
      });
    });
  }
  function slider(id, outId, unit, digits, cb) {
    var el = $(id), out = $(outId);
    function upd() { var v = parseFloat(el.value); out.textContent = fmt(v, digits) + (unit ? " " + unit : ""); cb(v); }
    el.addEventListener("input", upd); upd();
  }
  // one shared animation loop
  var sims = [];
  var last = 0;
  function loop(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    sims.forEach(function (s) { if (s.run) { s.t += dt; } s.draw(); });
    requestAnimationFrame(loop);
  }
  function playBtn(s, id) {
    var b = $(id);
    function set(on) { s.run = on; b.textContent = on ? "หยุด" : "เล่น"; b.setAttribute("aria-pressed", on ? "true" : "false"); }
    b.addEventListener("click", function () { set(!s.run); });
    set(!reduce);
    return set;
  }
  /* "step" stops and advances a fixed time; "reset" stops at t = 0 */
  function stepReset(s, set, p, dt, onReset) {
    $(p + "Step").addEventListener("click", function () { set(false); s.t += dt; });
    $(p + "Reset").addEventListener("click", function () { set(false); s.t = 0; if (onReset) onReset(); });
  }
  /* a wide card gets a flatter picture than a phone */
  function flat(cv, wide, narrow) { return cv.clientWidth > 560 ? wide : narrow; }

  /* ---------- 1. transverse / longitudinal ---------- */
  (function () {
    var cv = $("tlStage"); if (!cv) return;
    var s = { t: 0, run: false, mode: "T", A: 1.5, f: 0.5, v: 4 };
    var L = 40; // cm shown
    function draw() {
      var o = fit(cv, flat(cv, 0.3, 0.6)), g = o.g, W = o.w, H = o.h;
      var pad = 16, sx = (W - 2 * pad) / L, cy = H * 0.52, sy = Math.min(sx, H * 0.11);
      var lam = s.v / s.f, k = 2 * Math.PI / lam, w = 2 * Math.PI * s.f;
      g.clearRect(0, 0, W, H);
      g.strokeStyle = GRID; g.lineWidth = 1; g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(pad, cy); g.lineTo(W - pad, cy); g.stroke(); g.setLineDash([]);
      var N = 41, i, x, d;
      if (s.mode === "T") {
        g.strokeStyle = "rgba(255,122,61,.45)"; g.lineWidth = 3; g.beginPath();
        for (i = 0; i <= 200; i++) { x = L * i / 200; d = s.A * Math.sin(w * s.t - k * x); g[i ? "lineTo" : "moveTo"](pad + x * sx, cy - d * sy); }
        g.stroke();
        for (i = 0; i < N; i++) {
          x = L * i / (N - 1); d = s.A * Math.sin(w * s.t - k * x);
          g.fillStyle = i === 10 ? RED : INK; g.beginPath(); g.arc(pad + x * sx, cy - d * sy, i === 10 ? 6 : 4.5, 0, 7); g.fill();
        }
        var px = pad + 10 * (L / (N - 1)) * sx;
        g.strokeStyle = RED; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(px, cy - s.A * sy - 8); g.lineTo(px, cy + s.A * sy + 8); g.stroke(); g.setLineDash([]);
      } else {
        for (i = 0; i < 81; i++) {
          x = L * i / 80; d = s.A * Math.sin(w * s.t - k * x);
          var xx = pad + (x + d) * sx;
          g.strokeStyle = i === 20 ? RED : INK; g.lineWidth = i === 20 ? 3.5 : 2;
          g.beginPath(); g.moveTo(xx, cy - H * 0.28); g.lineTo(xx, cy + H * 0.28); g.stroke();
        }
        var x0 = pad + 20 * (L / 80) * sx;
        g.strokeStyle = RED; g.setLineDash([3, 3]); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x0 - s.A * sx, cy + H * 0.33); g.lineTo(x0 + s.A * sx, cy + H * 0.33); g.stroke(); g.setLineDash([]);
      }
      // wavelength bracket
      var xa = pad, xb = pad + lam * sx;
      if (xb < W - pad) {
        g.strokeStyle = BLUE; g.fillStyle = BLUE; g.lineWidth = 2;
        g.beginPath(); g.moveTo(xa, H - 14); g.lineTo(xb, H - 14); g.moveTo(xa, H - 20); g.lineTo(xa, H - 8); g.moveTo(xb, H - 20); g.lineTo(xb, H - 8); g.stroke();
        g.font = "500 14px Mitr, sans-serif"; g.fillText("λ = " + fmt(lam, 1) + " cm", Math.max(pad, (xa + xb) / 2 - 34), H - 22);
      }
      g.fillStyle = C; g.font = "500 14px Mitr, sans-serif"; g.fillText("ทิศของคลื่น →", W - pad - 110, 18);
      $("tlL").textContent = fmt(lam, 2) + " cm";
      $("tlT").textContent = fmt(1 / s.f, 2) + " s";
      $("tlV").textContent = fmt(s.v, 1) + " cm/s";
    }
    s.draw = draw; sims.push(s);
    seg("tlMode", function (v) { s.mode = v; });
    slider("tlA", "tlAo", "cm", 1, function (v) { s.A = v; });
    slider("tlF", "tlFo", "Hz", 2, function (v) { s.f = v; });
    slider("tlVs", "tlVo", "cm/s", 1, function (v) { s.v = v; });
    var set = playBtn(s, "tlPlay");
    $("tlStep").addEventListener("click", function () { set(false); s.t += 1 / s.f / 8; });
    $("tlReset").addEventListener("click", function () { set(false); s.t = 0; });
  })();

  /* ---------- 2. superposition of two pulses ---------- */
  (function () {
    var cv = $("spStage"); if (!cv) return;
    var s = { t: 0, run: false, hB: 1, sB: 1 };
    var L = 20, v = 1, x0A = 4, x0B = 16, wd = 1.1, Tend = 12; // m, m/s
    function yA(x) { return 1 * Math.exp(-Math.pow((x - (x0A + v * s.t)) / wd, 2)); }
    function yB(x) { return s.sB * s.hB * Math.exp(-Math.pow((x - (x0B - v * s.t)) / wd, 2)); }
    function draw() {
      if (s.t > Tend) s.t = 0;
      var o = fit(cv, flat(cv, 0.32, 0.6)), g = o.g, W = o.w, H = o.h, pad = 16, sx = (W - 2 * pad) / L, cy = H * 0.55, sy = H * 0.2;
      g.clearRect(0, 0, W, H);
      g.strokeStyle = GRID; g.lineWidth = 1;
      for (var m = 0; m <= L; m += 2) { g.beginPath(); g.moveTo(pad + m * sx, cy - 4); g.lineTo(pad + m * sx, cy + 4); g.stroke(); }
      g.beginPath(); g.moveTo(pad, cy); g.lineTo(W - pad, cy); g.stroke();
      function curve(fn, col, lw, dash) {
        g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath();
        for (var i = 0; i <= 300; i++) { var x = L * i / 300; g[i ? "lineTo" : "moveTo"](pad + x * sx, cy - fn(x) * sy); }
        g.stroke(); g.setLineDash([]);
      }
      curve(yA, RED, 2, [6, 4]); curve(yB, BLUE, 2, [6, 4]);
      curve(function (x) { return yA(x) + yB(x); }, INK, 3.5);
      g.font = "500 14px Mitr, sans-serif";
      g.fillStyle = RED; g.fillText("A →", pad + (x0A + v * s.t) * sx - 14, cy - sy * 1.25);
      g.fillStyle = BLUE; g.fillText("← B", pad + (x0B - v * s.t) * sx - 14, s.sB > 0 ? cy - sy * (s.hB + 0.25) : cy + sy * (s.hB + 0.45));
      var meet = (x0A + x0B) / 2, ymax = yA(meet) + yB(meet);
      var signed = function (v) { var t = fmt(v, 2); return t === "-0.00" ? "0.00" : t; };
      $("spYa").textContent = signed(yA(meet)) + " หน่วย"; $("spYb").textContent = signed(yB(meet)) + " หน่วย";
      $("spT").textContent = fmt(s.t, 1) + " s";
      $("spY").textContent = signed(ymax) + " หน่วย";
      $("spTime").value = s.t;
    }
    s.draw = draw; sims.push(s);
    seg("spDir", function (val) { s.sB = Number(val); });
    slider("spH", "spHo", "เท่าของ A", 1, function (val) { s.hB = val; });
    var set = playBtn(s, "spPlay");
    $("spTime").addEventListener("input", function () { set(false); s.t = parseFloat(this.value); });
    stepReset(s, set, "sp", 0.5);
  })();

  /* ---------- 3. two-source interference ---------- */
  (function () {
    var cv = $("wiStage"); if (!cv) return;
    var s = { t: 0, run: false, lam: 2, d: 6, P: { x: 4, y: 13 } };
    var Wc = 24, Hc = 16; // cm field
    var off = document.createElement("canvas"), og = off.getContext("2d"), RW = 192, RH = 128;
    off.width = RW; off.height = RH; var img = og.createImageData(RW, RH);
    function src() { return [{ x: -s.d / 2, y: 1 }, { x: s.d / 2, y: 1 }]; }
    function draw() {
      var o = fit(cv, Hc / Wc), g = o.g, W = o.w, H = o.h, sc = W / Wc;
      var S = src(), k = 2 * Math.PI / s.lam, w = 2 * Math.PI * 1.0, data = img.data;
      for (var j = 0; j < RH; j++) {
        var y = Hc * (1 - (j + 0.5) / RH);
        for (var i = 0; i < RW; i++) {
          var x = -Wc / 2 + Wc * (i + 0.5) / RW;
          var r1 = Math.hypot(x - S[0].x, y - S[0].y), r2 = Math.hypot(x - S[1].x, y - S[1].y);
          var z = (Math.cos(k * r1 - w * s.t) + Math.cos(k * r2 - w * s.t)) / 2; // -1..1
          var p = (j * RW + i) * 4;
          var e = Math.max(-1, Math.min(1, z * 1.3)); data[p] = 110 + 130 * e; data[p + 1] = 170 + 80 * e; data[p + 2] = 225 + 30 * e; data[p + 3] = 255;
        }
      }
      og.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, W, H);
      function px(x) { return (x + Wc / 2) * sc; } function py(y) { return H - y * sc; }
      // sources
      S.forEach(function (q, n) { g.fillStyle = n ? BLUE : RED; g.beginPath(); g.arc(px(q.x), py(q.y), 7, 0, 7); g.fill(); });
      g.font = "500 14px Mitr, sans-serif"; g.fillStyle = INK;
      g.fillText("S₁", px(S[0].x) - 28, py(1) + 5); g.fillText("S₂", px(S[1].x) + 11, py(1) + 5);
      // probe P
      var r1 = Math.hypot(s.P.x - S[0].x, s.P.y - 1), r2 = Math.hypot(s.P.x - S[1].x, s.P.y - 1);
      g.strokeStyle = RED; g.lineWidth = 1.5; g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(px(S[0].x), py(1)); g.lineTo(px(s.P.x), py(s.P.y)); g.stroke();
      g.strokeStyle = BLUE; g.beginPath(); g.moveTo(px(S[1].x), py(1)); g.lineTo(px(s.P.x), py(s.P.y)); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(px(s.P.x), py(s.P.y), 8, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.fillText("P", px(s.P.x) + 11, py(s.P.y) - 8);
      var dr = Math.abs(r1 - r2), m = dr / s.lam, near = Math.round(m * 2) / 2, kind;
      if (Math.abs(m - near) < 0.08) kind = (near % 1 === 0) ? "แนวปฏิบัพ A" + near : "แนวบัพ N" + (near + 0.5);
      else kind = "ไม่ได้อยู่บนแนวบัพหรือปฏิบัพพอดี";
      $("wiR1").textContent = fmt(r1, 1) + " cm"; $("wiR2").textContent = fmt(r2, 1) + " cm";
      $("wiDr").textContent = fmt(dr, 2) + " cm = " + fmt(m, 2) + " λ";
      $("wiKind").textContent = kind;
      var nA = Math.ceil(s.d / s.lam) - 1, nN = Math.ceil(s.d / s.lam - 0.5);
      $("wiCount").textContent = "แนวปฏิบัพ " + (2 * nA + 1) + " แนว (A0 ถึง A" + nA + " ทั้งสองข้าง) · แนวบัพ " + (2 * nN) + " แนว";
    }
    s.draw = draw; sims.push(s);
    slider("wiL", "wiLo", "cm", 1, function (v) { s.lam = v; });
    slider("wiD", "wiDo", "cm", 1, function (v) { s.d = v; });
    stepReset(s, playBtn(s, "wiPlay"), "wi", 0.125, function () { s.P.x = 4; s.P.y = 13; });
    function place(ev) {
      var r = cv.getBoundingClientRect(), sc = r.width / Wc;
      s.P.x = (ev.clientX - r.left) / sc - Wc / 2; s.P.y = Math.max(1.3, (r.bottom - ev.clientY) / sc);
    }
    cv.addEventListener("pointerdown", function (ev) { place(ev); cv.setPointerCapture(ev.pointerId); });
    cv.addEventListener("pointermove", function (ev) { if (ev.buttons) place(ev); });
    // keyboard: arrows move P
    cv.tabIndex = 0;
    cv.addEventListener("keydown", function (ev) {
      var st = 0.5, m = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[ev.key];
      if (!m) return; ev.preventDefault(); s.P.x += m[0]; s.P.y = Math.max(1.3, s.P.y + m[1]);
    });
  })();

  /* redraw at once after any control, without waiting for the next frame */
  function redraw() { sims.forEach(function (s) { s.draw(); }); }
  document.addEventListener("click", redraw);
  document.addEventListener("input", redraw);

  /* number bar: jump to a simulation */
  Array.prototype.forEach.call(document.querySelectorAll(".jump button"), function (b) {
    b.addEventListener("click", function () { $("s" + b.getAttribute("data-go")).scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
  });

  requestAnimationFrame(loop);
})();
