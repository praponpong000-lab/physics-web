/* M.4 chapter 2 simulations 1-4. Needs ch01-lib.js (C1). Exposes window.C2 for ch02-sim2.js. */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$;
  var C2 = window.C2 = {};
  var INK = "#0F172A", CX = "#2457c5", CV = "#0d8458", CA = "#c0336f", CP = "#D9485F";

  /* ---------- drawing ---------- */
  function f1(n) { return (Math.round(n * 10) / 10); }
  function num(v, d) {
    if (!isFinite(v)) return "—";
    var p = Math.pow(10, d == null ? 2 : d), r = Math.round(v * p) / p;
    return String(r === 0 ? 0 : r).replace("-", "−");
  }
  function sig(v) { return (v > 0 ? "+" : "") + num(v); }
  function txt(x, y, s, size, fill, anchor, w) {
    return '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + (size || 13) + '" fill="' + (fill || INK) + '" text-anchor="' + (anchor || "middle") + '" font-weight="' + (w || 400) + '" font-family="Mitr,Prompt,sans-serif">' + s + "</text>";
  }
  function ln(x1, y1, x2, y2, c, w, dash) {
    return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + (c || INK) + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function dot(x, y, r, fill, stroke) { return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="' + fill + '" stroke="' + (stroke || "#fff") + '" stroke-width="2"/>'; }
  function arrow(x1, y1, x2, y2, c, w) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    if (L < 3) return "";
    var h = Math.min(9, L * .6), ux = dx / L, uy = dy / L, bx = x2 - h * ux, by = y2 - h * uy;
    return ln(x1, y1, bx, by, c, w || 3) + '<path d="M' + f1(x2) + " " + f1(y2) + "L" + f1(bx - uy * h * .55) + " " + f1(by + ux * h * .55) + "L" + f1(bx + uy * h * .55) + " " + f1(by - ux * h * .55) + 'Z" fill="' + c + '"/>';
  }
  function car(x, y, color, flip, s) {
    s = s || 1;
    return '<g transform="translate(' + f1(x) + " " + f1(y) + ") scale(" + (flip ? -s : s) + " " + s + ')"><path d="M-24 -8 q0 -8 8 -9 l7 -10 q2 -3 6 -3 h12 q4 0 7 4 l6 9 q9 1 9 9 v3 h-55z" fill="' + color + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/><path d="M-6 -25 h8 v9 h-14z M6 -25 h3 l6 9 h-9z" fill="#E0F2FE" stroke="' + INK + '" stroke-width="1.4"/><circle cx="-13" cy="-4" r="6" fill="#334155" stroke="' + INK + '" stroke-width="1.6"/><circle cx="17" cy="-4" r="6" fill="#334155" stroke="' + INK + '" stroke-width="1.6"/></g>';
  }
  function person(x, y, color) {
    return '<g transform="translate(' + f1(x) + " " + f1(y) + ')" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"><circle cx="0" cy="-33" r="8" fill="#FDE1C4"/><path d="M-7 -24 h14 l2 14 h-18z" fill="' + color + '"/><path d="M-4 -10 l-4 10 M4 -10 l4 10 M-8 -21 l-6 8 M8 -21 l6 8" fill="none"/></g>';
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
  // graph panel inside an svg. returns {g: markup, X, Y}
  function panel(o) {
    var x = o.x, y = o.y, w = o.w, h = o.h, xr = o.xr, yr = o.yr;
    var X = function (v) { return x + (v - xr[0]) / (xr[1] - xr[0]) * w; };
    var Y = function (v) { return y + h - (v - yr[0]) / (yr[1] - yr[0]) * h; };
    var g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff"/>';
    var sx = nice(xr[1] - xr[0], 5), sy = nice(yr[1] - yr[0], o.ny || 4), v;
    var y0 = Y(Math.max(yr[0], Math.min(0, yr[1])));
    for (v = Math.ceil(xr[0] / sx) * sx; v <= xr[1] + 1e-9; v += sx) {
      g += ln(X(v), y, X(v), y + h, "#E2E8F0", 1);
      if (Math.abs(v) > 1e-9 || !o.hideZeroX) g += txt(X(v), y + h + 13, num(v), 11, "#475569");
    }
    for (v = Math.ceil(yr[0] / sy) * sy; v <= yr[1] + 1e-9; v += sy) {
      g += ln(x, Y(v), x + w, Y(v), "#E2E8F0", 1) + txt(x - 4, Y(v) + 4, num(v), 11, "#475569", "end");
    }
    g += ln(x, y, x, y + h, INK, 1.6) + ln(x, y0, x + w, y0, INK, 1.6);
    g += txt(x, y - 6, o.label, 13, o.color || INK, "start", 500) + txt(x + w, y - 6, o.xlabel || "t (s)", 11.5, "#475569", "end");
    return { g: g, X: X, Y: Y, y0: y0 };
  }
  function path(P, pts, color, w, dash) {
    if (pts.length < 2) return "";
    return '<path d="M' + pts.map(function (p) { return f1(P.X(p[0])) + " " + f1(P.Y(p[1])); }).join("L") + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function area(P, pts, fill) {
    if (pts.length < 2) return "";
    var d = "M" + f1(P.X(pts[0][0])) + " " + f1(P.y0);
    pts.forEach(function (p) { d += "L" + f1(P.X(p[0])) + " " + f1(P.Y(p[1])); });
    return '<path d="' + d + "L" + f1(P.X(pts[pts.length - 1][0])) + " " + f1(P.y0) + 'Z" fill="' + fill + '" opacity=".65"/>';
  }
  function sample(f, a, b, n) { var r = [], i; n = n || 80; for (i = 0; i <= n; i++) { var t = a + (b - a) * i / n; r.push([t, f(t)]); } return r; }
  function box(label, value, wide) { return '<div class="rbox' + (wide ? " wide" : "") + '"><small>' + label + "</small><b>" + value + "</b></div>"; }
  function render(svg, h, html) { svg.setAttribute("viewBox", "0 0 340 " + h); svg.innerHTML = html; }

  /* ---------- time player: ids pre+Play, pre+Zero, pre+T (range), pre+Sp (seg), pre+Tl ---------- */
  function player(pre, dur, onT) {
    var t = 0, raf = null, last = null, speed = 1;
    var bP = $(pre + "Play"), r = $(pre + "T"), lab = $(pre + "Tl");
    function paint() {
      var D = dur(); if (t > D) t = D;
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
    r.addEventListener("input", function () { stop(); t = parseFloat(r.value); paint(); });
    C1.seg(pre + "Sp", function (v) { speed = parseFloat(v); });
    return { paint: paint, stop: stop, reset: function () { stop(); t = 0; paint(); }, playing: function () { return !!raf; }, set: function (v) { stop(); t = v; paint(); } };
  }
  function chips(id, fn) { var b = $(id); b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) fn(x.getAttribute("data-v")); }); }
  function pairs(map, on) { var o = {}; Object.keys(map).forEach(function (k) { o[k] = C1.pair(map[k], function () { on(k); }); }); return o; }

  C2.h = { num: num, sig: sig, txt: txt, ln: ln, dot: dot, arrow: arrow, car: car, person: person, nice: nice, range: range, panel: panel, path: path, area: area, sample: sample, box: box, render: render, player: player, chips: chips, pairs: pairs, f1: f1, colors: { INK: INK, CX: CX, CV: CV, CA: CA, CP: CP } };

  /* =====================================================================
     1. distance vs displacement (1D line or 2D map)
     ===================================================================== */
  (function () {
    var svg = $("s1Svg"); if (!svg) return;
    var mode = "1", p1 = [[0, 0], [8, 0], [3, 0]], p2 = [[-6, -4], [6, -4], [6, 5]], showVec = true;
    var tot = C1.pair("s1D", function () { pl.paint(); });
    function pts() { return mode === "1" ? p1 : p2; }
    function lens() { var a = pts(), L = [0], i; for (i = 1; i < a.length; i++) L.push(L[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])); return L; }
    function at(frac) {
      var a = pts(), L = lens(), d = frac * L[L.length - 1], i;
      for (i = 1; i < a.length; i++) if (d <= L[i] + 1e-9 && L[i] > L[i - 1]) {
        var k = (d - L[i - 1]) / (L[i] - L[i - 1]);
        return { x: a[i - 1][0] + k * (a[i][0] - a[i - 1][0]), y: a[i - 1][1] + k * (a[i][1] - a[i - 1][1]), d: d, i: i };
      }
      return { x: a[a.length - 1][0], y: a[a.length - 1][1], d: d, i: a.length - 1 };
    }
    var X1 = function (v) { return 170 + v * 7.7; }, X2 = function (v) { return 170 + v * 15; }, Y2 = function (v) { return 165 - v * 15; };
    function draw(t) {
      var a = pts(), D = tot.get(), frac = D ? t / D : 0, c = at(frac), o = "", i, s = a[0], e = a[a.length - 1], L = lens(), dist = L[L.length - 1];
      var h;
      if (mode === "1") {
        h = 230;
        o += ln(8, 150, 332, 150, INK, 2);
        for (i = -20; i <= 20; i += 2) o += ln(X1(i), 145, X1(i), 155, INK, 1.4) + (i % 4 === 0 ? txt(X1(i), 170, num(i), 11.5) : "");
        o += txt(332, 188, "x (m)", 11.5, "#475569", "end");
        var cols = [CP, "#EA580C", "#7C3AED", "#0891B2", "#CA8A04"];
        for (i = 1; i < a.length; i++) {
          var yy = Math.max(14, 100 - (i - 1) * 18);
          o += arrow(X1(a[i - 1][0]), yy, X1(a[i][0]), yy, cols[(i - 1) % 5], 3) + ln(X1(a[i][0]), yy, X1(a[i][0]), 150, "#CBD5E1", 1, "3 4");
        }
        a.forEach(function (p, k) { o += dot(X1(p[0]), 150, 6, k === 0 ? "#60A5FA" : k === a.length - 1 ? "#34D399" : "#FBBF24", INK); });
        o += person(X1(c.x), 148, "#FF7A8A");
        if (showVec && a.length > 1) o += arrow(X1(s[0]), 205, X1(e[0]), 205, CX, 4.5) + txt(170, 224, "การกระจัด " + sig(e[0] - s[0]) + " m", 14, CX, "middle", 500);
      } else {
        h = 330;
        for (i = -10; i <= 10; i++) o += ln(X2(i), Y2(-10), X2(i), Y2(10), "#E2E8F0", 1) + ln(X2(-10), Y2(i), X2(10), Y2(i), "#E2E8F0", 1);
        o += ln(X2(-10), Y2(0), X2(10), Y2(0), "#64748B", 1.6) + ln(X2(0), Y2(-10), X2(0), Y2(10), "#64748B", 1.6);
        o += txt(X2(10), Y2(0) - 6, "ตะวันออก", 11.5, "#475569", "end") + txt(X2(0) + 6, Y2(10) + 12, "เหนือ", 11.5, "#475569", "start");
        for (i = 1; i < a.length; i++) o += arrow(X2(a[i - 1][0]), Y2(a[i - 1][1]), X2(a[i][0]), Y2(a[i][1]), CP, 3);
        if (showVec && a.length > 1) o += arrow(X2(s[0]), Y2(s[1]), X2(e[0]), Y2(e[1]), CX, 4);
        a.forEach(function (p, k) { o += dot(X2(p[0]), Y2(p[1]), 6, k === 0 ? "#60A5FA" : k === a.length - 1 ? "#34D399" : "#FBBF24", INK); });
        o += dot(X2(c.x), Y2(c.y), 8, "#FF7A8A", INK);
      }
      render(svg, h, o);
      var dx = e[0] - s[0], dy = e[1] - s[1], dm = Math.hypot(dx, dy);
      var dirs = "";
      if (mode === "1") dirs = dx > 0 ? "ไปทางบวก" : dx < 0 ? "ไปทางลบ" : "กลับจุดเดิม";
      else if (dm > 1e-9) dirs = "มุม " + num(Math.atan2(dy, dx) * 180 / Math.PI, 1) + "° วัดจากตะวันออก (ทวนเข็ม)";
      else dirs = "กลับจุดเดิม";
      $("s1Out").innerHTML = box("ระยะทาง (สเกลาร์)", num(dist) + " m") + box("การกระจัด (เวกเตอร์)", (mode === "1" ? sig(dx) : num(dm)) + " m · " + dirs) +
        box("อัตราเร็วเฉลี่ย", num(dist / D) + " m/s") + box("ความเร็วเฉลี่ย", (mode === "1" ? sig(dx / D) : num(dm / D)) + " m/s") +
        box("ตอนนี้เดินไปแล้ว", num(c.d) + " m จากทั้งหมด " + num(dist) + " m", true);
      $("s1List").textContent = a.map(function (p) { return mode === "1" ? num(p[0]) : "(" + num(p[0]) + ", " + num(p[1]) + ")"; }).join(" → ");
    }
    var pl = player("s1", function () { return tot.get(); }, draw);
    function add(x, y) {
      var a = pts(); if (a.length >= 8) { $("s1Msg").textContent = "เพิ่มได้สูงสุด 8 จุด กดย้อนหรือล้างก่อน"; return; }
      $("s1Msg").textContent = "";
      var lim = mode === "1" ? 20 : 10;
      a.push([C1.clamp(Math.round(x), -lim, lim), C1.clamp(Math.round(y), -10, 10)]); pl.paint();
    }
    svg.addEventListener("click", function (ev) {
      var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      var x = (ev.clientX - r.left) / r.width * vb.width, y = (ev.clientY - r.top) / r.height * vb.height;
      pl.stop();
      if (mode === "1") add((x - 170) / 7.7, 0); else add((x - 170) / 15, (165 - y) / 15);
    });
    function setMode(m) { mode = m; $("s1Yw").hidden = m === "1"; pl.reset(); }
    C1.seg("s1Mode", setMode);
    $("s1Add").addEventListener("click", function () {
      var x = parseFloat($("s1X").value), y = parseFloat($("s1Y").value);
      if (isFinite(x)) add(x, isFinite(y) ? y : 0);
    });
    $("s1Undo").addEventListener("click", function () { if (pts().length > 1) pts().pop(); pl.reset(); });
    $("s1Clear").addEventListener("click", function () { pts().length = 1; pl.reset(); });
    $("s1Vec").addEventListener("change", function () { showVec = this.checked; pl.paint(); });
    chips("s1Pre", function (v) {
      var P = { go: [1, [[-8, 0], [12, 0]]], back: [1, [[0, 0], [10, 0], [-6, 0]]], home: [1, [[-4, 0], [12, 0], [-4, 0]]], zig: [1, [[0, 0], [6, 0], [-6, 0], [14, 0], [4, 0]]],
        corner: [2, [[-6, -4], [6, -4], [6, 5]]], square: [2, [[-5, -5], [5, -5], [5, 5], [-5, 5], [-5, -5]]], tri: [2, [[-8, -3], [0, 3], [8, -3]]] }[v];
      var copy = P[1].map(function (q) { return q.slice(); });
      if (P[0] === 1) p1 = copy; else p2 = copy;
      mode = String(P[0]); $("s1Yw").hidden = mode === "1";
      Array.prototype.forEach.call($("s1Mode").children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === mode); });
      pl.reset(); pl.set(tot.get());
    });
    $("s1Reset").addEventListener("click", function () {
      p1 = [[0, 0], [8, 0], [3, 0]]; p2 = [[-6, -4], [6, -4], [6, 5]]; tot.set(10); $("s1Vec").checked = showVec = true; pl.set(10);
    });
    pl.set(tot.get());
  })();

  /* =====================================================================
     2. car with x-t, v-t, a-t graphs (two acceleration phases)
     ===================================================================== */
  (function () {
    var svg = $("s2Svg"), gs = $("s2G"); if (!svg) return;
    var def = { x0: 0, u: 4, a1: 2, t1: 4, a2: -3, T: 10 };
    var P = pairs({ x0: "s2x", u: "s2u", a1: "s2a", t1: "s2s", a2: "s2b", T: "s2D" }, changed);
    function v() { var o = {}; Object.keys(P).forEach(function (k) { o[k] = P[k].get(); }); o.t1 = Math.min(o.t1, o.T); return o; }
    function state(p, t) {
      if (t <= p.t1) return { a: p.a1, v: p.u + p.a1 * t, x: p.x0 + p.u * t + .5 * p.a1 * t * t };
      var v1 = p.u + p.a1 * p.t1, x1 = p.x0 + p.u * p.t1 + .5 * p.a1 * p.t1 * p.t1, d = t - p.t1;
      return { a: p.a2, v: v1 + p.a2 * d, x: x1 + v1 * d + .5 * p.a2 * d * d };
    }
    var cache;
    function prep() {
      var p = v(), N = 240, xs = [], vs = [], i, dist = [0], prev = null;
      for (i = 0; i <= N; i++) {
        var t = p.T * i / N, s = state(p, t);
        xs.push([t, s.x]); vs.push([t, s.v]);
        if (prev !== null) dist.push(dist[i - 1] + Math.abs(s.x - prev)); prev = s.x;
      }
      var as = [[0, p.a1], [p.t1, p.a1], [p.t1, p.a2], [p.T, p.a2]];
      cache = { p: p, xs: xs, vs: vs, as: as, dist: dist, xr: range(xs.map(function (q) { return q[1]; }), .08, 10), vr: range(vs.map(function (q) { return q[1]; }), .1, 4), ar: range([p.a1, p.a2], .15, 2) };
    }
    function draw(t) {
      var c = cache, p = c.p, s = state(p, t), o = "";
      var lo = c.xr[0], hi = c.xr[1], RX = function (x) { return 30 + (x - lo) / (hi - lo) * 280; };
      o += '<rect x="0" y="74" width="340" height="22" fill="#CBD5E1"/>' + ln(0, 85, 340, 85, "#fff", 2, "10 8");
      var st = nice(hi - lo, 6), k;
      for (k = Math.ceil(lo / st) * st; k <= hi; k += st) o += ln(RX(k), 96, RX(k), 102, INK, 1.4) + txt(RX(k), 114, num(k), 11);
      o += txt(336, 128, "x (m)", 11, "#475569", "end");
      if ($("s2Str").checked) for (k = 0; k <= t + 1e-9; k += 1) o += dot(RX(state(p, k).x), 98, 3.5, CP, "#fff");
      o += car(RX(s.x), 82, "#FF7A8A", s.v < -1e-9);
      var vl = C1.clamp(s.v * 3, -70, 70), al = C1.clamp(s.a * 9, -60, 60);
      o += arrow(RX(s.x), 42, RX(s.x) + vl, 42, CV, 3.5) + txt(8, 14, "v = " + num(s.v) + " m/s", 13, CV, "start", 500);
      o += arrow(RX(s.x), 28, RX(s.x) + al, 28, CA, 3.5) + txt(332, 14, "a = " + num(s.a) + " m/s²", 13, CA, "end", 500);
      render(svg, 132, o);

      var cur = function (P_) { return ln(P_.X(t), P_.Y(c_[0]), P_.X(t), P_.Y(c_[1]), "#64748B", 1.4, "4 4"); }, c_;
      var g = "", Px = panel({ x: 40, y: 22, w: 292, h: 112, xr: [0, p.T], yr: c.xr, label: "x (m)", color: CX, hideZeroX: true });
      g += Px.g + path(Px, c.xs, CX);
      c_ = c.xr; g += cur(Px);
      if ($("s2Tan").checked) {
        var dt = p.T * .12;
        g += path(Px, [[Math.max(0, t - dt), s.x - s.v * (t - Math.max(0, t - dt))], [Math.min(p.T, t + dt), s.x + s.v * (Math.min(p.T, t + dt) - t)]], "#F59E0B", 2.5);
      }
      g += dot(Px.X(t), Px.Y(s.x), 5, CX);
      var Pv = panel({ x: 40, y: 170, w: 292, h: 112, xr: [0, p.T], yr: c.vr, label: "v (m/s)", color: CV, hideZeroX: true });
      g += Pv.g;
      if ($("s2Area").checked) {
        var seg = c.vs.filter(function (q) { return q[0] <= t; }); seg.push([t, s.v]);
        var pos = seg.map(function (q) { return [q[0], Math.max(0, q[1])]; }), neg = seg.map(function (q) { return [q[0], Math.min(0, q[1])]; });
        g += area(Pv, pos, "#A7F3D0") + area(Pv, neg, "#FECDD3");
      }
      g += path(Pv, c.vs, CV); c_ = c.vr; g += cur(Pv) + dot(Pv.X(t), Pv.Y(s.v), 5, CV);
      var Pa = panel({ x: 40, y: 318, w: 292, h: 92, xr: [0, p.T], yr: c.ar, label: "a (m/s²)", color: CA, ny: 3 });
      g += Pa.g + path(Pa, [c.as[0], c.as[1]], CA) + path(Pa, [c.as[2], c.as[3]], CA) + ln(Pa.X(p.t1), Pa.Y(p.a1), Pa.X(p.t1), Pa.Y(p.a2), CA, 1.2, "3 4");
      c_ = c.ar; g += cur(Pa) + dot(Pa.X(t), Pa.Y(s.a), 5, CA);
      render(gs, 430, g);

      var i = Math.round(t / p.T * 240), d = c.dist[C1.clamp(i, 0, 240)], disp = s.x - p.x0;
      $("s2Out").innerHTML = box("ตำแหน่ง x", num(s.x) + " m") + box("การกระจัด (พื้นที่ใต้ v–t)", sig(disp) + " m") + box("ระยะทาง", num(d) + " m") + box("ความเร็วเฉลี่ย", t > 0 ? sig(disp / t) + " m/s" : "—") +
        box("สภาพการเคลื่อนที่ตอนนี้", Math.abs(s.v) < .05 ? (s.a ? "หยุดชั่วขณะ แต่ยังมีความเร่ง" : "หยุดนิ่ง") : (s.a === 0 ? "ความเร็วคงตัว" : (s.v * s.a > 0 ? "เร็วขึ้น" : "ช้าลง")) + (s.v > 0 ? " · ไปทางบวก" : " · ไปทางลบ"), true);
    }
    var pl = player("s2", function () { return cache.p.T; }, draw);
    function changed() { pl.stop(); prep(); pl.paint(); }
    ["s2Area", "s2Tan", "s2Str"].forEach(function (id) { $(id).addEventListener("change", function () { pl.paint(); }); });
    function load(o) { Object.keys(o).forEach(function (k) { P[k].set(o[k]); }); prep(); pl.set(o.T); }
    chips("s2Pre", function (v_) {
      load({ const: { x0: -20, u: 5, a1: 0, t1: 10, a2: 0, T: 10 }, speed: { x0: 0, u: 0, a1: 2, t1: 10, a2: 0, T: 8 }, brake: { x0: 0, u: 16, a1: -2, t1: 8, a2: 0, T: 10 },
        turn: { x0: 0, u: 10, a1: -2.5, t1: 10, a2: -2.5, T: 8 }, stop: { x0: 0, u: 0, a1: 2.5, t1: 4, a2: 0, T: 12 }, back: { x0: 30, u: -6, a1: 0, t1: 4, a2: 2, T: 10 } }[v_]);
    });
    $("s2Reset").addEventListener("click", function () { load(def); });
    load(def);
  })();

  /* =====================================================================
     3. equation solver + braking
     ===================================================================== */
  (function () {
    var svg = $("s3Svg"); if (!svg) return;
    var mode = "solve", sel = 0, sols = [];
    var NAME = { u: "u", v: "v", a: "a", s: "Δx", t: "t" }, UNIT = { u: "m/s", v: "m/s", a: "m/s²", s: "m", t: "s" };
    var B = pairs({ kmh: "s3k", tr: "s3r", dec: "s3d", obs: "s3o" }, function () { run(); });
    function n(x) { var r = num(x, 3); return x < 0 ? "(" + r + ")" : r; }
    function given() { var g = {}, miss = []; ["u", "v", "a", "s", "t"].forEach(function (k) { if ($("s3c_" + k).checked) g[k] = parseFloat($("s3_" + k).value); else miss.push(k); }); return { g: g, miss: miss }; }
    function ok(x) { return isFinite(x); }
    function solve(g, miss) {
      var u = g.u, v = g.v, a = g.a, s = g.s, t = g.t, key = miss.join(""), out = [];
      function push(o, steps) { var f = { u: u, v: v, a: a, s: s, t: t }; Object.keys(o).forEach(function (k) { f[k] = o[k]; }); if (ok(f.u) && ok(f.v) && ok(f.a) && ok(f.s) && ok(f.t) && f.t > -1e-9) out.push({ f: f, steps: steps }); }
      var x, y, d, r;
      if (key === "vs") { x = u + a * t; y = u * t + .5 * a * t * t; push({ v: x, s: y }, ["v = u + at = " + n(u) + " + " + n(a) + "×" + n(t) + " = " + num(x, 3) + " m/s", "Δx = ut + ½at² = " + n(u) + "×" + n(t) + " + ½×" + n(a) + "×" + n(t) + "² = " + num(y, 3) + " m"]); }
      else if (key === "va") { x = 2 * s / t - u; y = (x - u) / t; push({ v: x, a: y }, ["Δx = (u+v)t/2 → v = 2Δx/t − u = 2×" + n(s) + "/" + n(t) + " − " + n(u) + " = " + num(x, 3) + " m/s", "a = (v − u)/t = (" + num(x, 3) + " − " + n(u) + ")/" + n(t) + " = " + num(y, 3) + " m/s²"]); }
      else if (key === "vt") {
        if (a === 0) { push({ v: u, t: s / u }, ["a = 0 ความเร็วคงตัว v = u = " + num(u, 3) + " m/s", "t = Δx/u = " + n(s) + "/" + n(u) + " = " + num(s / u, 3) + " s"]); }
        else {
          d = u * u + 2 * a * s;
          if (d >= -1e-9) { r = Math.sqrt(Math.max(0, d)); (r ? [r, -r] : [0]).forEach(function (w) { var tt = (w - u) / a; push({ v: w, t: tt }, ["v² = u² + 2aΔx = " + n(u) + "² + 2×" + n(a) + "×" + n(s) + " = " + num(d, 3), "v = ±√" + num(d, 3) + " เลือก v = " + num(w, 3) + " m/s", "t = (v − u)/a = (" + num(w, 3) + " − " + n(u) + ")/" + n(a) + " = " + num(tt, 3) + " s"]); }); }
        }
      }
      else if (key === "uv") { x = s / t - a * t / 2; y = x + a * t; push({ u: x, v: y }, ["Δx = ut + ½at² → u = Δx/t − at/2 = " + num(x, 3) + " m/s", "v = u + at = " + num(y, 3) + " m/s"]); }
      else if (key === "as") { x = (v - u) / t; y = (u + v) * t / 2; push({ a: x, s: y }, ["a = (v − u)/t = (" + n(v) + " − " + n(u) + ")/" + n(t) + " = " + num(x, 3) + " m/s²", "Δx = (u+v)t/2 = (" + n(u) + " + " + n(v) + ")×" + n(t) + "/2 = " + num(y, 3) + " m"]); }
      else if (key === "at") { x = 2 * s / (u + v); y = (v * v - u * u) / (2 * s); push({ t: x, a: y }, ["Δx = (u+v)t/2 → t = 2Δx/(u+v) = 2×" + n(s) + "/(" + n(u) + " + " + n(v) + ") = " + num(x, 3) + " s", "v² = u² + 2aΔx → a = (v² − u²)/(2Δx) = " + num(y, 3) + " m/s²"]); }
      else if (key === "ua") { x = 2 * s / t - v; y = (v - x) / t; push({ u: x, a: y }, ["Δx = (u+v)t/2 → u = 2Δx/t − v = " + num(x, 3) + " m/s", "a = (v − u)/t = " + num(y, 3) + " m/s²"]); }
      else if (key === "st") { x = (v - u) / a; y = (v * v - u * u) / (2 * a); push({ t: x, s: y }, ["v = u + at → t = (v − u)/a = (" + n(v) + " − " + n(u) + ")/" + n(a) + " = " + num(x, 3) + " s", "v² = u² + 2aΔx → Δx = (v² − u²)/(2a) = " + num(y, 3) + " m"]); }
      else if (key === "us") { x = v - a * t; y = v * t - .5 * a * t * t; push({ u: x, s: y }, ["v = u + at → u = v − at = " + n(v) + " − " + n(a) + "×" + n(t) + " = " + num(x, 3) + " m/s", "Δx = vt − ½at² = " + num(y, 3) + " m"]); }
      else if (key === "ut") {
        d = v * v - 2 * a * s;
        if (a === 0) push({ u: v, t: s / v }, ["a = 0 จึง u = v = " + num(v, 3) + " m/s", "t = Δx/v = " + num(s / v, 3) + " s"]);
        else if (d >= -1e-9) { r = Math.sqrt(Math.max(0, d)); (r ? [r, -r] : [0]).forEach(function (w) { var tt = (v - w) / a; push({ u: w, t: tt }, ["v² = u² + 2aΔx → u² = v² − 2aΔx = " + num(d, 3), "เลือก u = " + num(w, 3) + " m/s", "t = (v − u)/a = " + num(tt, 3) + " s"]); }); }
      }
      return out;
    }
    var cur = null, anim = null;
    function scene(t) {
      var o = "";
      if (!cur) { render(svg, 250, txt(170, 120, "ยังคำนวณไม่ได้", 15)); return; }
      if (mode === "brake") {
        var c = cur, moveR = t <= c.tr, d = moveR ? c.u * t : c.u * c.tr + c.u * (t - c.tr) - .5 * c.dec * (t - c.tr) * (t - c.tr);
        var max = Math.max(c.total, c.obs) * 1.12 + 5, X = function (m) { return 28 + m / max * 290; };
        o += '<rect x="0" y="70" width="340" height="24" fill="#CBD5E1"/>' + ln(0, 82, 340, 82, "#fff", 2, "10 8");
        o += '<rect x="' + f1(X(0)) + '" y="60" width="' + f1(X(c.u * c.tr) - X(0)) + '" height="8" fill="#FBBF24"/><rect x="' + f1(X(c.u * c.tr)) + '" y="60" width="' + f1(X(c.total) - X(c.u * c.tr)) + '" height="8" fill="#FB7185"/>';
        o += txt(X(c.obs), 40, "🦌", 26) + ln(X(c.obs), 48, X(c.obs), 96, CA, 2, "4 4") + car(X(d), 80, "#60A5FA");
        var st = nice(max, 5), k; for (k = 0; k <= max; k += st) o += ln(X(k), 96, X(k), 102, INK, 1.4) + txt(X(k), 114, num(k), 11);
        o += txt(170, 132, "เหลือง = ระยะตอบสนอง · ชมพู = ระยะเบรก (m)", 11.5, "#475569");
        var tm = c.tr + c.u / c.dec, P = panel({ x: 34, y: 166, w: 298, h: 90, xr: [0, tm], yr: [0, c.u * 1.15 || 1], label: "v (m/s)", color: CV });
        var pts = [[0, c.u], [c.tr, c.u], [tm, 0]];
        o += P.g + area(P, pts, "#BBF7D0") + path(P, pts, CV) + dot(P.X(t), P.Y(moveR ? c.u : Math.max(0, c.u - c.dec * (t - c.tr))), 5, CV);
      } else {
        var f = cur.f, x = function (tt) { return f.u * tt + .5 * f.a * tt * tt; }, vv = function (tt) { return f.u + f.a * tt; };
        var xs = sample(x, 0, f.t || 1), r = range(xs.map(function (q) { return q[1]; }), .08, 4), RX = function (m) { return 30 + (m - r[0]) / (r[1] - r[0]) * 280; };
        o += '<rect x="0" y="70" width="340" height="24" fill="#CBD5E1"/>' + ln(0, 82, 340, 82, "#fff", 2, "10 8");
        var st2 = nice(r[1] - r[0], 5), k2; for (k2 = Math.ceil(r[0] / st2) * st2; k2 <= r[1]; k2 += st2) o += ln(RX(k2), 96, RX(k2), 102, INK, 1.4) + txt(RX(k2), 114, num(k2), 11);
        o += ln(RX(0), 46, RX(0), 96, CV, 2, "4 4") + txt(RX(0), 40, "เริ่ม", 11.5, CV) + car(RX(x(t)), 80, "#FF7A8A", vv(t) < 0);
        o += txt(170, 22, "t = " + num(t) + " s · v = " + num(vv(t)) + " m/s · Δx = " + num(x(t)) + " m", 12.5);
        var vs = [[0, f.u], [f.t, f.v]], P2 = panel({ x: 34, y: 150, w: 298, h: 106, xr: [0, f.t || 1], yr: range([f.u, f.v], .15, 2), label: "v (m/s)", color: CV });
        o += P2.g + area(P2, [[0, f.u], [t, vv(t)]], "#BBF7D0") + path(P2, vs, CV) + dot(P2.X(t), P2.Y(vv(t)), 5, CV);
      }
      render(svg, 274, o);
    }
    var pl = player("s3", function () { if (!cur) return 1; return mode === "brake" ? cur.tr + cur.u / cur.dec : (cur.f.t || 1); }, scene);
    function run() {
      pl.stop();
      var out = $("s3Out"), st = $("s3Steps"), msg = $("s3Msg");
      if (mode === "brake") {
        var u = B.kmh.get() / 3.6, tr = B.tr.get(), dec = B.dec.get(), obs = B.obs.get(), d1 = u * tr, d2 = u * u / (2 * dec);
        cur = { u: u, tr: tr, dec: dec, obs: obs, total: d1 + d2 };
        var safe = d1 + d2 <= obs;
        out.innerHTML = box("ความเร็วต้น", num(u) + " m/s") + box("ระยะตอบสนอง", num(d1) + " m") + box("ระยะเบรก", num(d2) + " m") + box("ระยะหยุดรวม", num(d1 + d2) + " m") +
          box("ผล", safe ? '<span class="good">หยุดทัน เหลือระยะ ' + num(obs - d1 - d2) + " m</span>" : '<span class="bad">หยุดไม่ทัน! ชนด้วยอัตราเร็วประมาณ ' + num(obs <= d1 ? u * 3.6 : Math.sqrt(Math.max(0, u * u - 2 * dec * (obs - d1))) * 3.6, 0) + " km/h</span>", true);
        st.innerHTML = C1.wrapLi("<li>u = " + num(B.kmh.get()) + " ÷ 3.6 = " + num(u) + " m/s</li><li>ระยะตอบสนอง = u × t<sub>r</sub> = " + num(u) + " × " + num(tr) + " = " + num(d1) + " m</li><li>ระยะเบรก: 0 = u² − 2|a|d → d = u²/(2|a|) = " + num(d2) + " m</li><li>รวม = " + num(d1 + d2) + " m</li>");
        msg.textContent = "";
        pl.set(pl.playing() ? 0 : tr + u / dec); return;
      }
      var G = given();
      ["u", "v", "a", "s", "t"].forEach(function (k) { $("s3_" + k).disabled = !$("s3c_" + k).checked; });
      sols = [];
      if (G.miss.length !== 2) { msg.innerHTML = '<span class="warn">ติ๊กเลือกค่าที่รู้ให้ครบ 3 ตัวพอดี (ตอนนี้ ' + (5 - G.miss.length) + " ตัว)</span>"; cur = null; out.innerHTML = ""; st.innerHTML = ""; pl.set(0); return; }
      if (Object.keys(G.g).some(function (k) { return !isFinite(G.g[k]); })) { msg.innerHTML = '<span class="warn">กรอกตัวเลขให้ครบ</span>'; return; }
      sols = solve(G.g, G.miss);
      if (!sols.length) { msg.innerHTML = '<span class="bad">ไม่มีคำตอบที่เป็นไปได้ (เช่น ต้องใช้เวลาติดลบ หรือรถหยุดและกลับทิศก่อนไปถึงระยะนั้น) ลองเปลี่ยนค่า</span>'; cur = null; out.innerHTML = ""; st.innerHTML = ""; pl.set(0); return; }
      if (sel >= sols.length) sel = 0;
      msg.innerHTML = sols.length > 1 ? 'มี 2 คำตอบ: ' + sols.map(function (q, i) { return '<button type="button" class="btn btn-outline sm" data-i="' + i + '" aria-pressed="' + (i === sel) + '">' + (i === sel ? "✓ " : "") + "t = " + num(q.f.t) + " s</button>"; }).join(" ") : "";
      cur = sols[sel];
      out.innerHTML = G.miss.map(function (k) { return box("หาได้ " + NAME[k], num(cur.f[k], 3) + " " + UNIT[k]); }).join("");
      st.innerHTML = C1.wrapLi(cur.steps.map(function (x) { return "<li>" + x + "</li>"; }).join(""));
      pl.set(cur.f.t);
    }
    $("s3Msg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { sel = +b.getAttribute("data-i"); run(); } });
    ["u", "v", "a", "s", "t"].forEach(function (k) {
      $("s3_" + k).addEventListener("input", function () { sel = 0; run(); });
      $("s3c_" + k).addEventListener("change", function () { sel = 0; run(); });
    });
    function setKnown(o) { ["u", "v", "a", "s", "t"].forEach(function (k) { var has = o[k] != null; $("s3c_" + k).checked = has; if (has) $("s3_" + k).value = o[k]; else $("s3_" + k).value = ""; }); sel = 0; run(); }
    chips("s3Pre", function (v) { setKnown({ go: { u: 0, a: 3, t: 6 }, run: { u: 0, v: 27, s: 243 }, stop: { u: 24, v: 0, s: 48 }, two: { u: 14, a: -4, s: 20 }, back: { u: -8, a: 2, t: 7 }, find: { v: 30, a: 2.5, t: 8 } }[v]); });
    C1.seg("s3Mode", function (m) { mode = m; $("s3SolveBox").hidden = m !== "solve"; $("s3BrakeBox").hidden = m !== "brake"; run(); });
    chips("s3Road", function (v) { B.dec.set(+v); run(); });
    $("s3Reset").addEventListener("click", function () { B.kmh.set(72); B.tr.set(.8); B.dec.set(6); B.obs.set(60); setKnown({ u: 6, a: 1.5, t: 10 }); });
    setKnown({ u: 6, a: 1.5, t: 10 });
  })();

  /* =====================================================================
     4. free fall / vertical throw
     ===================================================================== */
  (function () {
    var svg = $("s4Svg"), gs = $("s4G"); if (!svg) return;
    var def = { h: 20, u: 15, g: 9.8, h2: 20, u2: 0, st: .5 };
    var P = pairs({ h: "s4h", u: "s4u", g: "s4g", h2: "s4hb", u2: "s4ub", st: "s4st" }, changed);
    function two() { return $("s4Two").checked; }
    function obj(h, u, g) {
      var T = (u + Math.sqrt(u * u + 2 * g * h)) / g; if (!(T > 0)) T = 0;
      return { h: h, u: u, g: g, T: T, y: function (t) { t = Math.min(t, T); return h + u * t - .5 * g * t * t; }, v: function (t) { return t >= T ? u - g * T : u - g * t; }, H: u > 0 ? h + u * u / (2 * g) : h, tt: u > 0 ? u / g : 0 };
    }
    var A, Bo, D;
    function prep() {
      A = obj(P.h.get(), P.u.get(), P.g.get()); Bo = two() ? obj(P.h2.get(), P.u2.get(), P.g.get()) : null;
      D = Math.max(A.T, Bo ? Bo.T : 0) || 1;
      $("s4Bbox").hidden = !two();
    }
    function draw(t) {
      var list = Bo ? [A, Bo] : [A], Hm = Math.max.apply(null, list.map(function (q) { return q.H; })), top = Math.max(Hm * 1.08, 2);
      var Y = function (m) { return 320 - m / top * 280; }, o = "", k, st = nice(top, 6);
      for (k = 0; k <= top; k += st) o += ln(42, Y(k), 334, Y(k), "#E2E8F0", 1) + txt(36, Y(k) + (k ? 4 : -1), num(k), 11, "#475569", "end");
      o += txt(6, 18, "สูง (m)", 11.5, "#475569", "start") + '<rect x="0" y="320" width="340" height="12" fill="#86EFAC"/>' + ln(0, 320, 340, 320, INK, 2);
      list.forEach(function (q, i) {
        var bx = Bo ? (i ? 230 : 110) : 160, col = i ? "#60A5FA" : "#FF7A8A";
        if (q.h > 0) o += '<rect x="' + (bx - 64) + '" y="' + f1(Y(q.h)) + '" width="34" height="' + f1(320 - Y(q.h)) + '" fill="#E0E7FF" stroke="' + INK + '" stroke-width="1.6"/>';
        var s = P.st.get(), n = 0, ta;
        for (ta = 0; ta <= Math.min(t, q.T) + 1e-9 && n < 80; ta += s, n++) {
          var off = q.u > 0 && ta > q.tt ? 16 : 0;
          o += '<circle cx="' + (bx + off) + '" cy="' + f1(Y(q.y(ta))) + '" r="5" fill="' + col + '" opacity=".35"/>';
        }
        var cy = Y(q.y(t)), cx = bx + (q.u > 0 && t > q.tt ? 16 : 0), v = q.v(t);
        o += dot(cx, cy, 9, col, INK);
        if (Math.abs(v) > .2 && t < q.T) o += arrow(cx + 16, cy, cx + 16, cy - C1.clamp(v * 2.2, -70, 70), CV, 3);
        o += txt(cx + 24, cy + 4, num(t >= q.T ? 0 : q.y(t), 1) + " m", 12, INK, "start");
        if (q.u > 0) o += ln(bx - 24, Y(q.H), bx + 44, Y(q.H), CP, 1.4, "4 4") + txt(bx + 46, Y(q.H) - 3, "สูงสุด " + num(q.H, 1), 11, CP, "start");
        if (Bo) o += txt(bx, 344, i ? "ลูกสีฟ้า" : "ลูกสีแดง", 12.5, i ? CX : CP);
      });
      if (A.g > 0) o += arrow(318, 40, 318, 90, CA, 4) + txt(318, 106, "g", 14, CA);
      render(svg, 350, o);
      var vs = [], ys = [];
      list.forEach(function (q) { ys.push(sample(q.y, 0, q.T || .001)); vs.push([[0, q.u], [q.T, q.u - q.g * q.T]]); });
      var all = function (arr) { var r = []; arr.forEach(function (a) { a.forEach(function (p) { r.push(p[1]); }); }); return r; };
      var Py = panel({ x: 36, y: 22, w: 296, h: 110, xr: [0, D], yr: range(all(ys), .1, 2), label: "ความสูง y (m)", color: CX, hideZeroX: true });
      var Pv = panel({ x: 36, y: 168, w: 296, h: 120, xr: [0, D], yr: range(all(vs), .1, 4), label: "v (m/s) ขึ้นเป็นบวก", color: CV });
      var g = Py.g, g2 = Pv.g;
      list.forEach(function (q, i) {
        var col = i ? CX : CP, tt = Math.min(t, q.T);
        g += path(Py, ys[i], col) + dot(Py.X(tt), Py.Y(q.y(t)), 5, col);
        g2 += path(Pv, vs[i], col) + dot(Pv.X(tt), Pv.Y(q.v(t)), 5, col);
      });
      render(gs, 306, g + g2);
      var h = box("เวลาถึงจุดสูงสุด", A.u > 0 ? num(A.tt) + " s" : "ไม่ได้ขึ้น") + box("ความสูงสูงสุดจากพื้น", num(A.H) + " m") + box("เวลาถึงพื้น", num(A.T) + " s") + box("อัตราเร็วกระทบพื้น", num(Math.abs(A.u - A.g * A.T)) + " m/s") +
        box("ลูกสีแดง ณ t นี้", "y = " + num(A.y(t)) + " m · v = " + num(A.v(t)) + " m/s · a = −" + num(A.g) + " m/s²", true);
      if (Bo) h += box("ลูกสีฟ้า", "ถึงพื้นที่ t = " + num(Bo.T) + " s · อัตราเร็ว " + num(Math.abs(Bo.u - Bo.g * Bo.T)) + " m/s", true);
      $("s4Out").innerHTML = h;
    }
    var pl = player("s4", function () { return D; }, draw);
    function changed() { pl.stop(); prep(); pl.paint(); }
    $("s4Two").addEventListener("change", changed);
    function load(o, both) { Object.keys(o).forEach(function (k) { P[k].set(o[k]); }); $("s4Two").checked = !!both; prep(); pl.set(0); }
    chips("s4Pre", function (v) {
      var m = { drop: [{ h: 45, u: 0 }], up: [{ h: 0, u: 18 }], roof: [{ h: 30, u: 12 }], down: [{ h: 40, u: -10 }], race: [{ h: 25, u: 0, h2: 25, u2: 10 }, 1], meet: [{ h: 40, u: 0, h2: 0, u2: 20 }, 1] }[v];
      var o = { g: P.g.get(), h2: def.h2, u2: def.u2, st: def.st }; Object.keys(m[0]).forEach(function (k) { o[k] = m[0][k]; }); load(o, m[1]);
    });
    chips("s4Gp", function (v) { P.g.set(+v); changed(); });
    $("s4Reset").addEventListener("click", function () { load(def, false); });
    load(def, false);
  })();
})();
