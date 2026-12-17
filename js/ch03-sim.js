/* M.4 chapter 3 simulations 1-4. Needs ch01-lib.js (C1). Exposes window.C3 for ch03-sim2.js. */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$;
  var C3 = window.C3 = {};
  var INK = "#0F172A", CW = "#7C3AED", CN = "#0d8458", CF = "#EA580C", CT = "#2457c5", CR = "#D9485F", G = 9.8;

  /* ---------- drawing helpers ---------- */
  function f1(n) { return Math.round(n * 10) / 10; }
  function num(v, d) {
    if (!isFinite(v)) return "—";
    var p = Math.pow(10, d == null ? 2 : d), r = Math.round(v * p) / p;
    return String(r === 0 ? 0 : r).replace("-", "−");
  }
  function sig(v) { return (v > 0.0000001 ? "+" : "") + num(v); }
  function sci(v) {
    if (!isFinite(v) || v === 0) return "0";
    var e = Math.floor(Math.log10(Math.abs(v))), m = v / Math.pow(10, e);
    if (Math.abs(Math.round(m * 100) / 100) >= 10) { m /= 10; e++; }
    if (e >= -2 && e <= 4) return num(v, e >= 2 ? 1 : 3 - e > 4 ? 4 : 3 - e);
    var s = String(e).replace(/\d/g, function (d) { return "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]; }).replace("-", "⁻");
    return num(m, 2) + " × 10" + s;
  }
  function txt(x, y, s, size, fill, anchor, w) {
    return '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + (size || 13) + '" fill="' + (fill || INK) + '" text-anchor="' + (anchor || "middle") + '" font-weight="' + (w || 400) + '" font-family="Mitr,Prompt,sans-serif">' + s + "</text>";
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
  // force arrow with a label beyond the tip
  function farrow(x, y, dx, dy, label, c, w, dash) {
    var L = Math.hypot(dx, dy), s = arrow(x, y, x + dx, y + dy, c, w, dash);
    if (!label || !(L >= 3)) return s;
    var ux = dx / L, uy = dy / L, lx = x + dx + ux * 8, ly = y + dy + uy * 12 + 5, an = ux > .35 ? "start" : ux < -.35 ? "end" : "middle";
    return s + txt(lx, ly, label, 13, c, an, 500);
  }
  function rbox(x, y, w, h, fill, rx) { return '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + (rx == null ? 6 : rx) + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="2"/>'; }
  function cart(x, y, fill, w, h) { // x centre, y ground
    w = w || 60; h = h || 26;
    return rbox(x - w / 2, y - h - 8, w, h, fill, 6) + dot(x - w / 3, y - 5, 6, "#334155", INK) + dot(x + w / 3, y - 5, 6, "#334155", INK);
  }
  function nice(span, n) {
    var raw = span / (n || 5) || 1, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  function range(vals, pad, minSpan) {
    var lo = Math.min.apply(null, vals.concat([0])), hi = Math.max.apply(null, vals.concat([0]));
    var s = Math.max(hi - lo, minSpan || 2);
    if (hi - lo < s) { if (lo === 0) hi = s; else if (hi === 0) lo = -s; else { hi += s / 2; lo -= s / 2; } }
    var p = (hi - lo) * (pad == null ? .08 : pad);
    return [lo < 0 ? lo - p : lo, hi > 0 ? hi + p : hi];
  }
  function panel(o) {
    var x = o.x, y = o.y, w = o.w, h = o.h, xr = o.xr, yr = o.yr;
    var X = function (v) { return x + (v - xr[0]) / (xr[1] - xr[0]) * w; };
    var Y = function (v) { return y + h - (v - yr[0]) / (yr[1] - yr[0]) * h; };
    var g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff"/>';
    var sx = nice(xr[1] - xr[0], 5), sy = nice(yr[1] - yr[0], o.ny || 4), v;
    var y0 = Y(Math.max(yr[0], Math.min(0, yr[1])));
    for (v = Math.ceil(xr[0] / sx) * sx; v <= xr[1] + 1e-9; v += sx) {
      g += ln(X(v), y, X(v), y + h, "#E2E8F0", 1) + txt(X(v), y + h + 14, num(v), 11.5, "#475569");
    }
    for (v = Math.ceil(yr[0] / sy) * sy; v <= yr[1] + 1e-9; v += sy) {
      g += ln(x, Y(v), x + w, Y(v), "#E2E8F0", 1) + txt(x - 4, Y(v) + 4, num(v), 11.5, "#475569", "end");
    }
    g += ln(x, y, x, y + h, INK, 1.6) + ln(x, y0, x + w, y0, INK, 1.6);
    g += txt(x, y - 7, o.label, 13, o.color || INK, "start", 500) + txt(x + w, y - 7, o.xlabel || "t (s)", 11.5, "#475569", "end");
    return { g: g, X: X, Y: Y, y0: y0 };
  }
  function path(P, pts, color, w, dash) {
    if (pts.length < 2) return "";
    return '<path d="M' + pts.map(function (p) { return f1(P.X(p[0])) + " " + f1(P.Y(p[1])); }).join("L") + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function sample(f, a, b, n) { var r = [], i; n = n || 80; for (i = 0; i <= n; i++) { var t = a + (b - a) * i / n; r.push([t, f(t)]); } return r; }
  /* label placer: keeps text labels off each other, off listed boxes and off arrow shafts */
  function placer(W, H) {
    var B = [], P = []; // B: text and solid boxes (must not overlap), P: points along arrow shafts (better avoided)
    var RING = [[0, 0], [0, 19], [0, -19], [14, 0], [-14, 0], [0, 38], [0, -38], [24, 19], [-24, 19], [24, -19], [-24, -19], [0, 57], [0, -57], [40, 0], [-40, 0], [36, 38], [-36, 38], [36, -38], [-36, -38], [0, 76], [0, -76]];
    function tw(s, size) { return String(s).replace(/<[^>]*>/g, "").length * size * .56 + 4; }
    function bx(x, y, s, size, an) {
      var w = tw(s, size), x0 = an === "start" ? x : an === "end" ? x - w : x - w / 2;
      return [x0 - 2, y - size * .98, x0 + w + 2, y + size * .36];
    }
    function ov(b, c) { var a = Math.min(b[2], c[2]) - Math.max(b[0], c[0]), d = Math.min(b[3], c[3]) - Math.max(b[1], c[1]); return a > 0 && d > 0 ? a * d : 0; }
    function cost(b) {
      var k = 0;
      B.forEach(function (c) { k += 20 * ov(b, c); });
      P.forEach(function (c) { k += ov(b, c); });
      return k;
    }
    return {
      box: function (x0, y0, x1, y1) { B.push([Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)]); },
      seg: function (x1, y1, x2, y2) {
        var L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(L / 7)), i;
        for (i = 0; i <= n; i++) { var x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n; P.push([x - 2.5, y - 2.5, x + 2.5, y + 2.5]); }
      },
      label: function (x, y, s, size, fill, an, w, prefer) {
        var tries = (prefer || []).concat(RING), best = null, i;
        for (i = 0; i < tries.length; i++) {
          var X = x + tries[i][0], Y = y + tries[i][1], b = bx(X, Y, s, size, an);
          if (b[0] < 2) { X += 2 - b[0]; } if (b[2] > W - 2) { X -= b[2] - (W - 2); }
          Y = Math.max(size + 2, Math.min(H - 4, Y));
          b = bx(X, Y, s, size, an);
          var c = cost(b), k = c + i * .5; // small preference for the earlier (nearer) spots
          if (!best || k < best[3]) best = [X, Y, b, k];
          if (c === 0) break;
        }
        B.push(best[2]);
        return txt(best[0], best[1], s, size, fill, an, w);
      }
    };
  }
  function box(label, value, wide) { return '<div class="rbox' + (wide ? " wide" : "") + '"><small>' + label + "</small><b>" + value + "</b></div>"; }
  function render(svg, h, html) { svg.setAttribute("viewBox", "0 0 340 " + h); svg.innerHTML = html; }

  /* ---------- time player: ids pre+Play, pre+Zero, pre+T (range), pre+Sp (seg), pre+Tl ---------- */
  function player(pre, dur, onT) {
    var t = 0, raf = null, last = null, speed = 1;
    var bP = $(pre + "Play"), r = $(pre + "T"), lab = $(pre + "Tl");
    function paint() {
      var D = dur(); if (!(D > 0)) D = 1; if (t > D) t = D;
      r.max = D; r.value = t; if (lab) lab.textContent = "t = " + num(t) + " s";
      onT(t);
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; last = null; bP.textContent = "▶ เล่น"; }
    function step(now) {
      if (last === null) last = now;
      t += Math.min(.1, (now - last) / 1000) * speed; last = now;
      var D = dur();
      if (t >= D) { t = D; paint(); stop(); return; }
      paint(); raf = requestAnimationFrame(step);
    }
    bP.addEventListener("click", function () {
      if (raf) { stop(); return; }
      if (t >= dur() - 1e-6) t = 0;
      bP.textContent = "⏸ หยุด"; raf = requestAnimationFrame(step);
    });
    $(pre + "Zero").addEventListener("click", function () { stop(); t = 0; paint(); });
    r.addEventListener("input", function () { stop(); t = parseFloat(r.value) || 0; paint(); });
    C1.seg(pre + "Sp", function (v) { speed = parseFloat(v); });
    return { paint: paint, stop: stop, reset: function () { stop(); t = 0; paint(); }, playing: function () { return !!raf; }, set: function (v) { stop(); t = v; paint(); }, get: function () { return t; } };
  }
  function chips(id, fn) { var b = $(id); if (b) b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) fn(x.getAttribute("data-v")); }); }
  function sgn(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  function segSet(id, v) { var bs = $(id).querySelectorAll("button"); Array.prototype.forEach.call(bs, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === String(v) ? "true" : "false"); }); }

  /* 1-D motion with static + kinetic friction. o: {m, Fa(t), fs, fk, v0, D}. arrays sampled every dt */
  function run(o) {
    var dt = .005, n = Math.max(1, Math.ceil(o.D / dt)), x = 0, v = o.v0 || 0, t, i;
    var X = [0], V = [v], A = [], FR = [], FA = [];
    for (i = 0; i < n; i++) {
      t = i * dt;
      var Fa = o.Fa(t), a, f, v1, flip = false;
      if (Math.abs(v) < 1e-9) {
        if (Math.abs(Fa) <= o.fs) { a = 0; f = -Fa; v = 0; } else { a = (Fa - sgn(Fa) * o.fk) / o.m; f = -sgn(Fa) * o.fk; }
      } else { var s = sgn(v); a = (Fa - s * o.fk) / o.m; f = -s * o.fk; }
      v1 = v + a * dt;
      if (v * v1 < 0) { v1 = 0; flip = true; }
      if (flip) a = 0;
      x += (v + v1) / 2 * dt; v = v1;
      X.push(x); V.push(v); A.push(a); FR.push(f); FA.push(Fa);
    }
    A.push(A[A.length - 1] || 0); FR.push(FR[FR.length - 1] || 0); FA.push(o.Fa(n * dt));
    return { dt: dt, n: n, X: X, V: V, A: A, FR: FR, FA: FA, at: function (arr, t) { var k = Math.round(t / dt); return arr[Math.max(0, Math.min(arr.length - 1, k))]; } };
  }
  function curve(S, arr, D) { var r = [], k = Math.max(1, Math.round(D / 150 / S.dt)), i; for (i = 0; i <= S.n; i += k) r.push([i * S.dt, arr[Math.min(arr.length - 1, i)]]); r.push([S.n * S.dt, arr[Math.min(arr.length - 1, S.n)]]); return r; }

  C3.h = { placer: placer, num: num, sig: sig, sci: sci, txt: txt, ln: ln, dot: dot, arrow: arrow, farrow: farrow, rbox: rbox, cart: cart, nice: nice, range: range, panel: panel, path: path, sample: sample, box: box, render: render, player: player, chips: chips, sgn: sgn, segSet: segSet, run: run, curve: curve, f1: f1, C: { INK: INK, CW: CW, CN: CN, CF: CF, CT: CT, CR: CR, G: G } };

  /* =====================================================================
     1. force vectors (up to 4 forces)
     ===================================================================== */
  (function () {
    var svg = $("s1Svg"); if (!svg) return;
    var COL = [CF, CT, CN, CR], CX = 170, CY = 150;
    var P = [{ m: 30, a: 0 }, { m: 40, a: 90 }, { m: 0, a: 120 }, { m: 0, a: 240 }], pm = [], pa = [], K = 2.6;
    var PRE = { r34: [[30, 0], [40, 90]], opp: [[30, 0], [20, 180]], same: [[30, 0], [20, 0]], three: [[20, 0], [20, 120], [20, 240]], four: [[20, 0], [30, 90], [20, 180], [10, 270]], sixty: [[30, 0], [30, 60]], quad: [[24, 0], [18, 90], [8, 180]] };
    function net() {
      var sx = 0, sy = 0, mx = 0;
      P.forEach(function (f) { sx += f.m * Math.cos(f.a * Math.PI / 180); sy += f.m * Math.sin(f.a * Math.PI / 180); mx = Math.max(mx, f.m); });
      if (Math.abs(sx) < 1e-9) sx = 0;
      if (Math.abs(sy) < 1e-9) sy = 0;
      return { x: sx, y: sy, r: Math.hypot(sx, sy), a: ((Math.atan2(sy, sx) * 180 / Math.PI) + 360) % 360, mx: mx };
    }
    function anc(ux) { return ux > .4 ? "start" : ux < -.4 ? "end" : "middle"; }
    function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function lx_(x, an) { return an === "start" ? cl(x, 4, 268) : an === "end" ? cl(x, 72, 336) : cl(x, 38, 302); }
    function draw() {
      var R = net(), o = "", labs = [], PL = placer(340, 280);
      K = Math.min(4, 125 / Math.max(R.r, R.mx, 1));
      o += rbox(CX - 18, CY - 18, 36, 36, "#FDE68A", 8) + txt(CX, CY + 5, "วัตถุ", 12.5, INK, "middle", 500);
      PL.box(CX - 20, CY - 20, CX + 20, CY + 20); PL.box(0, 282, 340, 300);
      P.forEach(function (f, j) {
        if (f.m <= 0) return;
        var r = f.a * Math.PI / 180, ux = Math.cos(r), uy = -Math.sin(r), dx = ux * f.m * K, dy = uy * f.m * K;
        o += arrow(CX + ux * 18, CY + uy * 18, CX + dx, CY + dy, COL[j], 4);
        o += '<circle cx="' + f1(CX + dx) + '" cy="' + f1(CY + dy) + '" r="9" fill="' + COL[j] + '" opacity=".22"/>';
        PL.seg(CX + ux * 18, CY + uy * 18, CX + dx, CY + dy);
        labs.push([CX + dx + ux * 12, CY + dy + uy * 14 + 5, "F" + "₁₂₃₄"[j] + " " + num(f.m, 1) + " N", 12.5, COL[j], anc(ux)]);
      });
      if (R.r > 0.05 && $("s1Net").checked) {
        var rr = R.a * Math.PI / 180, ex = CX + Math.cos(rr) * R.r * K, ey = CY - Math.sin(rr) * R.r * K;
        o += R.r * K > 30 ? arrow(CX + Math.cos(rr) * 18, CY - Math.sin(rr) * 18, ex, ey, INK, 5, "9 5") : arrow(CX, CY, ex, ey, INK, 5, "9 5");
        PL.seg(CX + Math.cos(rr) * 18, CY - Math.sin(rr) * 18, ex, ey);
        labs.push([ex + Math.cos(rr) * 12, ey - Math.sin(rr) * 14 + 5, "ΣF " + num(R.r, 1) + " N", 13, INK, anc(Math.cos(rr))]);
      }
      if ($("s1Cmp").checked && R.r > 0.05) {
        var cx2 = CX + R.x * K, cy2 = CY - R.y * K;
        o += ln(CX, CY, cx2, CY, "#94A3B8", 1.8, "4 4") + ln(cx2, CY, cx2, cy2, "#94A3B8", 1.8, "4 4");
        labs.push([(CX + cx2) / 2, CY + (R.y >= 0 ? 30 : -18), "ΣFx " + num(R.x, 1) + " N", 12, "#475569", "middle"]);
      }
      if (R.r > 0.05 && $("s1Eq").checked) {
        var q = (R.a + 180) * Math.PI / 180, qx = CX + Math.cos(q) * R.r * K, qy = CY - Math.sin(q) * R.r * K;
        o += arrow(CX, CY, qx, qy, CW, 3, "3 4"); PL.seg(CX, CY, qx, qy);
        labs.push([qx + Math.cos(q) * 10, qy - Math.sin(q) * 12 + 5, "ทำให้สมดุล", 12, CW, anc(Math.cos(q))]);
      }
      labs.forEach(function (L) { o += PL.label(L[0], L[1], L[2], L[3], L[4], L[5], 500); });
      o += txt(10, 292, "สเกลภาพปรับอัตโนมัติ (ลูกศรยาวตามขนาดแรง)", 11.5, "#64748B", "start");
      render(svg, 300, o);
      poly(R);
      var eqv = R.r < 0.05;
      $("s1Out").innerHTML = box("ΣFx (N)", num(R.x, 2)) + box("ΣFy (N)", num(R.y, 2)) + box("ขนาด ΣF (N)", num(R.r, 2)) + box("มุมของ ΣF", eqv ? "—" : num(R.a, 1) + "°") +
        box("สถานะ", eqv ? "สมดุล (ΣF = 0)" : "ไม่สมดุล", true) + (eqv ? "" : box("แรงที่ทำให้สมดุล", num(R.r, 2) + " N ที่มุม " + num((R.a + 180) % 360, 1) + "°", true));
    }
    function poly(R) {
      var s2 = $("s1Poly"), pts = [[0, 0]], px = 0, py = 0, idx = [];
      P.forEach(function (f, j) {
        if (f.m <= 0) return;
        px += f.m * Math.cos(f.a * Math.PI / 180); py += f.m * Math.sin(f.a * Math.PI / 180); pts.push([px, py]); idx.push(j);
      });
      if (pts.length < 2) { render(s2, 200, txt(170, 100, "ยังไม่มีแรง ลองใส่ขนาดแรงมากกว่า 0", 14, "#64748B")); return; }
      var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), o = "";
      var sc = Math.min(250 / Math.max(x1 - x0, 1), 120 / Math.max(y1 - y0, 1), 6);
      var ox = 170 - (x0 + x1) / 2 * sc, oy = 100 + (y0 + y1) / 2 * sc;
      var T = function (p) { return [ox + p[0] * sc, oy - p[1] * sc]; };
      var PL = placer(340, 196), labs = [], prev = null, off = [0, 0], lastHead = null;
      for (var i = 1; i < pts.length; i++) {
        var a = T(pts[i - 1]), b = T(pts[i]), j = idx[i - 1];
        var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L];
        // an arrow that doubles back over the previous one is drawn in its own lane, joined by a dotted line
        if (prev && u[0] * prev[0] + u[1] * prev[1] < -.9) off = [off[0] - u[1] * 16, off[1] + u[0] * 16];
        var a2 = [a[0] + off[0], a[1] + off[1]], b2 = [b[0] + off[0], b[1] + off[1]];
        if (lastHead && Math.hypot(lastHead[0] - a2[0], lastHead[1] - a2[1]) > 1) o += ln(lastHead[0], lastHead[1], a2[0], a2[1], "#94A3B8", 1.6, "2 3");
        o += arrow(a2[0], a2[1], b2[0], b2[1], COL[j], 3.4);
        PL.seg(a2[0], a2[1], b2[0], b2[1]);
        labs.push([(a2[0] + b2[0]) / 2 - u[1] * 14, (a2[1] + b2[1]) / 2 + u[0] * 14 + 4, "F" + "₁₂₃₄"[j], 13, COL[j]]);
        prev = u; lastHead = b2;
      }
      var s = T(pts[0]), e = T(pts[pts.length - 1]);
      if (R.r > 0.05) {
        var L2 = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1;
        o += arrow(s[0], s[1], e[0], e[1], INK, 4.4, "8 5"); PL.seg(s[0], s[1], e[0], e[1]);
        if (lastHead && Math.hypot(lastHead[0] - e[0], lastHead[1] - e[1]) > 1) o += ln(lastHead[0], lastHead[1], e[0], e[1], "#94A3B8", 1.6, "2 3");
        if (idx.length >= 2) labs.push([(s[0] + e[0]) / 2 - (e[1] - s[1]) / L2 * 24, (s[1] + e[1]) / 2 + (e[0] - s[0]) / L2 * 24 + 4, "ΣF", 13.5, INK]);
      } else o += txt(170, 190, "วนกลับจุดเริ่ม: ΣF = 0", 13, CN, "middle", 500);
      labs.forEach(function (q) { o += PL.label(q[0], q[1], q[2], q[3], q[4], "middle", 500, [[0, 0], [0, -16], [0, 16], [18, 0], [-18, 0], [0, -30], [0, 30]]); });
      o += dot(s[0], s[1], 4.5, INK);
      render(s2, 200, o);
    }
    [0, 1, 2, 3].forEach(function (i) {
      pm[i] = C1.pair("s1m" + (i + 1), function (v) { P[i].m = v; draw(); });
      pa[i] = C1.pair("s1a" + (i + 1), function (v) { P[i].a = v; draw(); });
    });
    function load(arr) {
      [0, 1, 2, 3].forEach(function (i) { P[i].m = arr[i] ? arr[i][0] : 0; P[i].a = arr[i] ? arr[i][1] : (i === 2 ? 120 : 240); pm[i].set(P[i].m); pa[i].set(P[i].a); });
      draw();
    }
    ["s1Net", "s1Cmp", "s1Eq"].forEach(function (id) { $(id).addEventListener("change", draw); });
    chips("s1Pre", function (k) { load(PRE[k]); });
    $("s1Reset").addEventListener("click", function () { $("s1Net").checked = true; $("s1Cmp").checked = false; $("s1Eq").checked = false; load(PRE.r34); });
    C1.drag(svg, function (p) {
      var best = null, bd = 26;
      P.forEach(function (f, j) {
        if (f.m <= 0) return;
        var r = f.a * Math.PI / 180, d = Math.hypot(CX + Math.cos(r) * f.m * K - p.x, CY - Math.sin(r) * f.m * K - p.y);
        if (d < bd) { bd = d; best = j; }
      });
      return best === null ? false : { j: best };
    }, function (p, type, h) {
      var dx = p.x - CX, dy = CY - p.y, m = Math.round(Math.hypot(dx, dy) / K), a = Math.round(((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360);
      m = Math.max(1, Math.min(50, m));
      P[h.j].m = m; P[h.j].a = a; pm[h.j].set(m); pa[h.j].set(a); draw();
    });
    svg.style.touchAction = "none";
    load(PRE.r34);
  })();

  /* =====================================================================
     2. F = ma
     ===================================================================== */
  (function () {
    var svg = $("s2Svg"); if (!svg) return;
    var S = { m: 10, F: 40, mu: .2, u: 0, tp: 20, D: 8, m2: 20, two: false }, B = {}, pl, A, A2;
    var PRE = {
      light: { m: 2, F: 40, mu: 0, u: 0, tp: 20, two: false },
      heavy: { m: 20, F: 40, mu: 0, u: 0, tp: 20, two: true, m2: 2 },
      fric: { m: 10, F: 40, mu: .3, u: 0, tp: 20, two: false },
      stuck: { m: 20, F: 40, mu: .3, u: 0, tp: 20, two: false },
      release: { m: 10, F: 40, mu: .1, u: 0, tp: 3, two: false },
      brake: { m: 10, F: 0, mu: .3, u: 8, tp: 20, two: false },
      back: { m: 10, F: -40, mu: .2, u: 0, tp: 20, two: false }
    };
    function sim(m) {
      var fk = S.mu * m * G;
      return run({ m: m, Fa: function (t) { return t < S.tp ? S.F : 0; }, fs: fk, fk: fk, v0: S.u, D: S.D });
    }
    function recompute() { A = sim(S.m); A2 = S.two ? sim(S.m2) : null; }
    function dur() { return S.D; }
    function draw(t) {
      var xs = [0].concat(A.X.filter(function (_, i) { return i % 10 === 0; })), o = "";
      if (A2) xs = xs.concat(A2.X.filter(function (_, i) { return i % 10 === 0; }));
      var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs), span = Math.max(xmax - xmin, 1);
      var SX = function (x) { return 50 + (x - xmin) / span * 230; };
      var Y1 = 96, Y2 = 192, H = A2 ? 220 : 126;
      function lane(Y, col, st, mass) {
        var x = st.at(st.X, t), fr = st.at(st.FR, t), Fa = st.at(st.FA, t), cx = SX(x), s = "", k = 60 / Math.max(100, Math.abs(S.F), S.mu * Math.max(S.m, S.two ? S.m2 : 0) * G, 1);
        s += ln(10, Y, 330, Y, INK, 2.5) + cart(cx, Y, col, 58, 26) + txt(cx, Y - 21, num(mass, 1) + " kg", 12, INK, "middle", 500);
        if (Math.abs(Fa) > .01) {
          var L = Math.max(16, Math.abs(Fa) * k), sd = sgn(Fa), x0 = cx - sd * 29;
          s += arrow(x0 - sd * L, Y - 46, x0, Y - 46, CF, 4) + txt(Math.max(40, Math.min(300, x0 - sd * L / 2)), Y - 54, "F " + num(Math.abs(Fa), 0) + " N", 12, CF, "middle", 500);
        }
        if (Math.abs(fr) > .01) { var Lf = Math.max(14, Math.abs(fr) * k), sf = sgn(fr); s += arrow(cx, Y + 3, cx + sf * Lf, Y + 3, CR, 3.4) + txt(Math.max(30, Math.min(310, cx + sf * Lf / 2)), Y + 22, "f " + num(Math.abs(fr), 1) + " N", 12, CR, "middle", 500); }
        return s;
      }
      o += lane(Y1, "#FB7185", A, S.m);
      if (A2) o += lane(Y2, "#60A5FA", A2, S.m2);
      render(svg, H, o);
      graphs(t);
      var out = box("ความเร่ง a (m/s²)", num(A.at(A.A, t), 2)) + box("แรงลัพธ์ ΣF (N)", num(S.m * A.at(A.A, t), 1)) +
        box("แรงเสียดทาน f (N)", num(Math.abs(A.at(A.FR, t)), 1)) + box("ความเร็ว v (m/s)", num(A.at(A.V, t), 2)) + box("ตำแหน่ง x (m)", num(A.at(A.X, t), 2));
      if (A2) out += box("a ของคัน B (m/s²)", num(A2.at(A2.A, t), 2)) + box("v ของคัน B (m/s)", num(A2.at(A2.V, t), 2));
      var fmax = S.mu * S.m * G;
      var msg = (S.u === 0 && S.F !== 0 && Math.abs(S.F) <= fmax + 1e-9) ? "แรงผลัก " + num(Math.abs(S.F), 1) + " N ไม่เกิน fₛ,max = " + num(fmax, 1) + " N ผลักไม่ไหว รถไม่ขยับ (แรงเสียดทานสถิตหักล้างพอดี)" : "";
      $("s2Out").innerHTML = out + (msg ? '<div class="rbox wide"><small>ข้อสังเกต</small><b>' + msg + "</b></div>" : "");
    }
    function graphs(t) {
      var g = $("s2G"), D = S.D, o = "", xr = [0, D], cols = ["#D9485F", "#2457c5"], list = [A].concat(A2 ? [A2] : []);
      [["x (m)", "X", CT], ["v (m/s)", "V", CN], ["a (m/s²)", "A", "#c0336f"]].forEach(function (d, i) {
        var vals = []; list.forEach(function (st) { vals = vals.concat(st[d[1]].filter(function (_, k) { return k % 25 === 0; })); });
        var y0 = 26 + i * 138, P = panel({ x: 46, y: y0, w: 276, h: 96, xr: xr, yr: range(vals, .12, d[1] === "A" ? 2 : 1), label: d[0], color: d[2], ny: 3 });
        o += P.g;
        list.forEach(function (st, j) { o += path(P, curve(st, st[d[1]], D), cols[j], 3) + dot(P.X(t), P.Y(st.at(st[d[1]], t)), 5, cols[j]); });
        o += ln(P.X(t), y0, P.X(t), y0 + 96, "#94A3B8", 1.4, "4 4");
      });
      if (A2) o += txt(170, 434, "แดง = คัน A · น้ำเงิน = คัน B", 12, INK);
      render(g, A2 ? 442 : 424, o);
    }
    function sync() { recompute(); pl.paint(); }
    function set(k, v) { S[k] = v; sync(); }
    B.m = C1.pair("s2m", function (v) { set("m", v); });
    B.F = C1.pair("s2F", function (v) { set("F", v); });
    B.mu = C1.pair("s2mu", function (v) { set("mu", v); });
    B.u = C1.pair("s2u", function (v) { set("u", v); });
    B.tp = C1.pair("s2tp", function (v) { set("tp", v); });
    B.D = C1.pair("s2D", function (v) { set("D", v); });
    B.m2 = C1.pair("s2m2", function (v) { set("m2", v); });
    $("s2Two").addEventListener("change", function () { S.two = this.checked; sync(); });
    pl = player("s2", dur, draw);
    function load(p) {
      var k; for (k in p) S[k] = p[k];
      B.m.set(S.m); B.F.set(S.F); B.mu.set(S.mu); B.u.set(S.u); B.tp.set(S.tp); B.m2.set(S.m2); $("s2Two").checked = S.two; recompute(); pl.reset();
    }
    chips("s2Pre", function (k) { load(PRE[k]); });
    $("s2Reset").addEventListener("click", function () { S.D = 8; B.D.set(8); load({ m: 10, F: 40, mu: .2, u: 0, tp: 20, two: false, m2: 20 }); });
    recompute(); pl.paint();
  })();

  /* =====================================================================
     3. static and kinetic friction (force ramp)
     ===================================================================== */
  (function () {
    var svg = $("s3Svg"); if (!svg) return;
    var S = { m: 20, us: .5, uk: .3, rate: 20, pol: "keep" }, B = {}, pl, A, t0, D, fsm, fkk;
    var SURF = { ice: [.1, .05], wood: [.5, .3], rubber: [.9, .7], carpet: [.65, .45] };
    function recompute() {
      var N = S.m * G; fsm = S.us * N; fkk = S.uk * N; t0 = fsm / S.rate;
      D = Math.min(60, Math.max(6, t0 + 6));
      var tr = t0 + 1;
      var Fa = function (t) {
        if (S.pol === "keep") return S.rate * t;
        if (S.pol === "hold") return S.rate * Math.min(t, t0 + 1e-6);
        return t <= tr ? S.rate * t : 0;
      };
      A = run({ m: S.m, Fa: Fa, fs: fsm, fk: fkk, v0: 0, D: D });
    }
    function dur() { return D; }
    function draw(t) {
      var N = S.m * G, v = A.at(A.V, t), x = A.at(A.X, t), fr = A.at(A.FR, t), Fa = A.at(A.FA, t), a = A.at(A.A, t);
      var moving = Math.abs(v) > 1e-6, xmax = Math.max(A.X[A.X.length - 1], 1), cx = 90 + Math.min(1, Math.max(0, x / xmax)) * 170, Y = 104, o = "";
      o += ln(10, Y, 330, Y, INK, 2.5);
      o += rbox(cx - 28, Y - 44, 56, 40, moving ? "#FDBA74" : "#FDE68A", 6) + txt(cx, Y - 19, num(S.m, 1) + " kg", 12.5, INK, "middle", 500);
      var k = 70 / Math.max(fsm, Fa, 1), LF = Math.max(14, Fa * k), Lf = Math.max(14, Math.abs(fr) * k);
      if (Fa > .05) o += arrow(cx - 28 - LF, Y - 24, cx - 28, Y - 24, CF, 4.4) + txt(Math.max(40, cx - 28 - LF / 2), Y - 54, "F " + num(Fa, 1) + " N", 12.5, CF, "middle", 500);
      if (Math.abs(fr) > .05) o += arrow(cx, Y + 5, cx + sgn(fr) * Lf, Y + 5, CR, 4.4) + txt(Math.max(34, Math.min(306, cx + sgn(fr) * Lf / 2)), Y + 24, "f " + num(Math.abs(fr), 1) + " N", 12.5, CR, "middle", 500);
      o += txt(170, 22, moving ? "กำลังไถล: แรงเสียดทานจลน์" : "ยังนิ่ง: แรงเสียดทานสถิตเท่ากับ F", 14, moving ? CR : CN, "middle", 500);
      render(svg, 136, o);
      graph(t);
      $("s3Out").innerHTML = box("แรงแนวฉาก N (N)", num(N, 1)) + box("fₛ,max = μₛN (N)", num(fsm, 1)) + box("fₖ = μₖN (N)", num(fkk, 1)) + box("แรงผลัก F (N)", num(Fa, 1)) +
        box("แรงเสียดทาน f (N)", num(Math.abs(fr), 1)) + box("ความเร่ง a (m/s²)", num(a, 2)) + box("ความเร็ว v (m/s)", num(v, 2)) +
        box("เริ่มไถลที่เวลา", t0 < 60 ? num(t0, 2) + " s" : "เกิน 60 s");
      $("s3Msg").textContent = t0 >= 60 ? "ผลักช้าเกินไป ใน 60 วินาทียังไม่ถึงจุดไถล ลองเพิ่มอัตราเพิ่มแรง" : "";
    }
    function graph(t) {
      var g = $("s3G"), o = "", fr = A.FR.map(Math.abs), top = Math.max(fsm, A.FA[A.FA.length - 1] || 0, 1);
      var P1 = panel({ x: 46, y: 26, w: 276, h: 112, xr: [0, D], yr: [0, top * 1.12], label: "แรง (N)", color: INK, ny: 4 });
      o += P1.g + ln(46, P1.Y(fsm), 322, P1.Y(fsm), CW, 1.6, "6 4") + txt(318, Math.min(116, Math.max(40, P1.Y(fsm) - 4)), "fₛ,max", 11.5, CW, "end", 500);
      o += ln(46, P1.Y(fkk), 322, P1.Y(fkk), "#94A3B8", 1.6, "3 4") + txt(318, Math.min(133, Math.max(P1.Y(fkk) + 14, Math.min(116, Math.max(40, P1.Y(fsm) - 4)) + 17)), "fₖ", 11.5, "#64748B", "end", 500);
      o += path(P1, curve(A, A.FA, D), CF, 3) + path(P1, curve(A, fr, D), CR, 3.4);
      o += dot(P1.X(t), P1.Y(Math.abs(A.at(A.FR, t))), 5, CR) + dot(P1.X(t), P1.Y(A.at(A.FA, t)), 5, CF) + ln(P1.X(t), 26, P1.X(t), 138, "#94A3B8", 1.4, "4 4");
      o += txt(46, 168, "ส้ม = แรงผลัก F", 12, CF, "start", 500) + txt(330, 168, "แดง = แรงเสียดทาน f", 12, CR, "end", 500);
      var P2 = panel({ x: 46, y: 204, w: 276, h: 84, xr: [0, D], yr: range(A.V.filter(function (_, i) { return i % 20 === 0; }), .12, 1), label: "ความเร็ว v (m/s)", color: CN, ny: 3 });
      o += P2.g + path(P2, curve(A, A.V, D), CN, 3) + dot(P2.X(t), P2.Y(A.at(A.V, t)), 5, CN) + ln(P2.X(t), 204, P2.X(t), 288, "#94A3B8", 1.4, "4 4");
      render(g, 312, o);
    }
    function sync() { recompute(); pl.paint(); }
    B.m = C1.pair("s3m", function (v) { S.m = v; sync(); });
    B.us = C1.pair("s3us", function (v) { S.us = v; if (S.uk > v) { S.uk = v; B.uk.set(v); } sync(); });
    B.uk = C1.pair("s3uk", function (v) { if (v > S.us) { v = S.us; B.uk.set(v); } S.uk = v; sync(); });
    B.rate = C1.pair("s3r", function (v) { S.rate = v; sync(); });
    C1.seg("s3Pol", function (v) { S.pol = v; sync(); });
    pl = player("s3", dur, draw);
    function surf(k) { var s = SURF[k]; S.us = s[0]; S.uk = s[1]; B.us.set(s[0]); B.uk.set(s[1]); recompute(); pl.reset(); }
    chips("s3Pre", surf);
    $("s3Reset").addEventListener("click", function () { S.m = 20; B.m.set(20); S.rate = 20; B.rate.set(20); S.pol = "keep"; segSet("s3Pol", "keep"); surf("wood"); });
    recompute(); pl.paint();
  })();

  /* =====================================================================
     4. inclined plane
     ===================================================================== */
  (function () {
    var svg = $("s4Svg"); if (!svg) return;
    var S = { th: 30, m: 5, us: .5, uk: .3, F: 0 }, B = {}, pl, R;
    var PRE = { smooth: { th: 30, m: 5, us: 0, uk: 0, F: 0 }, wood: { th: 37, m: 8, us: .4, uk: .25, F: 0 }, edge: { th: 30, m: 5, us: .6, uk: .5, F: 0 }, steep: { th: 60, m: 5, us: .5, uk: .3, F: 0 }, pull: { th: 30, m: 20, us: .3, uk: .2, F: 160 } };
    function calc() {
      var t = S.th * Math.PI / 180, W = S.m * G, Wp = W * Math.sin(t), N = W * Math.cos(t), fs = S.us * N, fk = S.uk * N, Dn = Wp - S.F, r = { Wp: Wp, N: N, fs: fs, fk: fk, Dn: Dn, W: W };
      if (Math.abs(Dn) <= fs + 1e-9) { r.slide = 0; r.a = 0; r.f = Dn; } // friction (up slope positive) balances
      else { r.slide = sgn(Dn); r.a = (Dn - r.slide * fk) / S.m; r.f = r.slide * fk; } // a: down-slope positive
      r.thc = Math.atan(S.us) * 180 / Math.PI;
      r.dur = r.slide ? Math.min(8, Math.sqrt(2 * 3 / Math.max(Math.abs(r.a), 1e-6))) : 3;
      if (!isFinite(r.dur) || r.dur <= 0) r.dur = 3;
      return r;
    }
    function dur() { return R.dur; }
    function draw(t) {
      var th = S.th * Math.PI / 180, ux = Math.cos(th), uy = -Math.sin(th), nx = -Math.sin(th), ny = -Math.cos(th), Sx = 46, L = 250, o = "";
      // the picture height follows the angle only (not time), so the page does not jump while the box slides
      var hiS = L - 40, reach = 62 + 26;
      var top = Math.min(-L * Math.sin(th) - 8, -hiS * Math.sin(th) - 20 * Math.cos(th) - Math.max(reach, 34));
      var Sy = Math.max(120, Math.round(34 - top)), H = Math.round(Math.max(Sy + 34, Sy - 70 * Math.sin(th) - 20 * Math.cos(th) + 62 + 26));
      var ex = Sx + L * ux, ey = Sy + L * uy;
      o += '<path d="M' + Sx + " " + Sy + " L" + f1(ex) + " " + Sy + " L" + f1(ex) + " " + f1(ey) + 'Z" fill="#EBD9BC" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
      var ar = 46; o += '<path d="M' + (Sx + ar) + " " + Sy + " A" + ar + " " + ar + " 0 0 0 " + f1(Sx + ar * Math.cos(th)) + " " + f1(Sy - ar * Math.sin(th)) + '" fill="none" stroke="' + INK + '" stroke-width="1.8"/>' + txt(Sx + 190, Sy + 20, "θ = " + num(S.th, 0) + "°", 13, INK, "start", 500);
      var d = R.slide ? .5 * R.a * t * t : 0, pxm = 80 / 3; d = Math.max(-3, Math.min(3, d));
      var s = Math.max(70, Math.min(hiS, 125 - d * pxm));
      var bx = Sx + s * ux + nx * 20, by = Sy + s * uy + ny * 20;
      o += '<g transform="translate(' + f1(bx) + " " + f1(by) + ") rotate(" + f1(-S.th) + ')"><rect x="-24" y="-20" width="48" height="40" rx="6" fill="#FCD34D" stroke="' + INK + '" stroke-width="2"/></g>';
      var sc = 62 / Math.max(R.W, Math.abs(S.F), 1), PL = placer(340, H), labs = [];
      PL.box(bx - 23, by - 10, bx + 23, by + 10); PL.box(0, 0, 300, 24); PL.box(Sx + 186, Sy + 6, Sx + 250, Sy + 26);
      function fa(x, y, dx, dy, lab, c) {
        var Lf = Math.hypot(dx, dy);
        if (!(Lf >= 3)) return "";
        PL.seg(x, y, x + dx, y + dy);
        var qx = dx / Lf, qy = dy / Lf;
        labs.push([x + dx + qx * 9, y + dy + qy * 13 + 5, lab, c, qx > .35 ? "start" : qx < -.35 ? "end" : "middle"]);
        return arrow(x, y, x + dx, y + dy, c, 3.8);
      }
      o += fa(bx, by, 0, R.W * sc, "W", CW) + fa(bx, by, nx * R.N * sc, ny * R.N * sc, "N", CN);
      var fx = Sx + s * ux, fy = Sy + s * uy;
      if (Math.abs(R.f) > .05) o += fa(fx, fy, ux * R.f * sc, uy * R.f * sc, "f", CR);
      if (Math.abs(S.F) > .05) o += fa(bx + nx * 14, by + ny * 14, ux * S.F * sc, uy * S.F * sc, "F", CF);
      if ($("s4Cmp").checked) {
        o += arrow(bx, by, bx - ux * R.Wp * sc, by - uy * R.Wp * sc, CW, 2.4, "5 4") + arrow(bx, by, bx - nx * R.N * sc, by - ny * R.N * sc, CW, 2.4, "5 4");
        PL.seg(bx, by, bx - ux * R.Wp * sc, by - uy * R.Wp * sc); PL.seg(bx, by, bx - nx * R.N * sc, by - ny * R.N * sc);
      }
      o += rbox(bx - 23, by - 10, 46, 20, "#fff", 6) + txt(bx, by + 4.5, num(S.m, 1) + " kg", 12, INK, "middle", 500);
      labs.forEach(function (q) { o += PL.label(q[0], q[1], q[2], 14, q[3], q[4], 600, [[0, 0], [10, 0], [-10, 0], [0, -15], [0, 15], [16, -10], [-16, -10], [16, 12], [-16, 12], [0, -28], [0, 28]]); });
      o += txt(10, 18, R.slide === 0 ? "นิ่งอยู่ (แรงเสียดทานสถิตรับไหว)" : R.slide > 0 ? "ไถลลงตามพื้นเอียง" : "ไถลขึ้นตามพื้นเอียง", 13.5, R.slide ? CR : CN, "start", 500);
      render(svg, H, o);
      graph();
      var net = R.slide ? S.m * R.a : 0;
      $("s4Out").innerHTML = box("mg sinθ ลงตามพื้นเอียง (N)", num(R.Wp, 1)) + box("N = mg cosθ (N)", num(R.N, 1)) + box("fₛ,max (N)", num(R.fs, 1)) + box("แรงเสียดทานตอนนี้ (N)", num(Math.abs(R.f), 1)) +
        box("แรงลัพธ์ตามพื้นเอียง (N)", num(net, 1)) + box("ความเร่ง a (m/s²)", num(R.a, 2)) + box("มุมวิกฤติ θc = tan⁻¹μₛ", num(R.thc, 1) + "°") + box("ระยะที่เคลื่อน (m)", num(Math.abs(d), 2));
    }
    function graph() {
      var g = $("s4G"), W = R.W, o = "", P = panel({ x: 46, y: 26, w: 276, h: 130, xr: [0, 90], yr: [0, Math.max(W * 1.1, 1)], label: "แรงตามพื้นเอียง (N)", color: INK, xlabel: "θ (องศา)", ny: 4 });
      o += P.g + path(P, sample(function (a) { return W * Math.sin(a * Math.PI / 180); }, 0, 90, 90), CW, 3) + path(P, sample(function (a) { return S.us * W * Math.cos(a * Math.PI / 180); }, 0, 90, 90), CR, 3);
      var cx = P.X(Math.min(90, S.th)); o += ln(cx, 26, cx, 156, "#94A3B8", 1.6, "4 4");
      if (R.thc < 90) o += dot(P.X(R.thc), P.Y(W * Math.sin(R.thc * Math.PI / 180)), 5, INK) + txt(Math.min(290, P.X(R.thc) + 8), P.Y(W * Math.sin(R.thc * Math.PI / 180)) + 18, "θc " + num(R.thc, 1) + "°", 12, INK, "start", 500);
      o += txt(46, 194, "ม่วง = mg sinθ (ดึงลง)", 12, CW, "start", 500) + txt(46, 212, "แดง = μₛ mg cosθ (เสียดทานสูงสุด)", 12, CR, "start", 500);
      render(g, 224, o);
    }
    function sync() { R = calc(); pl.reset(); }
    B.th = C1.pair("s4th", function (v) { S.th = v; sync(); });
    B.m = C1.pair("s4m", function (v) { S.m = v; sync(); });
    B.us = C1.pair("s4us", function (v) { S.us = v; if (S.uk > v) { S.uk = v; B.uk.set(v); } sync(); });
    B.uk = C1.pair("s4uk", function (v) { if (v > S.us) { v = S.us; B.uk.set(v); } S.uk = v; sync(); });
    B.F = C1.pair("s4F", function (v) { S.F = v; sync(); });
    $("s4Cmp").addEventListener("change", function () { pl.paint(); });
    R = calc();
    pl = player("s4", dur, draw);
    function load(p) { var k; for (k in p) S[k] = p[k]; B.th.set(S.th); B.m.set(S.m); B.us.set(S.us); B.uk.set(S.uk); B.F.set(S.F); R = calc(); pl.reset(); }
    chips("s4Pre", function (k) { load(PRE[k]); });
    $("s4Reset").addEventListener("click", function () { $("s4Cmp").checked = true; load({ th: 30, m: 5, us: .5, uk: .3, F: 0 }); });
    pl.paint();
  })();
})();
