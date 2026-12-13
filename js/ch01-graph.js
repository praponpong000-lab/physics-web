/* Chapter 1 (M.4) graph simulation: draggable points, generate from a relation, least-squares line,
   draggable slope triangle, re-plot (linear / inverse / square / square root). Needs ch01-lib.js. */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$;
  var INK = "#0F172A", MUTED = "#64748B", PINK = "#FF5CB8", PINKD = "#C0267F", BLUE = "#2563EB", GREEN = "#0D8458", GOLD = "#F59E0B", GRID = "#E2E8F0";
  var FONT = "Prompt, sans-serif";
  var W = 340, H = 300, ML = 46, MR = 14, MT = 14, MB = 40;
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + (+x).toFixed(1) + '" y="' + (+y).toFixed(1) + '" text-anchor="' + (o.a || "middle") + '" font-size="' + (o.s || 12) + '" font-family="' + FONT + '" fill="' + (o.c || INK) + '"' + (o.w ? ' font-weight="' + o.w + '"' : "") + (o.r ? ' transform="rotate(-90 ' + x + " " + y + ')"' : "") + ">" + s + "</text>";
  }
  var TR = {
    lin: { f: function (x) { return x; }, g: function (X) { return X; }, ok: function () { return true; }, xl: function (n) { return n; }, su: function (xu, yu) { return xu && yu.slice(-xu.length - 1) === "/" + xu ? yu + "²" : yu + "/" + xu; }, nm: "y กับ x" },
    inv: { f: function (x) { return 1 / x; }, g: function (X) { return 1 / X; }, ok: function (x) { return x !== 0; }, xl: function (n) { return "1/" + n; }, su: function (xu, yu) { return yu + "·" + xu; }, nm: "y กับ 1/x" },
    sq: { f: function (x) { return x * x; }, g: function (X) { return Math.sqrt(Math.abs(X)); }, ok: function () { return true; }, xl: function (n) { return n + "²"; }, su: function (xu, yu) { return yu + "/" + xu + "²"; }, nm: "y กับ x²" },
    sqrt: { f: function (x) { return Math.sqrt(x); }, g: function (X) { return X * X; }, ok: function (x) { return x >= 0; }, xl: function (n) { return "√" + n; }, su: function (xu, yu) { return yu + "/√" + xu; }, nm: "y กับ √x" }
  };
  var gp = { pts: [], mode: "lin", truth: "lin", m: 2.5, c: 1, noise: 0.6, n: 8, xmax: 10, seed: 5, showFit: true, showTri: true, a: 0.2, b: 0.85, run: 0, anim: 1 };

  function niceStep(span, k) {
    var raw = span / k, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }
  function tick(v, step) {
    var dp = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    return (+v.toFixed(Math.min(dp, 10))).toString().replace("-", "−");
  }
  function usable() {
    var tr = TR[gp.mode], out = [];
    gp.pts.forEach(function (p, i) { if (isFinite(p.x) && isFinite(p.y) && tr.ok(p.x)) out.push({ i: i, X: tr.f(p.x), y: p.y }); });
    return out;
  }
  function fit(u) {
    var n = u.length; if (n < 2) return null;
    var sx = 0, sy = 0, i;
    u.forEach(function (p) { sx += p.X; sy += p.y; });
    var mx = sx / n, my = sy / n, sxx = 0, sxy = 0, syy = 0;
    u.forEach(function (p) { sxx += (p.X - mx) * (p.X - mx); sxy += (p.X - mx) * (p.y - my); syy += (p.y - my) * (p.y - my); });
    if (sxx < 1e-12) return null;
    var m = sxy / sxx, c = my - m * mx, r2 = syy < 1e-12 ? 1 : (sxy * sxy) / (sxx * syy);
    return { m: m, c: c, r2: r2 };
  }
  function range(vals, includeZero) {
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (includeZero) { if (lo > 0) lo = 0; if (hi < 0) hi = 0; }
    if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
    var step = niceStep(hi - lo, 5);
    var vmax = hi, vmin = lo;
    lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step;
    if (vmax > hi - step * 0.08) hi += step;           // headroom so edge points are not cut
    if (lo !== 0 && vmin < lo + step * 0.08) lo -= step;
    return { lo: lo, hi: hi, step: step };
  }
  var view = null;
  function layout(u, f) {
    var Xs = u.map(function (p) { return p.X; }), ys = u.map(function (p) { return p.y; });
    if (!Xs.length) { Xs = [0, 10]; ys = [0, 10]; }
    if (f && gp.showFit) { /* keep the line inside */ ys.push(f.m * Math.min.apply(null, Xs) + f.c, f.m * Math.max.apply(null, Xs) + f.c); }
    var rx = range(Xs, true), ry = range(ys, true);
    return { rx: rx, ry: ry };
  }
  function PX(X) { return ML + (X - view.rx.lo) / (view.rx.hi - view.rx.lo) * (W - ML - MR); }
  function PY(y) { return H - MB - (y - view.ry.lo) / (view.ry.hi - view.ry.lo) * (H - MB - MT); }
  function IX(px) { return view.rx.lo + (px - ML) / (W - ML - MR) * (view.rx.hi - view.rx.lo); }
  function IY(py) { return view.ry.lo + (H - MB - py) / (H - MB - MT) * (view.ry.hi - view.ry.lo); }

  function names() {
    return { xn: $("gpXn").value || "x", xu: $("gpXu").value, yn: $("gpYn").value || "y", yu: $("gpYu").value };
  }
  function withU(n, u) { return u ? n + " (" + u + ")" : n; }
  function draw() {
    var u = usable(), f = fit(u), nm = names(), tr = TR[gp.mode];
    view = gp.frozen || layout(u, f);
    var h = '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" rx="12" fill="#fff" stroke="' + GRID + '"/>', v;
    // grid + ticks
    for (v = view.rx.lo; v <= view.rx.hi + 1e-9; v += view.rx.step) {
      h += '<line x1="' + PX(v).toFixed(1) + '" y1="' + MT + '" x2="' + PX(v).toFixed(1) + '" y2="' + (H - MB) + '" stroke="' + GRID + '"/>' + T(PX(v), H - MB + 15, tick(v, view.rx.step), { s: 11, c: MUTED });
    }
    for (v = view.ry.lo; v <= view.ry.hi + 1e-9; v += view.ry.step) {
      h += '<line x1="' + ML + '" y1="' + PY(v).toFixed(1) + '" x2="' + (W - MR) + '" y2="' + PY(v).toFixed(1) + '" stroke="' + GRID + '"/>' + T(ML - 5, PY(v) + 4, tick(v, view.ry.step), { s: 11, c: MUTED, a: "end" });
    }
    // axes through zero
    if (view.rx.lo <= 0 && view.rx.hi >= 0) h += '<line x1="' + PX(0) + '" y1="' + MT + '" x2="' + PX(0) + '" y2="' + (H - MB) + '" stroke="' + INK + '" stroke-width="2"/>';
    else h += '<line x1="' + ML + '" y1="' + MT + '" x2="' + ML + '" y2="' + (H - MB) + '" stroke="' + INK + '" stroke-width="2"/>';
    if (view.ry.lo <= 0 && view.ry.hi >= 0) h += '<line x1="' + ML + '" y1="' + PY(0) + '" x2="' + (W - MR) + '" y2="' + PY(0) + '" stroke="' + INK + '" stroke-width="2"/>';
    else h += '<line x1="' + ML + '" y1="' + (H - MB) + '" x2="' + (W - MR) + '" y2="' + (H - MB) + '" stroke="' + INK + '" stroke-width="2"/>';
    h += T((ML + W - MR) / 2, H - 6, esc(withU(tr.xl(nm.xn), tr.xl === TR.lin.xl ? nm.xu : (gp.mode === "inv" ? (nm.xu ? "1/" + nm.xu : "") : gp.mode === "sq" ? (nm.xu ? nm.xu + "²" : "") : (nm.xu ? "√" + nm.xu : "")))), { s: 12 });
    h += T(12, (MT + H - MB) / 2, esc(withU(nm.yn, nm.yu)), { s: 12, r: 1 });
    // clip
    h += '<clipPath id="gpClip"><rect x="' + ML + '" y="' + MT + '" width="' + (W - ML - MR) + '" height="' + (H - MB - MT) + '"/></clipPath><g clip-path="url(#gpClip)">';
    if (f && gp.showFit) {
      var x0 = view.rx.lo, x1 = view.rx.hi;
      h += '<line x1="' + PX(x0).toFixed(1) + '" y1="' + PY(f.m * x0 + f.c).toFixed(1) + '" x2="' + PX(x1).toFixed(1) + '" y2="' + PY(f.m * x1 + f.c).toFixed(1) + '" stroke="' + PINKD + '" stroke-width="2.5"/>';
    }
    // slope triangle
    if (f && gp.showTri && u.length > 1) {
      var Xs = u.map(function (p) { return p.X; }), lo = Math.min.apply(null, Xs), hi = Math.max.apply(null, Xs);
      var Xa = lo + (hi - lo) * gp.a, Xb = lo + (hi - lo) * gp.b, ya = f.m * Xa + f.c, yb = f.m * Xb + f.c;
      h += '<polygon points="' + PX(Xa) + "," + PY(ya) + " " + PX(Xb) + "," + PY(ya) + " " + PX(Xb) + "," + PY(yb) + '" fill="rgba(245,158,11,.18)" stroke="' + GOLD + '" stroke-width="2" stroke-dasharray="5 3"/>';
      h += T((PX(Xa) + PX(Xb)) / 2, PY(ya) + (yb >= ya ? 15 : -7), "Δx", { s: 12, c: "#92400E", w: 500 });
      h += T(PX(Xb) + 4, (PY(ya) + PY(yb)) / 2 + 4, "Δy", { s: 12, c: "#92400E", w: 500, a: "start" });
      h += '<circle cx="' + PX(Xa) + '" cy="' + PY(ya) + '" r="8" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/><circle cx="' + PX(Xb) + '" cy="' + PY(yb) + '" r="8" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/>';
    }
    h += "</g>";
    // points (drawn outside the clip so edge points stay whole)
    gp.pts.forEach(function (p, i) {
      var ok = isFinite(p.x) && isFinite(p.y) && tr.ok(p.x); if (!ok) return;
      h += '<circle cx="' + PX(tr.f(p.x)).toFixed(1) + '" cy="' + PY(p.y).toFixed(1) + '" r="7" fill="' + BLUE + '" stroke="#fff" stroke-width="2"/>';
    });
    $("gpSvg").innerHTML = h;
  }
  function sig(v, n) { return C1.fmt(v, n || 3); }
  function outputs() {
    var u = usable(), f = fit(u), nm = names(), tr = TR[gp.mode], out = $("gpOut"), note = $("gpNote");
    var skipped = gp.pts.length - u.length;
    var xu = nm.xu || "(หน่วย x)", yu = nm.yu || "(หน่วย y)";
    if (!f) { out.innerHTML = '<p class="hint">ต้องมีอย่างน้อย 2 จุดที่ค่า X ต่างกัน</p>'; $("gpTriOut").innerHTML = ""; note.textContent = skipped ? "มี " + skipped + " จุดที่ใช้ไม่ได้กับการแปลงนี้ (เช่น x = 0 ในกราฟ 1/x)" : ""; return; }
    var su = (nm.xu || nm.yu) ? tr.su(nm.xu || "?", nm.yu || "?") : "";
    var eq = nm.yn + " = (" + sig(f.m) + ")·" + tr.xl(nm.xn) + " + (" + sig(f.c) + ")";
    out.innerHTML = '<div class="rbox"><small>ความชัน m</small><b class="big">' + sig(f.m) + (su ? " " + esc(su) : "") + '</b></div>' +
      '<div class="rbox"><small>จุดตัดแกน y (c)</small><b>' + sig(f.c) + (nm.yu ? " " + esc(nm.yu) : "") + '</b></div>' +
      '<div class="rbox"><small>ความเป็นเส้นตรง R²</small><b>' + f.r2.toFixed(4) + '</b></div>' +
      '<div class="rbox wide"><small>สมการเส้นตรง</small><b>' + esc(eq) + "</b></div>";
    var hint = "";
    if (skipped) hint += "มี " + skipped + " จุดที่ใช้ไม่ได้กับการแปลงนี้ (ถูกข้าม). ";
    if (f.r2 < 0.97) hint += "จุดไม่เรียงเป็นเส้นตรงนัก (R² ต่ำ) ลองเปลี่ยนวิธีวาดกราฟเป็น 1/x, x² หรือ √x. ";
    else hint += "จุดเรียงตัวใกล้เส้นตรงดี ใช้ความชันของเส้นนี้ได้. ";
    note.textContent = hint;
    // triangle
    var Xs = u.map(function (p) { return p.X; }), lo = Math.min.apply(null, Xs), hi = Math.max.apply(null, Xs);
    var Xa = lo + (hi - lo) * gp.a, Xb = lo + (hi - lo) * gp.b, ya = f.m * Xa + f.c, yb = f.m * Xb + f.c;
    var dX = Xb - Xa, dy = yb - ya;
    if (gp.showTri && Math.abs(dX) > 1e-12) {
      $("gpTriOut").innerHTML = '<table class="data fit"><tbody>' +
        "<tr><th>จุดล่าง (X₁, y₁)</th><td>(" + sig(Xa) + ", " + sig(ya) + ")</td></tr>" +
        "<tr><th>จุดบน (X₂, y₂)</th><td>(" + sig(Xb) + ", " + sig(yb) + ")</td></tr>" +
        "<tr><th>Δx = X₂ − X₁</th><td>" + sig(dX) + "</td></tr>" +
        "<tr><th>Δy = y₂ − y₁</th><td>" + sig(dy) + "</td></tr>" +
        "<tr><th>ความชัน = Δy ÷ Δx</th><td><b>" + sig(dy / dX) + (su ? " " + esc(su) : "") + "</b></td></tr></tbody></table>";
    } else $("gpTriOut").innerHTML = "";
  }
  function dataToText() {
    $("gpData").value = gp.pts.map(function (p) { return C1.fmt(p.x, 4) + " " + C1.fmt(p.y, 4); }).join("\n").replace(/−/g, "-");
  }
  function parseText() {
    var lines = $("gpData").value.split(/\n+/), pts = [], bad = 0;
    lines.forEach(function (ln) {
      if (!ln.trim()) return;
      var a = ln.trim().split(/[\s,;]+/);
      var x = parseFloat(a[0]), y = parseFloat(a[1]);
      if (a.length >= 2 && isFinite(x) && isFinite(y)) pts.push({ x: x, y: y }); else bad++;
    });
    gp.pts = pts.slice(0, 30);
    $("gpDataMsg").textContent = bad ? "ข้าม " + bad + " บรรทัดที่อ่านไม่ได้ (ใช้รูปแบบ  x y  ต่อบรรทัด)" : (pts.length > 30 ? "ใช้ 30 จุดแรก" : "");
  }
  function refresh(textToo) { if (textToo) dataToText(); draw(); outputs(); }
  function generate() {
    var r = C1.rng(gp.seed), n = gp.n, tr = TR[gp.truth], pts = [], i;
    for (i = 1; i <= n; i++) {
      var x = +(gp.xmax * i / n).toFixed(2), X = tr.f(x);
      pts.push({ x: x, y: +(gp.m * X + gp.c + gp.noise * C1.gauss(r)).toFixed(3) });
    }
    gp.pts = pts; refresh(true);
  }
  function init() {
    if (!$("gpSvg")) return;
    var P = {};
    P.m = C1.pair("gpM", function (v) { gp.m = v; generate(); });
    P.c = C1.pair("gpC", function (v) { gp.c = v; generate(); });
    P.noise = C1.pair("gpNoise", function (v) { gp.noise = v; generate(); });
    P.n = C1.pair("gpN", function (v) { gp.n = Math.round(v); generate(); });
    P.xmax = C1.pair("gpXmax", function (v) { gp.xmax = Math.max(0.1, v); generate(); });
    C1.seg("gpTruth", function (v) { gp.truth = v; generate(); });
    C1.seg("gpMode", function (v) { gp.mode = v; refresh(false); });
    $("gpNew").addEventListener("click", function () { gp.seed = (gp.seed * 31 + 7) % 100003; generate(); });
    $("gpFit").addEventListener("change", function () { gp.showFit = $("gpFit").checked; refresh(false); });
    $("gpTri").addEventListener("change", function () { gp.showTri = $("gpTri").checked; refresh(false); });
    $("gpClear").addEventListener("click", function () { gp.pts = []; refresh(true); });
    $("gpUndo").addEventListener("click", function () { gp.pts.pop(); refresh(true); });
    $("gpData").addEventListener("input", function () { parseText(); draw(); outputs(); });
    ["gpXn", "gpXu", "gpYn", "gpYu"].forEach(function (id) { $(id).addEventListener("input", function () { draw(); outputs(); }); });
    function markSeg(id, v) { Array.prototype.forEach.call($(id).querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === v ? "true" : "false"); }); }
    var PRE = {
      vt: [["t", "s", "v", "m/s"], [[1, 5.1], [2, 7.9], [3, 11.2], [4, 13.9], [5, 17.1]]],
      boyle: [["V", "L", "P", "kPa"], [[2, 200], [4, 100], [5, 80], [8, 50]]],
      pend: [["l", "m", "T", "s"], [[0.2, 0.90], [0.4, 1.27], [0.6, 1.55], [0.8, 1.79], [1.0, 2.01]]]
    };
    C1.seg("gpPre", function (v) {
      var P0 = PRE[v]; if (!P0) return;
      $("gpXn").value = P0[0][0]; $("gpXu").value = P0[0][1]; $("gpYn").value = P0[0][2]; $("gpYu").value = P0[0][3];
      gp.pts = P0[1].map(function (q) { return { x: q[0], y: q[1] }; });
      gp.mode = "lin"; markSeg("gpMode", "lin"); gp.a = 0.2; gp.b = 0.85; refresh(true);
    });
    $("gpReset").addEventListener("click", function () {
      gp.m = 2.5; gp.c = 1; gp.noise = 0.6; gp.n = 8; gp.xmax = 10; gp.seed = 5; gp.truth = "lin"; gp.mode = "lin"; gp.a = 0.2; gp.b = 0.85;
      P.m.set(2.5); P.c.set(1); P.noise.set(0.6); P.n.set(8); P.xmax.set(10);
      $("gpFit").checked = true; $("gpTri").checked = true; gp.showFit = true; gp.showTri = true;
      Array.prototype.forEach.call($("gpTruth").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === "lin" ? "true" : "false"); });
      Array.prototype.forEach.call($("gpMode").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === "lin" ? "true" : "false"); });
      $("gpXn").value = "t"; $("gpXu").value = "s"; $("gpYn").value = "s"; $("gpYu").value = "m";
      generate();
    });
    // dragging
    C1.drag($("gpSvg"), function (p) {
      if (p.x < ML - 4 || p.x > W - MR + 4 || p.y < MT - 4 || p.y > H - MB + 4) return null;
      var u = usable(), f = fit(u), tr = TR[gp.mode], i, best = null, bd = 18 * 18;
      if (f && gp.showTri && u.length > 1) {
        var Xs = u.map(function (q) { return q.X; }), lo = Math.min.apply(null, Xs), hi = Math.max.apply(null, Xs);
        [["a", gp.a], ["b", gp.b]].forEach(function (k) {
          var X = lo + (hi - lo) * k[1], dx = PX(X) - p.x, dy = PY(f.m * X + f.c) - p.y, d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = { k: k[0] }; }
        });
      }
      for (i = 0; i < gp.pts.length; i++) {
        var q = gp.pts[i]; if (!tr.ok(q.x)) continue;
        var dx2 = PX(tr.f(q.x)) - p.x, dy2 = PY(q.y) - p.y, d2 = dx2 * dx2 + dy2 * dy2;
        if (d2 < bd) { bd = d2; best = { k: "p", i: i }; }
      }
      if (!best && gp.pts.length < 30) {
        var X0 = IX(p.x), x0 = tr.g(X0);
        if (isFinite(x0) && tr.ok(x0)) { gp.pts.push({ x: +x0.toFixed(3), y: +IY(p.y).toFixed(3) }); best = { k: "p", i: gp.pts.length - 1 }; refresh(true); }
      }
      return best;
    }, function (p, type, t) {
      var tr = TR[gp.mode];
      if (type === "down") gp.frozen = view;
      if (type === "up") { gp.frozen = null; refresh(true); return; }
      if (t.k === "p") {
        var X = IX(p.x), x = tr.g(X), y = IY(p.y);
        if (gp.mode === "inv" && Math.abs(X) < 1e-6) return;
        if (gp.mode === "sq" || gp.mode === "sqrt") { if (X < 0) X = 0; x = tr.g(X); }
        x = +x.toPrecision(4); y = +y.toPrecision(4);
        if (isFinite(x) && isFinite(y)) { gp.pts[t.i] = { x: x, y: y }; refresh(type === "up" || true); }
      } else {
        var u = usable(); if (u.length < 2) return;
        var Xs = u.map(function (q) { return q.X; }), lo = Math.min.apply(null, Xs), hi = Math.max.apply(null, Xs);
        if (hi - lo < 1e-12) return;
        var fr = C1.clamp((IX(p.x) - lo) / (hi - lo), 0, 1);
        if (t.k === "a") gp.a = fr; else gp.b = fr;
        draw(); outputs();
      }
    });
    generate();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
