/* M.4 chapter 2 simulations 5-8. Needs ch01-lib.js and ch02-sim.js. */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$, H = window.C2.h;
  var num = H.num, sig = H.sig, txt = H.txt, ln = H.ln, dot = H.dot, car = H.car, person = H.person, nice = H.nice, range = H.range,
    panel = H.panel, path = H.path, sample = H.sample, box = H.box, render = H.render, player = H.player, chips = H.chips, pairs = H.pairs, f1 = H.f1;
  var sub = function (n) { return String(n).replace(/\d/g, function (d) { return "₀₁₂₃₄₅₆₇₈₉"[d]; }); };
  var INK = H.colors.INK, CX = H.colors.CX, CV = H.colors.CV, CA = H.colors.CA, CP = H.colors.CP;

  /* =====================================================================
     5. ticker-timer tape
     ===================================================================== */
  (function () {
    var svg = $("s5Svg"); if (!svg) return;
    var def = { u: 20, a: 100, n: 12 };
    var P = pairs({ u: "s5u", a: "s5a", n: "s5n" }, changed);
    var f = 50, picks = [3], quiz = null, shown = 999, raf = null;
    function T() { return 1 / f; }
    function prm() { return quiz ? quiz : { u: P.u.get(), a: P.a.get(), n: P.n.get() }; }
    function dots() {
      var p = prm(), r = [], i;
      for (i = 0; i < p.n; i++) {
        var t = i * T(), x = p.u * t + .5 * p.a * t * t, v = p.u + p.a * t;
        if (v < -1e-9) break;
        r.push(x);
      }
      return r;
    }
    function draw() {
      var d = dots(), n = d.length, max = d[n - 1] || 1;
      var minGap = max; for (var i = 1; i < n; i++) minGap = Math.min(minGap, d[i] - d[i - 1]);
      var k = C1.clamp(26 / (minGap || 1), 300 / (max || 1), 900 / (max || 1));
      var W = Math.max(340, max * k + 60), X = function (v) { return 30 + v * k; }, o = "";
      o += '<rect x="10" y="48" width="' + f1(W - 20) + '" height="46" rx="4" fill="#FFF7ED" stroke="' + INK + '" stroke-width="1.6"/>';
      var show = Math.min(n, shown);
      for (i = 0; i < show; i++) {
        var sel = picks.indexOf(i) >= 0;
        o += '<circle cx="' + f1(X(d[i])) + '" cy="71" r="' + (sel ? 7 : 4) + '" fill="' + (sel ? CP : INK) + '"/>';
        o += txt(X(d[i]), i % 2 && k * (d[i] - d[i - 1]) < 22 ? 30 : 42, String(i), 12, sel ? CP : "#475569");
        if ($("s5Lab").checked) o += txt(X(d[i]), i % 2 ? 128 : 112, num(d[i], 2), 11.5) + ln(X(d[i]), 94, X(d[i]), i % 2 ? 118 : 102, "#CBD5E1", 1);
      }
      if (picks.length === 2) {
        var a = Math.min(picks[0], picks[1]), b = Math.max(picks[0], picks[1]);
        o += ln(X(d[a]), 146, X(d[b]), 146, CV, 3) + ln(X(d[a]), 140, X(d[a]), 152, CV, 2.5) + ln(X(d[b]), 140, X(d[b]), 152, CV, 2.5) + txt((X(d[a]) + X(d[b])) / 2, 165, num(d[b] - d[a], 2) + " cm", 13, CV);
      }
      o += txt(14, 165, "← ดึง · ตำแหน่ง (cm)", 11.5, "#475569", "start");
      svg.setAttribute("viewBox", "0 0 " + f1(W) + " 174"); svg.style.width = f1(W) + "px"; svg.innerHTML = o;

      // v-t graph from neighbouring dots
      var vs = [];
      for (i = 1; i < n - 1; i++) vs.push([i * T(), (d[i + 1] - d[i - 1]) / (2 * T())]);
      var g = "", slope = 0;
      if (vs.length > 1) {
        var Pg = panel({ x: 40, y: 22, w: 292, h: 120, xr: [0, (n - 1) * T()], yr: range(vs.map(function (q) { return q[1]; }), .15, 10), label: "v (cm/s) จากจุดข้างเคียง", color: CV });
        slope = (vs[vs.length - 1][1] - vs[0][1]) / (vs[vs.length - 1][0] - vs[0][0]);
        g = Pg.g + path(Pg, vs, CV, 2) + vs.map(function (q) { return dot(Pg.X(q[0]), Pg.Y(q[1]), 4, CV); }).join("");
      }
      render($("s5G"), 164, g);

      var out = "";
      if (picks.length === 1) {
        var j = picks[0];
        if (j > 0 && j < n - 1) out = box("ความเร็วที่จุด " + j, num((d[j + 1] - d[j - 1]) / (2 * T()), 1) + " cm/s = " + num((d[j + 1] - d[j - 1]) / (2 * T()) / 100, 3) + " m/s") +
          box("วิธีคิด", "(x" + sub(j + 1) + " − x" + sub(j - 1) + ") ÷ 2T = (" + num(d[j + 1], 2) + " − " + num(d[j - 1], 2) + ") ÷ " + num(2 * T(), 3), true);
        else out = box("จุดปลายแถบ", "หาความเร็วไม่ได้ เพราะไม่มีจุดข้างเคียงครบสองข้าง", true);
      } else if (picks.length === 2) {
        var p0 = Math.min(picks[0], picks[1]), p1 = Math.max(picks[0], picks[1]), dt = (p1 - p0) * T();
        out = box("จุด " + p0 + " ถึง " + p1, (p1 - p0) + " ช่วง = " + num(dt, 3) + " s") + box("ระยะ", num(d[p1] - d[p0], 2) + " cm") + box("อัตราเร็วเฉลี่ย", num((d[p1] - d[p0]) / dt, 1) + " cm/s = " + num((d[p1] - d[p0]) / dt / 100, 3) + " m/s", true);
      }
      if (!quiz && vs.length > 1) out += box("ความชันกราฟ v–t (ความเร่ง)", num(slope, 0) + " cm/s² = " + num(slope / 100, 2) + " m/s²", true);
      $("s5Out").innerHTML = out;
    }
    function changed() { quiz = null; $("s5Qz").hidden = true; picks = picks.filter(function (i) { return i < dots().length; }); if (!picks.length) picks = [1]; shown = 999; draw(); }
    svg.addEventListener("click", function (e) {
      var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (e.clientX - r.left) / r.width * vb.width;
      var d = dots(), max = d[d.length - 1] || 1, best = -1, bd = 26;
      var cs = svg.querySelectorAll("circle");
      for (var i = 0; i < cs.length; i++) { var dd = Math.abs(+cs[i].getAttribute("cx") - x); if (dd < bd) { bd = dd; best = i; } }
      if (best < 0) return;
      if ($("s5Two").checked) { if (picks.length === 1 && picks[0] !== best) picks.push(best); else picks = [best]; }
      else picks = [best];
      draw();
    });
    ["s5Lab", "s5Two"].forEach(function (id) { $(id).addEventListener("change", function () { if (id === "s5Two" && !this.checked) picks = picks.slice(0, 1); draw(); }); });
    C1.seg("s5F", function (v) { f = +v; changed(); });
    $("s5Run").addEventListener("click", function () {
      if (raf) clearInterval(raf);
      var n = dots().length; shown = C1.reduce ? n : 1; draw();
      raf = setInterval(function () { shown++; draw(); if (shown >= n) { clearInterval(raf); raf = null; shown = 999; } }, 220);
    });
    chips("s5Pre", function (v) {
      var o = { const: { u: 60, a: 0, n: 12 }, acc: { u: 10, a: 200, n: 14 }, dec: { u: 120, a: -400, n: 14 }, fall: { u: 0, a: 980, n: 12 } }[v];
      Object.keys(o).forEach(function (k) { P[k].set(o[k]); }); picks = [3]; changed();
    });
    $("s5New").addEventListener("click", function () {
      var a = (Math.floor(Math.random() * 7) - 2) * 100 || 500, u = a < 0 ? 100 + Math.floor(Math.random() * 6) * 10 : 10 + Math.floor(Math.random() * 6) * 10;
      quiz = { u: u, a: a, n: 11 }; picks = [3]; shown = 999;
      $("s5Qz").hidden = false; $("s5Ans").value = ""; $("s5Fb").textContent = ""; $("s5Lab").checked = true; draw();
    });
    $("s5Chk").addEventListener("click", function () {
      if (!quiz) return;
      var g = parseFloat($("s5Ans").value), a = quiz.a / 100;
      if (!isFinite(g)) { $("s5Fb").textContent = "พิมพ์ตัวเลขก่อน"; return; }
      var ok = Math.abs(g - a) <= Math.max(.1, Math.abs(a) * .05);
      $("s5Fb").innerHTML = ok ? '<span class="good">ถูกต้อง! a = ' + num(a) + " m/s²</span>" : '<span class="bad">ยังไม่ถูก ลองหาความเร็วที่จุด 1 กับจุด 9 แล้วหารด้วยเวลา 8 ช่วง</span>';
    });
    $("s5Reset").addEventListener("click", function () { P.u.set(def.u); P.a.set(def.a); P.n.set(def.n); f = 50; Array.prototype.forEach.call($("s5F").children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === "50"); }); picks = [3]; $("s5Lab").checked = true; $("s5Two").checked = false; changed(); });
    draw();
  })();

  /* =====================================================================
     6. instantaneous velocity
     ===================================================================== */
  (function () {
    var svg = $("s6Svg"); if (!svg) return;
    var F = {
      sq: { n: "x = t²", f: function (t) { return t * t; }, d: function (t) { return 2 * t; } },
      hill: { n: "x = 8t − t²", f: function (t) { return 8 * t - t * t; }, d: function (t) { return 8 - 2 * t; } },
      cube: { n: "x = t³ ÷ 8", f: function (t) { return t * t * t / 8; }, d: function (t) { return 3 * t * t / 8; } },
      wave: { n: "x = 10 sin(πt/5)", f: function (t) { return 10 * Math.sin(Math.PI * t / 5); }, d: function (t) { return 2 * Math.PI * Math.cos(Math.PI * t / 5); } }
    };
    var key = "sq", raf = null;
    var P = pairs({ t: "s6t", d: "s6d" }, function () { stop(); draw(); });
    function mid() { return $("s6Mid").checked; }
    function ends(t, d) { return mid() ? [Math.max(0, t - d / 2), t + d / 2] : [t, t + d]; }
    function vav(g, t, d) { var e = ends(t, d); return (g.f(e[1]) - g.f(e[0])) / (e[1] - e[0]); }
    function draw() {
      var g = F[key], t = P.t.get(), d = P.d.get(), e = ends(t, d), m = vav(g, t, d), inst = g.d(t);
      var zoom = $("s6Zoom").checked, w = zoom ? Math.max(d * 1.6, .12) : null;
      var xr = zoom ? [Math.max(0, t - w), t + w] : [0, 10];
      var pts = sample(g.f, xr[0], xr[1], 160), ys = pts.map(function (q) { return q[1]; });
      var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), pad = (hi - lo) * .12 || .5;
      var Pn = panel({ x: 46, y: 22, w: 286, h: 220, xr: xr, yr: zoom ? [lo - pad, hi + pad] : range(ys, .08, 2), label: "x (m) : " + g.n, color: CX });
      var o = '<clipPath id="s6c"><rect x="46" y="22" width="286" height="220"/></clipPath>' + Pn.g + '<g clip-path="url(#s6c)">';
      var line = function (slope, t0, x0) { return [[xr[0], x0 + slope * (xr[0] - t0)], [xr[1], x0 + slope * (xr[1] - t0)]]; };
      o += path(Pn, pts, CX);
      o += path(Pn, line(m, e[0], g.f(e[0])), "#F59E0B", 2.5);
      if ($("s6Tan").checked) o += path(Pn, line(inst, t, g.f(t)), CP, 2.5, "7 5");
      o += ln(Pn.X(e[0]), Pn.Y(g.f(e[0])), Pn.X(e[1]), Pn.Y(g.f(e[0])), "#64748B", 1.4, "4 3") + ln(Pn.X(e[1]), Pn.Y(g.f(e[0])), Pn.X(e[1]), Pn.Y(g.f(e[1])), "#64748B", 1.4, "4 3");
      o += dot(Pn.X(e[0]), Pn.Y(g.f(e[0])), 5, "#F59E0B") + dot(Pn.X(e[1]), Pn.Y(g.f(e[1])), 5, "#F59E0B") + dot(Pn.X(t), Pn.Y(g.f(t)), 6, CP) + "</g>";
      o += txt(60, 272, "── เส้นตัด (v เฉลี่ย)", 12, "#B45309", "start") + txt(326, 272, "- - เส้นสัมผัส (v ขณะหนึ่ง)", 12, CP, "end");
      render(svg, 280, o);
      $("s6Out").innerHTML = box("ช่วงเวลาที่ใช้", num(e[0], 3) + " ถึง " + num(e[1], 3) + " s") + box("Δx", num(g.f(e[1]) - g.f(e[0]), 4) + " m") +
        box("ความเร็วเฉลี่ย Δx/Δt", num(m, 4) + " m/s") + box("ความเร็วขณะหนึ่งที่ t = " + num(t), num(inst, 4) + " m/s") + box("ต่างกัน", num(Math.abs(m - inst), 4) + " m/s", true);
      var rows = [2, 1, .5, .1, .01].map(function (q) { return "<tr><td>" + q + "</td><td>" + num(vav(g, t, q), 4) + "</td></tr>"; }).join("");
      $("s6Tb").innerHTML = rows;
    }
    function stop() { if (raf) clearInterval(raf); raf = null; $("s6Shr").textContent = "▶ บีบ Δt ให้เล็กลง"; }
    $("s6Shr").addEventListener("click", function () {
      if (raf) { stop(); return; }
      if (P.d.get() <= .06) P.d.set(3);
      this.textContent = "⏸ หยุด";
      raf = setInterval(function () { var d = P.d.get() * .9; if (d <= .05) { d = .05; stop(); } P.d.set(Math.round(d * 1000) / 1000); draw(); }, 110);
    });
    chips("s6Fn", function (v) { key = v; stop(); draw(); });
    ["s6Mid", "s6Zoom", "s6Tan"].forEach(function (id) { $(id).addEventListener("change", draw); });
    $("s6Reset").addEventListener("click", function () { stop(); key = "sq"; P.t.set(2); P.d.set(2); $("s6Mid").checked = false; $("s6Zoom").checked = false; $("s6Tan").checked = true; draw(); });
    draw();
  })();

  /* =====================================================================
     7. two cars
     ===================================================================== */
  (function () {
    var svg = $("s7Svg"), gs = $("s7G"); if (!svg) return;
    var def = { x1: 0, u1: 12, a1: 0, d1: 0, x2: 0, u2: 0, a2: 2, d2: 0, T: 16 };
    var map = {}; Object.keys(def).forEach(function (k) { map[k] = "s7" + (k === "T" ? "D" : k); });
    var P = pairs(map, changed), c;
    function pos(k, t) { var p = c.p, tt = Math.max(0, t - p["d" + k]); return p["x" + k] + p["u" + k] * tt + .5 * p["a" + k] * tt * tt; }
    function vel(k, t) { var p = c.p; return t < p["d" + k] ? 0 : p["u" + k] + p["a" + k] * (t - p["d" + k]); }
    function prep() {
      var p = {}; Object.keys(P).forEach(function (k) { p[k] = P[k].get(); }); c = { p: p };
      var diff = function (t) { return pos(1, t) - pos(2, t); }, meets = [], N = 1600, i, prev = diff(0), together = 0;
      for (i = 0; i <= N; i++) {
        var t = p.T * i / N, v = diff(t);
        if (Math.abs(v) < 1e-9) { together++; if (!meets.length || t - meets[meets.length - 1] > p.T / 100) meets.push(t); }
        else if (i && prev * v < 0) {
          var a = p.T * (i - 1) / N, b = t, j;
          for (j = 0; j < 40; j++) { var m = (a + b) / 2; if (diff(a) * diff(m) <= 0) b = m; else a = m; }
          meets.push((a + b) / 2);
        }
        prev = v;
      }
      c.all = together > N * .9; c.meets = c.all ? [] : meets;
      c.s1 = sample(function (t) { return pos(1, t); }, 0, p.T, 160); c.s2 = sample(function (t) { return pos(2, t); }, 0, p.T, 160);
      c.xr = range(c.s1.concat(c.s2).map(function (q) { return q[1]; }), .06, 10);
    }
    function draw(t) {
      var p = c.p, lo = c.xr[0], hi = c.xr[1], X = function (x) { return 30 + (x - lo) / (hi - lo) * 280; }, o = "", k;
      [1, 2].forEach(function (i) {
        var y = i === 1 ? 46 : 96, x = pos(i, t);
        o += '<rect x="0" y="' + (y - 4) + '" width="340" height="16" fill="#CBD5E1"/>' + car(X(x), y + 2, i === 1 ? "#FF7A8A" : "#60A5FA", vel(i, t) < -1e-9 || (vel(i, t) === 0 && p["u" + i] < 0), .9);
        o += txt(6, y - 28, (i === 1 ? "รถ ก " : "รถ ข ") + "x = " + num(x, 1) + " m · v = " + num(vel(i, t), 1) + " m/s", 12, i === 1 ? CP : CX, "start", 500);
      });
      var st = nice(hi - lo, 6); for (k = Math.ceil(lo / st) * st; k <= hi; k += st) o += ln(X(k), 110, X(k), 116, INK, 1.4) + txt(X(k), 128, num(k), 11);
      render(svg, 132, o);
      var Px = panel({ x: 40, y: 22, w: 292, h: 170, xr: [0, p.T], yr: c.xr, label: "x (m)", color: CX, hideZeroX: true });
      var g = Px.g + path(Px, c.s1, CP) + path(Px, c.s2, CX) + ln(Px.X(t), Px.Y(c.xr[0]), Px.X(t), Px.Y(c.xr[1]), "#64748B", 1.4, "4 4") + dot(Px.X(t), Px.Y(pos(1, t)), 5, CP) + dot(Px.X(t), Px.Y(pos(2, t)), 5, CX);
      c.meets.forEach(function (m) { g += dot(Px.X(m), Px.Y(pos(1, m)), 7, "#7C3AED"); });
      var v1 = sample(function (q) { return vel(1, q); }, 0, p.T, 320), v2 = sample(function (q) { return vel(2, q); }, 0, p.T, 320);
      var Pv = panel({ x: 40, y: 228, w: 292, h: 100, xr: [0, p.T], yr: range(v1.concat(v2).map(function (q) { return q[1]; }), .12, 4), label: "v (m/s)", color: CV });
      g += Pv.g + path(Pv, v1, CP, 2.5) + path(Pv, v2, CX, 2.5) + dot(Pv.X(t), Pv.Y(vel(1, t)), 4.5, CP) + dot(Pv.X(t), Pv.Y(vel(2, t)), 4.5, CX);
      render(gs, 346, g);
      var h = box("ระยะห่างตอนนี้", num(Math.abs(pos(1, t) - pos(2, t)), 1) + " m");
      if (c.all) h += box("การพบกัน", "อยู่ตำแหน่งเดียวกันตลอด", true);
      else if (!c.meets.length) h += box("การพบกัน", "ไม่พบกันในช่วง " + num(p.T) + " s ลองเพิ่มเวลาหรือเปลี่ยนค่า", true);
      else h += box("พบกัน (จุดสีม่วง)", c.meets.map(function (m) { return "t = " + num(m) + " s ที่ x = " + num(pos(1, m), 1) + " m (vก " + num(vel(1, m), 1) + ", vข " + num(vel(2, m), 1) + ")"; }).join("<br>"), true);
      $("s7Out").innerHTML = h;
    }
    var pl = player("s7", function () { return c.p.T; }, draw);
    function changed() { pl.stop(); prep(); pl.paint(); }
    function load(o) { Object.keys(def).forEach(function (k) { P[k].set(o[k] != null ? o[k] : def[k]); }); prep(); pl.set(0); }
    chips("s7Pre", function (v) {
      load({ chase: {}, head: { x1: 0, u1: 8, a2: 0, x2: 200, u2: -12 }, late: { u1: 8, u2: 14, a2: 0, d2: 4 }, twice: { u1: 10, x2: -20, u2: 20, a2: -2, T: 14 }, race: { u1: 0, a1: 3, u2: 0, a2: 2, x2: 40, T: 12 } }[v]);
    });
    $("s7Reset").addEventListener("click", function () { load(def); });
    load(def); pl.set(12);
  })();

  /* =====================================================================
     8. graph games
     ===================================================================== */
  (function () {
    var svg = $("s8Svg"); if (!svg) return;
    var mode = "walk", D = 10, target = [], rec = [], raf = null, t0 = 0, level = 1, speed = 1, best = 0;
    var joy = $("s8J");
    function rnd(n) { return Math.floor(Math.random() * n); }
    function makeTarget() {
      var cuts = level === 1 ? [0, 5, 10] : level === 2 ? [0, 3, 6, 10] : [0, 2, 4, 7, 10];
      var x = 2 + rnd(5), pts = [[0, x]];
      for (var i = 1; i < cuts.length; i++) {
        var nx;
        do { nx = rnd(11); } while (Math.abs(nx - x) > (cuts[i] - cuts[i - 1]) * 2.5 || (level === 1 && nx === x) || (i > 1 && nx === x && pts[i - 1][1] === pts[i - 2][1]));
        x = nx; pts.push([cuts[i], x]);
      }
      return pts;
    }
    function at(pts, t) { for (var i = 1; i < pts.length; i++) if (t <= pts[i][0]) { var a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; }
    function drawWalk(t, msg) {
      var x = +joy.value, X = function (v) { return 30 + v * 28; }, o = "";
      o += ln(20, 62, 320, 62, INK, 2);
      for (var i = 0; i <= 10; i++) o += ln(X(i), 58, X(i), 66, INK, 1.4) + txt(X(i), 80, i, 11.5);
      o += person(X(x), 60, "#FF7A8A") + txt(334, 80, "m", 11, "#475569", "end");
      var P = panel({ x: 36, y: 112, w: 296, h: 190, xr: [0, D], yr: [0, 10], ny: 5, label: "x (m)  เส้นประ = เป้าหมาย", color: CX });
      o += P.g + path(P, target, "#94A3B8", 4, "8 6") + path(P, rec, CP, 3);
      if (t != null) o += ln(P.X(t), 112, P.X(t), 302, "#64748B", 1.2, "4 4") + dot(P.X(t), P.Y(x), 5, CP);
      if (msg) o += '<rect x="70" y="170" width="220" height="52" rx="14" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>' + txt(180, 203, msg, 20, CP, "middle", 500);
      render(svg, 320, o);
    }
    function halt() { if (raf) cancelAnimationFrame(raf); raf = null; $("s8Go").textContent = "▶ เริ่มเดิน"; }
    function start() {
      if (raf) { halt(); rec = []; drawWalk(); return; }
      rec = []; t0 = null; var cd = 3;
      joy.value = target[0][1]; $("s8Go").textContent = "⏹ ยกเลิก"; $("s8Out").innerHTML = "";
      function step(now) {
        if (t0 === null) t0 = now;
        var el = (now - t0) / 1000;
        if (el < cd) { drawWalk(null, "เตรียมตัว " + Math.ceil(cd - el)); raf = requestAnimationFrame(step); return; }
        var t = (el - cd) * speed;
        if (t >= D) { rec.push([D, +joy.value]); halt(); finish(); return; }
        rec.push([t, +joy.value]); drawWalk(t); raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
    }
    function finish() {
      var s = 0, n = 100;
      for (var i = 0; i <= n; i++) { var t = D * i / n; s += Math.abs(at(rec, t) - at(target, t)); }
      var err = s / (n + 1), score = Math.round(C1.clamp(100 - (err - .2) * 40, 0, 100));
      best = Math.max(best, score);
      drawWalk(D);
      $("s8Out").innerHTML = box("คะแนนรอบนี้", score + " / 100") + box("ดีที่สุด", best + " / 100") + box("ห่างจากกราฟเฉลี่ย", num(err) + " m") +
        box("คำแนะนำ", score >= 85 ? "เยี่ยมมาก! ลองระดับยากขึ้น" : score >= 60 ? "ดีแล้ว ดูความชันของเส้นประ ชันมากต้องเดินเร็ว" : "ดูเส้นประก่อนเริ่ม: เส้นขึ้น = เดินไปขวา เส้นราบ = หยุด เส้นลง = เดินกลับซ้าย", true);
    }
    joy.addEventListener("input", function () { if (!raf) drawWalk(); });
    $("s8Go").addEventListener("click", start);
    function newWalk() { halt(); target = makeTarget(); rec = []; joy.value = target[0][1]; $("s8Out").innerHTML = ""; drawWalk(); }
    $("s8New").addEventListener("click", newWalk);
    C1.seg("s8Lv", function (v) { level = +v; newWalk(); });
    C1.seg("s8Sp", function (v) { speed = +v; });

    /* mode 2: watch the car, pick the graph */
    var Q = null, score = 0, total = 0, anim = null;
    var KINDS = [
      { n: "ความเร็วคงตัว ไปทางบวก", u: 2, a: 0 }, { n: "ความเร็วคงตัว ไปทางลบ", u: -2, a: 0 }, { n: "เร็วขึ้น ไปทางบวก", u: 0, a: 1 },
      { n: "ช้าลง ไปทางบวก", u: 4, a: -1 }, { n: "เร็วขึ้น ไปทางลบ", u: 0, a: -1 }, { n: "ช้าลง ไปทางลบ", u: -4, a: 1 }, { n: "กลับทิศกลางทาง", u: 2, a: -1 }
    ];
    function mini(k, type) {
      var f = type === "x" ? function (t) { return k.u * t + .5 * k.a * t * t; } : function (t) { return k.u + k.a * t; };
      var P = panel({ x: 30, y: 18, w: 120, h: 80, xr: [0, 4], yr: type === "x" ? [-9, 9] : [-5, 5], ny: 2, label: type === "x" ? "x" : "v", xlabel: "t", color: type === "x" ? CX : CV });
      return '<svg viewBox="0 0 165 116" role="img" aria-label="กราฟตัวเลือก">' + P.g + path(P, sample(f, 0, 4, 30), type === "x" ? CX : CV) + "</svg>";
    }
    function carAt(t) {
      var k = Q.k, x = k.u * t + .5 * k.a * t * t, X = function (m) { return 170 + m * 17; };
      var o = '<rect x="0" y="48" width="340" height="18" fill="#CBD5E1"/>' + ln(X(0), 20, X(0), 72, CV, 2, "4 4");
      for (var i = -8; i <= 8; i += 2) o += ln(X(i), 68, X(i), 74, INK, 1.4) + txt(X(i), 88, num(i), 11);
      o += car(X(x), 55, "#FF7A8A", k.u + k.a * t < 0 || (k.u + k.a * t === 0 && k.a < 0)) + txt(8, 18, "t = " + num(t, 1) + " s", 13, INK, "start") + txt(332, 100, "x (m)  ขวาเป็นบวก", 11, "#475569", "end");
      render($("s8Car"), 106, o);
    }
    function replay() {
      if (anim) cancelAnimationFrame(anim);
      var s = null;
      (function step(now) {
        if (now === undefined) { anim = requestAnimationFrame(step); return; }
        if (s === null) s = now;
        var t = Math.min(4, (now - s) / 1000);
        carAt(t); if (t < 4) anim = requestAnimationFrame(step);
      })();
    }
    function newQ() {
      var i = rnd(KINDS.length), type = Math.random() < .5 ? "x" : "v", ids = [i];
      while (ids.length < 4) { var j = rnd(KINDS.length); if (ids.indexOf(j) < 0) ids.push(j); }
      ids.sort(function () { return Math.random() - .5; });
      Q = { k: KINDS[i], right: i, type: type, done: false };
      $("s8Q").textContent = "รถคันนี้ตรงกับกราฟ " + (type === "x" ? "ตำแหน่ง–เวลา (x–t)" : "ความเร็ว–เวลา (v–t)") + " ข้อใด";
      $("s8Opts").innerHTML = ids.map(function (id, n) { return '<button type="button" data-i="' + id + '" aria-label="ตัวเลือกที่ ' + (n + 1) + '"><b>' + "กขคง"[n] + "</b>" + mini(KINDS[id], type) + "</button>"; }).join("");
      $("s8Fb").textContent = ""; replay();
    }
    $("s8Opts").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b || !Q || Q.done) return;
      Q.done = true; total++;
      var ok = +b.getAttribute("data-i") === Q.right; if (ok) score++;
      Array.prototype.forEach.call($("s8Opts").children, function (x) { if (+x.getAttribute("data-i") === Q.right) x.classList.add("is-right"); else if (x === b) x.classList.add("is-bad"); });
      $("s8Fb").innerHTML = (ok ? '<span class="good">ถูกต้อง!</span> ' : '<span class="bad">ยังไม่ใช่</span> ') + "รถคันนี้: " + Q.k.n + " · คะแนน " + score + "/" + total;
    });
    $("s8Again").addEventListener("click", replay);
    $("s8Next").addEventListener("click", newQ);
    C1.seg("s8Mode", function (m) {
      mode = m; halt(); if (anim) cancelAnimationFrame(anim);
      $("s8Walk").hidden = m !== "walk"; $("s8Pick").hidden = m !== "pick";
      if (m === "pick") newQ(); else drawWalk();
    });
    newWalk();
  })();
})();
