/* Geometric-optics simulations for chapter 11 (light as rays).
   1) plane mirror: theta1 = theta2 (slide 6), s' = -s, image same size (eq 11.4)
   2) refraction: n = c/v, n1 sin t1 = n2 sin t2 (slide 13), critical angle sin tc = n2/n1 (eq 11.3)
   3) optical fibre: core n2 > cladding n3, TIR at core/cladding (ex 11.4)
   4) real / apparent depth: s'/s = n2/n1 (eq 11.5), paraxial rays
   5) colour: additive mixing, filters / pigments (table 11.3), prism dispersion (A7), rainbow (E1)
   Physics helpers are collected in P (also exported for tests). */
(function (root) {
  "use strict";
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var P = {};

  /* ---------- physics ---------- */
  P.C = 2.9979e8;
  P.snell = function (n1, n2, t1) { var s = n1 * Math.sin(t1 * D2R) / n2; return s > 1 + 1e-12 ? null : Math.asin(Math.min(1, s)) * R2D; };
  P.critical = function (n1, n2) { return n1 > n2 ? Math.asin(n2 / n1) * R2D : null; };
  P.apparent = function (s, n1, n2) { return s * n2 / n1; };
  P.apparentExact = function (s, n1, n2, t1) {   // s' = l / tan(t2), l = s tan(t1)
    var t2 = P.snell(n1, n2, t1); if (t2 === null) return null;
    if (t1 < 1e-9) return s * n2 / n1;
    return s * Math.tan(t1 * D2R) / Math.tan(t2 * D2R);
  };
  P.maxEntry = function (nCore, nClad) {          // sin(theta1max) = sqrt(nCore^2 - nClad^2) (air n=1)
    var v = nCore * nCore - nClad * nClad; if (v <= 0) return null; return v >= 1 ? 90 : Math.asin(Math.sqrt(v)) * R2D;
  };
  // Cauchy: n = A + B / lambda^2 (lambda in micrometre)
  P.nGlass = function (nm) { var l = nm / 1000; return 1.5057 + 0.003564 / (l * l); };    // crown glass: n(400)=1.528, n(700)=1.513
  P.nWater = function (nm) { var l = nm / 1000; return 1.32439 + 0.0028028 / (l * l); };  // fitted to 42.5 / 40.8 deg, n(589)=1.333
  // vector Snell. d unit direction, N unit normal on the side the ray comes from (N.d < 0)
  function refractVec(d, N, n1, n2) {
    var eta = n1 / n2, c = -(N.x * d.x + N.y * d.y), k = 1 - eta * eta * (1 - c * c);
    if (k < 0) return null;
    var a = eta * c - Math.sqrt(k);
    return { x: eta * d.x + a * N.x, y: eta * d.y + a * N.y };
  }
  P.refractVec = refractVec;
  // prism (isosceles, apex A = 50 deg, slant side 1). screen coords: x right, y down. incidence angle i on face 1
  var APEX = 50, HA = APEX / 2 * D2R, SH = Math.sin(HA), CH = Math.cos(HA);
  var PT = { x: 0, y: -2 * CH / 3 }, PL = { x: -SH, y: CH / 3 }, PR = { x: SH, y: CH / 3 };
  var NL = { x: -CH, y: -SH }, NR = { x: CH, y: -SH };
  P.prismApex = APEX;
  P.prismGeom = { T: PT, L: PL, R: PR };
  P.prismTrace = function (i, n) {
    var a0 = (APEX / 2 - i) * D2R, d0 = { x: Math.cos(a0), y: Math.sin(a0) };
    var M = { x: (PT.x + PL.x) / 2, y: (PT.y + PL.y) / 2 };
    var d1 = refractVec(d0, NL, 1, n);
    var t = ((PT.x - M.x) * NR.x + (PT.y - M.y) * NR.y) / (d1.x * NR.x + d1.y * NR.y);
    var H = { x: M.x + t * d1.x, y: M.y + t * d1.y };
    var d2 = refractVec(d1, { x: -NR.x, y: -NR.y }, n, 1);
    var r1 = Math.asin(Math.sin(i * D2R) / n) * R2D;
    var res = { d0: d0, M: M, H: H, d1: d1, d2: d2, r1: r1, r2: APEX - r1 };
    if (d2) { res.exitAngle = Math.asin(Math.max(-1, Math.min(1, n * Math.sin((APEX - r1) * D2R)))) * R2D; res.dev = Math.acos(d2.x * d0.x + d2.y * d0.y) * R2D; }
    return res;
  };
  P.prismDevAnalytic = function (i, n) {          // i + e - A
    var r1 = Math.asin(Math.sin(i * D2R) / n), s = n * Math.sin(APEX * D2R - r1);
    if (s > 1) return null; return i + Math.asin(s) * R2D - APEX;
  };
  // water drop, unit circle, sunlight along +x at height -sin(i). k internal reflections.
  P.traceDrop = function (iDeg, n, k) {
    var i = iDeg * D2R, d = { x: 1, y: 0 }, p = { x: -Math.cos(i), y: -Math.sin(i) };
    var pts = [{ x: -2.4, y: p.y }, { x: p.x, y: p.y }];
    d = refractVec(d, p, 1, n);
    for (var j = 0; j < k; j++) {
      var t = -2 * (p.x * d.x + p.y * d.y);
      p = { x: p.x + t * d.x, y: p.y + t * d.y }; pts.push(p);
      var dn = d.x * p.x + d.y * p.y; d = { x: d.x - 2 * dn * p.x, y: d.y - 2 * dn * p.y };
    }
    var t2 = -2 * (p.x * d.x + p.y * d.y);
    p = { x: p.x + t2 * d.x, y: p.y + t2 * d.y }; pts.push(p);
    d = refractVec(d, { x: -p.x, y: -p.y }, n, 1);
    return { pts: pts, dir: d };
  };
  // angle between the line of sight and the anti-solar direction
  P.viewAngle = function (iDeg, n, k) {
    var r = P.traceDrop(iDeg, n, k);
    if (!r.dir) return null;
    return 180 - Math.acos(Math.max(-1, Math.min(1, r.dir.x))) * R2D;
  };
  // minimum-deviation rainbow angle (Descartes): cos^2 i = (n^2-1)/((k+1)^2-1)
  P.rainbowAngle = function (n, k) {
    var i = Math.acos(Math.sqrt((n * n - 1) / ((k + 1) * (k + 1) - 1))), r = Math.asin(Math.sin(i) / n);
    var Dv = k * Math.PI + 2 * i - 2 * (k + 1) * r;
    return k === 1 ? 180 - Dv * R2D : Dv * R2D - 180;
  };
  P.rainbowI = function (n, k) { return Math.acos(Math.sqrt((n * n - 1) / ((k + 1) * (k + 1) - 1))) * R2D; };
  // colour sets: bit 1 = R, 2 = G, 4 = B
  P.COLS = [
    { k: "w", n: "ขาว", m: 7 }, { k: "k", n: "ดำ", m: 0 }, { k: "r", n: "แดง", m: 1 }, { k: "g", n: "เขียว", m: 2 },
    { k: "b", n: "น้ำเงิน", m: 4 }, { k: "y", n: "เหลือง", m: 3 }, { k: "m", n: "แดงม่วง", m: 5 }, { k: "c", n: "น้ำเงินเขียว", m: 6 }
  ];
  P.colorName = function (m) { for (var i = 0; i < P.COLS.length; i++) if (P.COLS[i].m === m) return P.COLS[i].n; return "?"; };
  P.through = function (light, obj) { return light & obj; };      // filter transmits / pigment reflects
  P.tir = function (n1, n2, t1) { return n1 > n2 && t1 > P.critical(n1, n2); };

  root.GeoSim = P;
  if (typeof module !== "undefined" && module.exports) module.exports = P;
  if (typeof document === "undefined") return;

  /* ---------- UI helpers ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0";
  var INC = "#E11D48", REFL = "#F59E0B", REFR = "#2563EB", NORM = "#64748B";
  var FONT = "12px Prompt, sans-serif";
  function fit(cv, ratio) {
    var w = cv.clientWidth, d = window.devicePixelRatio || 1;
    cv.width = Math.round(w * d); cv.height = Math.round(w * ratio * d); cv.style.height = (w * ratio) + "px";
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: w * ratio };
  }
  function fmt(x, n) { return x.toFixed(n == null ? 1 : n); }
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
    function upd() { var v = parseFloat(el.value); if (out) out.textContent = fmt(v, digits) + (unit ? " " + unit : ""); cb(v); }
    el.addEventListener("input", upd); upd();
    return el;
  }
  function setSlider(id, v) { var el = $(id); el.value = v; el.dispatchEvent(new Event("input")); }
  function pos(e, cv) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function drag(cv, hit, move) {
    var act = false;
    cv.addEventListener("pointerdown", function (e) {
      var p = pos(e, cv);
      if (hit(p)) { act = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); move(p); }
    });
    cv.addEventListener("pointermove", function (e) {
      var p = pos(e, cv);
      if (act) { move(p); } else cv.style.cursor = hit(p) ? "grab" : "default";
    });
    var end = function () { act = false; };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  }
  function ln(g, x1, y1, x2, y2, col, w, dash, alpha) {
    g.save(); if (alpha != null) g.globalAlpha = alpha;
    g.strokeStyle = col; g.lineWidth = w || 2; g.setLineDash(dash || []); g.lineCap = "round";
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore();
  }
  function head(g, x, y, ang, col, sz) {
    sz = sz || 8; g.save(); g.fillStyle = col; g.translate(x, y); g.rotate(ang);
    g.beginPath(); g.moveTo(sz, 0); g.lineTo(-sz * 0.7, sz * 0.55); g.lineTo(-sz * 0.7, -sz * 0.55); g.closePath(); g.fill(); g.restore();
  }
  function arr(g, x1, y1, x2, y2, col, w, dash, alpha, at) {     // line with arrowhead at fraction "at" (default end)
    ln(g, x1, y1, x2, y2, col, w, dash, alpha);
    var f = at == null ? 1 : at, ang = Math.atan2(y2 - y1, x2 - x1);
    g.save(); if (alpha != null) g.globalAlpha = alpha; head(g, x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, ang, col, 7); g.restore();
  }
  function txt(g, s, x, y, col, align, font) { g.fillStyle = col; g.textAlign = align || "left"; g.font = font || FONT; g.fillText(s, x, y); }
  function dot(g, x, y, r, fill, stroke) {
    g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
  }
  function box(g, x, y, w, h, fill, stroke, r) {
    g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r || 0); else g.rect(x, y, w, h);
    if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
  }
  function lam2rgb(l) {
    var r, g, b;
    if (l < 440) { r = -(l - 440) / 60; g = 0; b = 1; }
    else if (l < 490) { r = 0; g = (l - 440) / 50; b = 1; }
    else if (l < 510) { r = 0; g = 1; b = -(l - 510) / 20; }
    else if (l < 580) { r = (l - 510) / 70; g = 1; b = 0; }
    else if (l < 645) { r = 1; g = -(l - 645) / 65; b = 0; }
    else { r = 1; g = 0; b = 0; }
    var f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : (l > 700 ? 0.3 + 0.7 * (780 - l) / 80 : 1);
    return "rgb(" + Math.round(255 * Math.pow(r * f, 0.8)) + "," + Math.round(255 * Math.pow(g * f, 0.8)) + "," + Math.round(255 * Math.pow(b * f, 0.8)) + ")";
  }
  function maskRGB(m, k) { k = k == null ? 1 : k; return "rgb(" + (m & 1 ? Math.round(255 * k) : 0) + "," + (m & 2 ? Math.round(255 * k) : 0) + "," + (m & 4 ? Math.round(255 * k) : 0) + ")"; }
  function arcMark(g, cx, cy, r, a1, a2, col, label, lr) {
    g.save(); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, Math.min(a1, a2), Math.max(a1, a2)); g.stroke(); g.restore();
    if (label) { var m = (a1 + a2) / 2; txt(g, label, cx + (lr || r + 14) * Math.cos(m), cy + (lr || r + 14) * Math.sin(m) + 4, col, "center"); }
  }
  var MAT = [
    { k: "air", n: 1.000, name: "อากาศ", fill: "rgba(255,255,255,0)" },
    { k: "water", n: 1.333, name: "น้ำ", fill: "rgba(56,189,248,.28)" },
    { k: "gly", n: 1.473, name: "กลีเซอรีน", fill: "rgba(251,191,36,.28)" },
    { k: "glass", n: 1.50, name: "แก้ว", fill: "rgba(45,212,191,.28)" },
    { k: "diamond", n: 2.42, name: "เพชร", fill: "rgba(167,139,250,.35)" }
  ];
  function mat(k) { for (var i = 0; i < MAT.length; i++) if (MAT[i].k === k) return MAT[i]; return MAT[0]; }
  function nTxt(n) { return Math.abs(n - 1) < 1e-9 ? "1.00" : (Math.round(n * 1000) / 1000).toString(); }

  var sims = [];
  window.addEventListener("resize", function () { sims.forEach(function (s) { s.draw(); }); });
  function prec(x) { return x < 0.995 ? x.toFixed(2) : x.toFixed(1); }

  /* ================= 1) plane mirror ================= */
  (function () {
    var cv = $("rfStage"); if (!cv) return;
    var s = { mode: "law", th: 40, dist: 12, h: 6, hx: 0, hy: 0, ox: 0, oy0: 0, oy1: 0 };
    s.draw = function () {
      var f = fit(cv, cv.clientWidth < 480 ? 0.95 : 0.6), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H);
      if (s.mode === "law") {
        var my = H * 0.80, cx = W / 2, L = Math.min(H * 0.68, W * 0.40), t = s.th * D2R;
        g.fillStyle = "#F1F5F9"; g.fillRect(W * 0.06, my, W * 0.88, H * 0.06);
        ln(g, W * 0.06, my, W * 0.94, my, INK, 4);
        for (var x = W * 0.08; x < W * 0.94; x += 14) ln(g, x, my + 3, x - 8, my + H * 0.06, "#94A3B8", 1.5);
        txt(g, "กระจกเงาราบ", W * 0.94, my + H * 0.055 + 14, MUTED, "right");
        txt(g, "อากาศ", W * 0.07, H * 0.08, MUTED);
        ln(g, cx, my - L * 1.05, cx, my, NORM, 1.5, [5, 4]); txt(g, "เส้นแนวฉาก", cx + 6, my - L * 1.05 + 10, MUTED);
        var ax = cx - L * Math.sin(t), ay = my - L * Math.cos(t), bx = cx + L * Math.sin(t);
        arr(g, ax, ay, cx, my, INC, 3, null, 1, 0.5); arr(g, cx, my, bx, ay, REFL, 3, null, 1, 0.55);
        var ra = Math.min(L * 0.38, 70), ang = Math.atan2(ay - my, ax - cx);
        arcMark(g, cx, my, ra, ang, -Math.PI / 2, INC, "θ₁", ra + 14);
        arcMark(g, cx, my, ra, -Math.PI / 2, -Math.PI / 2 + t, REFL, "θ₂", ra + 14);
        txt(g, "รังสีตกกระทบ", Math.max(6, ax - 4), Math.max(14, ay - 10), INC, ax < 70 ? "left" : "center");
        txt(g, "รังสีสะท้อน", Math.min(W - 6, bx + 4), Math.max(14, ay - 10), "#B45309", bx > W - 70 ? "right" : "center");
        dot(g, ax, ay, 9, "#fff", INC); dot(g, ax, ay, 3, INC);
        s.hx = ax; s.hy = ay; s.cx = cx; s.my = my;
        $("rfT1").textContent = fmt(s.th, 0) + "°"; $("rfT2").textContent = fmt(s.th, 0) + "°"; $("rfT12").textContent = fmt(2 * s.th, 0) + "°";
      } else {
        var by = H * 0.80, mx = W * 0.5, k = W * 0.0145, sd = s.dist, hh = s.h;
        var ox = mx - sd * k, tipY = by - hh * k, ix = mx + sd * k;
        var m1 = H * 0.05, m2 = by + H * 0.06;
        g.fillStyle = "#F1F5F9"; g.fillRect(mx, m1, 10, m2 - m1);
        ln(g, mx, m1, mx, m2, INK, 4);
        for (var y = m1 + 6; y < m2; y += 14) ln(g, mx + 2, y, mx + 10, y - 8, "#94A3B8", 1.5);
        txt(g, "กระจกเงาราบ", mx - 6, m1 + 12, MUTED, "right");
        ln(g, W * 0.02, by, W * 0.98, by, "#CBD5E1", 1.5);
        // eye
        var ex = W * 0.08, ey = H * 0.30;
        g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(ex, ey, 11, 7, 0, 0, 7); g.fill(); g.stroke(); dot(g, ex + 3, ey, 3.5, INK);
        txt(g, "ตา", ex, ey - 12, MUTED, "center");
        // image of tip
        var pxI = ix, pyI = tipY;
        // main ray to eye
        var qy = ey + (pyI - ey) * (mx - ex) / (pxI - ex);
        var qs = [qy, Math.min(m2 - 6, tipY + H * 0.14), Math.max(m1 + 8, tipY - H * 0.20)];
        qs.forEach(function (Qy, idx) {
          var dx = mx - pxI, dy = Qy - pyI, len = Math.sqrt(dx * dx + dy * dy);
          ln(g, mx, Qy, pxI, pyI, "#94A3B8", 1.5, [5, 4]);
          arr(g, ox, tipY, mx, Qy, INC, idx ? 2 : 2.6, null, idx ? 0.8 : 1, 0.55);
          if (idx === 0) arr(g, mx, Qy, ex + 13, ey, REFL, 2.6, null, 1, 0.5);
          else { var tt = (W * 0.03 - mx) / (dx / len), ex2 = mx + tt * dx / len, ey2 = Qy + tt * dy / len; arr(g, mx, Qy, ex2, ey2, REFL, 2, null, 0.85, 0.5); }
        });
        // object and image
        arr(g, ox, by, ox, tipY, "#16A34A", 5, null, 1, 1);
        arr(g, ix, by, ix, tipY, "#16A34A", 4, [6, 5], 0.55, 1);
        txt(g, "วัตถุ", ox, by + 16, "#15803D", "center"); txt(g, "ภาพเสมือน", ix, by + 16, "#15803D", "center");
        dot(g, ox, tipY, 4, "#16A34A"); dot(g, ix, tipY, 4, "#fff", "#16A34A"); txt(g, "P", ox - 8, tipY - 4, "#15803D", "right"); txt(g, "P′", ix + 8, tipY - 4, "#15803D", "left");
        // dimension s and s'
        var dy2 = by + 34;
        ln(g, ox, dy2, mx, dy2, MUTED, 1.5); ln(g, mx, dy2, ix, dy2, MUTED, 1.5);
        ln(g, ox, dy2 - 4, ox, dy2 + 4, MUTED, 1.5); ln(g, mx, dy2 - 4, mx, dy2 + 4, MUTED, 1.5); ln(g, ix, dy2 - 4, ix, dy2 + 4, MUTED, 1.5);
        txt(g, "s", (ox + mx) / 2, dy2 + 15, INK, "center", "13px Prompt, sans-serif"); txt(g, "s′ (เท่ากับ s)", (mx + ix) / 2, dy2 + 15, INK, "center", "13px Prompt, sans-serif");
        s.ox = ox; s.oy0 = tipY - 10; s.oy1 = by + 10; s.mx = mx; s.k = k;
        $("rfS").textContent = fmt(sd, 0) + " cm"; $("rfSp").textContent = "−" + fmt(sd, 0) + " cm"; $("rfM").textContent = "1.0 (สูง " + fmt(hh, 0) + " cm)";
      }
    };
    seg("rfMode", function (v) {
      s.mode = v;
      $("rfLawCtl").style.display = v === "law" ? "" : "none"; $("rfImgCtl").style.display = v === "law" ? "none" : "";
      $("rfLawRd").style.display = v === "law" ? "" : "none"; $("rfImgRd").style.display = v === "law" ? "none" : "";
      s.draw();
    });
    slider("rfTh", "rfTho", "°", 0, function (v) { s.th = v; s.draw(); });
    slider("rfD", "rfDo", "cm", 0, function (v) { s.dist = v; s.draw(); });
    slider("rfH", "rfHo", "cm", 0, function (v) { s.h = v; s.draw(); });
    drag(cv, function (p) {
      if (s.mode === "law") return Math.hypot(p.x - s.hx, p.y - s.hy) < 22;
      return Math.abs(p.x - s.ox) < 22 && p.y > s.oy0 - 10 && p.y < s.oy1;
    }, function (p) {
      if (s.mode === "law") setSlider("rfTh", Math.round(Math.max(0, Math.min(80, Math.atan2(s.cx - p.x, s.my - p.y) * R2D))));
      else setSlider("rfD", Math.round(Math.max(4, Math.min(24, (s.mx - p.x) / s.k))));
    });
    sims.push(s); s.draw();
  })();

  /* ================= 2) refraction / Snell / TIR ================= */
  (function () {
    var cv = $("snStage"); if (!cv) return;
    var s = { m1: "air", m2: "water", th: 30, hx: 0, hy: 0 };
    s.draw = function () {
      var f = fit(cv, cv.clientWidth < 480 ? 0.95 : 0.62), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H);
      var A = mat(s.m1), B = mat(s.m2), n1 = A.n, n2 = B.n, cy = H / 2, cx = W / 2, L = Math.min(H * 0.44, W * 0.42);
      g.fillStyle = A.fill; g.fillRect(0, 0, W, cy); g.fillStyle = B.fill; g.fillRect(0, cy, W, H - cy);
      ln(g, 0, cy, W, cy, INK, 3);
      txt(g, A.name + "  n₁ = " + nTxt(n1), 8, 18, INK, "left", "13px Prompt, sans-serif"); txt(g, B.name + "  n₂ = " + nTxt(n2), 8, H - 10, INK, "left", "13px Prompt, sans-serif");
      ln(g, cx, cy - L * 1.05, cx, cy + L * 1.05, NORM, 1.5, [5, 4]); txt(g, "เส้นแนวฉาก", cx + 6, cy - L * 1.05 + 10, MUTED);
      var t1 = s.th, t = t1 * D2R, t2 = P.snell(n1, n2, t1), tc = P.critical(n1, n2), tir = t2 === null;
      var ax = cx - L * Math.sin(t), ay = cy - L * Math.cos(t);
      arr(g, ax, ay, cx, cy, INC, 3, null, 1, 0.5);
      // reflected ray: strong if TIR else weak
      arr(g, cx, cy, cx + L * Math.sin(t), ay, REFL, tir ? 3 : 2, null, tir ? 1 : 0.4, 0.55);
      if (!tir) {
        var u = t2 * D2R; arr(g, cx, cy, cx + L * Math.sin(u), cy + L * Math.cos(u), REFR, 3, null, 1, 0.55);
        var ra2 = Math.min(L * 0.45, 70); arcMark(g, cx, cy, ra2, Math.PI / 2 - u, Math.PI / 2, REFR, "θ₂", ra2 + 14);
      } else txt(g, "สะท้อนกลับหมด", cx + 12, cy + 26, "#B45309", "left", "14px Prompt, sans-serif");
      var ra = Math.min(L * 0.45, 70), a1 = Math.atan2(ay - cy, ax - cx);
      arcMark(g, cx, cy, ra, a1, -Math.PI / 2, INC, "θ₁", ra + 14);
      if (tc !== null) {
        var cxx = cx - (L * 1.02) * Math.sin(tc * D2R), cyy = cy - (L * 1.02) * Math.cos(tc * D2R);
        ln(g, cx - (L * 0.55) * Math.sin(tc * D2R), cy - (L * 0.55) * Math.cos(tc * D2R), cxx, cyy, "#7C3AED", 2, [4, 3]);
        txt(g, "θc", cxx - 4, cyy - 4, "#7C3AED", "right");
      }
      dot(g, ax, ay, 9, "#fff", INC); dot(g, ax, ay, 3, INC);
      s.hx = ax; s.hy = ay; s.cx = cx; s.cy = cy;
      $("snT2").textContent = tir ? "ไม่เกิดรังสีหักเห" : fmt(t2, 1) + "°";
      $("snTc").textContent = tc === null ? "ไม่มี (n₁ ≤ n₂)" : fmt(tc, 1) + "°";
      $("snSt").textContent = tir ? "สะท้อนกลับหมด" : (tc !== null && Math.abs(t1 - tc) < 0.05 ? "ที่มุมวิกฤตพอดี" : (n1 === n2 ? "ไม่เบนทิศ" : (t2 < t1 ? "เบนเข้าหาเส้นแนวฉาก" : t2 > t1 ? "เบนออกจากเส้นแนวฉาก" : "ตรง")));
      $("snV1").textContent = fmt(P.C / n1 / 1e8, 3) + "×10⁸ m/s"; $("snV2").textContent = fmt(P.C / n2 / 1e8, 3) + "×10⁸ m/s";
      $("snLam").textContent = fmt(n1 / n2, 3) + " เท่า";
      $("snEq").textContent = nTxt(n1) + " sin " + fmt(t1, 0) + "° = " + fmt(n1 * Math.sin(t), 3) + (tir ? "  > n₂ = " + nTxt(n2) + " (sin θ₂ > 1 เป็นไปไม่ได้)" : "  =  " + nTxt(n2) + " sin " + fmt(t2, 1) + "°");
    };
    seg("snM1", function (v) { s.m1 = v; s.draw(); }); seg("snM2", function (v) { s.m2 = v; s.draw(); });
    slider("snTh", "snTho", "°", 0, function (v) { s.th = v; s.draw(); });
    drag(cv, function (p) { return Math.hypot(p.x - s.hx, p.y - s.hy) < 22; }, function (p) {
      setSlider("snTh", Math.round(Math.max(0, Math.min(89, Math.atan2(s.cx - p.x, s.cy - p.y) * R2D))));
    });
    sims.push(s); s.draw();
  })();

  /* ================= 3) optical fibre ================= */
  (function () {
    var cv = $("fbStage"); if (!cv) return;
    var s = { nc: 1.60, ncl: 1.50, th: 20, bend: false, R: 5 };
    // geometry in units of core width w = 1
    function geom() {
      var Ph = 70 * D2R, g = { walls: [], center: [], bend: s.bend };
      if (!s.bend) {
        var Lt = 11;
        g.walls.push({ t: "line", a: [0, -.5], b: [Lt, -.5], n: [0, -1] }, { t: "line", a: [0, .5], b: [Lt, .5], n: [0, 1] }, { t: "end", a: [Lt, -.5], b: [Lt, .5], n: [1, 0] });
        g.center = [[0, 0], [Lt, 0]];
      } else {
        var L0 = 4, R = s.R, C = [L0, R], L2 = 4, E = [C[0] + R * Math.sin(Ph), C[1] - R * Math.cos(Ph)], tt = [Math.cos(Ph), Math.sin(Ph)], no = [Math.sin(Ph), -Math.cos(Ph)];
        g.walls.push({ t: "line", a: [0, -.5], b: [L0, -.5], n: [0, -1] }, { t: "line", a: [0, .5], b: [L0, .5], n: [0, 1] },
          { t: "arc", c: C, r: R + .5, ph: Ph, s: 1 }, { t: "arc", c: C, r: R - .5, ph: Ph, s: -1 },
          { t: "line", a: [E[0] + .5 * no[0], E[1] + .5 * no[1]], b: [E[0] + .5 * no[0] + L2 * tt[0], E[1] + .5 * no[1] + L2 * tt[1]], n: no },
          { t: "line", a: [E[0] - .5 * no[0], E[1] - .5 * no[1]], b: [E[0] - .5 * no[0] + L2 * tt[0], E[1] - .5 * no[1] + L2 * tt[1]], n: [-no[0], -no[1]] },
          { t: "end", a: [E[0] + .5 * no[0] + L2 * tt[0], E[1] + .5 * no[1] + L2 * tt[1]], b: [E[0] - .5 * no[0] + L2 * tt[0], E[1] - .5 * no[1] + L2 * tt[1]], n: tt });
        g.center.push([0, 0], [L0, 0]);
        for (var k = 1; k <= 24; k++) { var ph = Ph * k / 24; g.center.push([C[0] + R * Math.sin(ph), C[1] - R * Math.cos(ph)]); }
        g.center.push([E[0] + L2 * tt[0], E[1] + L2 * tt[1]]);
      }
      return g;
    }
    function hitWall(w, p, d) {
      var best = null;
      if (w.t === "line" || w.t === "end") {
        var ex = w.b[0] - w.a[0], ey = w.b[1] - w.a[1], den = d.x * ey - d.y * ex;
        if (Math.abs(den) < 1e-12) return null;
        var qx = w.a[0] - p.x, qy = w.a[1] - p.y, t = (qx * ey - qy * ex) / den, u = (qx * d.y - qy * d.x) / den;
        if (t > 1e-7 && u >= -1e-9 && u <= 1 + 1e-9) best = { t: t, n: { x: w.n[0], y: w.n[1] } };
      } else {
        var fx = p.x - w.c[0], fy = p.y - w.c[1], b = fx * d.x + fy * d.y, c = fx * fx + fy * fy - w.r * w.r, disc = b * b - c;
        if (disc < 0) return null;
        var sq = Math.sqrt(disc), roots = [-b - sq, -b + sq];
        for (var i = 0; i < 2; i++) {
          var tt = roots[i]; if (tt <= 1e-7) continue;
          var hx = p.x + tt * d.x - w.c[0], hy = p.y + tt * d.y - w.c[1], ph = Math.atan2(hx, -hy);
          if (ph >= -1e-6 && ph <= w.ph + 1e-6) { if (!best || tt < best.t) best = { t: tt, n: { x: w.s * Math.sin(ph), y: -w.s * Math.cos(ph) } }; }
        }
      }
      return best;
    }
    function trace(g) {
      var t2 = P.snell(1, s.nc, s.th) * D2R, d = { x: Math.cos(t2), y: Math.sin(t2) }, p = { x: 0, y: 0 };
      var path = [{ x: 0, y: 0 }], bounces = [], leak = null, out = false, sc = s.ncl / s.nc;
      for (var it = 0; it < 300; it++) {
        var best = null, bw = null;
        g.walls.forEach(function (w) { var h = hitWall(w, p, d); if (h && (!best || h.t < best.t)) { best = h; bw = w; } });
        if (!best) break;
        p = { x: p.x + best.t * d.x, y: p.y + best.t * d.y }; path.push(p);
        if (bw.t === "end") { out = true; break; }
        var dn = d.x * best.n.x + d.y * best.n.y, sini = Math.sqrt(Math.max(0, 1 - dn * dn));
        if (sini >= sc - 1e-9 && s.ncl < s.nc) {
          bounces.push({ p: p, a: Math.asin(sini) * R2D });
          d = { x: d.x - 2 * dn * best.n.x, y: d.y - 2 * dn * best.n.y };
        } else {
          var sint = s.nc * sini / s.ncl, cost = Math.sqrt(Math.max(0, 1 - sint * sint));
          var tx = d.x - dn * best.n.x, ty = d.y - dn * best.n.y, k = s.nc / s.ncl;
          leak = { p: p, a: Math.asin(sini) * R2D, d: { x: k * tx + (dn >= 0 ? 1 : -1) * cost * best.n.x, y: k * ty + (dn >= 0 ? 1 : -1) * cost * best.n.y }, n: bounces.length + 1 };
          break;
        }
      }
      return { path: path, bounces: bounces, leak: leak, out: out };
    }
    s.trace = trace; s.geom = geom;
    s.draw = function () {
      var f = fit(cv, s.bend ? (cv.clientWidth < 480 ? 0.85 : 0.6) : (cv.clientWidth < 480 ? 0.5 : 0.36)), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H);
      var G = geom(), tr = trace(G);
      // bbox
      var minx = -3.2, maxx = 0, miny = 0, maxy = 0;
      G.center.forEach(function (c) { maxx = Math.max(maxx, c[0] + 1); miny = Math.min(miny, c[1] - 1.2); maxy = Math.max(maxy, c[1] + 1.2); });
      tr.path.forEach(function (c) { miny = Math.min(miny, c.y - .3); maxy = Math.max(maxy, c.y + .3); });
      if (tr.leak) { var le = tr.leak.p; maxx = Math.max(maxx, le.x + 2.2); miny = Math.min(miny, le.y - 2.2); maxy = Math.max(maxy, le.y + 2.2); }
      var sc = Math.min((W - 20) / (maxx - minx), (H - 20) / (maxy - miny)), ox = 10 + (W - 20 - sc * (maxx - minx)) / 2 - sc * minx, oy = 10 + (H - 20 - sc * (maxy - miny)) / 2 - sc * miny;
      var X = function (x) { return ox + sc * x; }, Y = function (y) { return oy + sc * y; };
      function poly(off, fill, stroke) {
        var up = [], dn = [], c = G.center;
        for (var i = 0; i < c.length; i++) {
          var a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty), nx = ty / l, ny = -tx / l;
          up.push([c[i][0] + off * nx, c[i][1] + off * ny]); dn.push([c[i][0] - off * nx, c[i][1] - off * ny]);
        }
        g.beginPath(); up.forEach(function (q, i) { i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])); });
        for (var j = dn.length - 1; j >= 0; j--) g.lineTo(X(dn[j][0]), Y(dn[j][1]));
        g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
      }
      poly(0.5 + 0.45, "#E2E8F0", "#94A3B8"); poly(0.5, "#DBEAFE", "#60A5FA");
      txt(g, "แกน n = " + fmt(s.nc, 2), 8, H - 8, "#1D4ED8", "left"); txt(g, "เปลือก n = " + fmt(s.ncl, 2), 8 + 92, H - 8, "#475569", "left");
      // incident ray from air
      var ti = s.th * D2R, st = { x: -2.6 * Math.cos(ti), y: -2.6 * Math.sin(ti) };
      arr(g, X(st.x), Y(st.y), X(0), Y(0), INC, 3, null, 1, 0.55); txt(g, "อากาศ n = 1.00", Math.max(4, X(st.x) - 2), Math.max(12, Y(st.y) - 8), MUTED, "left");
      ln(g, X(-1.1), Y(0), X(0.0), Y(0), NORM, 1.2, [4, 3]);
      // ray path
      g.save(); g.lineJoin = "round"; g.strokeStyle = INC; g.lineWidth = 2.4; g.beginPath();
      tr.path.forEach(function (q, i) { i ? g.lineTo(X(q.x), Y(q.y)) : g.moveTo(X(q.x), Y(q.y)); }); g.stroke(); g.restore();
      tr.bounces.forEach(function (b) { dot(g, X(b.p.x), Y(b.p.y), 2.8, "#fff", INC); });
      if (tr.leak) {
        var q = tr.leak.p, d = tr.leak.d; arr(g, X(q.x), Y(q.y), X(q.x + 2 * d.x), Y(q.y + 2 * d.y), "#F97316", 2.4, [5, 3], 1, 1);
        dot(g, X(q.x), Y(q.y), 6, "rgba(220,38,38,.25)", "#DC2626");
        var lx = Math.min(W - 40, Math.max(40, X(q.x + 2 * d.x))), ly = Y(q.y + 2 * d.y) + (d.y > 0 ? 16 : -8);
        g.font = FONT; g.textAlign = "center"; g.lineWidth = 4; g.strokeStyle = "#fff"; g.strokeText("แสงหลุดออก", lx, ly); txt(g, "แสงหลุดออก", lx, ly, "#DC2626", "center");
      } else if (tr.out) { var e = tr.path[tr.path.length - 1]; txt(g, "ออกที่ปลายเส้นใย", Math.min(W - 6, X(e.x)), Y(e.y) + sc * 1.9, "#15803D", "right"); }
      // readouts
      var tc = P.critical(s.nc, s.ncl), mx = P.maxEntry(s.nc, s.ncl);
      $("fbTc").textContent = tc === null ? "ไม่เกิด (n เปลือก ≥ n แกน)" : fmt(tc, 1) + "°";
      $("fbMax").textContent = mx === null ? "ไม่มี" : (mx >= 90 ? "ได้ทุกมุม" : "น้อยกว่า " + fmt(mx, 1) + "°");
      var first = tr.bounces.length ? tr.bounces[0].a : (tr.leak ? tr.leak.a : null);
      $("fbInc").textContent = first === null ? "—" : fmt(first, 1) + "°";
      var msg;
      if (tr.leak) msg = "แสงหลุดออกที่การชนผนังครั้งที่ " + tr.leak.n + " (มุมตกกระทบ " + fmt(tr.leak.a, 1) + "° น้อยกว่ามุมวิกฤต " + (tc === null ? "—" : fmt(tc, 1) + "°") + ")";
      else if (tr.out) msg = "สะท้อนกลับหมดต่อเนื่อง " + tr.bounces.length + " ครั้ง แล้วออกที่ปลายเส้นใย";
      else msg = "สะท้อนกลับหมดต่อเนื่อง";
      var el = $("fbMsg"); el.textContent = msg; el.style.color = tr.leak ? "#B91C1C" : "#15803D";
    };
    slider("fbNc", "fbNco", "", 2, function (v) { s.nc = v; s.draw(); });
    slider("fbNcl", "fbNclo", "", 2, function (v) { s.ncl = v; s.draw(); });
    slider("fbTh", "fbTho", "°", 0, function (v) { s.th = v; s.draw(); });
    slider("fbR", "fbRo", "เท่าของความกว้างแกน", 0, function (v) { s.R = v; s.draw(); });
    seg("fbShape", function (v) { s.bend = v === "bend"; $("fbRctl").style.display = s.bend ? "" : "none"; s.draw(); });
    sims.push(s); s.draw();
  })();

  /* ================= 4) real vs apparent depth ================= */
  (function () {
    var cv = $("dpStage"); if (!cv) return;
    var s = { m: "water", s: 30, th: 25 };
    s.draw = function () {
      var f = fit(cv, cv.clientWidth < 480 ? 1.0 : 0.66), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H);
      var M = mat(s.m), n1 = M.n, n2 = 1.0, sy = H * 0.30, cx = W / 2, k = (H - sy - 26) / 52, sd = s.s;
      var th = s.th, t2 = P.snell(n1, n2, th), tir = t2 === null;
      g.fillStyle = M.fill; g.fillRect(0, sy, W, H - sy);
      ln(g, 0, sy, W, sy, INK, 3); txt(g, "อากาศ n₂ = 1.00", 8, sy - 8, MUTED); txt(g, M.name + " n₁ = " + nTxt(n1), 66, sy + 18, INK, "left", "13px Prompt, sans-serif");
      // scale
      for (var d = 10; d <= 50; d += 10) { ln(g, W - 26, sy + d * k, W - 16, sy + d * k, MUTED, 1.2); txt(g, d + "", W - 30, sy + d * k + 4, MUTED, "right"); }
      txt(g, "cm", W - 8, sy - 8, MUTED, "right");
      var py = sy + sd * k;
      // eye
      var eyY = sy - H * 0.14; g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, eyY, 12, 7, 0, 0, 7); g.fill(); g.stroke(); dot(g, cx, eyY + 1, 3.6, INK);
      txt(g, "ตา", cx + 20, eyY + 4, MUTED);
      // central ray
      arr(g, cx, py, cx, sy - H * 0.04, "#94A3B8", 2, null, 1, 0.5);
      if (!tir) {
        var l = sd * Math.tan(th * D2R) * k, u = t2 * D2R, up = H * 0.17, sp = P.apparentExact(sd, n1, n2, th);
        [-1, 1].forEach(function (sg) {
          arr(g, cx, py, cx + sg * l, sy, INC, 2.4, null, 1, 0.5);
          var ex = cx + sg * (l + up * Math.tan(u)), ey = sy - up; if (Math.abs(ex - cx) > W * 0.48) { var sc2 = (W * 0.48 - l) / (up * Math.tan(u)); ex = cx + sg * (l + up * Math.tan(u) * sc2); ey = sy - up * sc2; }
          arr(g, cx + sg * l, sy, ex, ey, INC, 2.4, null, 1, 0.6);
          ln(g, cx + sg * l, sy, cx, sy + sp * k, "#7C3AED", 1.6, [5, 4]);
        });
        var ap = sy + sp * k;
        dot(g, cx, ap, 7, "rgba(124,58,237,.12)", "#7C3AED"); txt(g, "ภาพ P′ (ที่ตามองเห็น)", cx + 12, ap + 4, "#6D28D9", "left");
        $("dpSp2").textContent = fmt(sp, 1) + " cm";
        var diff = Math.abs(sp - P.apparent(sd, n1, n2)) / P.apparent(sd, n1, n2) * 100;
        $("dpNote").textContent = th <= 12 ? "ใกล้แนวตั้งฉาก: ค่าจากรังสีตรงกับสูตร" : "มุมมองเริ่มเอียง: ค่าจากรังสีต่างจากสูตร " + fmt(diff, 0) + "% (สูตรใช้กับมุมเล็ก)";
      } else {
        $("dpSp2").textContent = "—"; $("dpNote").textContent = "มุมนี้เกิดสะท้อนกลับหมด แสงไม่ออกสู่อากาศ";
        arr(g, cx, py, cx + sd * Math.tan(th * D2R) * k, sy, INC, 2.4, null, 1, 0.5);
      }
      // object (coin)
      dot(g, cx, py, 9, "#FACC15", "#A16207"); txt(g, "P วัตถุจริง", cx + 14, py + 4, "#92400E", "left");
      // dimension lines s and s'
      var dx = 26; ln(g, dx, sy, dx, py, "#92400E", 1.5); ln(g, dx - 5, py, dx + 5, py, "#92400E", 1.5); txt(g, "s", dx + 7, (sy + py) / 2 + 4, "#92400E");
      var sa = sy + P.apparent(sd, n1, n2) * k; var dx2 = 52; ln(g, dx2, sy, dx2, sa, "#6D28D9", 1.5); ln(g, dx2 - 5, sa, dx2 + 5, sa, "#6D28D9", 1.5); txt(g, "s′", dx2 + 7, (sy + sa) / 2 + 4, "#6D28D9");
      $("dpS").textContent = fmt(sd, 0) + " cm"; $("dpSp").textContent = fmt(P.apparent(sd, n1, n2), 1) + " cm"; $("dpR").textContent = fmt(n2 / n1, 3);
    };
    function limit() { var tc = P.critical(mat(s.m).n, 1); var mx = Math.min(40, Math.floor(tc - 1)); var el = $("dpTh"); el.max = mx; if (parseFloat(el.value) > mx) setSlider("dpTh", mx); }
    seg("dpM", function (v) { s.m = v; limit(); s.draw(); });
    slider("dpSd", "dpSdo", "cm", 0, function (v) { s.s = v; s.draw(); });
    slider("dpTh", "dpTho", "°", 0, function (v) { s.th = v; s.draw(); });
    limit();
    sims.push(s); s.draw();
  })();

  /* ================= 5a) additive mixing ================= */
  function name3(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 0.1) return "ดำ";
    var sat = (mx - mn) / mx;
    if (sat < 0.18) return mx > 0.85 ? "ขาว" : (mx > 0.45 ? "เทา" : "เทาเข้ม");
    var h; var dl = mx - mn;
    if (mx === r) h = ((g - b) / dl + 6) % 6; else if (mx === g) h = (b - r) / dl + 2; else h = (r - g) / dl + 4;
    h *= 60;
    var nm = h < 15 || h >= 345 ? "แดง" : h < 45 ? "ส้ม" : h < 75 ? "เหลือง" : h < 105 ? "เหลืองอมเขียว" : h < 150 ? "เขียว" : h < 210 ? "น้ำเงินเขียว" : h < 255 ? "น้ำเงินอ่อน" : h < 285 ? "น้ำเงิน" : h < 345 ? "แดงม่วง" : "แดง";
    return nm + (sat < 0.5 ? " (จาง)" : "");
  }
  (function () {
    var cv = $("mxStage"); if (!cv) return;
    var s = { r: 100, g: 100, b: 100 };
    s.draw = function () {
      var f = fit(cv, cv.clientWidth < 480 ? 0.9 : 0.55), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      var R = Math.min(W * 0.2, H * 0.3), cx = W * 0.36, cy = H * 0.5;
      var C = [[cx, cy - R * 0.62, "255,0,0", s.r], [cx - R * 0.72, cy + R * 0.55, "0,255,0", s.g], [cx + R * 0.72, cy + R * 0.55, "0,0,255", s.b]];
      g.globalCompositeOperation = "lighter";
      C.forEach(function (c) { g.fillStyle = "rgba(" + c[2] + "," + (c[3] / 100) + ")"; g.beginPath(); g.arc(c[0], c[1], R, 0, 7); g.fill(); });
      g.globalCompositeOperation = "source-over";
      function lab(t, x, y) { g.font = "12px Prompt, sans-serif"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.65)"; g.strokeText(t, x, y); g.fillStyle = "#fff"; g.fillText(t, x, y); }
      lab("แดง", cx, cy - R * 1.12); lab("เขียว", cx - R * 1.45, cy + R * 0.75); lab("น้ำเงิน", cx + R * 1.45, cy + R * 0.75);
      var on = { r: s.r > 0, g: s.g > 0, b: s.b > 0 };
      if (on.r && on.g) lab("เหลือง", cx - R * 0.5, cy - R * 0.1); if (on.r && on.b) lab("แดงม่วง", cx + R * 0.5, cy - R * 0.1);
      if (on.g && on.b) lab("น้ำเงินเขียว", cx, cy + R * 0.95); if (on.r && on.g && on.b) lab("ขาว", cx, cy + R * 0.18);
      // result swatch
      var r = s.r / 100, gg = s.g / 100, b = s.b / 100, sw = Math.min(W * 0.26, 130), sx = W * 0.72;
      g.fillStyle = "rgb(" + Math.round(255 * r) + "," + Math.round(255 * gg) + "," + Math.round(255 * b) + ")";
      g.fillRect(sx, H * 0.18, sw, sw * 0.8); g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(sx, H * 0.18, sw, sw * 0.8);
      g.fillStyle = "#fff"; g.font = "12px Prompt, sans-serif"; g.textAlign = "left"; g.fillText("สีที่เห็นเมื่อทั้งสามซ้อนกัน", sx - 2, H * 0.18 - 8 > 12 ? H * 0.18 - 8 : 12);
      $("mxName").textContent = name3(r, gg, b);
      $("mxRGB").textContent = Math.round(s.r) + " : " + Math.round(s.g) + " : " + Math.round(s.b) + " %";
    };
    slider("mxR", "mxRo", "%", 0, function (v) { s.r = v; s.draw(); });
    slider("mxG", "mxGo", "%", 0, function (v) { s.g = v; s.draw(); });
    slider("mxB", "mxBo", "%", 0, function (v) { s.b = v; s.draw(); });
    seg("mxPre", function (v) {
      var m = +v; setSlider("mxR", m & 1 ? 100 : 0); setSlider("mxG", m & 2 ? 100 : 0); setSlider("mxB", m & 4 ? 100 : 0);
    });
    sims.push(s); s.draw();
  })();

  /* ================= 5b) filter / pigment ================= */
  (function () {
    var cv = $("flStage"); if (!cv) return;
    var s = { mode: "filter", L: 7, C: 1 };
    var NAMES = ["แดง", "เขียว", "น้ำเงิน"];
    s.draw = function () {
      var f = fit(cv, cv.clientWidth < 480 ? 0.8 : 0.45), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H); g.fillStyle = "#0F172A"; g.fillRect(0, 0, W, H);
      var out = P.through(s.L, s.C), cy = H * 0.52;
      function beam(x1, y1, x2, y2, m, wd) {
        if (!m) return; g.save(); g.lineCap = "butt"; g.strokeStyle = maskRGB(m); g.globalAlpha = 0.9; g.lineWidth = wd; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore();
      }
      box(g, W * 0.03, cy - 20, 34, 40, "#475569", "#94A3B8", 6); txt(g, "แหล่งกำเนิด", 4, cy + 38, "#CBD5E1", "left");
      var colC = P.COLS.filter(function (c) { return c.m === s.C && (c.k !== "w" || s.C === 7); })[0];
      if (s.mode === "filter") {
        var fx = W * 0.45, fw = 26;
        beam(W * 0.03 + 34, cy, fx, cy, s.L, 16);
        box(g, fx, cy - 38, fw, 76, s.C === 0 ? "rgba(0,0,0,.92)" : "rgba(" + (s.C & 1 ? 255 : 0) + "," + (s.C & 2 ? 255 : 0) + "," + (s.C & 4 ? 255 : 0) + "," + (s.C === 7 ? 0.25 : 0.55) + ")", "#E2E8F0", 4);
        txt(g, "แผ่นกรองแสงสี" + colC.n, fx + fw / 2, cy - 46, "#E2E8F0", "center");
        beam(fx + fw, cy, W * 0.86, cy, out, 16);
        txt(g, out ? "แสงที่ผ่าน: " + P.colorName(out) : "ไม่มีแสงผ่าน (มืด)", W * 0.74, cy + 38, out ? "#fff" : "#94A3B8", "center");
        box(g, W * 0.88, cy - 22, 10, 44, "#E2E8F0", null, 2); txt(g, "ฉาก", W * 0.88 + 5, cy + 38 + 0, "#CBD5E1", "center");
      } else {
        var ox = W * 0.62, oy = cy + 6, bw = 70, bh = 60;
        beam(W * 0.03 + 34, cy, ox + 8, oy - 8, s.L, 14);
        var ob = s.C === 7 ? "#F8FAFC" : s.C === 0 ? "#1E293B" : maskRGB(s.C, 0.9);
        box(g, ox, oy - 8, bw, bh, ob, "#E2E8F0", 6); txt(g, "วัตถุสี" + colC.n, ox + bw / 2, oy + bh + 14, "#E2E8F0", "center");
        beam(ox + 8, oy - 8, W * 0.9, cy - H * 0.30, out, 12);
        var tx = W * 0.9 - 4; txt(g, out ? "แสงสะท้อน: " + P.colorName(out) : "ไม่มีแสงสะท้อน (วัตถุดูดกลืนหมด)", Math.min(W - 6, tx), cy - H * 0.30 - 12, out ? "#fff" : "#94A3B8", "right");
        g.fillStyle = "#fff"; g.strokeStyle = "#E2E8F0"; g.lineWidth = 2; g.beginPath(); g.ellipse(W * 0.92, cy - H * 0.30, 10, 6, 0, 0, 7); g.fill(); g.stroke(); dot(g, W * 0.92 - 3, cy - H * 0.30, 3, "#0F172A");
      }
      var tb = $("flTbl"), h = "";
      for (var i = 0; i < 3; i++) {
        var bit = 1 << i, inc = !!(s.L & bit), has = !!(s.C & bit);
        h += "<tr><th scope=\"row\">แสงสี" + NAMES[i] + "</th><td>" + (inc ? "มี" : "ไม่มี") + "</td><td>" + (!inc ? "—" : has ? (s.mode === "filter" ? "ผ่าน" : "สะท้อน") : "ถูกดูดกลืน") + "</td></tr>";
      }
      tb.innerHTML = h;
      $("flRes").textContent = out ? P.colorName(out) : "ดำ (ไม่เห็นแสง)";
      $("flEq").textContent = P.colorName(s.L) + (s.mode === "filter" ? " ผ่านแผ่นกรอง" : " ตกกระทบวัตถุ") + P.colorName(s.C) + " → " + (out ? P.colorName(out) : "ดำ");
    };
    seg("flMode", function (v) { s.mode = v; $("flCh").textContent = v === "filter" ? "สีของแผ่นกรองแสง" : "สีของวัตถุ"; s.draw(); });
    seg("flL", function (v) { s.L = +v; s.draw(); });
    seg("flC", function (v) { s.C = +v; s.draw(); });
    sims.push(s); s.draw();
  })();

  /* ================= 5c) prism dispersion ================= */
  (function () {
    var cv = $("pzStage"); if (!cv) return;
    var s = { i: 45, light: "w" };
    s.draw = function () {
      var f = fit(cv, cv.clientWidth < 480 ? 0.95 : 0.62), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H); g.fillStyle = "#0F172A"; g.fillRect(0, 0, W, H);
      var S = Math.min(H * 0.55, W * 0.28), cx = W * 0.30, cy = H * 0.40, xs = W * 0.80;
      var X = function (x) { return cx + S * x; }, Y = function (y) { return cy + S * y; };
      var T = P.prismGeom.T, Lp = P.prismGeom.L, Rp = P.prismGeom.R;
      g.beginPath(); g.moveTo(X(T.x), Y(T.y)); g.lineTo(X(Lp.x), Y(Lp.y)); g.lineTo(X(Rp.x), Y(Rp.y)); g.closePath();
      g.fillStyle = "rgba(147,197,253,.22)"; g.fill(); g.strokeStyle = "#BFDBFE"; g.lineWidth = 2; g.stroke();
      ln(g, xs, H * 0.06, xs, H * 0.94, "#64748B", 3); txt(g, "ฉาก", xs, H * 0.05, "#94A3B8", "center");
      var lams = []; if (s.light === "w") for (var l = 400; l <= 700; l += 10) lams.push(l); else lams.push(+s.light);
      var ys = [], tirN = 0, base = P.prismTrace(s.i, P.nGlass(550));
      var st = { x: base.M.x - base.d0.x * 1.0, y: base.M.y - base.d0.y * 1.0 };
      arr(g, X(st.x), Y(st.y), X(base.M.x), Y(base.M.y), "#F8FAFC", s.light === "w" ? 4 : 3, null, 1, 0.5);
      ln(g, X(base.M.x + 0.14 * NL.x * 1), Y(base.M.y + 0.14 * NL.y), X(base.M.x - 0.14 * NL.x), Y(base.M.y - 0.14 * NL.y), "#94A3B8", 1.2, [3, 3]);
      lams.forEach(function (lm) {
        var n = P.nGlass(lm), r = P.prismTrace(s.i, n), c = lam2rgb(lm);
        ln(g, X(r.M.x), Y(r.M.y), X(r.H.x), Y(r.H.y), c, 2, null, 0.8);
        if (!r.d2) { tirN++; return; }
        var t = (xs - X(r.H.x)) / (r.d2.x * S); if (r.d2.x <= 0.02) return;
        var ey = Y(r.H.y) + t * r.d2.y * S;
        ln(g, X(r.H.x), Y(r.H.y), xs, ey, c, 2, null, 0.9); ys.push({ y: ey, c: c });
      });
      ys.sort(function (a, b) { return a.y - b.y; });
      ys.forEach(function (q, i) { var h = s.light === "w" ? Math.max(3, (ys.length > 1 ? (ys[ys.length - 1].y - ys[0].y) / ys.length : 8)) : 10; g.fillStyle = q.c; g.fillRect(xs + 2, q.y - h / 2, 14, h + 0.5); });
      if (s.light === "w" && ys.length) { txt(g, "แดง", xs + 20, ys[0].y - 2, "#FCA5A5", "left"); txt(g, "ม่วง", xs + 20, ys[ys.length - 1].y + 12, "#C4B5FD", "left"); }
      // readouts
      var nv = P.nGlass(400), nr = P.nGlass(700), rv = P.prismTrace(s.i, nv), rr = P.prismTrace(s.i, nr);
      $("pzNv").textContent = fmt(nv, 3); $("pzNr").textContent = fmt(nr, 3);
      $("pzTv").textContent = fmt(rv.r1, 1) + "°"; $("pzTr").textContent = fmt(rr.r1, 1) + "°";
      $("pzDv").textContent = rv.d2 ? fmt(rv.dev, 1) + "°" : "สะท้อนกลับหมด"; $("pzDr").textContent = rr.d2 ? fmt(rr.dev, 1) + "°" : "สะท้อนกลับหมด";
      $("pzSp").textContent = rv.d2 && rr.d2 ? fmt(rv.dev - rr.dev, 2) + "°" : "—";
      $("pzNote").textContent = tirN && s.light === "w" ? "ที่มุมตกกระทบนี้ แสงบางสี (ฝั่งม่วง) เกิดการสะท้อนกลับหมดที่ผิวที่สอง จึงไม่ออกจากปริซึม" : "";
    };
    seg("pzLight", function (v) { s.light = v; s.draw(); });
    slider("pzI", "pzIo", "°", 0, function (v) { s.i = v; s.draw(); });
    sims.push(s); s.draw();
  })();

  /* ================= 5d) rainbow ================= */
  (function () {
    var cv = $("rbStage"); if (!cv) return;
    var s = { k: 1, i: 55 };
    var NR = P.nWater(700), NV = P.nWater(400);
    s.draw = function () {
      var wide = cv.clientWidth >= 560, f = fit(cv, wide ? 0.5 : 1.15), g = f.g, W = f.w, H = f.h, k = s.k;
      g.clearRect(0, 0, W, H); g.fillStyle = "#0F172A"; g.fillRect(0, 0, W, H);
      var dx = 0, dw = wide ? W * 0.5 : W, dh = wide ? H : H * 0.58;
      var cx = dx + dw * 0.52, cy = dh * 0.5, R = Math.min(dw * 0.27, dh * 0.4);
      // drop
      g.save(); g.beginPath(); g.rect(dx, 0, dw, dh); g.clip();
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = "rgba(56,189,248,.20)"; g.fill(); g.strokeStyle = "#7DD3FC"; g.lineWidth = 2; g.stroke();
      // context rays
      for (var h = -0.8; h <= 0.81; h += 0.2) { var yy = cy + h * R; ln(g, dx + 4, yy, cx - Math.sqrt(Math.max(0, 1 - h * h)) * R, yy, "#FDE68A", 1, null, 0.25); }
      function drawPath(n, col) {
        var r = P.traceDrop(s.i, n, k), p = r.pts;
        g.save(); g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath();
        p.forEach(function (q, i) { var x = cx + R * q.x, y = cy + R * q.y; if (i === 0) { x = dx + 4; } i ? g.lineTo(x, y) : g.moveTo(x, y); });
        if (r.dir) { var e = p[p.length - 1]; g.lineTo(cx + R * e.x + r.dir.x * R * 2.2, cy + R * e.y + r.dir.y * R * 2.2); }
        g.stroke(); g.restore();
        if (r.dir) { var e2 = p[p.length - 1]; head(g, cx + R * e2.x + r.dir.x * R * 1.2, cy + R * e2.y + r.dir.y * R * 1.2, Math.atan2(r.dir.y, r.dir.x), col, 7); }
      }
      drawPath(NV, "#A78BFA"); drawPath(NR, "#F87171");
      txt(g, "แสงอาทิตย์", dx + 6, 16, "#FDE68A"); txt(g, "หยดน้ำ", cx, cy - R - 8, "#7DD3FC", "center");
      g.restore();
      // graph
      var gx = wide ? W * 0.56 : 38, gw = wide ? W * 0.40 : W - 38 - 14, gy = wide ? H * 0.12 : dh + 18, gh = wide ? H * 0.68 : H - dh - 60;
      var i0 = k === 1 ? 20 : 40, i1 = 90, v0 = k === 1 ? 20 : 48, v1 = k === 1 ? 45 : 64;
      g.strokeStyle = "#334155"; g.lineWidth = 1; g.strokeRect(gx, gy, gw, gh);
      g.font = FONT; for (var vv = v0 + (k === 1 ? 5 : 2); vv <= v1; vv += (k === 1 ? 5 : 4)) { var y = gy + gh - (vv - v0) / (v1 - v0) * gh; ln(g, gx, y, gx + gw, y, "#334155", 1, [2, 3]); txt(g, vv + "°", gx - 4, y + 4, "#94A3B8", "right"); }
      txt(g, "มุมที่มองเห็น", gx, gy - 6, "#CBD5E1", "left"); txt(g, "มุมตกกระทบบนหยด i (องศา)", gx + gw, gy + gh + 32, "#94A3B8", "right");
      for (var ii = i0; ii <= i1; ii += 10) { var x = gx + (ii - i0) / (i1 - i0) * gw; ln(g, x, gy + gh, x, gy + gh + 4, "#94A3B8", 1); txt(g, ii + "", x, gy + gh + 17, "#94A3B8", "center"); }
      function curve(n, col) {
        g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); var st = false;
        for (var a = i0; a <= i1; a += 0.5) { var v = P.viewAngle(a, n, k); if (v === null || v < v0 || v > v1) { st = false; continue; } var px = gx + (a - i0) / (i1 - i0) * gw, py = gy + gh - (v - v0) / (v1 - v0) * gh; st ? g.lineTo(px, py) : g.moveTo(px, py); st = true; }
        g.stroke();
      }
      curve(NV, "#A78BFA"); curve(NR, "#F87171");
      var mR = P.rainbowAngle(NR, k), mV = P.rainbowAngle(NV, k);
      [[NR, "#F87171", mR], [NV, "#A78BFA", mV]].forEach(function (q) {
        var ang = P.rainbowI(q[0], k), px = gx + (ang - i0) / (i1 - i0) * gw, py = gy + gh - (q[2] - v0) / (v1 - v0) * gh; dot(g, px, py, 4, q[1], "#fff");
      });
      ln(g, gx + (s.i - i0) / (i1 - i0) * gw, gy, gx + (s.i - i0) / (i1 - i0) * gw, gy + gh, "#FDE68A", 1.5, [4, 3]);
      $("rbMinR").textContent = fmt(mR, 1) + "°"; $("rbMinV").textContent = fmt(mV, 1) + "°";
      var vr = P.viewAngle(s.i, NR, k), vv2 = P.viewAngle(s.i, NV, k);
      $("rbCurR").textContent = vr === null ? "—" : fmt(vr, 1) + "°"; $("rbCurV").textContent = vv2 === null ? "—" : fmt(vv2, 1) + "°";
      $("rbTop").textContent = k === 1 ? "แดงอยู่ด้านบน ม่วงอยู่ด้านล่าง (ด้านนอกเป็นสีแดง)" : "ม่วงอยู่ด้านบน แดงอยู่ด้านล่าง (สีสลับกับรุ้งปฐมภูมิ)";
    };
    seg("rbK", function (v) { s.k = +v; var el = $("rbI"); setSlider("rbI", s.k === 1 ? 59 : 72); s.draw(); });
    slider("rbI", "rbIo", "°", 0, function (v) { s.i = v; s.draw(); });
    sims.push(s); s.draw();
  })();
})(typeof window !== "undefined" ? window : this);
