/* M.4 chapter 4 (สมดุลกล) simulations 1-4. Needs ch01-lib.js (C1). Exposes window.C4 for ch04-sim2.js. g = 10 N/kg */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$;
  var C4 = window.C4 = {};
  var INK = "#0F172A", CW = "#7C3AED", CN = "#0d8458", CF = "#EA580C", CT = "#2457c5", CR = "#D9485F", G = 10, D2R = Math.PI / 180;

  function f1(n) { return Math.round(n * 10) / 10; }
  function num(v, d) {
    if (!isFinite(v)) return "—";
    var p = Math.pow(10, d == null ? 2 : d), r = Math.round(v * p) / p;
    return String(r === 0 ? 0 : r).replace("-", "−");
  }
  function txt(x, y, s, size, fill, anchor, w) {
    return '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + (size || 13) + '" fill="' + (fill || INK) + '" text-anchor="' + (anchor || "middle") + '" font-weight="' + (w || 400) + '" font-family="Mitr,Prompt,sans-serif">' + s + "</text>";
  }
  function txtH(x, y, s, size, fill, anchor, w) { // text with a white halo so it stays readable over lines
    return txt(x, y, s, size, fill, anchor, w).replace("<text ", '<text stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke" ');
  }
  function ln(x1, y1, x2, y2, c, w, dash) {
    return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + (c || INK) + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function dot(x, y, r, fill, stroke) { return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="' + fill + '" stroke="' + (stroke || "#fff") + '" stroke-width="2"/>'; }
  function arrow(x1, y1, x2, y2, c, w, dash) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    if (!(L >= 3)) return "";
    var h = Math.min(10, L * .6), ux = dx / L, uy = dy / L, bx = x2 - h * ux, by = y2 - h * uy;
    return ln(x1, y1, bx, by, c, w || 3.4, dash) + '<path d="M' + f1(x2) + " " + f1(y2) + "L" + f1(bx - uy * h * .55) + " " + f1(by + ux * h * .55) + "L" + f1(bx + uy * h * .55) + " " + f1(by - ux * h * .55) + 'Z" fill="' + c + '"/>';
  }
  function rbox(x, y, w, h, fill, rx) { return '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + (rx == null ? 6 : rx) + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="2"/>'; }
  function box(label, value, wide) { return '<div class="rbox' + (wide ? " wide" : "") + '"><small>' + label + "</small><b>" + value + "</b></div>"; }
  function render(svg, h, html) { svg.setAttribute("viewBox", "0 0 340 " + h); svg.innerHTML = html; }
  function chips(id, fn) { var b = $(id); if (b) b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) fn(x.getAttribute("data-v")); }); }
  function segSet(id, v) { var bs = $(id).querySelectorAll("button"); Array.prototype.forEach.call(bs, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === String(v) ? "true" : "false"); }); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clx(x, an) { return an === "end" ? cl(x, 80, 334) : an === "start" ? cl(x, 6, 258) : cl(x, 44, 296); }
  function anc(ux) { return ux > .4 ? "start" : ux < -.4 ? "end" : "middle"; }
  function curveArrow(cx, cy, r, a0, a1, c, w) { // arc from angle a0 to a1 (degrees, math sense, y up) with an arrow head at a1
    var s = a1 >= a0 ? 1 : -1, n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 8)), p = [], i;
    for (i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * D2R; p.push([cx + r * Math.cos(a), cy - r * Math.sin(a)]); }
    var o = '<path d="M' + p.map(function (q) { return f1(q[0]) + " " + f1(q[1]); }).join("L") + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 3) + '" stroke-linecap="round"/>';
    var e = p[n], q = p[n - 1], dx = e[0] - q[0], dy = e[1] - q[1], L = Math.hypot(dx, dy) || 1;
    return o + arrow(e[0] - dx / L * 2, e[1] - dy / L * 2, e[0] + dx / L * 8, e[1] + dy / L * 8, c, w || 3);
  }
  C4.h = { clx: clx, f1: f1, num: num, txt: txt, txtH: txtH, ln: ln, dot: dot, arrow: arrow, rbox: rbox, box: box, render: render, chips: chips, segSet: segSet, cl: cl, anc: anc, curveArrow: curveArrow,
    C: { INK: INK, CW: CW, CN: CN, CF: CF, CT: CT, CR: CR, G: G }, D2R: D2R };

  /* =====================================================================
     1. force vectors: add forces, balance them (3 forces)
     ===================================================================== */
  (function () {
    var svg = $("s1Svg"); if (!svg) return;
    var COL = [CF, CT, CN], CX = 170, CY = 150, K = 2.6;
    var DEF = [[30, 0], [40, 90], [0, 120]];
    var P = [{ m: 30, a: 0 }, { m: 40, a: 90 }, { m: 0, a: 120 }], pm = [], pa = [];
    var PRE = {
      r34: [[30, 0], [40, 90], [0, 120]], opp: [[30, 0], [20, 180], [0, 120]], eq3: [[20, 0], [20, 120], [20, 240]],
      rope: [[56.5685, 135], [40, 0], [40, 270]], unbal: [[20, 0], [20, 90], [20, 180]], sixty: [[30, 0], [30, 60], [0, 120]]
    };
    function net() {
      var sx = 0, sy = 0, mx = 0;
      P.forEach(function (f) { sx += f.m * Math.cos(f.a * D2R); sy += f.m * Math.sin(f.a * D2R); mx = Math.max(mx, f.m); });
      if (Math.abs(sx) < 1e-9) sx = 0;
      if (Math.abs(sy) < 1e-9) sy = 0;
      return { x: sx, y: sy, r: Math.hypot(sx, sy), a: ((Math.atan2(sy, sx) / D2R) + 360) % 360, mx: mx };
    }
    function draw() {
      var R = net(), o = "", i, eqv = R.r < 0.06;
      K = Math.min(4, 105 / Math.max(R.r, R.mx, 1));
      o += rbox(CX - 18, CY - 18, 36, 36, "#FDE68A", 8) + txt(CX, CY + 5, "วัตถุ", 12.5, INK, "middle", 500);
      P.forEach(function (f, j) {
        if (f.m <= 0) return;
        var ux = Math.cos(f.a * D2R), uy = -Math.sin(f.a * D2R), dx = ux * f.m * K, dy = uy * f.m * K;
        if ($("s1Cmp").checked) {
          o += ln(CX, CY, CX + dx, CY, COL[j], 1.6, "3 4") + ln(CX + dx, CY, CX + dx, CY + dy, COL[j], 1.6, "3 4");
        }
        o += arrow(CX + ux * 18, CY + uy * 18, CX + dx, CY + dy, COL[j], 4);
        o += '<circle cx="' + f1(CX + dx) + '" cy="' + f1(CY + dy) + '" r="10" fill="' + COL[j] + '" opacity=".25"/>';
        o += txt(clx(CX + dx + ux * 12, anc(ux)), cl(CY + dy + uy * 14 + 5, 14, 272), "F" + "₁₂₃"[j] + " " + num(f.m, 1) + " N", 12.5, COL[j], anc(ux), 500);
      });
      if (!eqv && $("s1Net").checked) {
        var rr = R.a * D2R, ex = CX + Math.cos(rr) * R.r * K, ey = CY - Math.sin(rr) * R.r * K;
        o += arrow(CX + Math.cos(rr) * (R.r * K > 30 ? 18 : 0), CY - Math.sin(rr) * (R.r * K > 30 ? 18 : 0), ex, ey, INK, 5, "9 5");
        o += txt(clx(ex + Math.cos(rr) * 12, anc(Math.cos(rr))), cl(ey - Math.sin(rr) * 14 + 5 + 16, 14, 272), "ΣF " + num(R.r, 1) + " N", 13, INK, anc(Math.cos(rr)), 500);
      }
      if (!eqv && $("s1Eq").checked) {
        var q = (R.a + 180) * D2R, qx = CX + Math.cos(q) * R.r * K, qy = CY - Math.sin(q) * R.r * K;
        o += arrow(CX, CY, qx, qy, CW, 3, "3 4");
        o += txt(clx(qx + Math.cos(q) * 10, anc(Math.cos(q))), cl(qy - Math.sin(q) * 12 + 5, 14, 272), "แรงที่ทำให้สมดุล", 12, CW, anc(Math.cos(q)), 500);
      }
      if (eqv) o += txt(CX, 36, "ΣF = 0  สมดุลต่อการเลื่อนที่", 15, CN, "middle", 500);
      o += txt(10, 292, "สเกลภาพปรับอัตโนมัติ ลากหัวลูกศรสีได้", 11.5, "#64748B", "start");
      render(svg, 300, o);
      poly();
      var h = "";
      for (i = 0; i < 3; i++) if (P[i].m > 0) h += box("F" + "₁₂₃"[i] + "x, F" + "₁₂₃"[i] + "y (N)", num(P[i].m * Math.cos(P[i].a * D2R), 2) + ", " + num(P[i].m * Math.sin(P[i].a * D2R), 2), true);
      h += box("ΣFx (N)", num(R.x, 2)) + box("ΣFy (N)", num(R.y, 2)) + box("ขนาด ΣF (N)", num(R.r, 2)) + box("มุมของ ΣF", eqv ? "—" : num(R.a, 1) + "°") +
        box("สถานะ", eqv ? "สมดุลต่อการเลื่อนที่ (ΣF = 0)" : "ไม่สมดุล", true) + (eqv ? "" : box("แรงที่ทำให้สมดุล", num(R.r, 2) + " N ที่มุม " + num((R.a + 180) % 360, 1) + "°", true));
      $("s1Out").innerHTML = h;
    }
    function poly() {
      var s2 = $("s1Poly"), pts = [[0, 0]], px = 0, py = 0, idx = [], o = "", i;
      P.forEach(function (f, j) { if (f.m <= 0) return; px += f.m * Math.cos(f.a * D2R); py += f.m * Math.sin(f.a * D2R); pts.push([px, py]); idx.push(j); });
      if (pts.length < 2) { render(s2, 200, txt(170, 100, "ยังไม่มีแรง ลองใส่ขนาดแรงมากกว่า 0", 14, "#64748B")); return; }
      var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(null, xs.concat([0])), x1 = Math.max.apply(null, xs.concat([0])), y0 = Math.min.apply(null, ys.concat([0])), y1 = Math.max.apply(null, ys.concat([0]));
      var sc = Math.min(240 / Math.max(x1 - x0, 1), 110 / Math.max(y1 - y0, 1), 6), ox = 170 - (x0 + x1) / 2 * sc, oy = 100 + (y0 + y1) / 2 * sc;
      var prev = null, off = [0, 0], lastHead = null;
      for (i = 1; i < pts.length; i++) {
        var a = [ox + pts[i - 1][0] * sc, oy - pts[i - 1][1] * sc], b = [ox + pts[i][0] * sc, oy - pts[i][1] * sc], j = idx[i - 1];
        var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L];
        if (prev && u[0] * prev[0] + u[1] * prev[1] < -.9) off = [off[0] - u[1] * 14, off[1] + u[0] * 14];
        var a2 = [a[0] + off[0], a[1] + off[1]], b2 = [b[0] + off[0], b[1] + off[1]];
        if (lastHead && Math.hypot(lastHead[0] - a2[0], lastHead[1] - a2[1]) > 1) o += ln(lastHead[0], lastHead[1], a2[0], a2[1], "#94A3B8", 1.6, "2 3");
        o += arrow(a2[0], a2[1], b2[0], b2[1], COL[j], 4);
        o += txt(cl((a2[0] + b2[0]) / 2 + (-u[1]) * 14, 10, 330), cl((a2[1] + b2[1]) / 2 + u[0] * 14 + 4, 14, 190), "F" + "₁₂₃"[j], 13, COL[j], "middle", 500);
        prev = u; lastHead = b2;
      }
      var R = net();
      if (R.r < 0.06) o += dot(ox, oy, 6, CN) + txt(170, 190, "ลูกศรวนกลับมาจุดเริ่มพอดี = แรงลัพธ์เป็นศูนย์", 12.5, CN, "middle", 500);
      else o += arrow(ox, oy, ox + R.x * sc, oy - R.y * sc, INK, 3, "8 5") + txt(170, 190, "เส้นประ = แรงลัพธ์ ΣF", 12.5, "#475569", "middle", 500);
      render(s2, 200, o);
    }
    for (var j = 0; j < 3; j++) (function (j) {
      pm[j] = C1.pair("s1m" + (j + 1), function (v) { P[j].m = v; draw(); });
      pa[j] = C1.pair("s1a" + (j + 1), function (v) { P[j].a = v; draw(); });
    })(j);
    function setP(arr) {
      arr.forEach(function (x, j) { P[j].m = x[0]; P[j].a = x[1]; pm[j].set(x[0]); pa[j].set(x[1]); });
      draw();
    }
    chips("s1Pre", function (v) { if (PRE[v]) setP(PRE[v]); });
    ["s1Net", "s1Cmp", "s1Eq"].forEach(function (id) { $(id).addEventListener("change", draw); });
    $("s1Reset").addEventListener("click", function () { setP(DEF); $("s1Net").checked = true; $("s1Cmp").checked = false; $("s1Eq").checked = false; draw(); });
    C1.drag(svg, function (p) {
      var best = -1, bd = 22;
      P.forEach(function (f, j) {
        if (f.m <= 0) return;
        var d = Math.hypot(p.x - (CX + Math.cos(f.a * D2R) * f.m * K), p.y - (CY - Math.sin(f.a * D2R) * f.m * K));
        if (d < bd) { bd = d; best = j; }
      });
      return best < 0 ? null : { j: best };
    }, function (p, type, t) {
      var j = t.j, dx = p.x - CX, dy = CY - p.y;
      var m = cl(Math.round(Math.hypot(dx, dy) / K * 2) / 2, 0.5, 50), a = Math.round(((Math.atan2(dy, dx) / D2R) + 360) % 360);
      P[j].m = m; P[j].a = a % 360; pm[j].set(m); pa[j].set(P[j].a); draw();
    });
    draw();
  })();

  /* =====================================================================
     2. moment of a force: door / wrench
     ===================================================================== */
  (function () {
    var svg = $("s2Svg"); if (!svg) return;
    var S = { mode: "door", F: 20, r: 0.6, phi: 90, L: 1.0 }, pF, pr, pp, pL;
    var OX = 52, OY = 120;
    function calc() {
      var d = S.r * Math.abs(Math.sin(S.phi * D2R)), M = S.F * S.r * Math.sin(S.phi * D2R);
      if (Math.abs(M) < 1e-9) M = 0;
      return { d: d, M: M };
    }
    function draw() {
      var R = calc(), k = 230 / S.L, o = "", door = S.mode === "door";
      var Ax = OX + S.r * k, Ay = OY, ux = Math.cos(S.phi * D2R), uy = -Math.sin(S.phi * D2R);
      var len = 26 + S.F * 0.9;
      if (door) {
        o += rbox(OX, OY - 7, 230 + 4, 14, "#FCD34D", 3) + rbox(OX - 6, OY - 22, 8, 44, "#94A3B8", 2);
        o += dot(OX, OY, 6, "#475569") + txt(8, 222, "บานพับ (จุดหมุน O)", 12.5, "#475569", "start");
        o += txt(332, 222, "ผังมองจากด้านบน", 11.5, "#64748B", "end");
      } else {
        o += rbox(OX, OY - 7, 230 + 10, 14, "#CBD5E1", 7);
        var hx = ""; for (var q = 0; q < 6; q++) hx += (q ? "L" : "M") + f1(OX + 16 * Math.cos(q * Math.PI / 3)) + " " + f1(OY + 16 * Math.sin(q * Math.PI / 3));
        o += '<path d="' + hx + 'Z" fill="#94A3B8" stroke="' + INK + '" stroke-width="2"/>' + dot(OX, OY, 5, "#475569");
        o += txt(8, 222, "น็อต (จุดหมุน O)", 12.5, "#475569", "start");
      }
      // line of action and perpendicular distance
      if ($("s2Line").checked) {
        o += ln(Ax - ux * 150, Ay - uy * 150, Ax + ux * 150, Ay + uy * 150, "#94A3B8", 1.6, "7 5");
        var t = (OX - Ax) * ux + (OY - Ay) * uy, fx = Ax + ux * t, fy = Ay + uy * t;
        if (R.d > 0.005) o += ln(OX, OY, fx, fy, CN, 3, "2 4") + txt((OX + fx) / 2 + (fy < OY ? 10 : 10), (OY + fy) / 2 + (fy < OY ? -4 : 14), "d", 15, CN, "start", 500);
      }
      o += arrow(Ax, Ay, Ax + ux * len, Ay + uy * len, CF, 5);
      o += dot(Ax, Ay, 5, CF);
      o += txt(clx(Ax + ux * (len + 14), anc(ux)), cl(Ay + uy * (len + 14) + 5, 16, 215), "F = " + num(S.F, 1) + " N", 13.5, CF, anc(ux), 500);
      // angle arc between lever (pointing away from O) and force
      if (S.phi > 4 && S.phi < 356) {
        var rad = 24, pts = [], a, n = 14, a1 = S.phi > 180 ? S.phi - 360 : S.phi;
        for (var i = 0; i <= n; i++) { a = a1 * i / n * D2R; pts.push((i ? "L" : "M") + f1(Ax + rad * Math.cos(a)) + " " + f1(Ay - rad * Math.sin(a))); }
        o += '<path d="' + pts.join("") + '" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        o += ln(Ax, Ay, Ax + 40, Ay, "#64748B", 1.4, "3 3") + txt(Ax + 34 * Math.cos(a1 / 2 * D2R), Ay - 34 * Math.sin(a1 / 2 * D2R) + 5, "φ", 14, INK, "middle", 500);
      }
      // r label
      o += ln(OX, OY + 22 + (door ? 0 : 0), Ax, OY + 22, "#475569", 1.6) + txt((OX + Ax) / 2, OY + 38 + (door ? 20 : 0), "r = " + num(S.r, 2) + " m", 12.5, "#475569", "middle", 500);
      // moment direction around O
      if (R.M !== 0) o += R.M > 0 ? curveArrow(OX, OY, 30, 20, 150, CW, 3.4) : curveArrow(OX, OY, 30, -20, -150, CW, 3.4);
      o += txt(170, 22, R.M === 0 ? "M = 0 ประตู/ประแจไม่หมุน" : (R.M > 0 ? "หมุนทวนเข็มนาฬิกา" : "หมุนตามเข็มนาฬิกา"), 15, R.M === 0 ? "#64748B" : CW, "middle", 500);
      render(svg, 230, o);
      graph(R);
      var need = Math.abs(R.d) > 0.001 ? 10 / R.d : NaN;
      $("s2Out").innerHTML = box("ระยะตั้งฉาก d = r sinφ (m)", num(R.d, 3)) + box("โมเมนต์ M = F·d (N·m)", num(Math.abs(R.M), 2)) +
        box("ทิศการหมุน", R.M === 0 ? "ไม่หมุน" : R.M > 0 ? "ทวนเข็ม (+)" : "ตามเข็ม (−)") + box("M = F r sinφ", num(R.M, 2) + " N·m") +
        box("ถ้าอยากได้ M = 10 N·m ที่ตำแหน่งและมุมนี้ ต้องออกแรง", isFinite(need) ? num(need, 1) + " N" : "ออกแรงเท่าไรก็ไม่หมุน (แนวแรงผ่านจุดหมุน)", true);
    }
    var R = { d: 0, M: 0 };
    function graph(Rn) {
      R = Rn;
      var g = $("s2G"), x0 = 40, y0 = 28, w = 280, h = 100, o = "", i, mx = Math.max(S.F * S.r, 0.001);
      var X = function (a) { return x0 + a / 360 * w; }, Y = function (v) { return y0 + h / 2 - v / mx * (h / 2 - 6); };
      o += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '" fill="#fff"/>' + ln(x0, Y(0), x0 + w, Y(0), INK, 1.6) + ln(x0, y0, x0, y0 + h, INK, 1.6);
      [90, 180, 270, 360].forEach(function (a) { o += ln(X(a), y0, X(a), y0 + h, "#E2E8F0", 1) + txt(X(a), y0 + h + 15, a + "°", 11.5, "#475569"); });
      o += txt(x0 - 4, Y(mx) + 4, num(mx, 1), 11.5, "#475569", "end") + txt(x0 - 4, Y(-mx) + 4, "−" + num(mx, 1), 11.5, "#475569", "end");
      var pts = [];
      for (i = 0; i <= 72; i++) pts.push((i ? "L" : "M") + f1(X(i * 5)) + " " + f1(Y(S.F * S.r * Math.sin(i * 5 * D2R))));
      o += '<path d="' + pts.join("") + '" fill="none" stroke="' + CW + '" stroke-width="3"/>';
      o += dot(X(S.phi), Y(Rn.M), 6, CF) + txt(x0, y0 - 8, "M (N·m) กับมุม φ", 13, CW, "start", 500) + txt(x0 + w, y0 - 8, "φ", 12, "#475569", "end");
      render(g, 160, o);
    }
    function sync() { draw(); }
    pF = C1.pair("s2F", function (v) { S.F = v; sync(); });
    pr = C1.pair("s2r", function (v) { S.r = Math.min(v, S.L); sync(); });
    pp = C1.pair("s2p", function (v) { S.phi = v; sync(); });
    pL = C1.pair("s2L", function (v) { S.L = v; if (S.r > v) { S.r = v; pr.set(v); } sync(); });
    C1.seg("s2Mode", function (v) { S.mode = v; sync(); });
    $("s2Line").addEventListener("change", sync);
    function setAll(F, r, phi, L, mode) {
      S.F = F; S.r = r; S.phi = phi; S.L = L; pF.set(F); pL.set(L); pr.set(r); pp.set(phi);
      if (mode) { S.mode = mode; segSet("s2Mode", mode); }
      sync();
    }
    var PRE = { perp: [20, 0.6, 90, 1], near: [20, 0.15, 90, 1], ang30: [20, 0.6, 30, 1], along: [20, 0.6, 0, 1], back: [20, 0.6, 270, 1], wrench: [40, 0.3, 90, 0.3, "wrench"], long: [40, 0.6, 90, 0.6, "wrench"] };
    chips("s2Pre", function (v) { var a = PRE[v]; if (a) setAll(a[0], a[1], a[2], a[3], a[4] || "door"); });
    $("s2Reset").addEventListener("click", function () { setAll(20, 0.6, 90, 1, "door"); $("s2Line").checked = true; });
    draw();
  })();

  /* =====================================================================
     3. balanced beam / seesaw
     ===================================================================== */
  (function () {
    var svg = $("s3Svg"); if (!svg) return;
    var S = { L: 6, p: 3, mb: 0, m: [30, 40, 0], x: [1, 4.5, 3] }, pL, pp, pb, pm = [], px = [];
    var NAMES = ["A", "B", "C"], COL = [CF, CT, CN];
    var DEF = { L: 6, p: 3, mb: 0, m: [30, 40, 0], x: [1, 4.5, 3] };
    function calc() {
      var cw = 0, ccw = 0, W = S.mb * G, rows = [], i, tot = W;
      var t = -W * (S.L / 2 - S.p); // ccw positive (weight to the right of pivot gives clockwise)
      if (S.mb > 0) rows.push(["คาน", W, S.L / 2 - S.p, t]);
      for (i = 0; i < 3; i++) if (S.m[i] > 0) { var w = S.m[i] * G; rows.push([NAMES[i], w, S.x[i] - S.p, -w * (S.x[i] - S.p)]); t += -w * (S.x[i] - S.p); tot += w; }
      rows.forEach(function (r) { if (r[3] > 0) ccw += r[3]; else cw += -r[3]; });
      return { net: Math.abs(t) < 0.5 ? 0 : t, raw: t, rows: rows, cw: cw, ccw: ccw, N: tot };
    }
    function draw() {
      var R = calc(), o = "", k = 300 / S.L, X0 = 20, BY = 150, px0 = X0 + S.p * k, i;
      var tilt = R.net === 0 ? 0 : -14 * Math.tanh(R.net / (0.12 * (R.N * S.L / 2 + 1))); // positive = clockwise on screen
      var th = tilt * D2R, cs = Math.cos(th), sn = Math.sin(th);
      var P = function (x) { var d = (x - S.p) * k; return [px0 + d * cs, BY + d * sn]; };
      o += rbox(20, 232, 300, 12, "#E7D3B5", 0) + ln(20, 232, 320, 232, INK, 2);
      o += '<path d="M' + f1(px0) + " " + f1(BY + 8) + "L" + f1(px0 - 22) + " 232L" + f1(px0 + 22) + ' 232Z" fill="#CBD5E1" stroke="' + INK + '" stroke-width="2"/>';
      var a = P(0), b = P(S.L);
      o += '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke="' + INK + '" stroke-width="16" stroke-linecap="butt"/><line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke="#FCD34D" stroke-width="12" stroke-linecap="butt"/>';
      o += dot(px0, BY, 5, INK);
      o += txt(px0, 258, "จุดหมุน (N = " + num(R.N, 0) + " N)", 12.5, "#475569", "middle", 500);
      // beam weight
      if (S.mb > 0) { var c = P(S.L / 2); o += arrow(c[0], c[1] + 8, c[0], c[1] + 8 + 34, CW, 3) + txt(c[0], c[1] + 60, "W คาน", 11.5, CW, "middle", 500); }
      var maxW = Math.max(S.m[0], S.m[1], S.m[2], 1);
      for (i = 0; i < 3; i++) if (S.m[i] > 0) {
        var p = P(S.x[i]), al = 30 + 34 * S.m[i] / maxW, bx = p[0], by = p[1] - 8;
        o += arrow(bx, by - al, bx, by, COL[i], 4) + rbox(bx - 13, by - al - 24, 26, 22, "#fff", 5) + txt(bx, by - al - 8, NAMES[i], 14, COL[i], "middle", 500);
        o += txt(bx, by - al - 30, num(S.m[i], 1) + " kg", 11.5, COL[i], "middle", 500);
      }
      o += txt(170, 22, R.net === 0 ? "สมดุลต่อการหมุน ΣM = 0" : (R.net < 0 ? "ด้านขวาจม (หมุนตามเข็ม)" : "ด้านซ้ายจม (หมุนทวนเข็ม)"), 15, R.net === 0 ? CN : CR, "middle", 500);
      render(svg, 268, o);
      var h = "";
      R.rows.forEach(function (r) { h += box("โมเมนต์ของ " + r[0] + " รอบจุดหมุน", num(r[1], 0) + " × " + num(Math.abs(r[2]), 2) + " = " + num(Math.abs(r[3]), 1) + " N·m " + (r[3] > 0 ? "(ทวนเข็ม)" : r[3] < 0 ? "(ตามเข็ม)" : ""), true); });
      h += box("ΣM ทวนเข็ม (N·m)", num(R.ccw, 1)) + box("ΣM ตามเข็ม (N·m)", num(R.cw, 1)) + box("ผลรวม ΣM (+ทวนเข็ม)", num(R.net, 1)) +
        box("แรงที่จุดหมุนดันขึ้น N (N)", num(R.N, 1)) + box("สถานะ", R.net === 0 ? "สมดุล" : "ไม่สมดุล", true);
      $("s3Out").innerHTML = h;
    }
    pL = C1.pair("s3L", function (v) { S.L = v; for (var i = 0; i < 3; i++) if (S.x[i] > v) { S.x[i] = v; px[i].set(v); } if (S.p > v) { S.p = v; pp.set(v); } ["s3p", "s3x1", "s3x2", "s3x3"].forEach(function (id) { $(id).max = v; $(id + "n").max = v; }); draw(); });
    pp = C1.pair("s3p", function (v) { S.p = v; draw(); });
    pb = C1.pair("s3mb", function (v) { S.mb = v; draw(); });
    for (var j = 0; j < 3; j++) (function (j) {
      pm[j] = C1.pair("s3m" + (j + 1), function (v) { S.m[j] = v; draw(); });
      px[j] = C1.pair("s3x" + (j + 1), function (v) { S.x[j] = v; draw(); });
    })(j);
    function setAll(o) {
      var Lmax = o.L; S.L = o.L; pL.set(o.L); ["s3p", "s3x1", "s3x2", "s3x3"].forEach(function (id) { $(id).max = Lmax; $(id + "n").max = Lmax; });
      S.p = o.p; pp.set(o.p); S.mb = o.mb; pb.set(o.mb);
      for (var i = 0; i < 3; i++) { S.m[i] = o.m[i]; S.x[i] = o.x[i]; pm[i].set(o.m[i]); px[i].set(o.x[i]); }
      draw();
    }
    var PRE = {
      see: { L: 6, p: 3, mb: 0, m: [30, 40, 0], x: [1, 4.5, 3] },
      self: { L: 4, p: 1, mb: 6, m: [6, 0, 0], x: [0, 2, 3] },
      three: { L: 8, p: 4, mb: 0, m: [20, 10, 40], x: [1, 2, 6] },
      heavy: { L: 6, p: 2, mb: 30, m: [15, 0, 0], x: [0, 3, 3] },
      unbal: { L: 6, p: 3, mb: 0, m: [40, 30, 0], x: [0, 5, 3] },
      mid: { L: 6, p: 3, mb: 10, m: [0, 0, 0], x: [1, 4, 3] }
    };
    chips("s3Pre", function (v) { if (PRE[v]) setAll(PRE[v]); });
    $("s3Solve").addEventListener("click", function () {
      var rest = 0, i, msg = $("s3Msg"), w;
      rest += S.mb * G * (S.L / 2 - S.p);
      for (i = 0; i < 2; i++) rest += S.m[i] * G * (S.x[i] - S.p);
      var d = S.x[2] - S.p;
      if (Math.abs(d) < 0.02) { msg.textContent = "C อยู่ที่จุดหมุนพอดี จึงช่วยปรับสมดุลไม่ได้ ลองเลื่อน C ออกจากจุดหมุน"; return; }
      w = -rest / d / G;
      if (w < 0 || w > 100) { msg.textContent = "ต้องใช้ C = " + num(w, 1) + " kg ซึ่งเกินช่วงที่ปรับได้ ลองเลื่อน C ไปอีกฝั่งของจุดหมุน หรือเลื่อน C ให้ไกลขึ้น"; return; }
      msg.textContent = "ตั้ง C = " + num(w, 2) + " kg เพื่อให้ ΣM = 0"; S.m[2] = Math.round(w * 100) / 100; pm[2].set(S.m[2]); draw();
    });
    $("s3Reset").addEventListener("click", function () { setAll(DEF); $("s3Msg").textContent = ""; });
    draw();
  })();

  /* =====================================================================
     4. three forces in equilibrium: hanging object on ropes
     ===================================================================== */
  (function () {
    var svg = $("s4Svg"); if (!svg) return;
    var S = { mode: "two", m: 4, al: 45, be: 45, th: 45, Tmax: 100 }, pm, pa, pb, pt, pT;
    var BX = 170, BY = 190;
    function solve() {
      var W = S.m * G, r;
      if (S.mode === "two") {
        var sab = Math.sin((S.al + S.be) * D2R);
        var T1 = W * Math.cos(S.be * D2R) / sab, T2 = W * Math.cos(S.al * D2R) / sab;
        r = { W: W, T1: T1, T2: T2, fx: T2 * Math.cos(S.be * D2R) - T1 * Math.cos(S.al * D2R), fy: T1 * Math.sin(S.al * D2R) + T2 * Math.sin(S.be * D2R) - W };
      } else {
        var T = W / Math.cos(S.th * D2R), P = W * Math.tan(S.th * D2R);
        r = { W: W, T1: T, T2: P, fx: P - T * Math.sin(S.th * D2R), fy: T * Math.cos(S.th * D2R) - W };
      }
      return r;
    }
    function draw() {
      var R = solve(), o = "", two = S.mode === "two", mx = Math.max(R.W, R.T1, R.T2), K = 95 / mx;
      var d1, d2; // unit vectors (screen) of the two tension arrows from ball
      if (two) { d1 = [-Math.cos(S.al * D2R), -Math.sin(S.al * D2R)]; d2 = [Math.cos(S.be * D2R), -Math.sin(S.be * D2R)]; }
      else { d1 = [-Math.sin(S.th * D2R), -Math.cos(S.th * D2R)]; d2 = [1, 0]; }
      function anchorOf(d) { // rope from the ball to the ceiling (y = 20) or, if it is very flat, to a side wall
        var tc = d[1] < -1e-6 ? (BY - 20) / -d[1] : Infinity, ts = d[0] < -1e-6 ? (BX - 14) / -d[0] : d[0] > 1e-6 ? (326 - BX) / d[0] : Infinity, t = Math.min(tc, ts);
        return { p: [BX + d[0] * t, BY + d[1] * t], wall: ts < tc ? (d[0] < 0 ? "L" : "R") : null };
      }
      var A1 = anchorOf(d1), A2 = anchorOf(d2), anchor1 = A1.p, anchor2 = A2.p;
      o += rbox(8, 10, 324, 10, "#CBD5E1", 0);
      if (A1.wall === "L" || (two && A2.wall === "L")) o += rbox(4, 20, 10, 270, "#CBD5E1", 0);
      if (two && (A1.wall === "R" || A2.wall === "R")) o += rbox(326, 20, 10, 270, "#CBD5E1", 0);
      var over1 = R.T1 > S.Tmax, over2 = two && R.T2 > S.Tmax;
      o += ln(BX, BY, anchor1[0], anchor1[1], over1 ? CR : "#64748B", 3, over1 ? "6 6" : null) + dot(anchor1[0], anchor1[1], 5, "#475569");
      if (two) o += ln(BX, BY, anchor2[0], anchor2[1], over2 ? CR : "#64748B", 3, over2 ? "6 6" : null) + dot(anchor2[0], anchor2[1], 5, "#475569");
      o += dot(BX, BY, 15, "#FCD34D", INK);
      o += arrow(BX, BY + 15, BX, BY + 15 + R.W * K * .9, CW, 4) + txtH(BX + 10, BY + 15 + R.W * K * .6 + 4, "W " + num(R.W, 1) + " N", 12.5, CW, "start", 500);
      var l1 = R.T1 * K, l2 = R.T2 * K;
      o += arrow(BX + d1[0] * 15, BY + d1[1] * 15, BX + d1[0] * l1, BY + d1[1] * l1, CF, 4);
      o += txtH(clx(BX + d1[0] * l1 - 6, "end"), cl(BY + d1[1] * l1 + 18, 34, 280), (two ? "T₁ " : "T ") + num(R.T1, 1) + " N", 12.5, CF, "end", 500);
      if (two) { o += arrow(BX + d2[0] * 15, BY + d2[1] * 15, BX + d2[0] * l2, BY + d2[1] * l2, CT, 4); o += txtH(clx(BX + d2[0] * l2 + 6, "start"), cl(BY + d2[1] * l2 + 18, 34, 280), "T₂ " + num(R.T2, 1) + " N", 12.5, CT, "start", 500); }
      else { o += arrow(BX + 15, BY, BX + l2, BY, CT, 4) + txtH(clx(BX + l2 + 6, "start"), BY + 18, "P " + num(R.T2, 1) + " N", 12.5, CT, "start", 500); }
      // angle marks
      if (two) { o += txt(BX - 62, BY - 8, "α", 14, INK) + txt(BX + 62, BY - 8, "β", 14, INK) + ln(BX - 80, BY, BX + 80, BY, "#94A3B8", 1.2, "3 4"); }
      else { o += ln(BX, BY, BX, BY - 90, "#94A3B8", 1.4, "3 4") + txt(BX - 22 * Math.sin(S.th * D2R / 2 + .1) - 8, BY - 50, "θ", 14, INK); }
      if (over1 || over2) o += txt(170, 44, "เชือกที่เกินขีดจำกัดจะขาด!", 15, CR, "middle", 500);
      else o += txt(170, 44, "ΣFx = 0 และ ΣFy = 0 → สมดุล", 14, CN, "middle", 500);
      render(svg, 300, o);
      tri(R);
      $("s4Out").innerHTML = box("น้ำหนัก W (N)", num(R.W, 1)) + box(two ? "T₁ (N)" : "แรงดึงเชือก T (N)", num(R.T1, 2)) + box(two ? "T₂ (N)" : "แรงดึงข้าง P (N)", num(R.T2, 2)) +
        box("ΣFx (N)", num(Math.abs(R.fx) < 1e-6 ? 0 : R.fx, 3)) + box("ΣFy (N)", num(Math.abs(R.fy) < 1e-6 ? 0 : R.fy, 3)) +
        box("เชือกที่รับแรงมากสุด", num(two ? Math.max(R.T1, R.T2) : R.T1, 1) + " N จากขีดจำกัด " + num(S.Tmax, 0) + " N", true) +
        box("สถานะเชือก", over1 || over2 ? "ขาด (เกินขีดจำกัด)" : "ปลอดภัย", true);
    }
    function tri(R) {
      var s2 = $("s4Tri"), two = S.mode === "two", o = "", V;
      if (two) V = [["W", [0, -R.W], CW], ["T₂", [R.T2 * Math.cos(S.be * D2R), R.T2 * Math.sin(S.be * D2R)], CT], ["T₁", [-R.T1 * Math.cos(S.al * D2R), R.T1 * Math.sin(S.al * D2R)], CF]];
      else V = [["W", [0, -R.W], CW], ["P", [R.T2, 0], CT], ["T", [-R.T1 * Math.sin(S.th * D2R), R.T1 * Math.cos(S.th * D2R)], CF]];
      var p = [[0, 0]], i, x = 0, y = 0;
      for (i = 0; i < 3; i++) { x += V[i][1][0]; y += V[i][1][1]; p.push([x, y]); }
      var xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var sc = Math.min(230 / Math.max(x1 - x0, 1), 130 / Math.max(y1 - y0, 1)), ox = 170 - (x0 + x1) / 2 * sc, oy = 90 + (y0 + y1) / 2 * sc;
      for (i = 0; i < 3; i++) {
        var a = [ox + p[i][0] * sc, oy - p[i][1] * sc], b = [ox + p[i + 1][0] * sc, oy - p[i + 1][1] * sc], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        o += arrow(a[0], a[1], b[0], b[1], V[i][2], 4);
        o += txt(cl((a[0] + b[0]) / 2 - dy / L * 16, 12, 328), cl((a[1] + b[1]) / 2 + dx / L * 16 + 5, 16, 176), V[i][0], 14, V[i][2], "middle", 500);
      }
      o += txt(170, 192, "ต่อหางต่อหัวแล้วปิดเป็นสามเหลี่ยม = แรงลัพธ์เป็นศูนย์", 12.5, "#475569", "middle", 500);
      render(s2, 200, o);
    }
    function showMode() {
      var two = S.mode === "two";
      $("s4g_two").hidden = !two; $("s4g_side").hidden = two;
    }
    pm = C1.pair("s4m", function (v) { S.m = v; draw(); });
    pa = C1.pair("s4a", function (v) { S.al = v; draw(); });
    pb = C1.pair("s4b", function (v) { S.be = v; draw(); });
    pt = C1.pair("s4t", function (v) { S.th = v; draw(); });
    pT = C1.pair("s4T", function (v) { S.Tmax = v; draw(); });
    C1.seg("s4Mode", function (v) { S.mode = v; showMode(); draw(); });
    function setAll(o) {
      S.mode = o.mode; segSet("s4Mode", o.mode); S.m = o.m; pm.set(o.m); S.al = o.al; pa.set(o.al); S.be = o.be; pb.set(o.be); S.th = o.th; pt.set(o.th); S.Tmax = o.Tmax; pT.set(o.Tmax);
      showMode(); draw();
    }
    var DEF = { mode: "two", m: 4, al: 45, be: 45, th: 45, Tmax: 100 };
    var PRE = {
      sym45: DEF, sym60: { mode: "two", m: 4, al: 60, be: 60, th: 45, Tmax: 100 }, asym: { mode: "two", m: 4, al: 30, be: 60, th: 45, Tmax: 100 },
      flat: { mode: "two", m: 4, al: 10, be: 10, th: 45, Tmax: 100 }, side45: { mode: "side", m: 4, al: 45, be: 45, th: 45, Tmax: 100 }, side30: { mode: "side", m: 4, al: 45, be: 45, th: 30, Tmax: 100 }
    };
    chips("s4Pre", function (v) { if (PRE[v]) setAll(PRE[v]); });
    $("s4Reset").addEventListener("click", function () { setAll(DEF); });
    showMode(); draw();
  })();
})();
