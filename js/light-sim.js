/* Light-as-wave simulations for chapter 10.
   Δr = nλ bright, (n − ½)λ dark, Δφ = 2πΔr/λ (slides 9-13); double slit d·x/L = nλ;
   single slit and hair a·x/L = nλ is dark (slides 23, 25); grating d sinθ = nλ, d = 1 mm / lines per mm (slides 30-31).
   Intensity: cos²(πdx/λL) and sinc²(πax/λL). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", RED = "#c0336f", BLUE = "#2457c5", SUN = "#FFD23F";
  var TAU = 2 * Math.PI, DEG = 180 / Math.PI, sims = [];

  function flat(id, wide, narrow) { return $(id).clientWidth > 560 ? wide : narrow; }
  // height = width × ratio, plus `more` px for parts that do not scale
  function fit(cv, ratio, more) {
    var w = cv.clientWidth || 320, d = window.devicePixelRatio || 1, h = w * ratio + (more || 0);
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + "px";
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: h };
  }
  function line(g, x1, y1, x2, y2, col, w, dash) {
    g.strokeStyle = col; g.lineWidth = w || 2; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
  }
  function dot(g, x, y, r, fill, stroke) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
  }
  function text(g, s, x, y, col, align, size) {
    g.fillStyle = col; g.font = "500 " + (size || 14) + "px Mitr, sans-serif"; g.textAlign = align || "left"; g.fillText(s, x, y); g.textAlign = "left";
  }
  function put(id, s) { $(id).textContent = s; }
  function slider(id, unit, dec, fn) {
    var el = $(id);
    function set() { put(id + "o", (+el.value).toFixed(dec) + (unit ? " " + unit : "")); fn(+el.value); }
    el.addEventListener("input", set); set();
    return set;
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
  // wavelength (nm) to colour
  function rgb(l, k) {
    var r = 0, g = 0, b = 0;
    if (l < 440) { r = -(l - 440) / 60; b = 1; }
    else if (l < 490) { g = (l - 440) / 50; b = 1; }
    else if (l < 510) { g = 1; b = -(l - 510) / 20; }
    else if (l < 580) { r = (l - 510) / 70; g = 1; }
    else if (l < 645) { r = 1; g = -(l - 645) / 65; }
    else r = 1;
    var f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : (l > 700 ? 0.3 + 0.7 * (780 - l) / 80 : 1);
    k = k == null ? 1 : k;
    return "rgb(" + [r, g, b].map(function (c) { return Math.round(255 * Math.pow(c * f, 0.8) * k); }).join(",") + ")";
  }
  function rgbOf(l) { return rgb(l).slice(4, -1).split(",").map(Number); }
  function colorName(l) { return l < 425 ? "ม่วง" : l < 500 ? "น้ำเงิน" : l < 575 ? "เขียว" : l < 585 ? "เหลือง" : l < 620 ? "แสด" : "แดง"; }
  function sinc2(z) { if (Math.abs(z) < 1e-6) return 1; var q = Math.sin(z) / z; return q * q; }

  /* screen strip + intensity graph, x from -XR..XR mm; returns x → pixel */
  function pattern(o, top, sh, gh, lam, I, XR, marks, gam) {
    var g = o.g, W = o.w, gy0 = top + sh + 16, X = function (x) { return (x + XR) / (2 * XR) * W; };
    g.fillStyle = "#000"; g.fillRect(0, top, W, sh);
    for (var px = 0; px < W; px += 0.5) { g.fillStyle = rgb(lam, Math.pow(I((px / W * 2 - 1) * XR), gam || 0.6)); g.fillRect(px, top, 1.1, sh); }
    line(g, 0, gy0 + gh, W, gy0 + gh, GRID, 1);
    for (var k = -4; k <= 4; k++) {
      var t = k * XR / 4, tx = X(t);
      if (k % 2) continue;
      line(g, tx, gy0 + gh, tx, gy0 + gh + 5, MUTED, 1);
      text(g, String(Math.round(t)), Math.min(Math.max(tx, 12), W - 12), gy0 + gh + 19, MUTED, "center", 12);
    }
    text(g, "x (mm)", W - 2, gy0 - 2, MUTED, "right", 12);
    g.strokeStyle = rgb(lam, 0.85); g.lineWidth = 2.2; g.beginPath();
    for (var p = 0; p <= W; p += 0.5) g[p ? "lineTo" : "moveTo"](p, gy0 + gh - I((p / W * 2 - 1) * XR) * gh);
    g.stroke();
    var lastX = -1e9;
    (marks || []).sort(function (a, b) { return a.x - b.x; }).forEach(function (m) {
      var mx = X(m.x);
      if (mx < 6 || mx > W - 6) return;
      line(g, mx, top - 3, mx, gy0 + gh, m.col, 1.5, [3, 3]);
      var w = m.t.length * 6 + 8;
      if (m.t && mx - lastX > w && mx > w / 2 && mx < W - w / 2) { text(g, m.t, mx, top - 6, INK, "center", 12); lastX = mx; }
    });
    return X;
  }

  /* top view of the set-up, 92 px high: light → slit(s) or hair → screen. Enlarged, not to scale.
     size = gap between slits, slit width or hair width in px; spread = px from the centre of the screen to the first fringe */
  var APP = 92;
  function apparatus(o, lam, kind, size, L, Lmax, spread, name) {
    var g = o.g, W = o.w, y = 36, hx = Math.max(84, W * 0.2), sx = hx + (W - 26 - hx) * L / Lmax, col = rgb(lam), i;
    function ray(y1, y2, w) { line(g, hx, y1, sx, y2, col, w); }
    if (kind === "hair") {
      g.fillStyle = "#334155"; g.fillRect(4, y - 14, 58, 28); text(g, "เลเซอร์", 33, y + 5, "#fff", "center", 13);
      line(g, 62, y, hx, y, col, 4);
    } else {
      for (i = 0; i < 6; i++) line(g, 10 + i * (hx - 20) / 6, y - 22, 10 + i * (hx - 20) / 6, y + 22, col, 3);
    }
    if (kind === "double") {
      [-1, 1].forEach(function (s) { [-1, 0, 1].forEach(function (n) { ray(y + s * size / 2, y + n * spread, n ? 1.2 : 2); }); });
      line(g, hx, y - 32, hx, y - size / 2 - 2.5, INK, 6); line(g, hx, y - size / 2 + 2.5, hx, y + size / 2 - 2.5, INK, 6); line(g, hx, y + size / 2 + 2.5, hx, y + 32, INK, 6);
    } else {
      g.globalAlpha = 0.35; g.fillStyle = col; g.beginPath();
      g.moveTo(hx, y - size / 2); g.lineTo(sx, y - spread); g.lineTo(sx, y + spread); g.lineTo(hx, y + size / 2); g.fill(); g.globalAlpha = 1;
      ray(y - size / 2, y - spread, 1.5); ray(y + size / 2, y + spread, 1.5); ray(y, y, 3);
      if (kind === "hair") dot(g, hx, y, size / 2, "#5B3A29", INK);
      else { line(g, hx, y - 32, hx, y - size / 2, INK, 6); line(g, hx, y + size / 2, hx, y + 32, INK, 6); }
    }
    g.fillStyle = INK; g.fillRect(sx, y - 32, 7, 64);
    text(g, name, hx, y + 49, INK, "center", 13);
    var ly = y + 45, mid = (hx + sx) / 2 + 14, l0 = hx + 34;
    text(g, "ฉาก", sx + 18, y + 49, INK, "right", 13);
    if (sx - 14 - l0 > 40) { line(g, l0, ly, mid - 9, ly, MUTED, 1.5); line(g, mid + 9, ly, sx - 14, ly, MUTED, 1.5); }
    text(g, "L", mid, ly + 5, INK, "center", 14);
  }

  /* ---------- 1. path difference at point P (the only animated sim) ---------- */
  var pd = { id: "pd", lam: 500, dr: 1000, t: 0, run: false };
  var last = 0;
  function loop(now) {
    pd.t += Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; pd.draw();
    if (pd.run) requestAnimationFrame(loop);
  }
  function setRun(r) {
    var was = pd.run; pd.run = r;
    put("pdPlay", r ? "หยุด" : "เล่น"); $("pdPlay").setAttribute("aria-pressed", String(r));
    if (r && !was) { last = performance.now(); requestAnimationFrame(loop); }
  }
  // Each row is one straight path to P: both end at the right edge, S₂ starts Δr farther away.
  pd.draw = function () {
    var o = fit($("pdCv"), flat("pdCv", 0.72, 0.95)), g = o.g, W = o.w, H = o.h, lam = this.lam, dr = this.dr, m = dr / lam, wt = TAU * this.t / 2;
    var amp = H * 0.07, x0 = 40, x1 = W - 16, nm = (x1 - x0) / 3300, near = 2 * lam, s1 = x1 - near * nm, s2 = s1 - dr * nm;
    var y1 = H * 0.21, y2 = H * 0.44, y3 = H * 0.70;
    function wave(cy, from, col, w, f) {
      line(g, from, cy, x1, cy, GRID, 1, [4, 4]);
      g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      for (var x = from; x < x1; x += 1) g[x === from ? "moveTo" : "lineTo"](x, cy - f((x1 - x) / nm) * amp);
      g.lineTo(x1, cy - f(0) * amp); g.stroke();
    }
    // u = distance still to go to P (nm)
    function w1(u) { return Math.cos(TAU * (near - u) / lam - wt); }
    function w2(u) { return Math.cos(TAU * (near + dr - u) / lam - wt); }
    function both(u) { return w1(u) + w2(u); }
    if (dr) {
      g.fillStyle = "#FFE27A"; g.fillRect(s2, y2 - amp - 4, s1 - s2, 2 * amp + 8);
      line(g, s1, y1, s1, y2 + amp + 4, MUTED, 1.5, [4, 4]);
      if (s1 - s2 > 22) text(g, "Δr", (s1 + s2) / 2, y2 - amp - 9, INK, "center", 15);
    }
    line(g, x1, 24, x1, y3 + 2 * amp + 6, MUTED, 1.5, [4, 4]); text(g, "P", x1, 18, INK, "center", 16);
    text(g, "S₁ และ S₂ ส่งคลื่นพร้อมกัน", 4, 18, INK);
    wave(y1, s1, RED, 2.5, w1); wave(y2, s2, BLUE, 2.5, w2); wave(y3, s1, INK, 4, both);
    dot(g, s1, y1, 5, RED); dot(g, s2, y2, 5, BLUE);
    text(g, "S₁", s1 - 12, y1 + 5, RED, "right", 16); text(g, "S₂", s2 - 12, y2 + 5, BLUE, "right", 16); text(g, "รวมกัน", s1 - 12, y3 + 5, INK, "right", 15);
    dot(g, x1, y1 - w1(0) * amp, 6, RED, "#fff"); dot(g, x1, y2 - w2(0) * amp, 6, BLUE, "#fff"); dot(g, x1, y3 - both(0) * amp, 8, SUN, INK);
    var lit = Math.pow(Math.cos(Math.PI * m), 2);
    text(g, "ที่ P", 4, H - 17, INK);
    g.fillStyle = "#000"; g.fillRect(x0, H - 34, W - 4 - x0, 26);
    g.fillStyle = rgb(lam, lit); g.fillRect(x0 + 3, H - 31, W - 10 - x0, 20);
    var whole = Math.abs(m - Math.round(m)) < 1e-6, half = Math.abs(m - Math.floor(m) - 0.5) < 1e-6;
    put("pdM", m.toFixed(2) + " λ"); put("pdPh", (2 * m).toFixed(2) + "π rad");
    put("pdKind", whole ? "สว่างอันดับ " + Math.round(m) + (Math.round(m) ? "" : " (กลาง)") : half ? "มืดอันดับ " + Math.round(m + 0.5) : lit > 0.75 ? "เกือบสว่างสุด" : lit < 0.25 ? "เกือบมืด" : "สว่างปานกลาง");
  };
  if ($("pdCv")) {
    slider("pdDr", "nm", 0, function (v) { pd.dr = v; pd.draw(); });
    seg("pdL", function (v) { pd.lam = +v; pd.draw(); });
    $("pdPlay").addEventListener("click", function () { setRun(!pd.run); });
    $("pdStep").addEventListener("click", function () { setRun(false); pd.t += 0.25; pd.draw(); });
    $("pdReset").addEventListener("click", function () { setRun(false); pd.t = 0; pd.draw(); });
    sims.push(pd);
  }

  /* ---------- 2. double slit ---------- */
  var ds = { lam: 600, d: 0.2, L: 1.5 };
  ds.draw = function () {
    var dx = this.lam * 1e-9 * this.L / (this.d * 1e-3) * 1e3, o = fit($("dsCv"), flat("dsCv", 0.3, 0.62), APP), H = o.h, top = APP + 20, sh = (H - top) * 0.32;
    apparatus(o, this.lam, "double", 6 + this.d * 50, this.L, 3, dx * 1.25, "สลิตคู่");
    var marks = [{ x: 0, t: "n=0", col: INK }];
    for (var n = 1; n <= 3; n++) [1, -1].forEach(function (s) { marks.push({ x: s * n * dx, t: "n=" + n, col: INK }); });
    pattern(o, top, sh, H - top - sh - 40, this.lam, function (x) { var c = Math.cos(Math.PI * x / dx); return c * c; }, 30, marks);
    put("dsDx", dx.toFixed(2) + " mm"); put("dsB2", (2 * dx).toFixed(2) + " mm"); put("dsD1", (dx / 2).toFixed(2) + " mm");
  };

  /* ---------- 3. single slit ---------- */
  var ss = { lam: 600, a: 0.1, L: 1.5 };
  ss.draw = function () {
    var x1 = this.lam * 1e-9 * this.L / (this.a * 1e-3) * 1e3, o = fit($("ssCv"), flat("ssCv", 0.5, 0.52), APP), H = o.h, top = APP + 20, sh = (H - top) * 0.32, marks = [];
    apparatus(o, this.lam, "single", this.a * 100, this.L, 3, Math.min(30, 2 + x1 * 0.7), "สลิตเดี่ยว");
    for (var n = 1; n <= 3; n++) [1, -1].forEach(function (s) { marks.push({ x: s * n * x1, t: "มืด " + n, col: MUTED }); });
    pattern(o, top, sh, H - top - sh - 40, this.lam, function (x) { return sinc2(Math.PI * x / x1); }, 30, marks, 0.4);
    put("ssX1", x1.toFixed(2) + " mm"); put("ssW", (2 * x1).toFixed(2) + " mm");
  };

  /* ---------- 4. measuring a hair ---------- */
  var hr = { lam: 650, a: 80, L: 1 };
  hr.draw = function () {
    var x1 = this.lam * 1e-9 * this.L / (this.a * 1e-6) * 1e3, o = fit($("hrCv"), flat("hrCv", 0.3, 0.54), APP + 20), g = o.g, H = o.h;
    apparatus(o, this.lam, "hair", this.a / 6, this.L, 2, Math.min(30, x1), "เส้นผม");
    var top = APP + 40, sh = (H - top) * 0.32;
    var X = pattern(o, top, sh, H - top - sh - 40, this.lam, function (x) { return sinc2(Math.PI * x / x1); }, 40, [{ x: x1, t: "", col: MUTED }, { x: -x1, t: "", col: MUTED }], 0.35);
    var by = top - 10;
    line(g, X(0), by, X(x1), by, INK, 3); line(g, X(0), by - 6, X(0), by + 6, INK, 3); line(g, X(x1), by - 6, X(x1), by + 6, INK, 3);
    text(g, "x₁ = " + x1.toFixed(1) + " mm", X(0), by - 10, INK, "center");
    put("hrX", x1.toFixed(2) + " mm"); put("hrA", (this.lam * 1e-9 * this.L / (x1 * 1e-3) * 1e6).toFixed(0) + " μm"); put("hrW", (2 * x1).toFixed(2) + " mm");
  };

  /* ---------- 5. grating, seen from above ---------- */
  var gr = { N: 300, lam: 650 };
  gr.draw = function () {
    var o = fit($("grCv"), 0.5, 20), g = o.g, W = o.w, H = o.h;
    var cx = W / 2, cy = H - 30, R = W / 2 - 34, d = 1e-3 / this.N * 1e9, lam = this.lam, col = rgb(lam);
    var nmax = Math.floor(d / lam - 1e-9);
    g.fillStyle = INK; g.fillRect(0, 0, W, cy + 12);
    g.fillStyle = "#94A3B8"; g.fillRect(cx - 40, cy + 8, 80, 8);
    text(g, "เกรตติง (แสงเข้าจากด้านล่าง)", cx, cy + 28, MUTED, "center", 12);
    g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R, Math.PI, TAU); g.stroke();
    [-60, -30, 0, 30, 60].forEach(function (a) {
      var t = a / DEG;
      line(g, cx + (R - 8) * Math.sin(t), cy - (R - 8) * Math.cos(t), cx + R * Math.sin(t), cy - R * Math.cos(t), "rgba(255,255,255,.4)", 1);
      text(g, Math.abs(a) + "°", cx + (R + 21) * Math.sin(t), cy - (R + 18) * Math.cos(t) + 4, "#CBD5E1", "center", 12);
    });
    var lastT = -1;
    for (var k = 0; k <= nmax; k++) {
      var t = Math.asin(k * lam / d), show = (t - lastT) * R > 20;
      if (show) lastT = t;
      (k ? [1, -1] : [1]).forEach(function (s) {
        var sx = s * Math.sin(t), ex = cx + R * sx, ey = cy - R * Math.cos(t);
        line(g, cx, cy, ex, ey, col, nmax > 8 ? 2 : 3.5); dot(g, ex, ey, show ? 10 : 4, show ? "#fff" : col, col);
        if (show) text(g, String(k), ex, ey + 5, INK, "center", 13);
      });
    }
    put("grD", (d / 1000).toFixed(2) + " μm"); put("grT1", nmax >= 1 ? (Math.asin(lam / d) * DEG).toFixed(1) + "°" : "ไม่เกิด");
    put("grNmax", String(nmax)); put("grCount", (2 * nmax + 1) + " จุด");
  };

  /* ---------- 6. white light → spectra ---------- */
  var wl = { N: 300, pick: 550 };
  wl.draw = function () {
    var o = fit($("wlCv"), flat("wlCv", 0.3, 0.55)), g = o.g, W = o.w, H = o.h, d = 1e6 / this.N, p = this.pick;
    var XR = 60, X = function (deg) { return (deg + XR) / (2 * XR) * W; }, top = 24, sh = H - 24 - 46;
    g.fillStyle = "#000"; g.fillRect(0, top, W, sh);
    for (var px = 0; px < W; px += 1) {
      var sn = Math.sin(Math.abs((px + 0.5) / W * 2 * XR - XR) / DEG), mix = [0, 0, 0];
      for (var n = 1; n <= 3; n++) {
        var l = d * sn / n;
        if (l >= 400 && l <= 700) rgbOf(l).forEach(function (c, k) { mix[k] += c * [1, 0.7, 0.5][n - 1]; });
      }
      if (mix[0] || mix[1] || mix[2]) { g.fillStyle = "rgb(" + mix.map(function (c) { return Math.round(Math.min(255, c)); }).join(",") + ")"; g.fillRect(px, top, 1.5, sh); }
    }
    g.fillStyle = "#fff"; g.fillRect(X(0) - 3, top, 6, sh);
    text(g, "n=0", X(0), top - 7, INK, "center", 12);
    var lastX = X(0);
    for (var m = 1; m <= 3; m++) {
      var sm = m * p / d; if (sm >= 1) continue;
      var a = Math.asin(sm) * DEG; if (a > XR) continue;
      [a, -a].forEach(function (v) { line(g, X(v), top - 3, X(v), top + sh + 3, "#fff", 2, [4, 3]); });
      if (X(a) - lastX > 20) { text(g, "n=" + m, X(a), top - 7, INK, "center", 12); text(g, "n=" + m, X(-a), top - 7, INK, "center", 12); lastX = X(a); }
    }
    [-60, -30, 0, 30, 60].forEach(function (v) { text(g, Math.abs(v) + "°", Math.min(Math.max(X(v), 12), W - 12), top + sh + 18, MUTED, "center", 12); });
    text(g, "มุมที่เบนจากแนวกลาง", W / 2, H - 6, MUTED, "center", 12);
    var v1 = Math.asin(400 / d) * DEG, r1 = Math.asin(700 / d) * DEG;
    put("wlV", v1.toFixed(1) + "°"); put("wlR", r1.toFixed(1) + "°"); put("wlP", (Math.asin(p / d) * DEG).toFixed(1) + "°");
    put("wlC", "สี" + colorName(p));
  };

  /* ---------- 7. game: whose hair? ---------- */
  var LV = [
    { a: [60, 80, 100], L: 1.5, XR: 40, n: 1, span: 1, ask: "วัดจากกลางถึงแถบมืดที่ 1" },
    { a: [50, 70, 90], L: 2, XR: 60, n: 1, span: 2, ask: "วัดความกว้างแถบสว่างกลาง (มืดที่ 1 ซ้ายถึงขวา)" },
    { a: [65, 75, 85], L: 1, XR: 40, n: 3, span: 1, ask: "วัดจากกลางถึงแถบมืดที่ 3 (วัดไกลขึ้น แม่นขึ้น)" }
  ];
  var WHO = ["แมวส้ม", "น้องมะลิ", "คุณลุงยาม"];
  var gm = { i: 0, stars: [0, 0, 0], who: -1 };
  gm.say = function (m, ok) { var e = $("gmMsg"); e.textContent = m; e.style.background = ok === true ? "#E7F8EF" : ok === false ? "#FFF4E5" : "#EEF6FF"; };
  gm.badge = function () {
    Array.prototype.forEach.call($("gmLv").querySelectorAll("button"), function (b, i) { b.textContent = "ด่าน " + (i + 1) + (gm.stars[i] ? " " + "★".repeat(gm.stars[i]) : ""); });
  };
  gm.reset = function () {
    var v = LV[gm.i], prev = gm.who;
    do { gm.who = Math.floor(Math.random() * 3); } while (gm.who === prev);
    gm.tries = 0; gm.done = false; gm.found = false; $("gmDo").disabled = false; $("gmX").disabled = false; $("gmNext").hidden = true;
    var el = $("gmX"); el.max = v.span === 2 ? 2 * v.XR - 20 : v.XR; el.value = 0;
    Array.prototype.forEach.call($("gmWho").querySelectorAll("button"), function (b, i) { b.querySelector("span").textContent = WHO[i] + "\n" + v.a[i] + " μm"; b.disabled = true; b.classList.remove("right"); b.setAttribute("aria-pressed", "false"); });
    put("gmAsk", v.ask); gm.say("ขั้นที่ 1 วัดก่อนนะ แล้วรายชื่อผู้ต้องสงสัยจะเปิดให้เลือก"); gm.setX();
  };
  gm.draw = function () {
    var v = LV[this.i], x1 = 650e-9 * v.L / (v.a[this.who] * 1e-6) * 1e3, o = fit($("gmCv"), flat("gmCv", 0.4, 0.68)), g = o.g, H = o.h;
    var sh = H * 0.34, X = pattern(o, 26, sh, H - 26 - sh - 16 - 24, 650, function (x) { return sinc2(Math.PI * x / x1); }, v.XR, [], 0.3);
    var m = +$("gmX").value, from = v.span === 2 ? -m / 2 : 0, to = from + m, y = 26 + sh * 0.5;
    line(g, X(from), y, X(to), y, "#fff", 3);
    line(g, X(from), 20, X(from), 26 + sh + 8, "#fff", 2, [5, 3]); line(g, X(to), 20, X(to), 26 + sh + 8, "#fff", 2, [5, 3]);
    dot(g, X(to), y, 8, "#fff", INK);
    text(g, m.toFixed(1) + " mm", Math.min(Math.max(X((from + to) / 2), 34), o.w - 34), 17, INK, "center");
  };
  gm.setX = function () { var m = +$("gmX").value; put("gmXo", m.toFixed(1) + " mm"); gm.draw(); };
  // step 1: the ruler has to sit on the asked dark band before a name can be picked
  gm.measure = function () {
    var v = LV[gm.i], step = 650e-9 * v.L / (v.a[gm.who] * 1e-6) * 1e3 * v.span, m = +$("gmX").value, tol = v.span === 2 ? 1.5 : 1, near = Math.round(m / step);
    if (gm.found) return;
    if (m < 1) return gm.say("ไม้บรรทัดยังอยู่ที่ 0 เลื่อนไปที่แถบมืดก่อน", false);
    if (near !== v.n && near > 0 && Math.abs(m - near * step) <= tol) return gm.say("ตรงนี้คือแถบมืดที่ " + near + " แต่ข้อนี้ให้วัดแถบมืดที่ " + v.n, false);
    if (Math.abs(m - v.n * step) > tol) return gm.say(m < v.n * step ? "ยังไม่ถึงกลางแถบมืด เลื่อนออกไปอีกนิด (ดูจุดที่กราฟแตะพื้น)" : "เลยแถบมืดไปแล้ว เลื่อนกลับมาอีกนิด (ดูจุดที่กราฟแตะพื้น)", false);
    gm.found = true; $("gmX").disabled = true; $("gmDo").disabled = true;
    Array.prototype.forEach.call($("gmWho").children, function (b) { b.disabled = false; });
    var x = (m / v.span).toFixed(1);
    gm.calc = (v.span === 2 ? "x₁ = " + m.toFixed(1) + " ÷ 2 = " + x + " mm\n" : "") + "a = " + (v.n > 1 ? "nλL ÷ x = " + v.n + " × " : "λL ÷ x = ") + "650 × " + v.L.toFixed(1) + " ÷ " + x;
    gm.a = v.n * 650 * v.L / +x;
    gm.say("วัดได้แล้ว! ขั้นที่ 2 กดเครื่องคิดเลข\n" + gm.calc + " = ? μm\nใครมีขนาดผมใกล้ที่สุด?", true);
  };
  gm.guess = function (i) {
    if (gm.done || !gm.found) return;
    var v = LV[gm.i], bs = $("gmWho").children, sum = gm.calc + " ≈ " + gm.a.toFixed(0) + " μm";
    gm.tries++;
    Array.prototype.forEach.call(bs, function (o, k) { o.setAttribute("aria-pressed", String(k === i)); });
    if (i === gm.who) {
      gm.done = true;
      var s = 4 - gm.tries;
      gm.stars[gm.i] = Math.max(gm.stars[gm.i], s); gm.badge(); $("gmNext").hidden = gm.i >= 2;
      gm.say("★".repeat(s) + " ใช่แล้ว เป็นผมของ" + WHO[i] + "\n" + sum + (gm.stars[0] && gm.stars[1] && gm.stars[2] ? "\nไขคดีครบทุกด่านแล้ว!" : ""), true);
    } else if (gm.tries === 1) {
      bs[i].disabled = true;
      gm.say("ยังไม่ใช่ ผมที่พบ" + (v.a[i] < v.a[gm.who] ? "หนากว่านี้" : "บางกว่านี้") + " ลองคิดเลขอีกครั้ง\n" + gm.calc + " = ? μm", false);
    } else {
      gm.done = true;
      gm.say("เฉลย ผมเส้นนี้เป็นของ" + WHO[gm.who] + "\n" + sum + "\nกด “คดีใหม่” แล้วลองอีกครั้งนะ", false);
    }
    if (gm.done) Array.prototype.forEach.call(bs, function (o, k) { o.disabled = true; o.classList.toggle("right", k === gm.who); });
  };

  /* ---------- wiring ---------- */
  function cn(id) { return function (v) { put(id, "แสงสี" + colorName(v)); }; }
  if ($("dsCv")) {
    sims.push(ds, ss, hr, gr, wl, gm);
    var dsn = cn("dsCol"), ssn = cn("ssCol");
    ds.d = +$("dsD").value; ds.L = +$("dsS").value; ss.a = +$("ssA").value; ss.L = +$("ssS").value;
    slider("dsL", "nm", 0, function (v) { ds.lam = v; dsn(v); ds.draw(); });
    slider("dsD", "mm", 2, function (v) { ds.d = v; ds.draw(); });
    slider("dsS", "m", 1, function (v) { ds.L = v; ds.draw(); });
    slider("ssL", "nm", 0, function (v) { ss.lam = v; ssn(v); ss.draw(); });
    slider("ssA", "mm", 2, function (v) { ss.a = v; ss.draw(); });
    slider("ssS", "m", 1, function (v) { ss.L = v; ss.draw(); });
    hr.L = +$("hrL").value;
    slider("hrSize", "μm", 0, function (v) { hr.a = v; hr.draw(); });
    slider("hrL", "m", 1, function (v) { hr.L = v; hr.draw(); });
    seg("hrLam", function (v) { hr.lam = +v; hr.draw(); });
    seg("grLam", function (v) { gr.lam = +v; gr.draw(); });
    slider("grN", "เส้น/mm", 0, function (v) { gr.N = v; gr.draw(); });
    wl.pick = +$("wlPick").value;
    slider("wlN", "เส้น/mm", 0, function (v) { wl.N = v; wl.draw(); });
    slider("wlPick", "nm", 0, function (v) { wl.pick = v; wl.draw(); });
    // the ruler can also be dragged straight on the picture
    var drag = function (e) {
      if (gm.found) return;
      var v = LV[gm.i], r = $("gmCv").getBoundingClientRect(), x = Math.abs((e.clientX - r.left) / r.width * 2 * v.XR - v.XR);
      $("gmX").value = x * v.span; gm.setX();
    };
    $("gmCv").addEventListener("pointerdown", function (e) { $("gmCv").setPointerCapture(e.pointerId); drag(e); });
    $("gmCv").addEventListener("pointermove", function (e) { if (e.buttons) drag(e); });
    // greyed names swallow no clicks, so say why they are still closed
    $("gmWho").addEventListener("click", function () { if (!gm.found) gm.say("ยังเลือกไม่ได้ ลากไม้บรรทัดไปที่แถบมืด แล้วกด “วัดตรงนี้” ก่อน", false); });
    $("gmX").addEventListener("input", gm.setX); $("gmDo").addEventListener("click", gm.measure);
    Array.prototype.forEach.call($("gmWho").children, function (b, i) { b.addEventListener("click", function () { gm.guess(i); }); });
    seg("gmLv", function (v) { gm.i = +v; gm.reset(); });
    $("gmReset").addEventListener("click", function () { gm.reset(); });
    $("gmNext").addEventListener("click", function () { $("gmLv").children[gm.i + 1].click(); });
    gm.reset();
  }
  function all() { sims.forEach(function (s) { s.draw(); }); }
  Array.prototype.forEach.call(document.querySelectorAll(".jump button"), function (b) {
    b.addEventListener("click", function () { $("s" + b.getAttribute("data-go")).scrollIntoView({ behavior: "smooth", block: "start" }); });
  });
  var lastW = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; all(); } });
  all();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
})();
