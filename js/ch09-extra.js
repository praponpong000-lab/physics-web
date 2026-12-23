/* Chapter 9 (M.5) extra simulations: phase, Huygens, reflection, refraction, standing wave, diffraction and the rope game.
   Δφ = 2πΔx/λ (slide 32), y = yA + yB (slide 64), sinθ1/sinθ2 = v1/v2 (slides 90-91),
   node-node = λ/2 (slide 93), Huygens (slide 56). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", C = "#FF7A3D", RED = "#c0336f", BLUE = "#2457c5", GREEN = "#0d8458";
  var TAU = 2 * Math.PI, D = Math.PI / 180;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sims = [];

  function flat(id, wide, narrow) { return $(id).clientWidth > 560 ? wide : narrow; }
  function fit(cv, ratio) {
    var w = cv.clientWidth || 320, d = window.devicePixelRatio || 1;
    cv.width = Math.round(w * d); cv.height = Math.round(w * ratio * d); cv.style.height = (w * ratio) + "px";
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
  function text(g, s, x, y, col, align, font) {
    g.fillStyle = col; g.font = font || "500 14px Mitr, sans-serif"; g.textAlign = align || "left"; g.fillText(s, x, y); g.textAlign = "left";
  }
  function curve(g, fn, x0, x1, X, Y, col, w, dash) {
    g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath();
    for (var i = 0; i <= 320; i++) { var x = x0 + (x1 - x0) * i / 320; g[i ? "lineTo" : "moveTo"](X(x), Y(fn(x))); }
    g.stroke(); g.setLineDash([]);
  }
  function fmt(n, d) { var s = n.toFixed(d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
  function put(id, s) { $(id).textContent = s; }

  /* ---------- engine: only visible simulations animate ---------- */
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
    if (!$(s.id + "Play")) return;
    $(s.id + "Play").addEventListener("click", function () { s.user = true; setRun(s, !s.run); });
    $(s.id + "Step").addEventListener("click", function () { s.user = true; setRun(s, false); s.step(s.stepSize()); s.draw(); });
    $(s.id + "Reset").addEventListener("click", function () { s.user = true; setRun(s, false); s.t = 0; s.draw(); });
  }
  function slider(id, unit, dec, fn) {
    var el = $(id);
    function set() { put(id + "o", (+el.value).toFixed(dec) + (unit ? (unit === "°" ? "" : " ") + unit : "")); fn(+el.value); }
    el.addEventListener("input", set); set();
  }
  function seg(id, fn) {
    var bs = $(id).querySelectorAll("button");
    Array.prototype.forEach.call(bs, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(bs, function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        fn(b.getAttribute("data-v"));
      });
    });
  }

  /* ---------- phase difference: Δφ = 360° Δx / λ ---------- */
  var fa = { id: "fa", lam: 0.8, dx: 0.2 };
  fa.stepSize = function () { return 0.25; };
  fa.draw = function () {
    var o = fit($("faCv"), flat("faCv", 0.3, 0.62)), g = o.g, W = o.w, H = o.h, L = 3.2, xP = 0.4, xQ = xP + this.dx, lam = this.lam, t = this.t;
    var X = function (x) { return 14 + (W - 28) * x / L; }, amp = H * 0.28, cy = H * 0.52, Y = function (v) { return cy - v * amp; };
    var y = function (x) { return Math.sin(TAU * (x / lam - t / 2)); };
    line(g, 14, cy, W - 14, cy, GRID, 1, [5, 4]);
    curve(g, y, 0, L, X, Y, INK, 2.5);
    [["P", xP, RED], ["Q", xQ, BLUE]].forEach(function (p) {
      line(g, X(p[1]), cy, X(p[1]), Y(y(p[1])), p[2], 1.5, [3, 3]);
      dot(g, X(p[1]), Y(y(p[1])), 7, p[2], INK);
      text(g, p[0], X(p[1]), Y(y(p[1])) + (y(p[1]) > 0 ? -12 : 22), p[2], "center");
    });
    var yb = H - 12;
    line(g, X(xP), yb, X(xQ), yb, GREEN, 2); line(g, X(xP), yb - 6, X(xP), yb + 6, GREEN, 2); line(g, X(xQ), yb - 6, X(xQ), yb + 6, GREEN, 2);
    text(g, "Δx", (X(xP) + X(xQ)) / 2, yb - 7, GREEN, "center");
    text(g, "ทิศของคลื่น →", W - 14, 18, C, "right");
    var n = this.dx / lam, deg = 360 * n;
    put("faDx", this.dx.toFixed(1) + " m"); put("faDeg", fmt(deg, 0) + "°"); put("faRad", fmt(2 * n, 2) + "π rad");
    var f = Math.abs(n - Math.round(n)) < 1e-6, h = Math.abs(n - Math.floor(n) - 0.5) < 1e-6;
    put("faKind", f ? "เฟสตรงกัน" : h ? "เฟสตรงข้ามกัน" : "ไม่ตรงกันและไม่ตรงข้าม");
  };

  /* ---------- Huygens: every point of a wave front is a new source ---------- */
  var hy = { id: "hy", n: 7, shape: "P" };
  var HV = 4, HL = 2; /* cm/s, cm: one period = 0.5 s of model time, shown four times slower */
  hy.stepSize = function () { return 0.25; };
  hy.tau = function () { var k = (this.t / 2) % 1.25; return Math.min(1, k) * HL / HV; };
  hy.draw = function () {
    var o = fit($("hyCv"), 0.62), g = o.g, W = o.w, H = o.h, r = HV * this.tau(), sc = W / 7, n = this.n, i;
    var rpx = r * sc, front = [], x0 = W * 0.22;
    if (this.shape === "P") {
      for (i = 0; i < n; i++) front.push([x0, 40 + (H - 60) * i / (n - 1), 0]);
      line(g, x0, 40, x0, H - 20, INK, 3);
    } else {
      var cx = W * 0.08, cy = H / 2, R = W * 0.28, a0 = Math.asin(Math.min(0.95, (H / 2 - 36) / R));
      for (i = 0; i < n; i++) { var a = -a0 + 2 * a0 * i / (n - 1); front.push([cx + R * Math.cos(a), cy + R * Math.sin(a), a]); }
      g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, -a0, a0); g.stroke();
      dot(g, cx, cy, 5, INK);
    }
    front.forEach(function (p) {
      if (rpx > 0.5) { g.strokeStyle = BLUE; g.lineWidth = 1.2; g.beginPath(); g.arc(p[0], p[1], rpx, p[2] - Math.PI / 2, p[2] + Math.PI / 2); g.stroke(); }
      dot(g, p[0], p[1], 4, RED);
    });
    /* the new front goes on top so that the small circles never hide it */
    if (rpx > 0.5) {
      if (this.shape === "P") line(g, x0 + rpx, 40, x0 + rpx, H - 20, C, 5);
      else { g.strokeStyle = C; g.lineWidth = 5; g.beginPath(); g.arc(W * 0.08, H / 2, W * 0.28 + rpx, -a0, a0); g.stroke(); }
    }
    g.fillStyle = "rgba(255,255,255,.92)"; g.fillRect(0, 0, W, 22);
    text(g, "หน้าคลื่นเดิม", 8, 16, INK); text(g, "หน้าคลื่นใหม่", W - 8, 16, C, "right");
    put("hyTau", this.tau().toFixed(2) + " s"); put("hyR", r.toFixed(2) + " cm"); put("hyK", (r / HL).toFixed(2) + " λ");
  };

  /* ---------- reflection of a pulse: fixed end flips, free end does not ---------- */
  var rf = { id: "rf", end: "fixed" };
  var RL = 12, RX0 = 3, RW = 0.8, REND = 18; /* m, s; speed 1 m/s */
  rf.stepSize = function () { return 0.5; };
  rf.step = function (dt) { rf.t += dt; if (rf.t > REND + 1e-9) rf.t = 0; };
  rf.parts = function (x) {
    var p = function (u) { return Math.exp(-Math.pow((u - RX0 - rf.t) / RW, 2)); };
    return [p(x), (rf.end === "fixed" ? -1 : 1) * p(2 * RL - x)];
  };
  rf.draw = function () {
    var o = fit($("rfCv"), flat("rfCv", 0.3, 0.62)), g = o.g, W = o.w, H = o.h;
    var X = function (x) { return 14 + (W - 48) * x / RL; }, cy = H * 0.52, amp = H * 0.19, Y = function (v) { return cy - v * amp; };
    var sum = function (x) { var p = rf.parts(x); return p[0] + p[1]; };
    line(g, 14, cy, X(RL), cy, GRID, 1, [5, 4]);
    curve(g, function (x) { return rf.parts(x)[0]; }, 0, RL, X, Y, RED, 1.8, [6, 4]);
    curve(g, function (x) { return rf.parts(x)[1]; }, 0, RL, X, Y, BLUE, 1.8, [6, 4]);
    curve(g, sum, 0, RL, X, Y, INK, 3.5);
    if (this.end === "fixed") { g.fillStyle = "#CBD5E1"; g.fillRect(X(RL), cy - H * 0.36, 14, H * 0.72); line(g, X(RL), cy - H * 0.36, X(RL), cy + H * 0.36, INK, 3); }
    else { line(g, X(RL), cy - H * 0.42, X(RL), cy + H * 0.42, "#94A3B8", 5); dot(g, X(RL), Y(sum(RL)), 9, "#fff", INK, 3); }
    text(g, "— ตกกระทบ", 10, 18, RED); text(g, "— สะท้อน", 120, 18, BLUE);
    text(g, this.end === "fixed" ? "ปลายตรึง" : "ปลายอิสระ", W - 8, H - 8, INK, "right");
    put("rfEnd", fmt(sum(RL), 2) + " หน่วย");
    put("rfKind", this.end === "fixed" ? "กลับหัว (คว่ำ)" : "ไม่กลับหัว (หงาย)");
    put("rfPh", this.end === "fixed" ? "180°" : "0°");
    put("rfTimeo", this.t.toFixed(1) + " s"); $("rfTime").value = this.t;
  };

  /* ---------- refraction from deep to shallow water: f stays, v and λ drop ---------- */
  var rr = { id: "rr", th: 30, v2: 16 };
  var V1 = 24, L1 = 3, F = V1 / L1; /* cm/s, cm, Hz */
  var off = document.createElement("canvas"), og = off.getContext("2d"), NX = 192, NY = 128;
  off.width = NX; off.height = NY;
  var img = og.createImageData(NX, NY);
  function paint(p, z) { var e = Math.max(-1, Math.min(1, z * 1.3)); img.data[p] = 110 + 130 * e; img.data[p + 1] = 170 + 80 * e; img.data[p + 2] = 225 + 30 * e; img.data[p + 3] = 255; }
  rr.stepSize = function () { return 0.125; };
  rr.draw = function () {
    var o = fit($("rrCv"), 2 / 3), g = o.g, W = o.w, H = o.h, sc = W / 24;
    var t1 = this.th * D, t2 = Math.asin(Math.sin(t1) * this.v2 / V1), l2 = this.v2 / F, ph = TAU * this.t;
    var k1 = TAU / L1, k2 = TAU / l2;
    for (var j = 0; j < NY; j++) {
      var y = 8 - 16 * (j + 0.5) / NY;
      for (var i = 0; i < NX; i++) {
        var x = -12 + 24 * (i + 0.5) / NX;
        var a = x < 0 ? k1 * (x * Math.cos(t1) + y * Math.sin(t1)) : k2 * (x * Math.cos(t2) + y * Math.sin(t2));
        paint((j * NX + i) * 4, Math.cos(a - ph));
      }
    }
    og.putImageData(img, 0, 0); g.drawImage(off, 0, 0, W, H);
    g.fillStyle = "rgba(255,214,140,.22)"; g.fillRect(W / 2, 0, W / 2, H);
    line(g, W / 2, 0, W / 2, H, INK, 2.5); line(g, W / 2 - 8 * sc, H / 2, W / 2 + 8 * sc, H / 2, INK, 1.5, [5, 4]);
    var R = 7 * sc, ax = W / 2 - R * Math.cos(t1), ay = H / 2 + R * Math.sin(t1), bx = W / 2 + R * Math.cos(t2), by = H / 2 - R * Math.sin(t2);
    line(g, ax, ay, W / 2, H / 2, RED, 3.5); line(g, W / 2, H / 2, bx, by, RED, 3.5); dot(g, bx, by, 5, RED);
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(4, 4, 70, 22); g.fillRect(W - 74, 4, 70, 22);
    text(g, "น้ำลึก", 39, 20, INK, "center"); text(g, "น้ำตื้น", W - 39, 20, INK, "center");
    put("rrT2", fmt(t2 / D, 1) + "°"); put("rrV2", this.v2.toFixed(0) + " cm/s"); put("rrL2", l2.toFixed(2) + " cm");
    put("rrF", F.toFixed(0) + " Hz");
  };

  /* ---------- standing wave on a string fixed at both ends ---------- */
  var st = { id: "st", n: 3, v: 40 };
  var SL = 1.2; /* m */
  st.stepSize = function () { return 0.25; };
  st.draw = function () {
    var o = fit($("stCv"), flat("stCv", 0.3, 0.62)), g = o.g, W = o.w, H = o.h, n = this.n, lam = 2 * SL / n, ph = TAU * this.t / 2;
    var k = TAU / lam, X = function (x) { return 20 + (W - 40) * x / SL; }, cy = H * 0.48, amp = H * 0.3, Y = function (v) { return cy - v * amp; };
    var a = function (x) { return 0.5 * Math.sin(k * x - ph); }, b = function (x) { return 0.5 * Math.sin(k * x + ph); };
    line(g, 20, cy, W - 20, cy, GRID, 1, [5, 4]);
    [1, -1].forEach(function (s) { curve(g, function (x) { return s * Math.sin(k * x); }, 0, SL, X, Y, "#94A3B8", 1, [3, 4]); });
    curve(g, a, 0, SL, X, Y, RED, 1.5, [6, 4]); curve(g, b, 0, SL, X, Y, BLUE, 1.5, [6, 4]);
    curve(g, function (x) { return a(x) + b(x); }, 0, SL, X, Y, INK, 3.5);
    g.fillStyle = INK; g.fillRect(X(0) - 8, cy - 18, 8, 36); g.fillRect(X(SL), cy - 18, 8, 36);
    for (var i = 0; i <= n; i++) { dot(g, X(i * lam / 2), cy, 5, "#fff", INK); text(g, "N", X(i * lam / 2), H - 6, INK, "center"); }
    for (var j = 0; j < n; j++) text(g, "A", X((j + 0.5) * lam / 2), H - 6, C, "center");
    put("stL", lam.toFixed(2) + " m"); put("stF", (this.v / lam).toFixed(1) + " Hz"); put("stNN", (lam / 2).toFixed(2) + " m");
  };

  /* ---------- diffraction through a slit, summed from Huygens sources ---------- */
  var df = { id: "df", lam: 2, d: 2, key: "" };
  var FX = 160, FY = 107, re = new Float32Array(FX * FY), imv = new Float32Array(FX * FY), dfImg;
  var dc = document.createElement("canvas"); dc.width = FX; dc.height = FY; var dg = dc.getContext("2d");
  var WALL = 4.5; /* cm from the top of a 24 x 16 cm tank */
  df.stepSize = function () { return 0.125; };
  df.field = function () {
    var key = df.lam + "/" + df.d; if (key === df.key) return; df.key = key;
    var k = TAU / df.lam, m = Math.max(4, Math.ceil(df.d / (df.lam / 8))), ds = df.d / m;
    for (var j = 0; j < FY; j++) {
      var y = 16 * (j + 0.5) / FY - WALL;
      for (var i = 0; i < FX; i++) {
        var x = 24 * (i + 0.5) / FX - 12, p = j * FX + i, a = 0, b = 0;
        if (y < 0) { a = Math.cos(k * y); b = Math.sin(k * y); }
        else for (var s = 0; s < m; s++) {
          var dx = x - (-df.d / 2 + (s + 0.5) * ds), r = Math.max(0.35, Math.sqrt(dx * dx + y * y));
          var w = ds * Math.min(1, y / r) / Math.sqrt(df.lam * r), q = k * r - Math.PI / 4;
          a += w * Math.cos(q); b += w * Math.sin(q);
        }
        re[p] = a; imv[p] = b;
      }
    }
  };
  df.draw = function () {
    this.field();
    var o = fit($("dfCv"), 2 / 3), g = o.g, W = o.w, H = o.h, sc = W / 24, c = Math.cos(TAU * this.t), s = Math.sin(TAU * this.t);
    if (!dfImg) dfImg = dg.createImageData(FX, FY);
    for (var p = 0; p < FX * FY; p++) {
      var e = Math.max(-1, Math.min(1, (re[p] * c + imv[p] * s) * 1.4)), q = p * 4;
      dfImg.data[q] = 110 + 130 * e; dfImg.data[q + 1] = 170 + 80 * e; dfImg.data[q + 2] = 225 + 30 * e; dfImg.data[q + 3] = 255;
    }
    dg.putImageData(dfImg, 0, 0); g.drawImage(dc, 0, 0, W, H);
    var wy = WALL * sc, hw = this.d / 2 * sc;
    g.fillStyle = INK; g.fillRect(0, wy - 4, W / 2 - hw, 8); g.fillRect(W / 2 + hw, wy - 4, W / 2 - hw, 8);
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(4, 4, 118, 22);
    text(g, "คลื่นระนาบ ↓", 10, 20, INK);
    var ratio = this.d / this.lam;
    put("dfD", this.d.toFixed(1) + " cm"); put("dfL", this.lam.toFixed(1) + " cm"); put("dfR", ratio.toFixed(2));
    put("dfKind", ratio < 0.8 ? "d < λ : แผ่ออกรอบทิศเหมือนแหล่งกำเนิดแบบจุด แต่คลื่นอ่อนลง"
      : ratio <= 1.25 ? "d ≈ λ : เลี้ยวเบนเด่นชัดที่สุด" : "d > λ : ส่วนใหญ่ผ่านไปเกือบตรง เลี้ยวเบนที่ขอบและมีการแทรกสอด");
  };

  /* ---------- game: shake the rope into a standing wave ----------
     Simplified on purpose: a shake counts as "in time" when the gap since the previous one is within 15 %
     of the period of the wanted pattern, T_n = T1 / n. Five good gaps build the standing wave. */
  var gm = { id: "gm", i: 0, stars: [0, 0, 0] };
  var T1 = 1.8, NEED = 5;
  gm.reset = function () {
    gm.t = 0; gm.taps = 0; gm.good = 0; gm.last = -99; gm.gap = 0; gm.won = false; gm.flash = 0;
    $("gmNext").hidden = true;
    gm.say("กด “สะบัด!” เป็นจังหวะสม่ำเสมอ ให้เชือกเป็นคลื่นนิ่ง " + (gm.i + 1) + " ลูป");
  };
  gm.say = function (m, ok) { var e = $("gmMsg"); e.textContent = m; e.style.background = ok === true ? "#E7F8EF" : ok === false ? "#FFF4E5" : "#EEF6FF"; };
  /* time is taken from the clock of the presses, so a slow frame rate never changes the rhythm */
  gm.tap = function (now) {
    var gap = gm.taps ? (now - gm.last) / 1000 : 0; gm.last = now; gm.flash = 1; gm.taps++;
    if (!gap || gap > 3) { gm.gap = 0; if (!gm.won) gm.good = 0; gm.say("ดีมาก สะบัดครั้งต่อไปให้เป็นจังหวะ"); return; }
    gm.gap = gap;
    var n = gm.i + 1, ok = Math.abs(gap / (T1 / n) - 1) <= 0.15;
    if (gm.won) return;
    gm.good = ok ? gm.good + 1 : Math.max(0, gm.good - 1);
    var loops = T1 / gap, near = Math.round(loops);
    if (ok) gm.say("จังหวะตรง คลื่นนิ่ง " + n + " ลูปชัดขึ้น", true);
    else if (near >= 1 && Math.abs(loops - near) <= 0.15 * near) gm.say("จังหวะนี้ให้ " + near + " ลูป โจทย์ต้องการ " + n + " ลูป", false);
    else gm.say("เชือกยังยุ่ง จังหวะนี้ไม่เกิดคลื่นนิ่ง ลองเปลี่ยนจังหวะ", false);
    if (gm.good >= NEED) {
      gm.won = true;
      var s = gm.taps <= 8 ? 3 : gm.taps <= 14 ? 2 : 1;
      gm.stars[gm.i] = Math.max(gm.stars[gm.i], s); gm.badge();
      $("gmNext").hidden = gm.i >= 2;
      gm.say("★".repeat(s) + " ได้คลื่นนิ่ง " + n + " ลูป สะบัด " + gm.taps + " ครั้ง ลูปยิ่งมาก ต้องสะบัดถี่ขึ้น (ความถี่มากขึ้น)" + (gm.i < 2 ? "" : " ครบทุกด่านแล้ว"), true);
    }
  };
  gm.badge = function () {
    Array.prototype.forEach.call($("gmLv").querySelectorAll("button"), function (b, i) { b.textContent = (i + 1) + " ลูป" + (gm.stars[i] ? " " + "★".repeat(gm.stars[i]) : ""); });
  };
  gm.step = function (dt) { gm.t += dt; gm.flash = Math.max(0, gm.flash - dt * 4); };
  gm.draw = function () {
    var o = fit($("gmCv"), flat("gmCv", 0.56, 0.62)), g = o.g, W = o.w, H = o.h, n = this.i + 1, cy = H * 0.5, amp = H * 0.34;
    var x0 = 44, x1 = W - 20, level = this.won ? 1 : this.good / NEED, gap = this.gap;
    var idle = !this.won && this.taps && (performance.now() - this.last) / 1000 > Math.max(2.5, 2.5 * gap);
    var good = gap && Math.abs(gap / (T1 / n) - 1) <= 0.15;
    var X = function (u) { return x0 + (x1 - x0) * u; }, Y = function (v) { return cy - v * amp; };
    line(g, x0, cy, x1, cy, GRID, 1, [5, 4]);
    var shape = function (u) {
      if (!gm.taps || idle) return 0;
      var c = Math.cos(TAU * gm.t / (T1 / n));
      if (gm.won || good) return Math.max(0.12, level) * Math.sin(n * Math.PI * u) * c;
      if (!gap) return 0.2 * Math.sin(Math.PI * u) * c * (1 - u);
      return 0.22 * Math.sin(TAU * (u * T1 / gap / 2 - gm.t / gap)) * (1 - u) + level * 0.6 * Math.sin(n * Math.PI * u) * c;
    };
    if (level > 0) [1, -1].forEach(function (s) { curve(g, function (u) { return s * level * Math.sin(n * Math.PI * u); }, 0, 1, X, Y, "#CBD5E1", 1, [3, 4]); });
    curve(g, shape, 0, 1, X, Y, INK, 4);
    g.fillStyle = "#CBD5E1"; g.fillRect(x1, cy - 34, 12, 68); line(g, x1, cy - 34, x1, cy + 34, INK, 3);
    var hand = cy - this.flash * 26;
    line(g, x0, cy, x0, hand, C, 5); dot(g, x0, hand, 11, "#FFD9B3", INK);
    text(g, "เป้า " + n + " ลูป", W - 8, 18, RED, "right");
    for (var k = 0; k < NEED; k++) dot(g, 16 + 18 * k, 14, 6, (this.won || k < this.good) ? GREEN : "#fff", INK, 1.5);
    put("gmN", n + " ลูป"); put("gmF", gap ? (1 / gap).toFixed(2) + " Hz" : "–"); put("gmC", this.taps + " ครั้ง");
  };

  /* ---------- wire up ---------- */
  [fa, hy, rf, rr, st, df, gm].forEach(add);
  slider("faL", "m", 1, function (v) { fa.lam = v; });
  slider("faD", "m", 1, function (v) { fa.dx = v; });
  seg("hyS", function (v) { hy.shape = v; });
  slider("hyN", "จุด", 0, function (v) { hy.n = v; });
  seg("rfE", function (v) { rf.end = v; });
  $("rfTime").addEventListener("input", function () { rf.user = true; setRun(rf, false); rf.t = +this.value; });
  slider("rrTh", "°", 0, function (v) { rr.th = v; });
  slider("rrV", "cm/s", 0, function (v) { rr.v2 = v; });
  slider("stN", "ลูป", 0, function (v) { st.n = v; });
  slider("stV", "m/s", 0, function (v) { st.v = v; });
  slider("dfLam", "cm", 1, function (v) { df.lam = v; });
  slider("dfW", "cm", 1, function (v) { df.d = v; });
  seg("gmLv", function (v) { gm.i = +v; gm.reset(); });
  $("gmTap").addEventListener("click", function () { gm.seen = true; gm.tap(performance.now()); if (!gm.run) setRun(gm, true); });
  $("gmReset").addEventListener("click", function () { gm.reset(); });
  $("gmNext").addEventListener("click", function () { $("gmLv").children[gm.i + 1].click(); });
  gm.reset();

  /* redraw at once after any control, without waiting for the next frame */
  function redraw() { sims.forEach(function (s) { s.draw(); }); }
  document.addEventListener("click", redraw);
  document.addEventListener("input", redraw);

  var auto = { fa: 1, hy: 1, rf: 1, rr: 1, st: 1, df: 1 };
  function see(s, v) {
    s.seen = v;
    if (!v) return;
    if (auto[s.id] && !s.user && !reduce) setRun(s, true); else { s.draw(); if (s.run) kick(); }
  }
  redraw();
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { sims.forEach(function (s) { if (s.id === e.target.id) see(s, e.isIntersecting); }); });
    });
    sims.forEach(function (s) { io.observe($(s.id)); });
  } else sims.forEach(function (s) { see(s, true); });
  window.addEventListener("resize", redraw);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
})();
