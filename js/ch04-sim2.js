/* M.4 chapter 4 (สมดุลกล) simulations 5-8: ladder, centre of mass / tipping, couple, kinds of equilibrium. Needs ch01-lib.js and ch04-sim.js (window.C4). */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$, H = window.C4 && window.C4.h;
  if (!H) return;
  var clx = H.clx, f1 = H.f1, num = H.num, txt = H.txt, txtH = H.txtH, ln = H.ln, dot = H.dot, arrow = H.arrow, rbox = H.rbox, box = H.box, render = H.render, chips = H.chips, segSet = H.segSet, cl = H.cl, anc = H.anc, curveArrow = H.curveArrow;
  var INK = H.C.INK, CW = H.C.CW, CN = H.C.CN, CF = H.C.CF, CT = H.C.CT, CR = H.C.CR, G = 10, D2R = H.D2R;

  /* =====================================================================
     5. ladder against a smooth wall
     ===================================================================== */
  (function () {
    var svg = $("s5Svg"); if (!svg) return;
    var S = { L: 4, th: 60, ml: 20, mp: 60, s: 0.25, mu: 0.5 }, pL, pth, pml, pmp, ps, pmu;
    var DEF = { L: 4, th: 60, ml: 20, mp: 60, s: 0.25, mu: 0.5 };
    function calc() {
      var Wl = S.ml * G, Wp = S.mp * G, t = Math.tan(S.th * D2R), Nf = Wl + Wp;
      var Nw = (Wl * 0.5 + Wp * S.s) / t, mureq = Nf > 0 ? Nw / Nf : 0;
      var thmin = S.mu > 0 ? Math.atan((Wl * 0.5 + Wp * S.s) / (S.mu * Nf)) / D2R : 90;
      var smax = Wp > 0 ? (S.mu * Nf * t - Wl * 0.5) / Wp : (S.mu * Nf * t >= Wl * 0.5 ? 1 : -1);
      return { Wl: Wl, Wp: Wp, Nf: Nf, Nw: Nw, f: Nw, mureq: mureq, slips: Nw > S.mu * Nf + 1e-9, thmin: thmin, smax: smax };
    }
    /* label placer: try candidate spots, keep the one that hits the fewest lines and other labels */
    function placer() {
      var boxes = [], segs = [];
      function bx(c, s0, size) { var w = s0.length * size * 0.56, x0 = c[2] === "end" ? c[0] - w : c[2] === "middle" ? c[0] - w / 2 : c[0]; return [x0, c[1] - size * 0.85, x0 + w, c[1] + size * 0.25]; }
      function hitsSeg(b, g) { for (var i = 0; i <= 16; i++) { var x = g[0] + (g[2] - g[0]) * i / 16, y = g[1] + (g[3] - g[1]) * i / 16; if (x > b[0] - 2 && x < b[2] + 2 && y > b[1] - 2 && y < b[3] + 2) return 1; } return 0; }
      function over(b, c) { return !(b[2] < c[0] || c[2] < b[0] || b[3] < c[1] || c[3] < b[1]); }
      return {
        seg: function (x1, y1, x2, y2) { segs.push([x1, y1, x2, y2]); },
        put: function (cands, s0, size, col) {
          var best = null, bs = Infinity;
          cands.forEach(function (c, k) {
            var b = bx(c, s0, size), sc = k * 0.01;
            if (b[0] < 2 || b[2] > S5W || b[1] < 30 || b[3] > 328) sc += 20;
            segs.forEach(function (g) { sc += hitsSeg(b, g) * 3; });
            boxes.forEach(function (q) { if (over(b, q)) sc += 10; });
            if (sc < bs) { bs = sc; best = [c, b]; }
          });
          boxes.push(best[1]);
          return txtH(best[0][0], best[0][1], s0, size, col, best[0][2], 500);
        }
      };
    }
    var S5W = 296; // right edge for labels (the wall starts here)
    function draw() {
      var R = calc(), o = "", FL = 262, WX = 300, th = S.th * D2R, c = Math.cos(th), s = Math.sin(th);
      var Lp = Math.min(205 / s, 190 / c, 240); S5W = WX - 4; // ladder drawn as large as fits; its real length only changes the text
      var fx = WX - Lp * c, tx = WX, ty = FL - Lp * s;
      o += rbox(WX, 20, 40, FL - 20, "#E5E7EB", 0) + ln(WX, 20, WX, FL, INK, 2.4) + rbox(0, FL, 340, 70, "#E7D3B5", 0) + ln(0, FL, 340, FL, INK, 2.4);
      for (var i = 0; i < 8; i++) o += ln(WX + 34, 40 + i * 28, WX + 18, 54 + i * 28, "#9CA3AF", 1.4);
      o += '<line x1="' + f1(fx) + '" y1="' + FL + '" x2="' + f1(tx) + '" y2="' + f1(ty) + '" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><line x1="' + f1(fx) + '" y1="' + FL + '" x2="' + f1(tx) + '" y2="' + f1(ty) + '" stroke="#FBBF24" stroke-width="5.5" stroke-linecap="round"/>';
      var px = fx + S.s * (tx - fx), py = FL + S.s * (ty - FL), cxm = (fx + tx) / 2, cym = (FL + ty) / 2;
      if (S.mp > 0) o += '<circle cx="' + f1(px - 9) + '" cy="' + f1(py - 26) + '" r="7" fill="#FDDCBF" stroke="' + INK + '" stroke-width="2"/><line x1="' + f1(px - 9) + '" y1="' + f1(py - 19) + '" x2="' + f1(px - 1) + '" y2="' + f1(py - 3) + '" stroke="#60A5FA" stroke-width="6" stroke-linecap="round"/>';
      // one force scale for every arrow, small enough that the weight arrows stay inside the picture
      var K = 80 / Math.max(R.Nf, R.Nw, 1);
      if (R.Wp > 0) K = Math.min(K, (318 - py) / R.Wp);
      if (R.Wl > 0) K = Math.min(K, (318 - cym) / R.Wl);
      var show = $("s5Show").checked, nums = $("s5Num").checked;
      function lab(s0, v) { return nums ? s0 + " " + num(v, 0) + " N" : s0; }
      if (show) {
        var P = placer(), n2 = R.Nf * K, fl = R.f * K, n1 = R.Nw * K, lw = R.Wl * K, lp = R.Wp * K;
        P.seg(fx, FL, tx, ty);
        if (S.mp > 0) P.seg(px - 9, py - 33, px - 1, py - 3);
        P.seg(fx, FL, fx, FL - n2); P.seg(fx, FL - 4, fx + fl, FL - 4); P.seg(tx, ty, tx - n1, ty); P.seg(cxm, cym, cxm, cym + lw);
        if (S.mp > 0) P.seg(px, py, px, py + lp);
        o += arrow(fx, FL, fx, FL - n2, CN, 4) + arrow(fx, FL - 4, fx + fl, FL - 4, CR, 4) + arrow(tx, ty, tx - n1, ty, CT, 4) + arrow(cxm, cym, cxm, cym + lw, CW, 4);
        if (S.mp > 0) o += arrow(px, py, px, py + lp, CW, 4);
        o += P.put([[fx - 8, FL - n2 + 6, "end"], [fx - 8, FL - n2 / 2, "end"], [fx, FL - n2 - 8, "middle"], [fx + 8, FL - n2 + 6, "start"]], lab("N₂", R.Nf), 12.5, CN);
        o += P.put([[tx - n1 - 5, ty + 5, "end"], [tx - n1 / 2, ty - 9, "middle"], [tx - n1 / 2, ty + 19, "middle"], [tx - 6, ty - 12, "end"]], lab("N₁", R.Nw), 12.5, CT);
        o += P.put([[cxm + 7, cym + lw * 0.6 + 4, "start"], [cxm - 7, cym + lw * 0.6 + 4, "end"], [cxm, cym + lw + 15, "middle"], [cxm + 7, cym + lw + 10, "start"], [cxm - 7, cym + lw + 10, "end"], [cxm - 9, cym - 4, "end"], [cxm + 9, cym - 8, "start"]], lab("W บันได", R.Wl), 12, CW);
        if (S.mp > 0) o += P.put([[px + 7, py + lp * 0.55 + 4, "start"], [px - 7, py + lp * 0.55 + 4, "end"], [px, py + lp + 15, "middle"], [px + 7, py + lp + 10, "start"], [px - 7, py + lp + 10, "end"], [px - 18, py - 24, "end"], [px + 4, py - 30, "start"]], lab("W คน", R.Wp), 12, CW);
        o += P.put([[fx + fl + 5, FL + 15, "start"], [fx + fl / 2, FL + 17, "middle"], [fx + fl + 5, FL - 9, "start"], [fx - 8, FL + 15, "end"]], lab("f", R.f), 12.5, CR);
      }
      o += dot(fx, FL, 5, INK);
      o += txt(170, 22, R.slips ? "บันไดไถลลง (f ที่ต้องมี > μN)" : "บันไดอยู่นิ่งได้ (f ที่ต้องมี ≤ μN)", 15, R.slips ? CR : CN, "middle", 500);
      o += txt(10, 324, "ผนังเกลี้ยง (ไม่มีเสียดทาน) พื้นมีเสียดทาน · บันไดยาว " + num(S.L, 1) + " m", 11.5, "#5B4636", "start");
      render(svg, 332, o);
      graph(R);
      var h = box("ผนังดัน N₁ (N)", num(R.Nw, 1)) + box("พื้นดัน N₂ = W รวม (N)", num(R.Nf, 1)) + box("แรงเสียดทานที่ต้องมี f = N₁ (N)", num(R.f, 1)) +
        box("μ ที่ต้องมีอย่างน้อย = f/N₂", num(R.mureq, 3)) + box("μ ของพื้นที่มี", num(S.mu, 2)) + box("สถานะ", R.slips ? "ไถล" : "อยู่นิ่ง") +
        box("มุมน้อยสุดที่ยังไม่ไถล (ตำแหน่งนี้)", num(R.thmin, 1) + "°", true);
      if (S.mp > 0) h += box("คนปีนได้ไกลสุด (ตามความยาวบันได)", R.smax >= 1 ? "ถึงยอดได้" : R.smax < 0 ? "ไถลตั้งแต่ยังไม่ปีน" : num(R.smax * S.L, 2) + " m จากเท้าบันได", true);
      $("s5Out").innerHTML = h;
    }
    function graph(R) {
      var g = $("s5G"), x0 = 42, y0 = 30, w = 272, hh = 100, o = "", t = Math.tan(S.th * D2R), Nf = R.Nf, i;
      var req = function (s) { return Nf > 0 ? (R.Wl * 0.5 + R.Wp * s) / t / Nf : 0; };
      var ymax = Math.max(S.mu * 1.25, req(1) * 1.2, req(0) * 1.2, 0.3);
      var X = function (s) { return x0 + s * w; }, Y = function (v) { return y0 + hh - v / ymax * hh; };
      o += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hh + '" fill="#fff"/>' + ln(x0, y0 + hh, x0 + w, y0 + hh, INK, 1.6) + ln(x0, y0, x0, y0 + hh, INK, 1.6);
      [0, 0.5, 1].forEach(function (s) { o += ln(X(s), y0, X(s), y0 + hh, "#E2E8F0", 1) + txt(X(s), y0 + hh + 15, s === 0 ? "เท้า" : s === 1 ? "ยอด" : "กลาง", 11.5, "#475569"); });
      var step = ymax > 1.2 ? 0.5 : ymax > 0.6 ? 0.2 : 0.1, v;
      for (v = 0; v <= ymax + 1e-9; v += step) o += ln(x0, Y(v), x0 + w, Y(v), "#E2E8F0", 1) + txt(x0 - 4, Y(v) + 4, num(v, 1), 11.5, "#475569", "end");
      o += ln(x0, Y(S.mu), x0 + w, Y(S.mu), CN, 3, "8 5") + txt(x0 + w - 2, Y(S.mu) - 5, "μ ที่มี " + num(S.mu, 2), 11.5, CN, "end", 500);
      o += '<path d="M' + f1(X(0)) + " " + f1(Y(req(0))) + "L" + f1(X(1)) + " " + f1(Y(req(1))) + '" fill="none" stroke="' + CR + '" stroke-width="3"/>';
      o += dot(X(S.s), Y(req(S.s)), 6, CR) + txt(x0, y0 - 9, "μ ที่ต้องมี เมื่อคนยืนที่ตำแหน่งต่าง ๆ", 12.5, CR, "start", 500);
      render(g, 164, o);
    }
    pL = C1.pair("s5L", function (v) { S.L = v; draw(); });
    pth = C1.pair("s5th", function (v) { S.th = v; draw(); });
    pml = C1.pair("s5ml", function (v) { S.ml = v; draw(); });
    pmp = C1.pair("s5mp", function (v) { S.mp = v; draw(); });
    ps = C1.pair("s5s", function (v) { S.s = v; draw(); });
    pmu = C1.pair("s5mu", function (v) { S.mu = v; draw(); });
    function setAll(o) {
      S.L = o.L; pL.set(o.L); S.th = o.th; pth.set(o.th); S.ml = o.ml; pml.set(o.ml); S.mp = o.mp; pmp.set(o.mp); S.s = o.s; ps.set(o.s); S.mu = o.mu; pmu.set(o.mu); draw();
    }
    var PRE = {
      ex60: DEF, ex53: { L: 2, th: 53, ml: 20, mp: 0, s: 0.5, mu: 0.5 }, climb: { L: 5, th: 53.13, ml: 10, mp: 50, s: 0.7, mu: 0.5 },
      steep: { L: 4, th: 75, ml: 20, mp: 60, s: 0.5, mu: 0.5 }, slip: { L: 4, th: 60, ml: 20, mp: 60, s: 0.25, mu: 0.1 }, top: { L: 4, th: 60, ml: 20, mp: 60, s: 1, mu: 0.5 }
    };
    chips("s5Pre", function (v) { if (PRE[v]) setAll(PRE[v]); });
    ["s5Show", "s5Num"].forEach(function (id) { $(id).addEventListener("change", draw); });
    $("s5Reset").addEventListener("click", function () { setAll(DEF); $("s5Show").checked = true; $("s5Num").checked = true; draw(); });
    draw();
  })();

  /* =====================================================================
     6. centre of mass (point masses) and tipping of a box
     ===================================================================== */
  (function () {
    var svg = $("s6Svg"); if (!svg) return;
    var S = { mode: "cm", M: [[2, 0, 0], [1, 30, 0], [3, 30, 20], [4, 0, 20]], w: 30, Hh: 80, hc: 40, th: 15, mu: 0.8 };
    var COL = [CF, CT, CN, CW], pm = [], px = [], py = [], pw, pH, phc, pth, pmu;
    var OX = 44, OY = 290, KS = 9;
    function drawCM() {
      var o = "", i, sm = 0, sx = 0, sy = 0, v;
      o += '<rect x="' + OX + '" y="' + (OY - 30 * KS) + '" width="' + 30 * KS + '" height="' + 30 * KS + '" fill="#fff"/>';
      for (v = 0; v <= 30; v += 10) {
        o += ln(OX + v * KS, OY - 270, OX + v * KS, OY, "#E2E8F0", 1) + ln(OX, OY - v * KS, OX + 270, OY - v * KS, "#E2E8F0", 1);
        o += txt(OX + v * KS, OY + 16, v, 11.5, "#475569") + txt(OX - 6, OY - v * KS + 4, v, 11.5, "#475569", "end");
      }
      o += ln(OX, OY, OX + 276, OY, INK, 1.8) + ln(OX, OY, OX, OY - 276, INK, 1.8) + txt(OX + 276, OY + 16, "x (cm)", 12, "#475569", "end") + txt(OX + 6, OY - 280, "y (cm)", 12, "#475569", "start");
      S.M.forEach(function (m) { sm += m[0]; sx += m[0] * m[1]; sy += m[0] * m[2]; });
      var cx = sm > 0 ? sx / sm : 0, cy = sm > 0 ? sy / sm : 0;
      S.M.forEach(function (m, j) {
        if (m[0] <= 0) return;
        var r = Math.min(22, 8 + 2.4 * Math.sqrt(m[0])), X = OX + m[1] * KS, Y = OY - m[2] * KS;
        o += '<circle cx="' + f1(X) + '" cy="' + f1(Y) + '" r="' + f1(r) + '" fill="' + COL[j] + '" fill-opacity=".85" stroke="' + INK + '" stroke-width="2"/>' + txt(X, Y + 4.5, num(m[0], 1), 12, "#fff", "middle", 500);
      });
      if (sm > 0) {
        var X2 = OX + cx * KS, Y2 = OY - cy * KS;
        o += ln(X2, Y2, X2, OY, "#94A3B8", 1.6, "4 4") + ln(X2, Y2, OX, Y2, "#94A3B8", 1.6, "4 4");
        o += ln(X2 - 9, Y2 - 9, X2 + 9, Y2 + 9, CR, 3.6) + ln(X2 - 9, Y2 + 9, X2 + 9, Y2 - 9, CR, 3.6);
        o += txt(cl(X2 + 12, 10, 290), cl(Y2 - 12, 18, 280), "CM (" + num(cx, 1) + ", " + num(cy, 1) + ")", 13, CR, X2 > 230 ? "end" : "start", 500);
      }
      render(svg, 320, o);
      $("s6Out").innerHTML = box("มวลรวม Σm (kg)", num(sm, 2)) + box("Σ(m·x)", num(sx, 2)) + box("Σ(m·y)", num(sy, 2)) +
        box("x̄ = Σmx / Σm (cm)", num(cx, 2)) + box("ȳ = Σmy / Σm (cm)", num(cy, 2)) + box("ตัวเลขในวงกลม", "มวล (kg) ลากวงกลมเพื่อย้าย", true);
    }
    function drawTilt() {
      var o = "", sc = 1.7, a = 90, wp = S.w * sc, hp = S.Hh * sc, hcp = Math.min(S.hc, S.Hh) * sc, th = S.th * D2R, c = Math.cos(th), s = Math.sin(th), O = [22, 262];
      function T(u, v) { return [O[0] + u * c - v * s, O[1] - u * s - v * c]; }
      var P0 = T(0, 0), P1 = T(300, 0);
      o += '<path d="M' + O[0] + " " + O[1] + "L" + f1(P1[0]) + " " + f1(P1[1]) + "L" + f1(P1[0]) + " 296L" + O[0] + ' 296Z" fill="#E7D3B5" stroke="none"/>' + ln(O[0], O[1], P1[0], P1[1], INK, 2.4);
      var A = T(a, 0), B = T(a + wp, 0), C = T(a + wp, hp), D = T(a, hp), CG = T(a + wp / 2, hcp);
      o += '<path d="M' + [A, B, C, D].map(function (p) { return f1(p[0]) + " " + f1(p[1]); }).join("L") + 'Z" fill="#FDE68A" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
      var ustar = (CG[0] - O[0]) / c, foot = [CG[0], O[1] - ustar * s], outside = ustar < a - 0.5;
      o += ln(A[0], A[1], B[0], B[1], CN, 5);
      o += ln(CG[0], CG[1], foot[0], foot[1], outside ? CR : CN, 2.4, "6 5") + dot(foot[0], foot[1], 6, outside ? CR : CN);
      o += arrow(CG[0], CG[1], CG[0], CG[1] + 38, CW, 3.6) + txt(CG[0] + 8, CG[1] + 36, "W", 13, CW, "start", 500);
      o += ln(CG[0] - 7, CG[1] - 7, CG[0] + 7, CG[1] + 7, CR, 3.2) + ln(CG[0] - 7, CG[1] + 7, CG[0] + 7, CG[1] - 7, CR, 3.2) + txt(CG[0] - 10, CG[1] - 10, "CG", 12.5, CR, "end", 500);
      o += dot(A[0], A[1], 5, INK);
      var thc = Math.atan((S.w / 2) / Math.max(S.hc, 1)) / D2R, ths = Math.atan(S.mu) / D2R, st, col;
      if (S.th < Math.min(thc, ths)) { st = "นิ่งอยู่ได้ (เส้นดิ่งจาก CG ตกในฐาน)"; col = CN; }
      else if (ths < thc) { st = "ไถลลงก่อน (θ เกิน tan⁻¹μ)"; col = CR; }
      else { st = "ล้มก่อน (เส้นดิ่งจาก CG พ้นฐาน)"; col = CR; }
      o += txt(170, 22, st, 14, col, "middle", 500);
      o += txt(10, 292, "จุดเขียวคือที่ที่เส้นดิ่งจาก CG ตกลงบนพื้นเอียง", 11.5, "#64748B", "start");
      render(svg, 300, o);
      $("s6Out").innerHTML = box("มุมวิกฤตที่ล้ม tanθ = (w/2)/h (°)", num(thc, 1)) + box("มุมที่เริ่มไถล tanθ = μ (°)", num(ths, 1)) + box("มุมของพื้นเอียงตอนนี้ (°)", num(S.th, 1)) +
        box("สิ่งที่เกิดขึ้น", st.split(" (")[0]) + box("ความสูงของ CG จากพื้น (cm)", num(Math.min(S.hc, S.Hh), 0), true);
    }
    function draw() { if (S.mode === "cm") drawCM(); else drawTilt(); }
    function showMode() { $("s6g_cm").hidden = S.mode !== "cm"; $("s6g_tilt").hidden = S.mode !== "tilt"; }
    for (var j = 0; j < 4; j++) (function (j) {
      pm[j] = C1.pair("s6m" + (j + 1), function (v) { S.M[j][0] = v; draw(); });
      px[j] = C1.pair("s6x" + (j + 1), function (v) { S.M[j][1] = v; draw(); });
      py[j] = C1.pair("s6y" + (j + 1), function (v) { S.M[j][2] = v; draw(); });
    })(j);
    pw = C1.pair("s6w", function (v) { S.w = v; draw(); });
    pH = C1.pair("s6H", function (v) { S.Hh = v; if (S.hc > v) { S.hc = v; phc.set(v); } draw(); });
    phc = C1.pair("s6hc", function (v) { S.hc = Math.min(v, S.Hh); draw(); });
    pth = C1.pair("s6th", function (v) { S.th = v; draw(); });
    pmu = C1.pair("s6mu", function (v) { S.mu = v; draw(); });
    C1.seg("s6Mode", function (v) { S.mode = v; showMode(); draw(); });
    function setM(arr) { S.M = arr.map(function (r) { return r.slice(); }); arr.forEach(function (r, i) { pm[i].set(r[0]); px[i].set(r[1]); py[i].set(r[2]); }); draw(); }
    function setT(o) { S.w = o.w; pw.set(o.w); S.Hh = o.H; pH.set(o.H); S.hc = o.hc; phc.set(o.hc); S.th = o.th; pth.set(o.th); S.mu = o.mu; pmu.set(o.mu); draw(); }
    var PM = {
      sq: [[2, 0, 0], [1, 30, 0], [3, 30, 20], [4, 0, 20]], bar: [[2, 0, 15], [3, 30, 15], [0, 10, 10], [0, 20, 10]], equal: [[1, 0, 0], [1, 30, 0], [1, 30, 30], [1, 0, 30]],
      heavy: [[1, 5, 5], [1, 25, 5], [8, 15, 25], [0, 10, 10]], one: [[5, 12, 18], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
    };
    var PT = {
      box: { w: 30, H: 80, hc: 40, th: 15, mu: 0.8 }, tip: { w: 30, H: 80, hc: 40, th: 25, mu: 0.8 }, slide: { w: 30, H: 80, hc: 40, th: 25, mu: 0.3 },
      low: { w: 30, H: 80, hc: 10, th: 25, mu: 0.8 }, wide: { w: 60, H: 80, hc: 40, th: 25, mu: 0.8 }, tall: { w: 20, H: 100, hc: 70, th: 10, mu: 0.8 }
    };
    chips("s6PreC", function (v) { if (PM[v]) { S.mode = "cm"; segSet("s6Mode", "cm"); showMode(); setM(PM[v]); } });
    chips("s6PreT", function (v) { if (PT[v]) { S.mode = "tilt"; segSet("s6Mode", "tilt"); showMode(); setT(PT[v]); } });
    $("s6Reset").addEventListener("click", function () { S.mode = "cm"; segSet("s6Mode", "cm"); showMode(); setT(PT.box); setM(PM.sq); });
    C1.drag(svg, function (p) {
      if (S.mode !== "cm") return null;
      var best = -1, bd = 26;
      S.M.forEach(function (m, i) { if (m[0] <= 0) return; var d = Math.hypot(p.x - (OX + m[1] * KS), p.y - (OY - m[2] * KS)); if (d < bd) { bd = d; best = i; } });
      return best < 0 ? null : { i: best };
    }, function (p, type, t) {
      var i = t.i, x = cl(Math.round((p.x - OX) / KS), 0, 30), y = cl(Math.round((OY - p.y) / KS), 0, 30);
      S.M[i][1] = x; S.M[i][2] = y; px[i].set(x); py[i].set(y); draw();
    });
    showMode(); draw();
  })();

  /* =====================================================================
     7. couple (equal and opposite forces)
     ===================================================================== */
  (function () {
    var svg = $("s7Svg"); if (!svg) return;
    var S = { F: 15, d: 0.4, psi: 0, k: 100, qx: 0.3, qy: 0.2 }, pF, pd, pp, pk, pqx, pqy;
    var OX = 170, OY = 140, PM = 150, KF = 1.8;
    function scale() { // picture scale: the wheel fills the view, Q stays visible; arrows: the bigger force is 62 px long
      PM = cl(95 / (S.d / 2), 150, 330);
      if (Math.abs(S.qx) > 1e-6) PM = Math.min(PM, 150 / Math.abs(S.qx));
      if (Math.abs(S.qy) > 1e-6) PM = Math.min(PM, 112 / Math.abs(S.qy));
      KF = 62 / Math.max(S.F, S.F * S.k / 100, 1);
    }
    function calc() {
      var e = [Math.cos(S.psi * D2R), Math.sin(S.psi * D2R)], t = [-e[1], e[0]], k = S.k / 100;
      var P1 = [S.d / 2 * e[0], S.d / 2 * e[1]], P2 = [-P1[0], -P1[1]], F1 = [S.F * t[0], S.F * t[1]], F2 = [-k * F1[0], -k * F1[1]], Q = [S.qx, S.qy];
      var tau = function (P, F) { return (P[0] - Q[0]) * F[1] - (P[1] - Q[1]) * F[0]; };
      var t1 = tau(P1, F1), t2 = tau(P2, F2);
      return { P1: P1, P2: P2, F1: F1, F2: F2, t1: t1, t2: t2, M: t1 + t2, net: [F1[0] + F2[0], F1[1] + F2[1]], k: k };
    }
    function draw() {
      scale();
      var R = calc(), o = "", X = function (x) { return OX + PM * x; }, Y = function (y) { return OY - PM * y; };
      o += '<circle cx="' + OX + '" cy="' + OY + '" r="' + f1(PM * S.d / 2) + '" fill="#FFFBEB" stroke="#FCD34D" stroke-width="5"/>' + dot(OX, OY, 5, "#475569");
      o += txt(OX, OY + 22, "O", 12, "#475569");
      if ($("s7Lines").checked) {
        o += ln(X(S.qx), Y(S.qy), X(R.P1[0]), Y(R.P1[1]), "#94A3B8", 1.6, "3 4") + ln(X(S.qx), Y(S.qy), X(R.P2[0]), Y(R.P2[1]), "#94A3B8", 1.6, "3 4");
      }
      [[R.P1, R.F1, CF, "F₁", 1], [R.P2, R.F2, CT, "F₂", 2]].forEach(function (a) {
        var P = a[0], F = a[1], x = X(P[0]), y = Y(P[1]), dx = F[0] * KF, dy = -F[1] * KF, L = Math.hypot(dx, dy);
        if (L > 3) {
          o += arrow(x, y, x + dx, y + dy, a[2], 5) + txtH(clx(x + dx + dx / L * 14, anc(dx / L)), cl(y + dy + dy / L * 14 + 5, 16, 262), a[3] + " " + num(Math.hypot(F[0], F[1]), 1) + " N", 13, a[2], anc(dx / L), 500);
        }
        o += dot(x, y, 5, a[2]);
      });
      o += ln(X(R.P1[0]) - 4, Y(R.P1[1]) + 0, X(R.P2[0]) + 4, Y(R.P2[1]), "#64748B", 1.4, "3 4");
      o += '<g>' + ln(X(S.qx) - 8, Y(S.qy) - 8, X(S.qx) + 8, Y(S.qy) + 8, CW, 3.2) + ln(X(S.qx) - 8, Y(S.qy) + 8, X(S.qx) + 8, Y(S.qy) - 8, CW, 3.2) + "</g>" + txtH(X(S.qx) + 11, Y(S.qy) - 8, "Q", 14, CW, "start", 500);
      var isC = Math.hypot(R.net[0], R.net[1]) < 1e-6;
      o += txt(170, 22, isC ? "คู่ควบ: ΣF = 0 แต่ยังทำให้หมุนได้" : "ไม่ใช่คู่ควบ: มีแรงลัพธ์ ΣF ≠ 0", 14.5, isC ? CN : CR, "middle", 500);
      if (isC && Math.abs(R.M) > 0.001) o += R.M > 0 ? curveArrow(OX, OY, 24, 30, 330, CW, 3) : curveArrow(OX, OY, 24, 330, 30, CW, 3);
      render(svg, 270, o);
      $("s7Out").innerHTML = box("ΣF = แรงลัพธ์ (N)", num(Math.hypot(R.net[0], R.net[1]), 2)) + box("F × d (N·m)", num(S.F * S.d, 3)) +
        box("โมเมนต์ของ F₁ รอบ Q (N·m)", num(R.t1, 3)) + box("โมเมนต์ของ F₂ รอบ Q (N·m)", num(R.t2, 3)) + box("ผลรวมโมเมนต์ รอบ Q (N·m)", num(R.M, 3) + (R.M > 0.0005 ? " ทวนเข็ม" : R.M < -0.0005 ? " ตามเข็ม" : "")) +
        box("ย้ายจุด Q แล้ว ผลรวมเปลี่ยนไหม", isC ? "ไม่เปลี่ยน (คู่ควบ)" : "เปลี่ยน (ไม่ใช่คู่ควบ)", true);
    }
    pF = C1.pair("s7F", function (v) { S.F = v; draw(); });
    pd = C1.pair("s7d", function (v) { S.d = v; draw(); });
    pp = C1.pair("s7p", function (v) { S.psi = v; draw(); });
    pk = C1.pair("s7k", function (v) { S.k = v; draw(); });
    pqx = C1.pair("s7qx", function (v) { S.qx = v; draw(); });
    pqy = C1.pair("s7qy", function (v) { S.qy = v; draw(); });
    function setAll(o) { S.F = o.F; pF.set(o.F); S.d = o.d; pd.set(o.d); S.psi = o.psi; pp.set(o.psi); S.k = o.k; pk.set(o.k); draw(); }
    var DEF = { F: 15, d: 0.4, psi: 0, k: 100 };
    var PRE = { wheel: DEF, tap: { F: 8, d: 0.12, psi: 90, k: 100 }, spanner: { F: 40, d: 0.5, psi: 0, k: 100 }, tilt: { F: 15, d: 0.4, psi: 35, k: 100 }, one: { F: 15, d: 0.4, psi: 0, k: 0 }, uneq: { F: 15, d: 0.4, psi: 0, k: 60 } };
    chips("s7Pre", function (v) { if (PRE[v]) setAll(PRE[v]); });
    $("s7Lines").addEventListener("change", draw);
    $("s7Reset").addEventListener("click", function () { setAll(DEF); S.qx = 0.3; S.qy = 0.2; pqx.set(0.3); pqy.set(0.2); $("s7Lines").checked = false; draw(); });
    C1.drag(svg, function (p) { return Math.hypot(p.x - (OX + PM * S.qx), p.y - (OY - PM * S.qy)) < 24 ? { q: 1, pm: PM } : null; }, function (p, type, t) {
      var k = t && t.pm ? t.pm : PM; // keep the scale fixed while dragging
      var x = cl(Math.round((p.x - OX) / k / 0.05) * 0.05, -0.7, 0.7), y = cl(Math.round((OY - p.y) / k / 0.05) * 0.05, -0.7, 0.7);
      S.qx = x; S.qy = y; pqx.set(x); pqy.set(y); draw();
    });
    draw();
  })();

  /* =====================================================================
     8. kinds of equilibrium: stable / unstable / neutral
     ===================================================================== */
  (function () {
    var svg = $("s8Svg"); if (!svg) return;
    var S = { mode: "ball", shape: "bowl", x0: 0.6, d: 0.3, phi0: 30 }, st = { x: 0.6, v: 0, t: 0 }, raf = null, last = null, px0, pd, pph;
    var KAP = { bowl: 0.8, hill: -0.8, flat: 0 }, GU = 19.6, GAM = 1.1;
    function h(x) { return KAP[S.shape] * x * x; }
    function hp(x) { return 2 * KAP[S.shape] * x; }
    function resetState() { if (S.mode === "ball") st = { x: S.x0, v: 0, t: 0 }; else st = { x: S.phi0 * D2R, v: 0, t: 0 }; }
    function stepDyn(dt) {
      if (S.mode === "ball") {
        var a = -GU * hp(st.x) / (1 + hp(st.x) * hp(st.x)) - GAM * st.v;
        st.v += a * dt; st.x += st.v * dt;
        if (Math.abs(st.x) > 1.1) { st.x = st.x > 0 ? 1.1 : -1.1; st.v = 0; }
      } else {
        var dm = S.d, k2 = 1 / 12, a2 = -(G * dm * Math.sin(st.x)) / (k2 + dm * dm) - 1.4 * st.v;
        st.v += a2 * dt; st.x += st.v * dt;
      }
      st.t += dt;
    }
    function kind() {
      if (S.mode === "ball") return S.shape === "bowl" ? "เสถียร" : S.shape === "hill" ? "ไม่เสถียร" : "เป็นกลาง";
      return S.d > 0.004 ? "เสถียร" : S.d < -0.004 ? "ไม่เสถียร" : "เป็นกลาง";
    }
    function drawBall() {
      var o = "", i, X = function (x) { return 170 + 120 * x; }, Y = function (x) { return 140 - 70 * h(x); }, pts = [];
      for (i = -55; i <= 55; i++) pts.push((i === -55 ? "M" : "L") + f1(X(i / 50)) + " " + f1(Y(i / 50)));
      o += '<path d="' + pts.join("") + "L" + f1(X(1.1)) + " 262L" + f1(X(-1.1)) + ' 262Z" fill="#E7D3B5" stroke="none"/><path d="' + pts.join("") + '" fill="none" stroke="' + INK + '" stroke-width="3"/>';
      var x = st.x, sp = [X(x), Y(x)], tx = 120, ty = -70 * hp(x), L = Math.hypot(tx, ty), nx = ty / L, ny = -tx / L;
      var bx = sp[0] + 13 * nx, by = sp[1] + 13 * ny;
      o += '<circle cx="' + f1(bx) + '" cy="' + f1(by) + '" r="13" fill="#F87171" stroke="' + INK + '" stroke-width="2.4"/>' + dot(bx - 4, by - 4, 3, "#fff", "none");
      o += arrow(bx, by + 13, bx, by + 13 + 34, CW, 3.4) + txt(bx + 8, by + 13 + 34, "W", 12.5, CW, "start", 500);
      if (Math.abs(hp(x)) > 0.02) { var fx = -hp(x) / Math.sqrt(1 + hp(x) * hp(x)) * 1; o += arrow(bx, by, bx + Math.sign(-hp(x)) * Math.min(64, 18 + 40 * Math.abs(hp(x))), by, CF, 3.4) + txt(bx + Math.sign(-hp(x)) * Math.min(64, 18 + 40 * Math.abs(hp(x))) + Math.sign(-hp(x)) * 6, by - 10, S.shape === "bowl" ? "แรงดึงกลับ" : "แรงดันให้ไกลออก", 11.5, CF, Math.sign(-hp(x)) > 0 ? "start" : "end", 500); }
      o += txt(170, 22, "ชนิดสมดุล: " + kind(), 15, kind() === "เสถียร" ? CN : kind() === "ไม่เสถียร" ? CR : CT, "middle", 500);
      render(svg, 272, o);
      return { height: h(x), val: x };
    }
    function drawRod() {
      var o = "", PXc = 170, PYc = 105, phi = st.x, dpx = S.d * 200, ax = Math.sin(phi), ay = Math.cos(phi);
      var cx = PXc + dpx * ax, cy = PYc + dpx * ay, e1 = [cx - 100 * ax, cy - 100 * ay], e2 = [cx + 100 * ax, cy + 100 * ay];
      o += ln(PXc, PYc - 70, PXc, PYc + 140, "#94A3B8", 1.4, "4 5") + rbox(120, 40, 100, 9, "#CBD5E1", 0) + ln(PXc, 49, PXc, PYc, "#475569", 2);
      o += '<line x1="' + f1(e1[0]) + '" y1="' + f1(e1[1]) + '" x2="' + f1(e2[0]) + '" y2="' + f1(e2[1]) + '" stroke="' + INK + '" stroke-width="13" stroke-linecap="round"/><line x1="' + f1(e1[0]) + '" y1="' + f1(e1[1]) + '" x2="' + f1(e2[0]) + '" y2="' + f1(e2[1]) + '" stroke="#FCD34D" stroke-width="9" stroke-linecap="round"/>';
      o += dot(PXc, PYc, 6, "#475569", "#fff") + txt(PXc + 12, PYc - 8, "จุดหมุน", 12, "#475569", "start", 500);
      o += dot(cx, cy, 6, CR, "#fff") + txt(cx + 12, cy + 18, "CG", 12.5, CR, "start", 500) + arrow(cx, cy + 6, cx, cy + 40, CW, 3.4) + txt(cx + 8, cy + 42, "W", 12.5, CW, "start", 500);
      o += txt(170, 22, "ชนิดสมดุล: " + kind(), 15, kind() === "เสถียร" ? CN : kind() === "ไม่เสถียร" ? CR : CT, "middle", 500);
      o += txt(10, 266, "แท่งสม่ำเสมอ จุดหมุนอยู่ห่างจาก CG ตามค่า d", 11.5, "#64748B", "start");
      render(svg, 272, o);
      return { height: -S.d * Math.cos(phi), val: phi };
    }
    function graph(info) {
      var g = $("s8G"), x0 = 44, y0 = 30, w = 268, hh = 96, o = "", pts = [], i, f, xr, lab;
      if (S.mode === "ball") { f = function (x) { return h(x); }; xr = [-1, 1]; lab = "ตำแหน่ง x"; }
      else { f = function (p) { return -S.d * Math.cos(p); }; xr = [-Math.PI, Math.PI]; lab = "มุมเอียง φ"; }
      var lo = Infinity, hi = -Infinity, v;
      for (i = 0; i <= 80; i++) { v = f(xr[0] + (xr[1] - xr[0]) * i / 80); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      if (hi - lo < 0.2) { var m = (hi + lo) / 2; lo = m - .1; hi = m + .1; }
      var X = function (x) { return x0 + (x - xr[0]) / (xr[1] - xr[0]) * w; }, Y = function (v2) { return y0 + hh - (v2 - lo) / (hi - lo) * hh; };
      o += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hh + '" fill="#fff"/>' + ln(x0, y0 + hh, x0 + w, y0 + hh, INK, 1.4) + ln(x0, y0, x0, y0 + hh, INK, 1.4) + ln(X(0), y0, X(0), y0 + hh, "#E2E8F0", 1);
      for (i = 0; i <= 80; i++) { var xx = xr[0] + (xr[1] - xr[0]) * i / 80; pts.push((i ? "L" : "M") + f1(X(xx)) + " " + f1(Y(f(xx)))); }
      o += '<path d="' + pts.join("") + '" fill="none" stroke="' + CW + '" stroke-width="3"/>';
      var cv = cl(info.val, xr[0], xr[1]);
      o += dot(X(cv), Y(f(cv)), 6.5, CR) + txt(x0, y0 - 9, "ความสูงของ CG กับ" + lab, 12.5, CW, "start", 500) + txt(x0 - 4, y0 + 8, "สูง", 11.5, "#475569", "end") + txt(x0 - 4, y0 + hh, "ต่ำ", 11.5, "#475569", "end");
      render(g, 160, o);
    }
    function draw() {
      var info = S.mode === "ball" ? drawBall() : drawRod();
      graph(info);
      var k = kind(), push = k === "เสถียร" ? "CG สูงขึ้น แรงหรือโมเมนต์ดึงกลับ" : k === "ไม่เสถียร" ? "CG ต่ำลง แรงหรือโมเมนต์ดันให้ไปไกลขึ้น" : "CG สูงเท่าเดิม ไม่มีแรงดึงกลับหรือดันออก";
      $("s8Out").innerHTML = box("ชนิดสมดุล", k) + box("เมื่อถูกผลักเล็กน้อย", push, true) + box(S.mode === "ball" ? "ตำแหน่ง x (หน่วยภาพ)" : "มุมเอียง φ (°)", S.mode === "ball" ? num(st.x, 2) : num(st.x / D2R, 1)) + box("เวลา (s)", num(st.t, 2));
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; last = null; $("s8Play").textContent = "▶ ปล่อย"; }
    function frame(now) {
      if (last === null) last = now;
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var n = Math.ceil(dt / 0.004), i; for (i = 0; i < n; i++) stepDyn(dt / n);
      draw();
      if (st.t > 12) { stop(); return; }
      raf = requestAnimationFrame(frame);
    }
    $("s8Play").addEventListener("click", function () {
      if (raf) { stop(); return; }
      if (st.t > 11.5) { resetState(); }
      $("s8Play").textContent = "⏸ หยุด"; raf = requestAnimationFrame(frame);
    });
    $("s8Zero").addEventListener("click", function () { stop(); resetState(); draw(); });
    function syncMode() { $("s8g_ball").hidden = S.mode !== "ball"; $("s8g_rod").hidden = S.mode !== "rod"; }
    C1.seg("s8Mode", function (v) { stop(); S.mode = v; syncMode(); resetState(); draw(); });
    C1.seg("s8Shape", function (v) { stop(); S.shape = v; resetState(); draw(); });
    px0 = C1.pair("s8x", function (v) { stop(); S.x0 = v; resetState(); draw(); });
    pd = C1.pair("s8d", function (v) { stop(); S.d = v; resetState(); draw(); });
    pph = C1.pair("s8ph", function (v) { stop(); S.phi0 = v; resetState(); draw(); });
    function setAll(o) {
      stop(); S.mode = o.mode; segSet("s8Mode", o.mode); S.shape = o.shape || S.shape; segSet("s8Shape", S.shape);
      S.x0 = o.x0 != null ? o.x0 : S.x0; px0.set(S.x0); S.d = o.d != null ? o.d : S.d; pd.set(S.d); S.phi0 = o.phi0 != null ? o.phi0 : S.phi0; pph.set(S.phi0);
      syncMode(); resetState(); draw();
    }
    var PRE = {
      bowl: { mode: "ball", shape: "bowl", x0: 0.6 }, hill: { mode: "ball", shape: "hill", x0: 0.05 }, flat: { mode: "ball", shape: "flat", x0: 0.5 },
      hang: { mode: "rod", d: 0.3, phi0: 30 }, bal: { mode: "rod", d: -0.3, phi0: 10 }, mid: { mode: "rod", d: 0, phi0: 40 }
    };
    chips("s8Pre", function (v) { if (PRE[v]) setAll(PRE[v]); });
    $("s8Reset").addEventListener("click", function () { setAll({ mode: "ball", shape: "bowl", x0: 0.6, d: 0.3, phi0: 30 }); });
    syncMode(); resetState(); draw();
  })();
})();
