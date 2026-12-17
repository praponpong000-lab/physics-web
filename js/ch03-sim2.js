/* M.4 chapter 3 simulations 5-8. Needs ch01-lib.js and ch03-sim.js (C3). */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$, H = window.C3 && window.C3.h;
  if (!H) return;
  var num = H.num, sci = H.sci, txt = H.txt, ln = H.ln, dot = H.dot, arrow = H.arrow, farrow = H.farrow, rbox = H.rbox, panel = H.panel, path = H.path, sample = H.sample,
    box = H.box, render = H.render, player = H.player, chips = H.chips, sgn = H.sgn, segSet = H.segSet, range = H.range, f1 = H.f1;
  var C = H.C, INK = C.INK, CW = C.CW, CN = C.CN, CF = C.CF, CT = C.CT, CR = C.CR, G = C.G;
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* =====================================================================
     5. pulleys: Atwood machine and table + hanging mass
     ===================================================================== */
  (function () {
    var svg = $("s5Svg"); if (!svg) return;
    var S = { mode: "atw", m1: 3, m2: 5, mu: 0 }, B = {}, pl, R;
    var PRE = { atw: { mode: "atw", m1: 3, m2: 5, mu: 0 }, eq: { mode: "atw", m1: 4, m2: 4, mu: 0 }, big: { mode: "atw", m1: 1, m2: 10, mu: 0 }, tab: { mode: "tab", m1: 4, m2: 2, mu: 0 }, fric: { mode: "tab", m1: 4, m2: 2, mu: .2 }, stuck: { mode: "tab", m1: 4, m2: 2, mu: .6 } };
    function calc() {
      var m1 = S.m1, m2 = S.m2, r = {};
      if (S.mode === "atw") {
        r.a = (m2 - m1) * G / (m1 + m2); r.T = 2 * m1 * m2 * G / (m1 + m2); r.f = 0; r.dir = sgn(m2 - m1);
      } else {
        var fmax = S.mu * m1 * G;
        if (m2 * G <= fmax) { r.a = 0; r.T = m2 * G; r.f = m2 * G; r.dir = 0; r.stuck = true; }
        else { r.a = (m2 * G - fmax) / (m1 + m2); r.T = m1 * (r.a + S.mu * G); r.f = fmax; r.dir = 1; }
      }
      r.aa = Math.abs(r.a);
      r.dur = r.aa > 1e-9 ? Math.min(6, Math.sqrt(2 * 1.5 / r.aa)) : 3;
      return r;
    }
    function dur() { return R.dur; }
    function draw(t) {
      var d = Math.min(1.5, .5 * R.aa * t * t), px = d * 36, o = "", sc = 50 / Math.max(S.m1 * G, S.m2 * G, R.T, 1);
      if (S.mode === "atw") {
        var y1 = 160 - R.dir * px, y2 = 160 + R.dir * px;
        o += rbox(150, 26, 40, 10, "#94A3B8", 2) + '<circle cx="170" cy="62" r="22" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>' + dot(170, 62, 4, INK, INK);
        o += ln(148, 62, 148, y1 - 20, INK, 2.4) + ln(192, 62, 192, y2 - 20, INK, 2.4);
        o += rbox(130, y1 - 20, 36, 40, "#60A5FA", 6) + txt(148, y1 + 5, "m₁", 13, INK, "middle", 500) + rbox(174, y2 - 20, 36, 40, "#FB7185", 6) + txt(192, y2 + 5, "m₂", 13, INK, "middle", 500);
        if ($("s5Show").checked) {
          o += farrow(112, y1, 0, -R.T * sc, "T", CT, 3.6) + farrow(112, y1, 0, S.m1 * G * sc, "m₁g", CW, 3.6);
          o += farrow(228, y2, 0, -R.T * sc, "T", CT, 3.6) + farrow(228, y2, 0, S.m2 * G * sc, "m₂g", CW, 3.6);
        }
        o += txt(170, 18, R.dir === 0 ? "มวลเท่ากัน: อยู่นิ่งหรือคงความเร็ว" : (R.dir > 0 ? "m₂ หนักกว่า: m₂ ลง m₁ ขึ้น" : "m₁ หนักกว่า: m₁ ลง m₂ ขึ้น"), 13.5, INK, "middle", 500);
      } else {
        var bx = Math.min(190, 120 + px * 1.3), y2b = 156 + px * 1;
        o += rbox(16, 110, 224, 14, "#D6B98A", 3) + '<circle cx="248" cy="98" r="16" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>' + dot(248, 98, 3.5, INK, INK);
        o += ln(bx + 22, 92, 248, 82, INK, 2.2) + ln(264, 98, 264, y2b - 20, INK, 2.2);
        o += rbox(bx - 22, 74, 44, 36, "#60A5FA", 6) + txt(bx, 97, "m₁", 13, INK, "middle", 500) + rbox(244, y2b - 20, 40, 40, "#FB7185", 6) + txt(264, y2b + 5, "m₂", 13, INK, "middle", 500);
        if ($("s5Show").checked) {
          o += farrow(bx + 22, 92, R.T * sc * .9, 0, "T", CT, 3.4);
          if (R.f > .05) o += farrow(bx - 22, 92, -R.f * sc * .9, 0, "f", CR, 3.4);
          o += farrow(250, y2b + 22, 0, S.m2 * G * sc * .8, "m₂g", CW, 3.4) + farrow(276, y2b - 20, 0, -R.T * sc * .8, "T", CT, 3.4);
        }
        o += txt(170, 36, R.stuck ? "ห้อยไม่พอชนะเสียดทาน: ไม่เคลื่อนที่" : "m₂ ลง ดึง m₁ ไปทางรอก", 13.5, R.stuck ? CN : INK, "middle", 500);
      }
      render(svg, 304, o);
      var v = R.aa * t;
      $("s5Out").innerHTML = box("ความเร่ง a (m/s²)", num(R.aa, 3)) + box("แรงดึงเชือก T (N)", num(R.T, 2)) + box("ระยะที่เคลื่อน (m)", num(d, 2)) + box("ความเร็วที่ t (m/s)", num(v, 2)) +
        box("ตรวจ: T เทียบ m₂g (N)", S.mode === "atw" ? num(S.m1 * G, 1) + " ≤ T ≤ " + num(S.m2 * G, 1) : num(R.T, 1) + " ≤ " + num(S.m2 * G, 1)) + (S.mode === "tab" ? box("แรงเสียดทาน f (N)", num(R.f, 2)) : "");
    }
    function setMode(m) { S.mode = m; segSet("s5Mode", m); $("s5Tbl").hidden = m !== "tab"; }
    function sync() { R = calc(); pl.reset(); }
    B.m1 = C1.pair("s5m1", function (v) { S.m1 = v; sync(); });
    B.m2 = C1.pair("s5m2", function (v) { S.m2 = v; sync(); });
    B.mu = C1.pair("s5mu", function (v) { S.mu = v; sync(); });
    C1.seg("s5Mode", function (v) { setMode(v); sync(); });
    $("s5Show").addEventListener("change", function () { pl.paint(); });
    R = calc(); pl = player("s5", dur, draw);
    function load(p) { var k; for (k in p) S[k] = p[k]; setMode(S.mode); B.m1.set(S.m1); B.m2.set(S.m2); B.mu.set(S.mu); R = calc(); pl.reset(); }
    chips("s5Pre", function (k) { load(PRE[k]); });
    $("s5Reset").addEventListener("click", function () { $("s5Show").checked = true; load(PRE.atw); });
    setMode("atw"); pl.paint();
  })();

  /* =====================================================================
     6. gravitation between two masses (log scale)
     ===================================================================== */
  (function () {
    var svg = $("s6Svg"); if (!svg) return;
    var GG = 6.67e-11, S = { m1: 60, m2: 80, R: 1.5 }, LIM = { m1: [0, 31], m2: [0, 31], R: [-1, 12] }, ctl = {};
    var PRE = { people: [60, 80, 1.5], moon: [5.97e24, 7.35e22, 3.84e8], sun: [5.97e24, 1.99e30, 1.5e11], earth: [60, 5.97e24, 6.371e6], onmoon: [70, 7.35e22, 1.74e6], ball: [0.5, 0.5, 0.1] };
    function fmt(v) { return v >= 0.01 && v < 1e6 ? String(Math.round(v * 1000) / 1000) : v.toExponential(2).replace("e+", "e"); }
    function parse(s) {
      s = String(s).trim().replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/[×xX]10\^?/, "e").replace(/,/g, "");
      var v = parseFloat(s); return isFinite(v) && v > 0 ? v : null;
    }
    function setVal(k, v) { var lo = Math.pow(10, LIM[k][0]), hi = Math.pow(10, LIM[k][1]); v = cl(v, lo, hi); S[k] = v; $("s6" + k).value = Math.log10(v); $("s6" + k + "n").value = fmt(v); }
    ["m1", "m2", "R"].forEach(function (k) {
      var r = $("s6" + k), n = $("s6" + k + "n");
      r.addEventListener("input", function () { S[k] = Math.pow(10, parseFloat(r.value)); n.value = fmt(S[k]); draw(); });
      n.addEventListener("input", function () { var v = parse(n.value); if (v === null) return; var c = cl(v, Math.pow(10, LIM[k][0]), Math.pow(10, LIM[k][1])); S[k] = c; r.value = Math.log10(c); draw(); });
      n.addEventListener("change", function () { var v = parse(n.value); setVal(k, v === null ? S[k] : v); draw(); });
    });
    function comment(F) {
      if (F < 1e-6) return "เล็กจนไม่รู้สึก (เล็กกว่าน้ำหนักเม็ดฝุ่น)";
      if (F < 1) return "เล็กกว่าน้ำหนักของวัตถุเบา ๆ มาก";
      if (F < 1e3) return "ระดับน้ำหนักของสิ่งของและคนทั่วไป";
      if (F < 1e9) return "แรงมหาศาลระดับยานพาหนะและสิ่งก่อสร้าง";
      return "แรงมหาศาลระดับดาว";
    }
    function draw() {
      var F = GG * S.m1 * S.m2 / (S.R * S.R), g1 = GG * S.m2 / (S.R * S.R), g2 = GG * S.m1 / (S.R * S.R), o = "";
      var r1 = 12 + 18 * Math.log10(Math.max(1, S.m1)) / 31, r2 = 12 + 18 * Math.log10(Math.max(1, S.m2)) / 31;
      o += '<circle cx="70" cy="86" r="' + f1(r1) + '" fill="#93C5FD" stroke="' + INK + '" stroke-width="2.4"/><circle cx="270" cy="86" r="' + f1(r2) + '" fill="#FCA5A5" stroke="' + INK + '" stroke-width="2.4"/>';
      o += txt(70, 90, "m₁", 13, INK, "middle", 500) + txt(270, 90, "m₂", 13, INK, "middle", 500);
      o += arrow(70 + r1 + 4, 56, 70 + r1 + 56, 56, CW, 4.4) + arrow(270 - r2 - 4, 56, 270 - r2 - 56, 56, CW, 4.4);
      o += txt(170, 60, "F เท่ากัน", 13.5, CW, "middle", 500) + ln(70, 128, 270, 128, "#94A3B8", 1.6, "5 4") + txt(170, 148, "ระยะระหว่างจุดศูนย์กลาง R = " + sci(S.R) + " m", 13, INK, "middle", 500);
      o += txt(170, 22, "แรงดึงดูดสองทิศ ขนาดเท่ากันเสมอ", 14, INK, "middle", 500) + txt(170, 172, "ขนาดวงกลมเทียบกันแบบลอการิทึม (ไม่ตามสเกลจริง)", 12, "#64748B");
      render(svg, 184, o);
      var P = panel({ x: 46, y: 28, w: 276, h: 130, xr: [0, 5], yr: [0, 4.4], label: "F เทียบกับตอนนี้ (เท่า)", color: INK, xlabel: "R เทียบกับตอนนี้ (เท่า)", ny: 4 });
      var go = P.g + path(P, sample(function (x) { return 1 / (x * x); }, .5, 5, 90), CW, 3);
      [[1, "×1"], [2, "¼"], [3, "⅑"]].forEach(function (p) { go += dot(P.X(p[0]), P.Y(1 / (p[0] * p[0])), 5, p[0] === 1 ? INK : CR) + txt(P.X(p[0]) + 8, P.Y(1 / (p[0] * p[0])) - 8, p[1], 13, p[0] === 1 ? INK : CR, "start", 500); });
      render($("s6G"), 202, go + txt(46, 194, "ไกลเป็น 2 เท่า แรงเหลือ ¼ · ไกลเป็น 3 เท่า แรงเหลือ ⅑", 12, "#475569", "start"));
      $("s6Out").innerHTML = box("แรงดึงดูด F (N)", sci(F), true) + box("ความเร่งของ m₁ (m/s²)", sci(g1)) + box("ความเร่งของ m₂ (m/s²)", sci(g2)) +
        box("เทียบกับน้ำหนักของมวล (kg) บนโลก", sci(F / G)) + box("ความรู้สึก", comment(F), true);
    }
    ctl.load = function (a) { setVal("m1", a[0]); setVal("m2", a[1]); setVal("R", a[2]); draw(); };
    chips("s6Pre", function (k) { ctl.load(PRE[k]); });
    $("s6Reset").addEventListener("click", function () { ctl.load(PRE.people); });
    ctl.load(PRE.people);
  })();

  /* =====================================================================
     7. lift and apparent weight
     ===================================================================== */
  (function () {
    var svg = $("s7Svg"); if (!svg) return;
    var S = { m: 60, a1: 1.5, d1: 3, a2: 0, d2: 4, a3: -1.5, d3: 3 }, B = {}, pl, R;
    var PRE = {
      up: { a1: 1.5, d1: 3, a2: 0, d2: 4, a3: -1.5, d3: 3 }, down: { a1: -1.5, d1: 3, a2: 0, d2: 4, a3: 1.5, d3: 3 },
      free: { a1: -9.8, d1: 4, a2: 0, d2: 0, a3: 0, d3: 0 }, fast: { a1: 6, d1: 3, a2: 0, d2: 2, a3: 0, d3: 0 }, steady: { a1: 0, d1: 5, a2: 0, d2: 0, a3: 0, d3: 0 }, cable: { a1: -6, d1: 3, a2: 0, d2: 0, a3: 0, d3: 0 }
    };
    function calc() {
      var D = S.d1 + S.d2 + S.d3, ph = [[S.a1, S.d1], [S.a2, S.d2], [S.a3, S.d3]], dt = .02, n = Math.max(1, Math.ceil(D / dt)), v = 0, y = 0, t, i, k, acc, ts = [], V = [0], Y = [0], A = [], N = [];
      for (i = 0; i <= n; i++) {
        t = i * dt; acc = ph[2][0]; var e = 0;
        for (k = 0; k < 3; k++) { e += ph[k][1]; if (t < e - 1e-9) { acc = ph[k][0]; break; } }
        A.push(acc); N.push(Math.max(0, S.m * (G + acc)));
        if (i < n) { v += acc * dt; y += v * dt; V.push(v); Y.push(y); }
      }
      return { D: D, dt: dt, n: n, V: V, Y: Y, A: A, N: N, at: function (arr, t) { return arr[cl(Math.round(t / dt), 0, arr.length - 1)]; } };
    }
    function dur() { return R.D > 0 ? R.D : 1; }
    function draw(t) {
      var a = R.at(R.A, t), N = R.at(R.N, t), W = S.m * G, y = R.at(R.Y, t), v = R.at(R.V, t), o = "";
      var ymin = Math.min.apply(null, R.Y), ymax = Math.max.apply(null, R.Y), span = Math.max(ymax - ymin, 1e-9);
      var top = span < 1e-6 ? 100 : 160 - (y - ymin) / span * 130; // box top
      top = cl(top, 24, 190);
      o += rbox(14, 14, 150, 266, "#F8FAFC", 8) + '<rect x="18" y="' + f1(top) + '" width="142" height="88" rx="6" fill="#FEF3C7" stroke="' + INK + '" stroke-width="2.4"/>';
      o += '<circle cx="76" cy="' + f1(top + 34) + '" r="9" fill="#FDE1C4" stroke="' + INK + '" stroke-width="2"/><rect x="66" y="' + f1(top + 43) + '" width="20" height="28" rx="5" fill="#60A5FA" stroke="' + INK + '" stroke-width="2"/>';
      o += rbox(56, top + 72, 40, 10, "#94A3B8", 3) + rbox(118, top + 22, 36, 24, "#fff", 4) + txt(136, top + 39, num(N, 0), 12.5, INK, "middle", 500);
      o += txt(136, top + 58, "N", 12, "#475569");
      var k = 70 / Math.max(W, N, 1), cx = 252;
      o += rbox(cx - 22, 110, 44, 50, "#FDBA74", 8) + txt(cx, 140, "คน", 14, INK, "middle", 500);
      if (N > .5) o += farrow(cx - 8, 110, 0, -N * k, "", CN, 4) + txt(cx, 110 - N * k - 8, "N " + num(N, 0), 13, CN, "middle", 500);
      o += farrow(cx + 8, 160, 0, W * k, "", CW, 4) + txt(cx, 160 + W * k + 20, "W " + num(W, 0), 13, CW, "middle", 500);
      o += txt(cx, 274, N > W + .5 ? "N > W" : N < W - .5 ? "N < W" : "N = W", 14, INK, "middle", 500);
      o += txt(cx, 292, a > .001 ? "ความเร่งขึ้น" : a < -.001 ? "ความเร่งลง" : "ความเร็วคงตัว", 12.5, "#475569");
      render(svg, 302, o);
      graphs(t);
      var note = N <= 0.5 ? "N = 0 ไร้น้ำหนัก (ตกอิสระ) แต่ W = mg ยังอยู่" : N > W + .5 ? "ชั่งได้มากกว่า W รู้สึกตัวหนัก" : N < W - .5 ? "ชั่งได้น้อยกว่า W รู้สึกตัวเบา" : "ชั่งได้เท่า W";
      if (S.m * (G + a) < 0) note = "a ลงมากกว่า g: คนจะลอยติดเพดาน (N = 0 ใช้ในกรอบนี้)";
      $("s7Out").innerHTML = box("ความเร่งตอนนี้ a (m/s²)", num(a, 2)) + box("น้ำหนักจริง W = mg (N)", num(W, 1)) + box("เครื่องชั่งอ่าน N (N)", num(N, 1)) + box("เครื่องชั่งแสดงเป็น (kg)", num(N / G, 1)) + box("ความเร็วลิฟต์ v (m/s)", num(v, 2)) + box("ข้อสังเกต", note, true);
    }
    function graphs(t) {
      var g = $("s7G"), o = "", D = dur(), xr = [0, D];
      var P1 = panel({ x: 46, y: 24, w: 276, h: 96, xr: xr, yr: range(R.V.filter(function (_, i) { return i % 10 === 0; }), .12, 1), label: "ความเร็วลิฟต์ v (m/s)", color: CN, ny: 3 });
      o += P1.g + path(P1, R.V.map(function (v, i) { return [i * R.dt, v]; }).filter(function (_, i) { return i % 5 === 0; }), CN, 3) + dot(P1.X(t), P1.Y(R.at(R.V, t)), 5, CN) + ln(P1.X(t), 24, P1.X(t), 120, "#94A3B8", 1.4, "4 4");
      var W = S.m * G, hi = Math.max(W * 1.2, Math.max.apply(null, R.N) * 1.1, 1);
      var P2 = panel({ x: 46, y: 164, w: 276, h: 96, xr: xr, yr: [0, hi], label: "N ที่ชั่งได้ (N)", color: "#0d8458", ny: 3 });
      o += P2.g + ln(46, P2.Y(W), 322, P2.Y(W), CW, 1.8, "6 4") + txt(320, P2.Y(W) - 5, "W = mg", 12, CW, "end", 500);
      o += path(P2, R.N.map(function (v, i) { return [i * R.dt, v]; }).filter(function (_, i) { return i % 5 === 0; }), "#0d8458", 3) + dot(P2.X(t), P2.Y(R.at(R.N, t)), 5, "#0d8458") + ln(P2.X(t), 164, P2.X(t), 260, "#94A3B8", 1.4, "4 4");
      render(g, 290, o);
    }
    function sync() { R = calc(); pl.paint(); }
    ["m", "a1", "d1", "a2", "d2", "a3", "d3"].forEach(function (k) { B[k] = C1.pair("s7" + k, function (v) { S[k] = v; sync(); }); });
    R = calc(); pl = player("s7", dur, draw);
    function load(p) { var k; for (k in p) { S[k] = p[k]; B[k].set(p[k]); } R = calc(); pl.reset(); }
    chips("s7Pre", function (k) { load(PRE[k]); });
    $("s7Reset").addEventListener("click", function () { B.m.set(60); S.m = 60; load(PRE.up); });
    pl.paint();
  })();

  /* =====================================================================
     8. Newton's first and third laws (six scenes, one player)
     ===================================================================== */
  (function () {
    var svg = $("s8Svg"); if (!svg) return;
    var P = { mode: "brake", v: 15, a: 6, belt: false, ac: 12, mu: .2, bv: 4, bmu: .05, ma: 50, mb: 40, F: 60, tp: .5, rm: 200, rF: 4000, rt: 6, km: 1, kP: 0 }, B = {}, pl, M;
    var PRE = {
      beltOn: { mode: "brake", v: 15, a: 6, belt: true }, beltOff: { mode: "brake", v: 15, a: 6, belt: false }, fast: { mode: "cloth", ac: 14, mu: .2 }, slow: { mode: "cloth", ac: 1.2, mu: .6 },
      ice: { mode: "ball", bv: 4, bmu: .01 }, rough: { mode: "ball", bv: 4, bmu: .3 }, skate: { mode: "skate", ma: 50, mb: 40, F: 60, tp: .5 }, rocket: { mode: "rocket", rm: 200, rF: 4000, rt: 6 }, pad: { mode: "rocket", rm: 200, rF: 1500, rt: 6 }, book: { mode: "book", km: 1, kP: 0 }
    };
    var MODES = ["brake", "cloth", "ball", "skate", "rocket", "book"];

    function mkBrake() {
      var v = P.v, a = P.a, t0 = 1, ts = v / a, gap = .5, belt = P.belt;
      var s = function (t) { return Math.min(Math.max(0, t - t0), ts); };
      var xc = function (t) { return v * Math.min(t, t0) + v * s(t) - .5 * a * s(t) * s(t); };
      var vc = function (t) { return t <= t0 ? v : Math.max(0, v - a * (t - t0)); };
      var th, vrel;
      if (v * v / (2 * a) >= gap) { th = t0 + Math.sqrt(2 * gap / a); vrel = Math.sqrt(2 * a * gap); } else { th = t0 + ts + (gap - v * v / (2 * a)) / v; vrel = v; }
      var D = Math.max(t0 + ts + 1, belt ? 0 : th + .8), Xend = v * t0 + v * v / (2 * a);
      var xp = function (t) { return belt ? xc(t) : (t < th ? v * t : xc(t) + gap); };
      var vp = function (t) { return belt ? vc(t) : (t < th ? v : vc(t)); };
      return {
        D: D, yl: "v (m/s)", series: [["รถ", CT, vc], ["คน", CR, vp]],
        scene: function (t) {
          var sc = Math.min(10, 200 / (Xend + 5)), cx = 80 + xc(t) * sc, rel = cl(xp(t) - xc(t), 0, gap) / gap * 15, o = "", braking = t > t0 && vc(t) > 0;
          o += txt(170, 22, "เทียบกับพื้นถนน (ขยายการเคลื่อนที่ในรถเพื่อให้เห็นชัด)", 12.5, "#475569") + ln(10, 172, 330, 172, INK, 2.5);
          o += rbox(cx - 50, 138, 100, 30, "#60A5FA", 8) + rbox(cx - 28, 114, 56, 26, "#BAE6FD", 6) + dot(cx - 30, 170, 9, "#334155", INK) + dot(cx + 30, 170, 9, "#334155", INK);
          o += rbox(cx + 16, 116, 6, 22, "#475569", 2) + '<circle cx="' + f1(cx - 6 + rel) + '" cy="126" r="7" fill="#FDE1C4" stroke="' + INK + '" stroke-width="2"/>';
          if (belt) o += ln(cx - 14 + rel, 132, cx + 8, 140, CN, 3);
          if (braking) o += rbox(cx - 54, 144, 5, 12, "#EF4444", 1);
          if (t < th - 1e-9 || belt) o += arrow(cx - 6 + rel + 10, 100, cx - 6 + rel + 36, 100, CR, 3) + txt(cx + 24 + rel, 92, "v คน", 12, CR, "middle", 500);
          o += txt(170, 212, t <= t0 ? "ขับเร็วคงที่ ΣF = 0" : (vc(t) > 0 ? "รถเบรก: " + (belt ? "เข็มขัดดึงตัวคนให้ช้าลงพร้อมรถ" : "ไม่มีแรงมาหยุดคน ตัวยังไปตรงต่อ") : "รถหยุดแล้ว"), 13, INK, "middle", 500);
          if (!belt && t >= th) o += txt(170, 234, "คนชนแผงหน้า (เมื่อ t = " + num(th, 2) + " s)", 13, CR, "middle", 500);
          return { h: 244, g: o };
        },
        outs: function () { return box("รถหยุดที่เวลา (s)", num(t0 + ts, 2)) + box("ระยะเบรก (m)", num(v * v / (2 * a), 1)) + (belt ? box("แรงจากเข็มขัดต่อคน 60 kg (N)", num(60 * a, 0)) : box("ความเร็วชนเทียบกับรถ (m/s)", num(vrel, 2)) + box("คนชนเมื่อ (s)", num(th, 2))); }
      };
    }
    function mkCloth() {
      var ac = P.ac, mu = P.mu, L0 = .3, slip = ac > mu * G + 1e-9, ag = mu * G, te, ve, ext, xgf, D;
      if (slip) { te = Math.sqrt(2 * L0 / (ac - ag)); ve = ag * te; ext = ag > 0 ? ve * ve / (2 * ag) : 0; xgf = .5 * ag * te * te + ext; D = Math.min(6, Math.max(1.5, te + (ag > 0 ? te : 0) + .4)); } else { te = 99; D = 1.5; xgf = 0; }
      var xc = function (t) { return .5 * ac * t * t; };
      var xg = function (t) {
        if (!slip) return xc(t);
        if (t <= te) return .5 * ag * t * t;
        var tau = t - te; if (ag <= 0) return .5 * ag * te * te; return .5 * ag * te * te + ve * Math.min(tau, ve / ag) - .5 * ag * Math.min(tau, ve / ag) * Math.min(tau, ve / ag);
      };
      var vg = function (t) { if (!slip) return ac * t; if (t <= te) return ag * t; return Math.max(0, ve - ag * (t - te)); };
      var sc = 150; // px per metre; the cloth slides out of the picture
      return {
        D: D, yl: "v (m/s)", series: [["ผ้า", CT, function (t) { return ac * t; }], ["แก้ว", CR, vg]],
        scene: function (t) {
          var o = "", cx0 = 73 + xc(t) * sc, gx = 118 + xg(t) * sc, onCloth = !slip || t <= te;
          o += txt(170, 22, "ดึงผ้าปูโต๊ะออกทางขวา", 13.5, INK, "middle", 500) + rbox(10, 150, 320, 16, "#D6B98A", 3);
          o += '<rect x="' + f1(cx0) + '" y="140" width="170" height="10" rx="3" fill="#FB7185" stroke="' + INK + '" stroke-width="2"/>';
          o += rbox(cl(gx - 9, 8, 322), 112, 18, 28 + (onCloth ? 0 : 10), "#DBEAFE", 4) + txt(cl(gx, 17, 331), 104, "แก้ว", 12, INK, "middle", 500);
          o += arrow(cx0 + 170, 120, cx0 + 170 + 36, 120, CF, 4) + (cx0 + 170 + 36 < 300 ? txt(cx0 + 188, 110, "ดึง", 12.5, CF, "middle", 500) : "");
          o += txt(170, 200, !slip ? "เสียดทานพาแก้วไปด้วย (ดึงช้า)" : t <= te ? "ผ้าไถลใต้แก้ว แก้วแทบอยู่ที่เดิม" : "แก้วหลุดจากผ้า ไถลบนโต๊ะแล้วหยุด", 13, INK, "middle", 500);
          return { h: 216, g: o };
        },
        outs: function (t) { return box("ผ้าเร่ง a (m/s²)", num(ac, 1)) + box("เสียดทานให้แก้วเร่งได้มากสุด μg (m/s²)", num(ag, 2)) + box("แก้วเลื่อนไปแล้ว (cm)", num(xg(t) * 100, 1)) + box("แก้วเลื่อนทั้งหมด (cm)", slip ? num(xgf * 100, 1) : "ติดผ้าไปด้วย"); }
      };
    }
    function mkBall() {
      var v = P.bv, mu = P.bmu, a = mu * G, ts = a > 1e-9 ? v / a : 99, D = a > 1e-9 ? Math.min(20, ts + 1) : 6;
      var vv = function (t) { return a > 1e-9 ? Math.max(0, v - a * t) : v; };
      var xx = function (t) { return a > 1e-9 ? v * Math.min(t, ts) - .5 * a * Math.min(t, ts) * Math.min(t, ts) : v * t; };
      var Xend = xx(D);
      return {
        D: D, yl: "v (m/s)", series: [["ลูกบอล", CT, vv]],
        scene: function (t) {
          var sc = 230 / Math.max(Xend, .5), o = "", Y = 120;
          o += ln(10, Y, 330, Y, INK, 2.5) + rbox(10, Y, 320, 18, mu < .05 ? "#DBEAFE" : "#BBF7D0", 2);
          for (var k = 0; k * .5 <= t + 1e-9; k++) o += dot(50 + xx(k * .5) * sc, Y - 9, 4, "#FDA4AF", "#fff");
          var bx = 50 + xx(t) * sc;
          o += dot(bx, Y - 12, 11, "#F43F5E", INK);
          if (vv(t) > .01 && a > 1e-9) o += arrow(bx, Y - 36, bx - 36, Y - 36, CR, 3.4) + txt(bx - 18, Y - 44, "f", 13, CR, "middle", 500);
          o += txt(170, 22, a > 1e-9 ? "มีเสียดทานเล็กน้อย: ลูกบอลช้าลงเรื่อย ๆ" : "ไม่มีแรงลัพธ์: ลูกบอลวิ่งคงความเร็ว", 13.5, a > 1e-9 ? CR : CN, "middle", 500) + txt(170, 176, "จุดสีชมพู = ตำแหน่งทุก 0.5 วินาที", 12, "#64748B");
          return { h: 188, g: o };
        },
        outs: function (t) { return box("ความหน่วง μg (m/s²)", num(a, 2)) + box("ความเร็วตอนนี้ (m/s)", num(vv(t), 2)) + box("ระยะที่ไป (m)", num(xx(t), 2)) + box("หยุดที่เวลา (s)", a > 1e-9 ? num(ts, 2) : "ไม่หยุด (ΣF = 0)"); }
      };
    }
    function mkSkate() {
      var ma = P.ma, mb = P.mb, F = P.F, tp = P.tp, aA = F / ma, aB = F / mb, D = tp + 3;
      var xf = function (a) { return function (t) { return t < tp ? .5 * a * t * t : .5 * a * tp * tp + a * tp * (t - tp); }; };
      var vf = function (a) { return function (t) { return a * Math.min(t, tp); }; };
      var xa = xf(aA), xb = xf(aB), sc = Math.min(60, 120 / Math.max(xa(D), xb(D), .01));
      return {
        D: D, yl: "ขนาด v (m/s)", series: [["เอ", CR, vf(aA)], ["บี", CT, vf(aB)]],
        scene: function (t) {
          var o = "", ax = 156 - xa(t) * sc, bx = 184 + xb(t) * sc, pushing = t < tp;
          o += ln(10, 172, 330, 172, INK, 2.5) + rbox(10, 172, 320, 12, "#DBEAFE", 2) + txt(170, 22, "ผลักกันบนน้ำแข็งลื่น", 13.5, INK, "middle", 500);
          [[ax, "#F472B6", "เอ " + num(ma, 0) + " kg", CR], [bx, "#60A5FA", "บี " + num(mb, 0) + " kg", CT]].forEach(function (p) {
            o += '<circle cx="' + f1(p[0]) + '" cy="116" r="9" fill="#FDE1C4" stroke="' + INK + '" stroke-width="2"/>' + rbox(p[0] - 11, 126, 22, 34, p[1], 6) + ln(p[0] - 5, 160, p[0] - 5, 170, INK, 2.4) + ln(p[0] + 5, 160, p[0] + 5, 170, INK, 2.4);
            o += p[3] === CR ? txt(Math.max(70, p[0] + 9), 96, p[2], 12.5, p[3], "end", 500) : txt(Math.min(270, p[0] - 9), 96, p[2], 12.5, p[3], "start", 500);
          });
          if (pushing) o += arrow(ax - 12, 142, ax - 52, 142, CR, 4) + txt(ax - 32, 136, "F", 13, CR, "middle", 500) + arrow(bx + 12, 142, bx + 52, 142, CT, 4) + txt(bx + 32, 136, "F", 13, CT, "middle", 500);
          else { var va = vf(aA)(t), vb = vf(aB)(t); o += arrow(ax - 12, 142, ax - 12 - Math.min(70, va * 24), 142, "#0d8458", 3.4) + arrow(bx + 12, 142, bx + 12 + Math.min(70, vb * 24), 142, "#0d8458", 3.4); }
          o += txt(170, 208, pushing ? "กำลังผลักกัน: แรงสองแรงขนาดเท่ากัน คนละวัตถุ" : "ปล่อยแล้ว ไม่มีแรงลัพธ์: เคลื่อนด้วยความเร็วคงตัว", 13, INK, "middle", 500);
          return { h: 224, g: o };
        },
        outs: function (t) { return box("ความเร่งของเอ (m/s²)", num(aA, 2)) + box("ความเร่งของบี (m/s²)", num(aB, 2)) + box("ความเร็วของเอ (m/s)", num(vf(aA)(t), 2)) + box("ความเร็วของบี (m/s)", num(vf(aB)(t), 2)) + box("ความเร่งเอ ÷ บี", num(aA / aB, 2) + " = มวลบี ÷ มวลเอ"); }
      };
    }
    function mkRocket() {
      var m = P.rm, F = P.rF, tb = P.rt, lift = F > m * G, a1 = (F - m * G) / m, vb = lift ? a1 * tb : 0, yb = lift ? .5 * a1 * tb * tb : 0, tl = lift ? (vb + Math.sqrt(vb * vb + 2 * G * yb)) / G : 0;
      var D = lift ? Math.min(60, tb + tl + 1) : 4, ymax = lift ? yb + vb * vb / (2 * G) : 1;
      var st = function (t) {
        if (!lift) return { y: 0, v: 0, a: 0 };
        if (t <= tb) return { y: .5 * a1 * t * t, v: a1 * t, a: a1 };
        var tau = t - tb, y = yb + vb * tau - .5 * G * tau * tau;
        return y > 0 ? { y: y, v: vb - G * tau, a: -G } : { y: 0, v: 0, a: 0 };
      };
      return {
        D: D, yl: "v (m/s)", series: [["จรวด", CT, function (t) { return st(t).v; }]],
        scene: function (t) {
          var s = st(t), o = "", yb2 = 220 - cl(s.y / ymax, 0, 1) * 100, burning = t <= tb, sc = 54 / Math.max(F, m * G, 1);
          o += rbox(10, 220, 320, 20, "#86EFAC", 2) + txt(170, 20, burning ? "เครื่องยนต์ทำงาน" : "ดับเครื่อง ไม่คิดแรงต้านอากาศ", 13.5, INK, "middle", 500);
          o += '<path d="M120 ' + f1(yb2 - 64) + " q14 14 14 36 v28 h-28 v-28 q0 -22 14 -36z" + '" fill="#E2E8F0" stroke="' + INK + '" stroke-width="2.2"/>' + '<circle cx="120" cy="' + f1(yb2 - 40) + '" r="6" fill="#7DD3FC" stroke="' + INK + '" stroke-width="1.8"/>';
          if (burning && F > 0) o += '<path d="M112 ' + f1(yb2) + " L128 " + f1(yb2) + " L120 " + f1(yb2 + 24) + 'Z" fill="#FB923C" stroke="' + INK + '" stroke-width="1.6"/>';
          if (burning && F > 0) o += farrow(166, yb2 - 32, 0, -F * sc, "", CF, 4) + txt(176, yb2 - 32 - F * sc + 4, "แก๊สดันจรวด F", 12.5, CF, "start", 500) + farrow(166, yb2 + 28, 0, F * sc, "", CR, 4) + txt(176, yb2 + 28 + F * sc + 6, "จรวดดันแก๊ส F", 12.5, CR, "start", 500);
          o += farrow(300, yb2 - 32, 0, m * G * sc, "", CW, 4) + txt(296, yb2 - 32 + m * G * sc + 18, "W", 13, CW, "end", 500);
          if (!lift) o += txt(170, 54, F > 0 ? "F ไม่พอยกจรวด ยังอยู่บนพื้น" : "ยังไม่ออกแรงขับ", 13, CN, "middle", 500);
          return { h: 320, g: o };
        },
        outs: function (t) { var s = st(t); return box("ความเร่ง a (m/s²)", num(s.a, 2)) + box("ความเร็ว v (m/s)", num(s.v, 1)) + box("ความสูง y (m)", num(s.y, 1)) + box("แรงขับ F กับ W (N)", num(F, 0) + " กับ " + num(m * G, 0)) + box("ผล", lift ? "F > W: เร่งขึ้น a = (F − W)/m" : "F ≤ W: ไม่ลอย พื้นช่วยดัน N = W − F", true); }
      };
    }
    function mkBook() {
      var m = P.km, Pp = P.kP, W = m * G, N = W + Pp;
      return {
        D: 2, yl: null, series: [],
        scene: function () {
          var o = "", k = 52 / Math.max(N, W, 1);
          o += txt(170, 18, "คู่แรงกิริยา–ปฏิกิริยา 2 คู่ (สีเดียวกัน = คู่เดียวกัน)", 12.5, INK, "middle", 500);
          o += rbox(50, 150, 240, 14, "#D6B98A", 3) + ln(80, 164, 80, 250, INK, 4) + ln(260, 164, 260, 250, INK, 4) + rbox(20, 250, 300, 38, "#86EFAC", 6) + txt(170, 273, "โลก", 13, INK, "middle", 500);
          o += rbox(105, 104, 150, 46, "#FCD34D", 6) + txt(180, 132, "หนังสือ " + num(m, 1) + " kg", 12.5, INK, "middle", 500);
          if (Pp > .05) o += farrow(170, 84, 0, 20 * 1, "", CF, 3.6) + txt(170, 40, "แรงกดเพิ่ม " + num(Pp, 0) + " N", 12.5, CF, "middle", 500);
          o += farrow(122, 150, 0, -N * k, "", CN, 4) + txt(114, 150 - N * k - 6, "N โต๊ะดันหนังสือ", 12, CN, "end", 500);
          o += farrow(122, 150, 0, N * k, "", CN, 4) + txt(114, 150 + N * k + 14, "N′ หนังสือกดโต๊ะ", 12, CN, "end", 500);
          o += farrow(236, 128, 0, W * k * .9, "", CW, 4) + txt(231, 128 + W * k * .9 + 14, "W โลกดึงหนังสือ", 12, CW, "start", 500);
          o += farrow(236, 248, 0, -W * k * .9, "", CW, 4) + txt(244, 238, "W′ หนังสือดึงโลก", 12, CW, "start", 500);
          return { h: 300, g: o };
        },
        outs: function () { return box("W = mg (N)", num(W, 1)) + box("W′ (N)", num(W, 1)) + box("N (N)", num(N, 1)) + box("N′ (N)", num(N, 1)) + box("ข้อสังเกต", Pp > 0 ? "มีแรงกดเพิ่ม: N > W แต่ N กับ W ไม่ใช่คู่ เพราะกระทำต่อหนังสือทั้งคู่" : "หนังสือนิ่ง: N = W แต่ไม่ใช่คู่กิริยา N เป็นคู่กับ N′", true); }
      };
    }
    var MK = { brake: mkBrake, cloth: mkCloth, ball: mkBall, skate: mkSkate, rocket: mkRocket, book: mkBook };
    function rebuild() { M = MK[P.mode](); }
    function dur() { return M.D; }
    function draw(t) {
      var sc = M.scene(t); render(svg, sc.h, sc.g);
      var g = $("s8G");
      if (M.series.length) {
        var o = "", D = M.D, vals = [], P1;
        M.series.forEach(function (s) { sample(s[2], 0, D, 60).forEach(function (p) { vals.push(p[1]); }); });
        P1 = panel({ x: 46, y: 26, w: 276, h: 110, xr: [0, D], yr: range(vals, .12, 1), label: M.yl, color: INK, ny: 3 });
        o += P1.g;
        M.series.forEach(function (s) { o += path(P1, sample(s[2], 0, D, 120), s[1], 3) + dot(P1.X(t), P1.Y(s[2](t)), 5, s[1]); });
        o += ln(P1.X(t), 26, P1.X(t), 136, "#94A3B8", 1.4, "4 4");
        M.series.forEach(function (s, i) { o += txt(46 + i * 120, 174, "● " + s[0], 12.5, s[1], "start", 500); });
        render(g, 184, o); g.style.display = "";
      } else { g.style.display = "none"; }
      $("s8Out").innerHTML = M.outs(t);
    }
    function showMode() { MODES.forEach(function (m) { $("s8g_" + m).hidden = m !== P.mode; }); segSet("s8Mode", P.mode); }
    function sync() { rebuild(); pl.paint(); }
    function setP(k, v) { P[k] = v; sync(); }
    [["v", "s8v"], ["a", "s8a"], ["ac", "s8ac"], ["mu", "s8mu"], ["bv", "s8bv"], ["bmu", "s8bmu"], ["ma", "s8ma"], ["mb", "s8mb"], ["F", "s8F"], ["tp", "s8tp"], ["rm", "s8rm"], ["rF", "s8rF"], ["rt", "s8rt"], ["km", "s8km"], ["kP", "s8kP"]].forEach(function (p) {
      B[p[0]] = C1.pair(p[1], function (v) { setP(p[0], v); });
    });
    $("s8belt").addEventListener("change", function () { setP("belt", this.checked); pl.reset(); });
    C1.seg("s8Mode", function (v) { P.mode = v; showMode(); rebuild(); pl.reset(); });
    rebuild(); pl = player("s8", dur, draw);
    function load(p) {
      var k; for (k in p) P[k] = p[k];
      Object.keys(B).forEach(function (kk) { B[kk].set(P[kk]); });
      $("s8belt").checked = P.belt; showMode(); rebuild(); pl.reset();
    }
    chips("s8Pre", function (k) { load(PRE[k]); });
    $("s8Reset").addEventListener("click", function () { load({ mode: "brake", v: 15, a: 6, belt: false, ac: 12, mu: .2, bv: 4, bmu: .05, ma: 50, mb: 40, F: 60, tp: .5, rm: 200, rF: 4000, rt: 6, km: 1, kP: 0 }); });
    showMode(); pl.paint();
  })();
})();
