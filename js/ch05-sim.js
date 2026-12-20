/* M.4 chapter 5 (งานและพลังงาน): scenes + simulations 1-8. Needs ch01-lib.js (C1). g = 10 m/s².
   Every scene is a pure function scene(params, t) -> {h, svg, done}; t = seconds since release.
   The same scenes are reused by the mission panels (ch05-play.js). */
(function (root) {
  "use strict";
  var G = 10, D2R = Math.PI / 180, INK = "#0F172A", GR = "#0d8458", RD = "#D9485F", BL = "#2457c5", OR = "#EA580C", PU = "#7C3AED", MUT = "#64748B", SKIN = "#FDDCBF";
  var C5 = root.C5 = {};

  /* ---------- trig as used in the school sheets (37°, 53°) ---------- */
  function cosd(a) { a = +a; return a === 37 ? 0.8 : a === 53 ? 0.6 : a === 60 ? 0.5 : a === 90 ? 0 : Math.cos(a * D2R); }
  function sind(a) { a = +a; return a === 37 ? 0.6 : a === 53 ? 0.8 : a === 30 ? 0.5 : Math.sin(a * D2R); }

  /* ---------- drawing helpers ---------- */
  function f1(n) { return Math.round(n * 10) / 10; }
  function num(v, d) {
    if (!isFinite(v)) return "—";
    var p = Math.pow(10, d == null ? 1 : d), r = Math.round(v * p) / p;
    var s = String(r === 0 ? 0 : r);
    if (Math.abs(r) >= 10000) s = r.toLocaleString("en-US", { maximumFractionDigits: d == null ? 1 : d });
    return s.replace("-", "−");
  }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function txt(x, y, s, size, fill, anchor, w) {
    return '<text stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke" x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + (size || 13) + '" fill="' + (fill || INK) + '" text-anchor="' + (anchor || "middle") + '" font-weight="' + (w || 400) + '" font-family="Mitr,Prompt,sans-serif">' + s + "</text>";
  }
  function ln(x1, y1, x2, y2, c, w, dash) {
    return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + (c || INK) + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function circ(x, y, r, fill, stroke, w) { return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="' + fill + '" stroke="' + (stroke || INK) + '" stroke-width="' + (w == null ? 2 : w) + '"/>'; }
  function rect(x, y, w, h, fill, rx, stroke, sw) { return '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(Math.max(0, w)) + '" height="' + f1(Math.max(0, h)) + '" rx="' + (rx == null ? 6 : rx) + '" fill="' + fill + '" stroke="' + (stroke || INK) + '" stroke-width="' + (sw == null ? 2 : sw) + '"/>'; }
  function arrow(x1, y1, x2, y2, c, w, dash) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    if (!(L >= 3)) return "";
    var h = Math.min(10, L * .6), ux = dx / L, uy = dy / L, bx = x2 - h * ux, by = y2 - h * uy;
    return ln(x1, y1, bx, by, c, w || 3.4, dash) + '<path d="M' + f1(x2) + " " + f1(y2) + "L" + f1(bx - uy * h * .55) + " " + f1(by + ux * h * .55) + "L" + f1(bx + uy * h * .55) + " " + f1(by - ux * h * .55) + 'Z" fill="' + c + '"/>';
  }
  function path(pts, stroke, w, fill, dash) {
    return '<path d="M' + pts.map(function (q) { return f1(q[0]) + " " + f1(q[1]); }).join("L") + '" fill="' + (fill || "none") + '" stroke="' + stroke + '" stroke-width="' + (w == null ? 3 : w) + '" stroke-linejoin="round" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function bg(h) { return rect(1, 1, 338, h - 2, "#F0FDFA", 14, "#99F6E4", 2); }

  /* kid: (x, y) = between the feet, about 76 units at s = 1. o.hands = [[x,y],[x,y]] in screen units */
  function kid(x, y, o) {
    o = o || {};
    var s = o.s || 1, mood = o.mood || "happy", shirt = o.shirt || "#60A5FA";
    var legs = o.sit ? "M-3 -24L12 -22L13 -6M3 -24L18 -22L19 -6" : "M-5 -24L-7 -2M5 -24L7 -2";
    var arms = { stand: "M-10 -42L-16 -27M10 -42L16 -27", cheer: "M-10 -42L-18 -58L-21 -72M10 -42L18 -58L21 -72", hold: "M-9 -40L-2 -30L6 -30M9 -40L14 -32L8 -30", up: "M-10 -42L-14 -60L-10 -74M10 -42L14 -60L10 -74", none: "" }[o.arm || "stand"];
    var eyes = '<ellipse cx="-5.5" cy="-59" rx="2.3" ry="2.8" fill="' + INK + '" stroke="none"/><ellipse cx="5.5" cy="-59" rx="2.3" ry="2.8" fill="' + INK + '" stroke="none"/>';
    var mouth = '<path d="M-4 -53q4 4.5 8 0" fill="none" stroke-width="1.7"/>', extra = "";
    if (mood === "worry") { mouth = '<path d="M-3.5 -50.5q3.5 -3.5 7 0" fill="none" stroke-width="1.7"/>'; extra = '<path d="M14 -68q5 7 0 9q-5 -2 0 -9z" fill="#7DD3FC" stroke-width="1"/>'; }
    if (mood === "tired") { eyes = '<path d="M-8 -59l5 1M8 -59l-5 1" fill="none" stroke-width="2"/>'; mouth = '<ellipse cx="0" cy="-51" rx="3" ry="2.2" fill="#7F1D1D" stroke-width="1"/>'; extra = '<path d="M14 -70q5 7 0 9q-5 -2 0 -9zM-18 -64q4 6 0 8q-4 -2 0 -8z" fill="#7DD3FC" stroke-width="1"/>'; }
    if (mood === "wow") mouth = '<ellipse cx="0" cy="-51" rx="3.5" ry="4" fill="#7F1D1D" stroke-width="1"/>';
    var o1 = '<g transform="translate(' + f1(x) + " " + f1(y) + ") scale(" + s + ')" stroke="' + INK + '" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="' + legs + '" fill="none" stroke-width="5.5"/><path d="' + legs + '" fill="none" stroke="#334155" stroke-width="3"/>' +
      (arms ? '<path d="' + arms + '" fill="none" stroke-width="4.6"/><path d="' + arms + '" fill="none" stroke="' + SKIN + '" stroke-width="2.4"/>' : "") +
      '<rect x="-11" y="-47" width="22" height="25" rx="9" fill="' + shirt + '" stroke-width="2"/>' +
      '<circle cx="0" cy="-61" r="15.5" fill="' + SKIN + '" stroke-width="2"/>' +
      '<path d="M-15 -60q-2 -20 15 -20q17 0 15 20q-4 -7 -9 -8q-2 5 -8 5q2 -3 1 -6q-9 1 -14 9z" fill="#3F2A1D" stroke-width="1.6"/>' + eyes + mouth + extra +
      '<ellipse cx="-9.5" cy="-53.5" rx="3" ry="1.8" fill="#FCA5A5" stroke="none"/><ellipse cx="9.5" cy="-53.5" rx="3" ry="1.8" fill="#FCA5A5" stroke="none"/></g>';
    if (o.hands) o.hands.forEach(function (h, i) {
      var sx = x + (i ? 9 : -9) * s, sy = y - 40 * s;
      o1 += ln(sx, sy, h[0], h[1], INK, 4.6 * s) + ln(sx, sy, h[0], h[1], SKIN, 2.4 * s);
    });
    return o1;
  }
  function crate(x, y, w, h, label) {
    return rect(x, y, w, h, "#FCD34D", 5) + ln(x + 4, y + 4, x + w - 4, y + h - 4, "#B45309", 1.4) + ln(x + w - 4, y + 4, x + 4, y + h - 4, "#B45309", 1.4) + (label ? txt(x + w / 2, y + h / 2 + 5, label, 12, INK, "middle", 500) : "");
  }
  /* horizontal energy/work bar with its own label; value can be negative */
  function hbar(y, label, val, max, color, unit) {
    var w = 130 * cl(Math.abs(val) / (max || 1), 0, 1);
    return txt(84, y + 11, label, 12, INK, "end", 500) + rect(90, y, 134, 14, "#fff", 5, "#CBD5E1", 1) + rect(92, y + 2, w, 10, color, 3, color, 0) + txt(230, y + 11.5, num(val, val && Math.abs(val) < 10 ? 2 : 1) + " " + (unit || "J"), 12, color, "start", 500);
  }
  C5.h = { f1: f1, num: num, cl: cl, txt: txt, ln: ln, circ: circ, rect: rect, arrow: arrow, path: path, kid: kid, crate: crate, hbar: hbar, bg: bg, cosd: cosd, sind: sind };

  /* =================================================================== 1. pull a box */
  function dragModel(p) {
    var Fx = p.F * cosd(p.th), Fy = p.F * sind(p.th), N = Math.max(0, p.m * G - Fy), f = p.mu * N, lift = Fy > p.m * G + 1e-9;
    var v0 = p.v0 || 0, move = v0 > 0 || Fx > f + 1e-9, fric = move ? f : Fx, a = move ? (Fx - fric) / p.m : 0;
    var full = p.s, T;
    if (!move) T = 0.8;
    else if (Math.abs(a) < 1e-9) T = full / v0;
    else if (a < 0 && v0 * v0 / (-2 * a) < full) { full = v0 * v0 / (-2 * a); T = v0 / -a; }
    else T = (-v0 + Math.sqrt(v0 * v0 + 2 * a * full)) / a;
    var sc = T > 5 ? T / 5 : 1;
    return { Fx: Fx, Fy: Fy, N: N, f: fric, move: move && full > 0, a: a, s: move ? full : 0, T: T, dur: T / sc, sc: sc, lift: lift, WF: move ? Fx * full : 0, Wf: move ? -fric * full : 0 };
  }
  function dragScene(p, t) {
    var R = dragModel(p), tt = Math.min(R.T, t * R.sc), x = R.move ? Math.min(R.s, (p.v0 || 0) * tt + .5 * R.a * tt * tt) : 0;
    var frac = p.s > 0 ? x / p.s : 0, gy = 208, bx = 14 + frac * 150, W = 46, ax = bx + W, ay = gy - 22, o = bg(246);
    var ex = ax + 64 * cosd(p.th), ey = ay - 64 * sind(p.th), mood = t > 0 && !R.move ? "tired" : (R.move && t > 0 ? "happy" : "happy");
    var max = Math.max(Math.abs(R.Fx * p.s), Math.abs((R.move ? R.f : 0) * p.s), 1);
    o += hbar(10, "งานแรงดึง", R.Fx * x, max, GR) + hbar(28, "งานเสียดทาน", -R.f * x, max, RD) + hbar(46, "งานลัพธ์", (R.Fx - R.f) * x, max, BL);
    o += rect(0, gy, 340, 14, "#E7D3B5", 0, "none", 0) + ln(0, gy, 340, gy, INK, 2);
    o += ln(14, gy + 20, 164, gy + 20, MUT, 1.2) + ln(14, gy + 15, 14, gy + 25, MUT, 1.2) + ln(164, gy + 15, 164, gy + 25, MUT, 1.2) + txt(89, gy + 33, "s = " + num(p.s) + " m  ·  ไปแล้ว " + num(x) + " m", 12, MUT);
    o += crate(bx, gy - 40, W, 40, num(p.m) + " kg");
    var kx = Math.min(ex + 24, 316);
    o += kid(kx, gy, { mood: mood, arm: "none", hands: [[ex, ey], [ex, ey]] });
    o += ln(ax, ay, ex, ey, "#92400E", 3.4);
    var L = 20 + Math.min(44, p.F * .7), fx = cl(bx - 2, 36, 300), fy = gy - 46;
    if (p.F > 0) {
      var tx = ax + L * cosd(p.th), ty = ay - L * sind(p.th);
      /* F label ends left of the kid; lifted above the f label when they would meet */
      var lab = "F " + num(p.F) + " N", lw = lab.length * 7, lx = Math.max(lw + 4, Math.min(Math.max(tx + lw / 2, ax + lw + 4), kx - 32)), ly = ty - 8;
      if (R.f > 0.05 && Math.abs(ly - fy) < 15 && lx - lw < fx + 30 && lx > fx - 30) ly = fy - 16;
      o += arrow(ax, ay, tx, ty, OR, 3.6) + txt(lx, ly, lab, 12.5, OR, "end", 500);
      if (p.th > 0 && p.th < 90) o += ln(ax, ay, tx, ay, OR, 2, "4 4") + ln(tx, ay, tx, ty, OR, 1.4, "2 4");
    }
    if (R.f > 0.05) o += arrow(bx, gy - 6, bx - Math.min(40, 8 + R.f * .6), gy - 6, RD, 3.4) + txt(fx, fy, "f " + num(R.f) + " N", 12, RD, "middle", 500);
    if (t > 0 && !R.move) o += txt(170, 90, "กล่องไม่ขยับ  งาน = 0 J", 14, RD, "middle", 500);
    return { h: 246, svg: o, done: t >= R.dur };
  }
  function dragOuts(p) {
    var R = dragModel(p);
    return [["F cosθ (แนวทางเคลื่อนที่)", num(R.Fx, 2) + " N"], ["N = mg − F sinθ", num(R.N, 2) + " N"], ["แรงเสียดทาน f", num(R.f, 2) + " N"],
      ["W ของ F", num(R.WF, 1) + " J"], ["W ของ f", num(R.Wf, 1) + " J"], ["W ของ N และ mg", "0 J (ตั้งฉาก)"], ["งานลัพธ์ = ΔEk", num(R.WF + R.Wf, 1) + " J"],
      ["สถานะ", R.lift ? "แรงยกมากกว่าน้ำหนัก กล่องลอย ลองลด F" : !R.move ? "ไม่ขยับ (F cosθ ≤ μN)" : R.a > 1e-9 ? "เร่ง a = " + num(R.a, 2) + " m/s²" : "เคลื่อนที่สม่ำเสมอ", true]];
  }

  /* =================================================================== 3. race: power */
  function raceModel(p) {
    var L = p.list, max = 0;
    L.forEach(function (q) { q.W = q.m * G * q.h; q.P = q.W / q.t; max = Math.max(max, q.t); });
    var sc = max > 6 ? max / 6 : max < 2 ? max / 2 : 1;
    return { L: L, dur: max / sc, sc: sc, Wmax: Math.max.apply(null, L.map(function (q) { return q.W; })), Pmax: Math.max.apply(null, L.map(function (q) { return q.P; })) };
  }
  function raceScene(p, t) {
    var R = raceModel(p), n = R.L.length, o = bg(300), now = t * R.sc;
    o += txt(170, 22, "เวลา " + num(Math.min(now, R.dur * R.sc), 1) + " s" + (R.sc > 1.05 ? "  (เร่งภาพ " + num(R.sc, 1) + " เท่า)" : ""), 13, INK, "middle", 500);
    R.L.forEach(function (q, i) {
      var cx = n === 1 ? 170 : 92 + i * 160, k = Math.min(1, now / q.t), gy = 214, top = 66, by = gy - 30 - k * (gy - 30 - top);
      o += rect(cx - 70, gy, 140, 8, "#E7D3B5", 2, "#B45309", 1) + rect(cx + 4, top, 56, 7, "#A16207", 2) + txt(cx + 34, top - 6, "h = " + num(q.h) + " m", 12, MUT);
      o += ln(cx - 4, 40, cx - 4, by, "#92400E", 2) + circ(cx - 4, 40, 8, "#CBD5E1") + ln(cx - 4 + 8, 40, cx - 36, gy - 46, "#92400E", 2);
      o += crate(cx - 26, by, 44, 30, num(q.m) + " kg");
      o += kid(cx - 46, gy, { s: .9, shirt: i ? "#F472B6" : "#60A5FA", arm: "none", hands: [[cx - 36, gy - 46], [cx - 33, gy - 38]], mood: k >= 1 ? "happy" : t > 0 ? (q.P > 600 ? "tired" : "worry") : "happy" });
      o += txt(cx, 234, q.name + ": " + num(q.t, 1) + " s", 13, INK, "middle", 500);
      o += txt(cx, 252, "W = " + num(q.W * k, 0) + " J", 13, GR, "middle", 500);
      o += rect(cx - 60, 260, 120, 12, "#fff", 5, "#CBD5E1", 1) + rect(cx - 58, 262, 116 * (t > 0 ? q.P / Math.max(R.Pmax, p.target || 0) : 0), 8, OR, 3, OR, 0);
      o += txt(cx, 290, "กำลัง P = " + (t > 0 ? num(q.P, 1) : "?") + " W", 13, OR, "middle", 500);
    });
    return { h: 300, svg: o, done: t >= R.dur };
  }

  /* =================================================================== 5. roller coaster */
  var cache = {};
  function track(p) {
    var h = p.h, pts = [], i, bcA = null, bcB = null;
    function add(x, y) { pts.push([x, y]); }
    if (p.track === "loop") {
      var Rr = 2.5;
      for (i = 0; i <= 40; i++) add(8 * i / 40, h * Math.pow(1 - i / 40, 2));
      add(12, 0); bcA = [8, 0]; bcB = [12, 0];
      for (i = 0; i <= 90; i++) { var a = -Math.PI / 2 + 2 * Math.PI * i / 90; add(12 + Rr * Math.cos(a), Rr + Rr * Math.sin(a)); }
      add(20, 0);
    } else {
      for (i = 0; i <= 40; i++) add(8 * i / 40, h * Math.pow(1 - i / 40, 2));
      for (i = 1; i <= 16; i++) add(8 + 4 * i / 16, 0);
      bcA = [8, 0]; bcB = [12, 0];
      if (p.track === "bc") for (i = 1; i <= 40; i++) add(12 + 8 * i / 40, 6.5 * Math.pow(i / 40, 2));
      else {
        for (i = 1; i <= 60; i++) add(12 + 12 * i / 60, p.H * (1 - Math.cos(2 * Math.PI * i / 60)) / 2);
        add(28, 0);
      }
    }
    var s = [0];
    for (i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts: pts, s: s, len: s[s.length - 1], bc: [8, 12] };
  }
  function segAt(T, s) { var lo = 0, hi = T.s.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (T.s[m] <= s) lo = m; else hi = m; } return lo; }
  function pos(T, s) {
    var i = segAt(T, s), a = T.pts[i], b = T.pts[i + 1], L = T.s[i + 1] - T.s[i] || 1e-9, k = (s - T.s[i]) / L;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / L, dy: (b[1] - a[1]) / L };
  }
  function coasterModel(p) {
    var key = [p.track, p.h, p.mu, p.H].join();
    if (cache.key === key) return cache.val;
    var T = track(p), s = 0, v = 0, t = 0, dt = 1 / 600, out = [], heat = 0, state = "run", step = 0, stillT = 0, turns = 0, wasDir = 1;
    while (t < 90 && state === "run") {
      var q = pos(T, s), on = p.mu > 0 && q.x >= 8 && q.x <= 12 && q.y < 1e-6;
      var fr = on ? p.mu * G : 0;
      v += (-G * q.dy - fr * (v > 0 ? 1 : v < 0 ? -1 : 0)) * dt;
      var ns = cl(s + v * dt, 0, T.len), nq = pos(T, ns);
      var loss = p.mu > 0 && nq.x >= 8 && nq.x <= 12 && nq.y < 1e-6 ? p.mu * G * Math.abs(ns - s) : 0;
      var v2 = 2 * (G * (p.h - nq.y) - heat - loss);           /* speed always taken from the energy balance */
      if (v2 <= 0) {
        if (nq.y < 1e-6 && p.mu > 0) { s = ns; heat = G * p.h; v = 0; state = "stop"; }
        else v = 0;
      } else {
        s = ns; heat += loss; if (v2 > 0.25) v = (v < 0 ? -1 : 1) * Math.sqrt(v2);   /* near a turning point keep the Euler speed so it can reverse */
        if (s >= T.len) state = "through";
      }
      if (v * wasDir < 0) { turns++; wasDir = -wasDir; }
      if (step++ % 10 === 0 || state !== "run") out.push([s, v, heat]);
      t += dt;
      if (turns >= 2 && p.mu === 0) break;
    }
    /* long runs (many passes over BC) are played faster so every run ends within about 12 s */
    var real = out.length / 60, sc = Math.max(1, real / 12);
    var val = { T: T, out: out, dur: real / sc, sc: sc, state: state, turns: turns };
    cache = { key: key, val: val };
    return val;
  }
  function coasterScene(p, t) {
    var R = coasterModel(p), T = R.T, i = Math.min(R.out.length - 1, Math.floor(t * 60 * R.sc)), cur = t > 0 ? R.out[i] : [0, 0, 0], q = pos(T, Math.min(cur[0], T.len - 1e-6));
    var xmax = p.track === "loop" ? 20 : p.track === "bc" ? 20 : 28, ymax = Math.max(p.h, p.H || 0, p.track === "bc" ? 6.5 : 5, 6) + 1.2;
    var kx = 320 / xmax, ky = p.track === "loop" ? Math.min(kx, 150 / ymax) : 150 / ymax, gy = 222;
    if (p.track === "loop") kx = ky = Math.min(16, 150 / ymax);
    var X = function (x) { return 10 + x * kx; }, Y = function (y) { return gy - y * ky; }, o = bg(262);
    var Ep = p.m * G * q.y, Ek = .5 * p.m * cur[1] * cur[1], Q = p.m * cur[2], E = p.m * G * p.h;
    if (t === 0) { q = pos(T, 0); Ep = E; }
    o += hbar(8, "พลังงานศักย์", Ep / 1000, E / 1000, BL, "kJ") + hbar(25, "พลังงานจลน์", Ek / 1000, E / 1000, GR, "kJ") + hbar(42, "ความร้อน", Q / 1000, E / 1000, RD, "kJ");
    o += rect(0, gy + 3, 340, 12, "#E7D3B5", 0, "none", 0);
    if (p.mu > 0 && p.track !== "loop") o += ln(X(8), gy + 3, X(12), gy + 3, RD, 7) + txt(X(10), gy + 30, "BC ฝืด μ = " + num(p.mu, 2), 12, RD, "middle", 500);
    if (p.track !== "loop") o += txt(X(8), gy + 17, "B", 12, INK, "middle", 500) + txt(X(12), gy + 17, "C", 12, INK, "middle", 500);
    o += path(T.pts.map(function (w) { return [X(w[0]), Y(w[1])]; }), "#B45309", 4);
    o += ln(X(0), Y(p.h), X(0) + 52, Y(p.h), MUT, 1.2, "4 4") + txt(X(0) + 56, Y(p.h) - 4, "h = " + num(p.h) + " m", 12, MUT, "start");
    if (p.H && p.track === "hill") o += ln(X(18), Y(p.H), X(18), gy, MUT, 1, "3 4") + txt(X(18), gy + 17, "เนิน " + num(p.H) + " m", 12, INK, "middle", 500);
    if (R.sc > 1.05 && t > 0) o += txt(336, 74, "เร่งภาพ " + num(R.sc, 1) + " เท่า", 11.5, MUT, "end");
    if (p.track === "bc") o += txt(X(19), Y(6.5) - 6, "D", 13, INK, "middle", 500);
    var cx = X(q.x), cy = Y(q.y), ang = Math.atan2(-q.dy * ky, q.dx * kx) / D2R;
    var mood = t === 0 ? "happy" : Math.abs(cur[1]) > 8 ? "wow" : (R.state === "stop" && i === R.out.length - 1) ? "happy" : "happy";
    o += '<g transform="translate(' + f1(cx) + " " + f1(cy) + ") rotate(" + f1(ang) + ')">' + kid(0, 8, { s: .42, mood: mood, arm: Math.abs(cur[1]) > 6 ? "up" : "stand", shirt: "#F472B6" }) + rect(-13, -15, 26, 11, "#F87171", 4) + circ(-7, -3, 3.6, "#334155") + circ(7, -3, 3.6, "#334155") + "</g>";
    o += txt(170, 74, "v = " + num(Math.abs(cur[1]), 1) + " m/s", 13, INK, "middle", 500);
    if (p.track === "loop") {
      var top = p.h - 5;
      o += txt(336, 92, top > 0 ? "ยอดห่วง v ≈ " + num(Math.sqrt(2 * G * top), 2) + " m/s" : "พลังงานไม่พอถึงยอดห่วง", 11.5, RD, "end", 500);
    }
    return { h: 262, svg: o, done: t >= R.dur };
  }

  /* =================================================================== 6. spring launcher */
  function springModel(p) {
    var E = .5 * p.k * p.x * p.x, R = { E: E, v: Math.sqrt(2 * E / p.m) };
    if (p.mode === "v") { R.d = E / (p.m * G); R.a = G; }
    else if (p.mode === "ramp") { R.d = E / (p.m * G * .5); R.a = G * .5; }
    else { R.d = E / (p.mu * p.m * G); R.a = p.mu * G; }
    R.T = R.v / R.a; R.sc = R.T > 2.5 ? R.T / 2.5 : R.T < 1 ? R.T / 1 : 1; R.dur = R.T / R.sc;
    return R;
  }
  function springShape(x1, y1, x2, y2) {
    var pts = [[x1, y1]], n = 10, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 7, ny = dx / L * 7;
    for (var i = 1; i < n; i++) { var s = i % 2 ? 1 : -1; pts.push([x1 + dx * i / n + nx * s, y1 + dy * i / n + ny * s]); }
    pts.push([x2, y2]); return path(pts, "#475569", 2.6);
  }
  function springScene(p, t) {
    var R = springModel(p), tt = Math.min(R.T, t * R.sc), d = t > 0 ? R.v * tt - .5 * R.a * tt * tt : 0, v = t > 0 ? R.v - R.a * tt : 0, o = bg(280);
    var Ek = t > 0 ? .5 * p.m * v * v : 0, Es = t > 0 ? 0 : R.E, other = t > 0 ? R.E - Ek : 0;
    o += hbar(8, "สปริง ½kx²", Es, R.E, PU) + hbar(25, "พลังงานจลน์", Ek, R.E, GR) + hbar(42, p.mode === "rough" ? "ความร้อน" : "ศักย์ mgh", other, R.E, p.mode === "rough" ? RD : BL);
    var comp = 8 + p.x * 90, mood = t === 0 ? "worry" : t >= R.dur ? "cheer" : "wow";
    if (p.mode === "v") {
      /* heights are measured from the ball's position on the compressed spring (y0), as in ½kx² = mgh */
      var gy = 262, max = Math.max(R.d, p.target || 0, 2) * 1.08, k = 128 / max;
      o += rect(0, gy, 340, 10, "#E7D3B5", 0, "none", 0);
      var y0 = gy - 56 + comp * .9, y = t > 0 ? y0 - d * k : y0, plate = cl(y + 8, gy - 48, gy - 48 + comp * .9);
      o += springShape(120, gy, 120, plate + 4) + rect(104, plate, 32, 6, "#94A3B8", 2);
      o += circ(120, y, 9, "#FB923C");
      if (p.target) o += ln(96, y0 - p.target * k, 250, y0 - p.target * k, RD, 3, "6 4") + txt(252, y0 + 4 - p.target * k, "ชั้น " + num(p.target) + " m", 12, RD, "start", 500);
      o += ln(146, y0, 146, y, MUT, 1.4, "3 3") + ln(140, y0, 152, y0, MUT, 1.4) + txt(152, Math.min((y0 + y) / 2 + 4, y0 - 6), "h = " + num(t > 0 ? d : 0, 2) + " m", 12.5, INK, "start", 500);
      o += kid(52, gy, { mood: mood === "cheer" ? "happy" : mood, arm: mood === "cheer" ? "cheer" : "none", hands: mood === "cheer" ? null : [[104, gy - 30], [104, gy - 22]] });
    } else {
      var ang = p.mode === "ramp" ? 30 : 0, c = Math.cos(ang * D2R), s = Math.sin(ang * D2R);
      var goal = p.target || p.hi || 0, maxd = Math.max(R.d, goal * 1.1, 1.5), k2 = Math.min(235 / maxd, ang ? 110 : 80);
      var ox = 76, oy = ang ? 236 : 222, P = function (u, lift) { return [ox + u * k2 * c - (lift || 0) * s, oy - u * k2 * s - (lift || 0) * c]; };
      var end = P(Math.min(235 / k2, maxd));
      o += ang ? path([[20, oy], [ox, oy], end, [end[0], oy], [ox, oy]], "#B45309", 2, "#FDE68A") : rect(0, oy, 340, 12, "#E7D3B5", 0, "none", 0) + ln(0, oy, 340, oy, INK, 2);
      if (p.mode === "rough") {
        o += ln(ox, oy + 4, 340, oy + 4, RD, 4, "3 5");
        if (p.lo) o += rect(ox + p.lo * k2, oy - 4, (p.hi - p.lo) * k2, 14, "#BBF7D0", 3, GR) + txt(ox + (p.lo + p.hi) / 2 * k2, oy + 28, "โซนเป้า " + num(p.lo) + "–" + num(p.hi) + " m", 12, GR, "middle", 500);
      }
      if (p.mode === "ramp" && p.target) { var fp = P(p.target), ft = P(p.target, 34); o += ln(fp[0], fp[1], ft[0], ft[1], INK, 2.4) + path([ft, [ft[0] + 20, ft[1] + 6], [ft[0] + 3, ft[1] + 13]], RD, 1.5, RD) + txt(ft[0], ft[1] - 6, "ธง " + num(p.target) + " m", 12, RD, "middle", 500); }
      var wall = ox - 46, tip = t > 0 ? ox - 8 : ox - 8 - comp;
      o += rect(wall - 8, oy - 30, 8, 30, "#94A3B8", 2) + springShape(wall, oy - 11, tip, oy - 11) + rect(tip, oy - 22, 5, 22, "#94A3B8", 1);
      var b = t > 0 ? P(d, 10) : [ox - 8 - comp + 14, oy - 10];
      o += circ(b[0], b[1], 10, "#FB923C");
      o += kid(24, oy, { s: .85, mood: mood === "cheer" ? "happy" : mood, arm: mood === "cheer" ? "cheer" : "none", hands: mood === "cheer" ? null : [[tip + 3, oy - 24], [tip + 3, oy - 18]] });
      o += txt(196, oy + (ang ? 34 : 44), (ang ? "ระยะตามพื้นเอียง " : "ระยะทาง ") + "d = " + num(t > 0 ? d : 0, 2) + " m", 13, INK, "middle", 500);
    }
    o += txt(336, 74, "v = " + num(Math.max(0, v), 2) + " m/s", 12.5, INK, "end", 500);
    return { h: 280, svg: o, done: t >= R.dur };
  }

  /* =================================================================== 8. simple machines */
  var MNAME = { lever: "คาน", wheel: "ล้อกับเพลา", pfix: "รอกเดี่ยวตายตัว", pmov: "รอกเดี่ยวเคลื่อนที่", p4: "รอกเคลื่อนที่ 2 ตัว", incline: "พื้นเอียง", wedge: "ลิ่ม", screw: "สกรู" };
  function machineModel(p) {
    var M = 1, W = p.m * G;
    if (p.type === "lever") M = (p.L - p.a) / p.a;
    else if (p.type === "wheel") M = p.R / p.r;
    else if (p.type === "pmov") M = 2;
    else if (p.type === "p4") M = 4;
    else if (p.type === "incline") M = p.s / p.h;
    else if (p.type === "wedge") M = p.s / p.h;
    else if (p.type === "screw") M = 2 * Math.PI * p.R / p.pitch;
    var F = W / (M * p.eff / 100), ok = F <= (p.Fmax || 400) + 1e-9;
    return { MA: M, MAp: M * p.eff / 100, F: F, W: W, ok: ok, dur: 2.5 };
  }
  function machineScene(p, t) {
    var R = machineModel(p), k = t > 0 ? cl(t / R.dur, 0, 1) : 0, o = bg(272), gy = 232;
    var shake = t > 0 && !R.ok ? Math.sin(t * 30) * 1.6 : 0, lift = R.ok ? k : 0;
    var mood = !R.ok ? (t > 0 ? "tired" : "worry") : k >= 1 ? "happy" : "happy", L = num(p.m) + " kg";
    o += rect(0, gy, 340, 12, "#E7D3B5", 0, "none", 0) + ln(0, gy, 340, gy, INK, 2);
    if (p.type === "lever") {
      var x0 = 40, x1 = 296, px = x0 + (x1 - x0) * p.a / p.L, py = gy - 34, th = (lift * 2 - 1) * Math.atan(22 / Math.max(px - x0, x1 - px));
      var Ax = x0, Ay = py - Math.sin(th) * (px - x0), Bx = x1, By = py + Math.sin(th) * (x1 - px);
      o += path([[px - 18, gy], [px, py], [px + 18, gy]], INK, 2, "#94A3B8") + ln(Ax, Ay, Bx, By, "#92400E", 7) + crate(x0 - 16, Ay - 34 + shake, 40, 32, L);
      o += kid(318, gy, { mood: mood, arm: "none", hands: [[Bx, By], [Bx, By]] }) + arrow(x1 - 6, By - 52, x1 - 6, By - 8, OR, 4);
      o += txt(cl(px, 110, 230), gy + 26, "a = " + num(p.a, 2) + " m · แขนแรง " + num(p.L - p.a, 2) + " m", 12.5, INK, "middle", 500);
    } else if (p.type === "wheel") {
      var cx = 150, cy = 92, rr = 52, ri = Math.max(8, rr * p.r / p.R), ly = gy - 34 - lift * 60;
      o += circ(cx, cy, rr, "#FDE68A") + circ(cx, cy, ri, "#A16207") + circ(cx, cy, 3, INK);
      o += ln(cx - ri, cy, cx - ri, ly, "#92400E", 3) + crate(cx - ri - 22, ly + shake, 44, 32, L);
      var hy = 140 + lift * 50; o += ln(cx + rr, cy, cx + rr, hy, "#92400E", 3) + kid(cx + rr + 30, gy, { mood: mood, arm: "none", hands: [[cx + rr, hy], [cx + rr, hy + 6]] }) + arrow(cx + rr, hy + 8, cx + rr, hy + 36, OR, 4);
      o += txt(236, 80, "R = " + num(p.R, 2) + " m", 12.5, INK, "start", 500) + txt(236, 98, "r = " + num(p.r, 2) + " m", 12.5, INK, "start", 500);
    } else if (p.type === "pfix" || p.type === "pmov" || p.type === "p4") {
      o += rect(60, 56, 200, 8, "#92400E", 2);
      var wy = 0, ly2 = gy - 34 - lift * 70, hy2 = 138 + lift * 45;
      if (p.type === "pfix") {
        o += circ(150, 80, 14, "#CBD5E1") + ln(150, 64, 150, 80) + ln(136, 80, 136, ly2, "#92400E", 2.6) + ln(164, 80, 236, hy2, "#92400E", 2.6) + crate(114, ly2 + shake, 44, 32, L);
      } else if (p.type === "pmov") {
        wy = ly2 - 18; o += circ(236, 76, 10, "#CBD5E1") + ln(123, 64, 123, wy, "#92400E", 2.6) + ln(151, wy, 226, 76, "#92400E", 2.6) + ln(246, 76, 252, hy2, "#92400E", 2.6) + circ(137, wy, 14, "#CBD5E1") + ln(137, wy, 137, ly2) + crate(115, ly2 + shake, 44, 32, L);
      } else {
        wy = ly2 - 18; var w2 = 106 - lift * 22;
        o += ln(126, 64, 126, wy, "#92400E", 2.4) + ln(154, wy, 154, w2, "#92400E", 2.4) + circ(140, wy, 14, "#CBD5E1") + ln(140, wy, 140, ly2) + crate(118, ly2 + shake, 44, 32, L);
        o += ln(140, 64, 140, w2, "#2457c5", 2.4) + ln(168, w2, 226, 76, "#2457c5", 2.4) + circ(154, w2, 14, "#CBD5E1") + circ(236, 76, 10, "#CBD5E1") + ln(246, 76, 252, hy2, "#2457c5", 2.4);
      }
      var hx = p.type === "pfix" ? 236 : 252;
      o += kid(hx + 30, gy, { mood: mood, arm: "none", hands: [[hx, hy2], [hx, hy2 + 6]] }) + arrow(hx - 16, hy2 - 12, hx - 16, hy2 + 24, OR, 4);
    } else if (p.type === "incline") {
      var ratio = cl(p.h / p.s, 0, .95), run = Math.sqrt(1 - ratio * ratio), Lp = Math.min(200 / run, 130 / ratio);
      var bx0 = 40, bx1 = bx0 + Lp * run, ty = gy - Lp * ratio;
      o += path([[bx0, gy], [bx1, ty], [bx1, gy], [bx0, gy]], "#B45309", 2.4, "#FDE68A") + rect(bx1, ty, 44, gy - ty, "#CBD5E1", 2);
      var u = .06 + lift * .82, ox = bx0 + (bx1 - bx0) * u, oy = gy + (ty - gy) * u, deg = -Math.atan2(gy - ty, bx1 - bx0) / D2R;
      o += '<g transform="translate(' + f1(ox + shake) + " " + f1(oy) + ") rotate(" + f1(deg) + ')">' + crate(0, -30, 34, 30, "") + "</g>";
      /* kid stands on the slope behind the crate and pushes the middle of its back face */
      var sn = Math.sin(-deg * D2R), cs = Math.cos(-deg * D2R), kxp = Math.max(18, ox - 15 * sn - 26), ky2 = kxp <= bx0 ? gy : gy + (ty - gy) * (kxp - bx0) / (bx1 - bx0);
      o += kid(kxp, ky2, { s: .8, mood: mood, arm: "none", hands: [[ox - 11 * sn, oy - 11 * cs], [ox - 19 * sn, oy - 19 * cs]] });
      o += txt(120, gy + 26, "s = " + num(p.s, 2) + " m · h = " + num(p.h, 2) + " m · กล่อง " + L, 12.5, INK, "middle", 500);
    } else if (p.type === "wedge") {
      var th2 = cl(p.h / p.s * 130, 8, 80), tipx = 120 + lift * 90;
      o += rect(150, gy - 70 - lift * th2 / 2, 90, 34, "#A16207", 8) + rect(150, gy - 36 + lift * th2 / 2, 90, 34, "#A16207", 8);
      o += path([[tipx + 90, gy - 36], [tipx - 40, gy - 36 - th2 / 2], [tipx - 40, gy - 36 + th2 / 2], [tipx + 90, gy - 36]], INK, 2, "#94A3B8");
      o += kid(tipx - 76, gy, { mood: mood, arm: "none", hands: [[tipx - 42 + shake, gy - 40], [tipx - 42 + shake, gy - 32]] }) + arrow(tipx - 62, gy - 92, tipx - 22, gy - 92, OR, 4);
      o += txt(170, gy + 26, "ยาว s = " + num(p.s, 2) + " · สันหนา h = " + num(p.h, 2) + " · ต้าน " + num(R.W, 0) + " N", 12, INK, "middle", 500);
    } else {
      var sy = 158 - lift * 26, i; o += rect(132, sy + 8, 26, gy - sy - 8, "#CBD5E1", 3);
      for (i = sy + 16; i < gy - 4; i += 10) o += ln(132, i + 6, 158, i - 2, MUT, 2);
      o += crate(112, sy - 34 + shake, 66, 40, L) + rect(122, gy - 24, 46, 24, "#64748B", 3);
      var ang = k * Math.PI * 4, hx2 = 145 + 86 * Math.cos(ang), hy3 = sy + 30 + 12 * Math.sin(ang);
      o += ln(145, sy + 30, hx2, hy3, "#334155", 6) + circ(hx2, hy3, 7, OR) + kid(286, gy, { mood: mood, arm: "none", hands: [[hx2, hy3], [hx2, hy3]] });
      o += txt(8, 70, "รัศมีคันหมุน R = " + num(p.R, 2) + " m", 12, INK, "start", 500) + txt(8, 88, "ระยะเกลียว " + num(p.pitch * 100, 1) + " cm", 12, INK, "start", 500);
    }
    o += txt(12, 22, MNAME[p.type] + " · M.A. ทฤษฎี = " + num(R.MA, 2), 14, INK, "start", 500);
    o += txt(12, 42, "ต้องออกแรง F = " + num(R.F, 1) + " N (น้องไหว " + num(p.Fmax || 400, 0) + " N)", 13, R.ok ? GR : RD, "start", 500);
    if (t > 0 && !R.ok) o += txt(328, 66, "แรงไม่พอ ของไม่ขยับ", 13, RD, "end", 500);
    return { h: 272, svg: o, done: t >= R.dur };
  }

  C5.S = {
    drag: { model: dragModel, scene: dragScene }, race: { model: raceModel, scene: raceScene },
    coaster: { model: coasterModel, scene: coasterScene }, spring: { model: springModel, scene: springScene },
    machine: { model: machineModel, scene: machineScene }
  };
  if (typeof document === "undefined") { if (typeof module !== "undefined") module.exports = C5; return; }

  /* =================================================================== DOM */
  var C1 = root.C1, $ = C1.$;
  function render(svg, r) { svg.setAttribute("viewBox", "0 0 340 " + r.h); svg.innerHTML = r.svg; }
  /* one animation player per svg: play(scene, params) */
  function player(svg) {
    var raf = 0;
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function frame(S, p, t) { var r = S.scene(p, t); render(svg, r); return r; }
    return {
      still: function (S, p) { stop(); frame(S, p, 0); },
      play: function (S, p, onDone) {
        stop();
        if (C1.reduce) { frame(S, p, 60); if (onDone) onDone(); return; }
        var t = 0, last = null;
        (function loop() {
          raf = requestAnimationFrame(function (now) {
            if (last !== null) t += Math.min(.05, (now - last) / 1000);
            last = now;
            var r = frame(S, p, Math.max(t, 1e-4));
            if (!r.done) loop(); else { raf = 0; if (onDone) onDone(); }
          });
        })();
      }
    };
  }
  C5.player = player;
  function box(label, value, wide) { return '<div class="rbox' + (wide ? " wide" : "") + '"><small>' + label + "</small><b>" + value + "</b></div>"; }
  function outs(id, rows) { $(id).innerHTML = rows.map(function (r) { return box(r[0], r[1], r[2]); }).join(""); }
  function on(id, fn) { var e = $(id); if (e) e.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) fn(b.getAttribute("data-v")); }); }

  /* generic bound simulation: ids are sliders; presets set values; read() builds params */
  function sim(cfg) {
    var svg = $(cfg.svg); if (!svg) return;
    var P = {}, pairs = {}, pl = player(svg);
    Object.keys(cfg.vals).forEach(function (k) {
      P[k] = cfg.vals[k];
      var id = cfg.pre + k;
      if ($(id) && $(id + "n")) pairs[k] = C1.pair(id, function (v) { P[k] = v; update(); });
    });
    var segs = {};
    Object.keys(cfg.segs || {}).forEach(function (k) { var id = cfg.segs[k]; segs[k] = C1.seg(id, function (v) { P[k] = v; update(); }); });
    function set(o) { Object.keys(o).forEach(function (k) { P[k] = o[k]; if (pairs[k]) pairs[k].set(o[k]); if (segs[k]) segs[k].set(o[k]); }); update(); }
    function update() { if (cfg.sync) cfg.sync(P); pl.still(cfg.S, cfg.read(P)); outs(cfg.out, cfg.outs(cfg.read(P), P)); }
    if (cfg.presets) on(cfg.pre + "Pre", function (v) { set(cfg.presets[v]); if (cfg.autoplay) pl.play(cfg.S, cfg.read(P)); });
    if ($(cfg.pre + "Go")) $(cfg.pre + "Go").addEventListener("click", function () { pl.play(cfg.S, cfg.read(P)); });
    if ($(cfg.pre + "Back")) $(cfg.pre + "Back").addEventListener("click", update);
    $(cfg.pre + "Reset").addEventListener("click", function () { set(cfg.vals); });
    update();
  }

  /* 1 */
  sim({
    pre: "s1", svg: "s1Svg", out: "s1Out", S: C5.S.drag, vals: { F: 50, th: 37, m: 10, mu: 0.2, s: 10 },
    presets: {
      flat: { F: 5, th: 0, m: 1, mu: 0, s: 5 }, a37: { F: 5, th: 37, m: 1, mu: 0, s: 5 }, up: { F: 5, th: 90, m: 1, mu: 0, s: 5 },
      const: { F: 20, th: 0, m: 10, mu: 0.2, s: 500 }, half: { F: 69, th: 60, m: 8, mu: 0.5, s: 50 }, stuck: { F: 30, th: 0, m: 10, mu: 0.5, s: 10 }
    },
    /* F cosθ = μN exactly: treat the box as already sliding (constant velocity), as in the worksheet example */
    read: function (P) {
      var Fx = P.F * cosd(P.th), f = P.mu * Math.max(0, P.m * G - P.F * sind(P.th));
      return Object.assign({}, P, { v0: P.mu > 0 && P.F > 0 && Math.abs(Fx - f) < 1e-6 ? 2 : 0 });
    },
    outs: function (p) { var r = dragOuts(p); if (p.v0) r[r.length - 1][1] = "เคลื่อนที่สม่ำเสมอ (กล่องกำลังไถลอยู่แล้ว แรงลัพธ์ = 0)"; return r; }
  });
  /* 3 */
  sim({
    pre: "s3", svg: "s3Svg", out: "s3Out", S: C5.S.race, vals: { h: 3, mA: 20, tA: 4, mB: 20, tB: 8 },
    presets: {
      same: { h: 3, mA: 20, tA: 4, mB: 20, tB: 8 }, well: { h: 5, mA: 20, tA: 25, mB: 20, tB: 10 }, motor: { h: 40, mA: 200, tA: 40, mB: 200, tB: 20 },
      heavy: { h: 2, mA: 20, tA: 4, mB: 40, tB: 8 }, crane: { h: 20, mA: 200, tA: 20, mB: 1000, tB: 100 }
    },
    read: function (P) { return { list: [{ name: "น้อง A", m: P.mA, h: P.h, t: P.tA }, { name: "น้อง B", m: P.mB, h: P.h, t: P.tB }] }; },
    outs: function (p) {
      var R = raceModel(p), A = R.L[0], B = R.L[1];
      return [["งานของ A = mgh", num(A.W, 0) + " J"], ["งานของ B = mgh", num(B.W, 0) + " J"], ["กำลัง A = W/t", num(A.P, 1) + " W"], ["กำลัง B = W/t", num(B.P, 1) + " W"],
        ["ความเร็วยก A = h/t", num(p.list[0].h / A.t, 2) + " m/s"], ["ความเร็วยก B", num(p.list[1].h / B.t, 2) + " m/s"],
        ["สรุป", Math.abs(A.P - B.P) < .05 ? "กำลังเท่ากัน" : (A.P > B.P ? "A" : "B") + " กำลังมากกว่า " + num(Math.max(A.P, B.P) / Math.min(A.P, B.P), 2) + " เท่า", true]];
    }
  });
  /* 5 */
  sim({
    pre: "s5", svg: "s5Svg", out: "s5Out", S: C5.S.coaster, vals: { track: "hill", h: 10, H: 8, m: 200, fric: "off", mu: 0.2 }, segs: { track: "s5Track", fric: "s5Fric" },
    presets: {
      over: { track: "hill", h: 9, H: 8, fric: "off" }, back: { track: "hill", h: 6, H: 8, fric: "off" }, teacher: { track: "bc", h: 2, mu: 0.2, fric: "on" },
      loop: { track: "loop", h: 8, fric: "off" }, five: { track: "hill", h: 5, H: 2, fric: "off" }
    },
    sync: function (P) { $("s5HWrap").hidden = P.track !== "hill"; },
    read: function (P) { return { track: P.track, h: P.h, H: P.track === "hill" ? P.H : 0, m: P.m, mu: P.fric === "on" && P.track !== "loop" ? P.mu : 0 }; },
    outs: function (p) {
      var E = p.m * G * p.h, rows = [["พลังงานเริ่มต้น mgh", num(E / 1000, 2) + " kJ"], ["ความเร็วที่พื้นรอบแรก", p.mu ? "ที่ B " + num(Math.sqrt(2 * G * p.h), 2) + " m/s" : num(Math.sqrt(2 * G * p.h), 2) + " m/s"]];
      if (p.track === "hill") {
        var left = p.h - p.H - p.mu * 4;
        rows.push(["ข้ามเนิน?", left > 1e-9 ? "ข้ามได้ v ที่ยอด " + num(Math.sqrt(2 * G * left), 2) + " m/s" : "ข้ามไม่ได้ รถไหลกลับ", true]);
      } else if (p.track === "bc") {
        if (p.mu) { var d = p.h / p.mu, r = d % 8; rows.push(["ระยะบน BC รวม = h/μ", num(d, 2) + " m"]); rows.push(["หยุดห่างจาก B", num(r <= 4 ? r : 8 - r, 2) + " m", true]); }
        else rows.push(["ไม่มีแรงเสียดทาน", "ไป–กลับไม่มีหยุด สูงเท่าเดิมทุกครั้ง", true]);
      } else {
        rows.push(["ยอดห่วงสูง 2R = 5 m", p.h > 5 ? "v ที่ยอด " + num(Math.sqrt(2 * G * (p.h - 5)), 2) + " m/s" : "ขึ้นไม่ถึง"]);
        if (p.h > 5 && p.h < 6.25) rows.push(["ระวัง", "พลังงานพอ แต่ของจริงรถอาจหลุดรางก่อนถึงยอด ต้อง h ≥ 2.5R ดูเพิ่มบทการเคลื่อนที่แนวโค้ง", true]);
      }
      return rows;
    }
  });
  /* 6 */
  sim({
    pre: "s6", svg: "s6Svg", out: "s6Out", S: C5.S.spring, vals: { mode: "v", k: 200, x: 0.1, m: 0.2, mu: 0.4 }, segs: { mode: "s6Mode" },
    presets: {
      up: { mode: "v", k: 400, x: 0.2, m: 0.2 }, wall: { mode: "rough", k: 400, x: 0.1, m: 1, mu: 0.4 }, ramp: { mode: "ramp", k: 200, x: 0.2, m: 0.5 },
      sheet: { mode: "rough", k: 115, x: 0.2, m: 1, mu: 0.4 }, dbl: { mode: "v", k: 200, x: 0.2, m: 0.2 }
    },
    sync: function (P) { $("s6MuWrap").hidden = P.mode !== "rough"; },
    read: function (P) { return P; },
    outs: function (p) {
      var R = springModel(p);
      return [["พลังงานสปริง ½kx²", num(R.E, 3) + " J"], ["ความเร็วตอนหลุดสปริง", num(R.v, 2) + " m/s"],
        [p.mode === "v" ? "ขึ้นสูง h = kx²/2mg (จากจุดกด)" : p.mode === "ramp" ? "ระยะตามพื้นเอียง d" : "ระยะไถล d = kx²/2μmg", num(R.d, 3) + " m", true]];
    }
  });
  /* 8 */
  sim({
    pre: "s8", svg: "s8Svg", out: "s8Out", S: C5.S.machine, vals: { type: "lever", m: 100, eff: 100, a: 0.4, L: 1.5, R: 0.5, r: 0.15, s: 5, h: 1.5, pitch: 0.01 }, segs: { type: "s8Type" },
    presets: {
      crow: { type: "lever", m: 200, a: 0.25, L: 1.5, eff: 100 }, wheel: { type: "wheel", m: 40, R: 0.5, r: 0.15, eff: 100 }, pm: { type: "pmov", m: 90, eff: 90 },
      p4: { type: "p4", m: 40, eff: 100 }, plank: { type: "incline", m: 150, s: 5, h: 1.5, eff: 100 }, jack: { type: "screw", m: 1000, R: 0.4, pitch: 0.01, eff: 50 }, wedge: { type: "wedge", m: 100, s: 0.2, h: 0.05, eff: 100 }
    },
    sync: function (P) {
      var use = { lever: ["a", "L"], wheel: ["R", "r"], pfix: [], pmov: [], p4: [], incline: ["s", "h"], wedge: ["s", "h"], screw: ["R", "pitch"] }[P.type];
      ["a", "L", "R", "r", "s", "h", "pitch"].forEach(function (k) { $("s8w_" + k).hidden = use.indexOf(k) < 0; });
      if (P.type === "lever" && P.a > P.L - 0.05) { P.a = Math.round((P.L - 0.05) * 100) / 100; $("s8a").value = P.a; $("s8an").value = P.a; }
      if (P.type === "wheel" && P.r > P.R) { P.r = P.R; $("s8r").value = P.r; $("s8rn").value = P.r; }  /* the axle cannot be bigger than the wheel */
      if (P.type === "incline" && P.h > P.s) { P.h = P.s; $("s8h").value = P.h; $("s8hn").value = P.h; }  /* height cannot exceed the slope length */
    },
    read: function (P) { return P; },
    outs: function (p) {
      var R = machineModel(p), up = 1;
      return [["น้ำหนัก/แรงต้าน W", num(R.W, 0) + " N"], ["M.A. ทฤษฎี", num(R.MA, 2)], ["M.A. ปฏิบัติ", num(R.MAp, 2)], ["แรงที่ต้องใช้ F", num(R.F, 1) + " N"],
        ["ของขยับ " + up + " m มือต้องขยับ", num(R.MA * up, 2) + " m"], ["งานเข้า F × ระยะ", num(R.F * R.MA * up, 0) + " J"], ["งานออก W × 1 m", num(R.W * up, 0) + " J"], ["ประสิทธิภาพ", num(p.eff, 0) + " %"]];
    }
  });

  /* 2: force-displacement graph */
  (function () {
    var svg = $("s2Svg"); if (!svg) return;
    var PRE = {
      const: [[0, 20], [5, 20]], w36: [[0, 6], [4, 6], [8, 0]], w150: [[0, 0], [5, 40], [5, 20], [10, 0]], w35: [[0, 20], [1, 20], [1, 10], [2, 10], [3, 0]], neg: [[0, 30], [4, 30], [6, -20], [10, -20]]
    };
    var hold = null, mode = "free", pts = copy(PRE.w36), k = 100, x1 = 0, x2 = 10, XM = 10, box = { x: 46, y: 20, w: 276, h: 200 }, scale;
    function copy(a) { return a.map(function (q) { return q.slice(); }); }
    function areas() {
      var out = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        if (b[0] - a[0] < 1e-9) continue;
        if (a[1] * b[1] < 0) { var xz = a[0] + (b[0] - a[0]) * a[1] / (a[1] - b[1]); out.push([a, [xz, 0]]); out.push([[xz, 0], b]); }
        else out.push([a, b]);
      }
      return out.map(function (s) { return { a: s[0], b: s[1], W: (s[0][1] + s[1][1]) / 2 * (s[1][0] - s[0][0]) }; });
    }
    function draw() {
      var o = bg(270), spring = mode === "spring", xmax, ymax, ymin = 0, unit = spring ? "x (cm)" : "s (m)";
      if (spring) { xmax = 20; ymax = Math.max(10, k * 0.2); }
      else if (hold) { xmax = XM; ymax = hold.ymax; ymin = hold.ymin; }   /* axis frozen while a point is dragged */
      else {   /* fit the axis to the graph with room to drag further */
        xmax = XM; var hi = 0, lo = 0; pts.forEach(function (q) { hi = Math.max(hi, q[1]); lo = Math.min(lo, q[1]); });
        ymax = Math.max(10, hi * 1.4); ymin = -Math.max(ymax * 0.25, -lo * 1.4);
        var st0 = ymax - ymin <= 25 ? 5 : ymax - ymin <= 60 ? 10 : 20; ymax = Math.ceil(ymax / st0) * st0; ymin = Math.floor(ymin / st0) * st0;
      }
      var X = function (v) { return box.x + v / xmax * box.w; }, Y = function (v) { return box.y + box.h - (v - ymin) / (ymax - ymin) * box.h; };
      scale = { X: X, Y: Y, xmax: xmax, ymin: ymin, ymax: ymax };
      var i, stepY = spring ? (ymax > 100 ? 50 : ymax > 45 ? 20 : 10) : (ymax - ymin <= 25 ? 5 : ymax - ymin <= 60 ? 10 : 20);
      for (i = Math.ceil(ymin / stepY) * stepY; i <= ymax; i += stepY) o += ln(box.x, Y(i), box.x + box.w, Y(i), "#CBD5E1", 1) + txt(box.x - 5, Y(i) + 4, num(i, 0), 11.5, INK, "end");
      var xl = "";   /* tick numbers are drawn after the shaded areas so they stay readable */
      for (i = 0; i <= xmax; i += spring ? 4 : 2) { o += ln(X(i), box.y, X(i), box.y + box.h, "#E2E8F0", 1); xl += txt(X(i), Y(0) + 15, num(i, 0), 11.5); }
      var W = 0, list = [];
      if (spring) {
        var lo = Math.min(x1, x2), hi = Math.max(x1, x2);
        o += path([[X(lo), Y(0)], [X(lo), Y(k * lo / 100)], [X(hi), Y(k * hi / 100)], [X(hi), Y(0)], [X(lo), Y(0)]], GR, 1, "#BBF7D0");
        o += path([[X(0), Y(0)], [X(20), Y(k * 0.2)]], BL, 3);
        W = 0.5 * k * (x2 * x2 - x1 * x1) / 10000;
      } else {
        areas().forEach(function (s, j) {
          var pos = s.W >= 0;
          o += path([[X(s.a[0]), Y(0)], [X(s.a[0]), Y(s.a[1])], [X(s.b[0]), Y(s.b[1])], [X(s.b[0]), Y(0)], [X(s.a[0]), Y(0)]], pos ? GR : RD, 1, pos ? "#BBF7D0" : "#FECACA");
          if (Math.abs(s.W) > 1e-9) { list.push(s.W); if (X(s.b[0]) - X(s.a[0]) > 22) o += txt((X(s.a[0]) + X(s.b[0])) / 2, pos ? Y((s.a[1] + s.b[1]) / 4) + 4 : Math.max(Y(0) + 30, Y((s.a[1] + s.b[1]) / 4) + 4), num(s.W, 1), 12, pos ? "#065F46" : "#9F1239", "middle", 500); }
          W += s.W;
        });
        o += path(pts.map(function (q) { return [X(q[0]), Y(q[1])]; }), BL, 3);
        pts.forEach(function (q) { o += circ(X(q[0]), Y(q[1]), 7, "#fff", BL, 3); });
      }
      o += xl + arrow(box.x, box.y + box.h, box.x, box.y - 8, INK, 2) + arrow(box.x, Y(0), box.x + box.w + 10, Y(0), INK, 2) + txt(box.x + 4, box.y - 8, "F (N)", 12.5, BL, "start", 500) + txt(330, Y(0) - 8, unit, 12.5, INK, "end");
      o += txt(170, 260, "พื้นที่ใต้กราฟ = งาน = " + num(W, 3) + " J", 14.5, INK, "middle", 600);
      render(svg, { h: 270, svg: o });
      var rows = [];
      if (spring) {
        rows = [["W = ½k(x₂² − x₁²)", num(W, 4) + " J"], ["เทียบ ½kx₂² (ยืดจาก 0)", num(0.5 * k * x2 * x2 / 10000, 4) + " J"], ["สูตรผิด ½k(x₂−x₁)²", num(0.5 * k * (x2 - x1) * (x2 - x1) / 10000, 4) + " J (อย่าใช้)"], ["แรงที่ x₂", num(k * x2 / 100, 1) + " N"]];
      } else {
        rows = [["พื้นที่ทีละชิ้น (J)", list.length ? list.map(function (v) { return num(v, 2); }).join(" , ") : "0", true], ["งานรวม W", num(W, 2) + " J"], ["ถ้ามวล 2 kg เริ่มจากนิ่ง (พื้นลื่น)", W >= 0 ? "v = " + num(Math.sqrt(W), 2) + " m/s" : "งานรวมติดลบ เริ่มจากนิ่งไม่ได้"]];
      }
      outs("s2Out", rows);
      return W;
    }
    function setMode(m) { mode = m; segM.set(m); $("s2SpringBox").hidden = m !== "spring"; draw(); }
    var segM = C1.seg("s2Mode", setMode);
    var pk = C1.pair("s2k", function (v) { k = v; draw(); }), p1 = C1.pair("s2x1", function (v) { x1 = v; draw(); }), p2 = C1.pair("s2x2", function (v) { x2 = v; draw(); });
    on("s2Pre", function (v) {
      if (v === "half") { k = 200; x1 = 2; x2 = 4; pk.set(k); p1.set(x1); p2.set(x2); setMode("spring"); return; }
      pts = copy(PRE[v]); setMode("free");
    });
    C1.drag(svg, function (q) {
      if (mode !== "free") return null;
      var best = -1, bd = 24;
      pts.forEach(function (w, i) { var d = Math.hypot(scale.X(w[0]) - q.x, scale.Y(w[1]) - q.y); if (d < bd) { bd = d; best = i; } });
      return best < 0 ? null : { i: best };
    }, function (q, type, h) {
      /* the axis is frozen during a drag so the point stays under the finger; it refits on release */
      if (type === "down") hold = { ymin: scale.ymin, ymax: scale.ymax };
      var i = h.i, F = Math.round((hold.ymin + (box.y + box.h - q.y) / box.h * (hold.ymax - hold.ymin)));
      F = cl(F, -40, 60); pts[i][1] = F;
      if (F > hold.ymax) hold.ymax = F; if (F < hold.ymin) hold.ymin = F;   /* pulling past the edge extends the axis */
      if (type === "up") hold = null;
      if (i > 0 && i < pts.length - 1) { var x = Math.round((q.x - box.x) / box.w * XM * 2) / 2; pts[i][0] = cl(x, pts[i - 1][0], pts[i + 1][0]); }
      draw();
    });
    $("s2Reset").addEventListener("click", function () { pts = copy(PRE.w36); k = 100; x1 = 0; x2 = 10; pk.set(k); p1.set(x1); p2.set(x2); setMode("free"); });
    setMode("free");
    /* challenges */
    function ask(id, test, hints) {
      var tries = 0, fb = $(id + "Fb");
      $(id + "Go").addEventListener("click", function () {
        var r = test(); tries++;
        fb.className = "fb " + (r === true ? "good" : "try");
        fb.textContent = r === true ? "ถูกต้อง เก่งมาก" : (r || "ยังไม่ใช่ ") + " คำใบ้: " + hints[Math.min(tries - 1, hints.length - 1)];
      });
    }
    function val(id) { var v = parseFloat(String($(id).value).replace(",", ".")); return isFinite(v) ? v : NaN; }
    ask("c2a", function () { var v = val("c2a"); return Math.abs(v - 4) < .05 ? true : isNaN(v) ? "พิมพ์ตัวเลขก่อนนะ " : "ยังไม่ใช่ "; }, ["งานที่ยืดจาก x₁ ไป x₂ คือ ½k(x₂² − x₁²)", "เปลี่ยน cm เป็น m ก่อนแทนค่า แล้วหา x₂² ก่อนถอดราก"]);
    ask("c2b", function () { var v = val("c2b"); return Math.abs(v - 10) < .05 ? true : isNaN(v) ? "พิมพ์ตัวเลขก่อนนะ " : "ยังไม่ใช่ "; }, ["ยืดจากตำแหน่งสมดุล W = ½kx²", "ตอบเป็น cm อย่าลืมแปลงจาก m"]);
    ask("c2c", function () {
      if (mode !== "free") return "เลือกโหมดลากกราฟก่อน ";
      var W = draw(), pos = 0; areas().forEach(function (s) { if (s.W > 0) pos += s.W; });
      return Math.abs(W) <= 0.5 && pos >= 20 ? true : "ตอนนี้งานรวม " + num(W, 1) + " J ส่วนบวก " + num(pos, 1) + " J ";
    }, ["ลากจุดลงต่ำกว่าแกนเพื่อให้พื้นที่เป็นสีแดง", "พื้นที่สีแดงต้องใหญ่เท่าสีเขียว (กด “มีส่วนลบ” แล้วปรับต่อก็ได้)"]);
  })();

  /* 4: energy bars for a ball */
  (function () {
    var svg = $("s4Svg"); if (!svg) return;
    var DEF = { mode: "fall", m: 2, h0: 10, v0: 0, ref: 0 }, P = {}, pairs = {}, t = 0, raf = 0, k;
    for (k in DEF) P[k] = DEF[k];
    var seg = C1.seg("s4Mode", function (v) { P.mode = v; reset(); });
    ["m", "h0", "v0", "ref"].forEach(function (q) { pairs[q] = C1.pair("s4" + q, function (v) { P[q] = v; reset(); }); });
    function T() { return P.mode === "roll" ? 3 : (P.v0 + Math.sqrt(P.v0 * P.v0 + 2 * G * P.h0)) / G; }
    function state(tt) {
      if (P.mode === "roll") return { y: P.h0, v: Math.abs(P.v0) };
      return { y: Math.max(0, P.h0 + P.v0 * tt - .5 * G * tt * tt), v: P.v0 - G * tt };
    }
    function draw() {
      var s = state(t), top = P.mode === "roll" ? P.h0 : P.h0 + (P.v0 > 0 ? P.v0 * P.v0 / 20 : 0), ymax = Math.max(top, P.ref, 5) * 1.1, gy = 244, k2 = 200 / ymax;
      var Y = function (y) { return gy - y * k2; }, Ek = .5 * P.m * s.v * s.v, Ep = P.m * G * (s.y - P.ref), E = Ek + Ep, o = bg(276);
      /* largest bar over the whole motion: Ek at the lowest point, Ep at the top and at the lowest point */
      var low = P.mode === "roll" ? P.h0 : 0, Ekmax = .5 * P.m * P.v0 * P.v0 + (P.mode === "roll" ? 0 : P.m * G * P.h0);
      var Emax = Math.max(Ekmax, Math.abs(P.m * G * (top - P.ref)), Math.abs(P.m * G * (low - P.ref)), Math.abs(E), 1);
      o += rect(0, gy, 340, 10, "#E7D3B5", 0, "none", 0) + ln(0, gy, 340, gy, INK, 2) + txt(8, gy + 24, "พื้น", 12, MUT, "start");
      var third = P.h0 * 2 / 3, showThird = P.mode === "fall" && P.v0 === 0 && P.h0 > 0, dy = Y(third) - Y(P.ref), near = showThird && Math.abs(dy) < 18;
      var refY = P.ref < 2.5 * ymax / 10 ? gy + 24 : near && dy < 0 ? Y(P.ref) + 15 : Y(P.ref) - 5, thirdY = !near ? Y(third) + 4 : dy >= 0 ? Y(third) + 18 : Y(third) - 8;
      o += ln(8, Y(P.ref), 180, Y(P.ref), PU, 2.4, "7 5") + txt(P.ref < 2.5 * ymax / 10 ? 44 : 8, refY, "ระดับอ้างอิง " + num(P.ref) + " m (ลากเส้นได้)", 11.5, PU, "start", 500);
      var roll = P.mode === "roll", bx = roll ? 30 + 100 * (t / 3) : 80, by = Y(s.y) - 10;
      if (roll && P.h0 > 0) o += rect(14, Y(P.h0), 170, gy - Y(P.h0), "#CBD5E1", 2);
      o += circ(bx, by, 10, "#FB923C") + (roll ? txt(bx, cl(by - 16, 18, 236), num(s.y, 2) + " m", 12.5, INK, "middle", 500) : txt(bx + 16, cl(by + 4, 18, 236), num(s.y, 2) + " m", 12.5, INK, "start", 500));
      o += kid(162, P.mode === "roll" ? Y(P.h0) : gy, { s: .7, mood: s.v < -12 ? "wow" : "happy", arm: t > 0 && s.y <= 0 ? "cheer" : "stand" });
      if (showThird) o += ln(56, Y(third), 104, Y(third), GR, 2, "3 3") + txt(108, thirdY, "ตกมาได้ 1/3", 11.5, GR, "start");
      var zero = 146, scale = 96 / Emax;   /* bars stay between y = 50 and 242, value labels clear the names at y = 268 */
      [["Ek", Ek, GR, 214], ["Ep", Ep, BL, 256], ["รวม", E, OR, 298]].forEach(function (b) {
        var hh = Math.abs(b[1]) * scale, y = b[1] >= 0 ? zero - hh : zero;
        o += rect(b[3] - 14, y, 28, hh, b[2], 3, INK, 1.2) + txt(b[3], 271, b[0], 13, b[2], "middle", 600) + txt(b[3], b[1] >= 0 ? zero - hh - 5 : zero + hh + 14, num(b[1], Math.abs(b[1]) < 100 ? 1 : 0), 11.5, INK, "middle", 500);
      });
      o += ln(194, zero, 320, zero, INK, 1.5) + txt(256, 18, "พลังงาน (J)", 12.5, INK, "middle", 500);
      render(svg, { h: 276, svg: o });
      outs("s4Out", [["เวลา", num(t, 2) + " s"], ["อัตราเร็ว", num(Math.abs(s.v), 2) + " m/s"], ["Ek = ½mv²", num(Ek, 1) + " J"], ["Ep = mgh (เทียบระดับอ้างอิง)", num(Ep, 1) + " J"], ["พลังงานกลรวม", num(E, 1) + " J (คงที่)", true]]);
      $("s4T").value = T() ? t / T() * 10 : 0;
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function reset() { stop(); t = 0; draw(); }
    function play() {
      stop(); if (t >= T() - 1e-6) t = 0;
      if (C1.reduce) { t = T(); draw(); return; }
      var last = null;
      (function loop() { raf = requestAnimationFrame(function (now) { if (last !== null) t = Math.min(T(), t + Math.min(.05, (now - last) / 1000)); last = now; draw(); if (t < T()) loop(); else raf = 0; }); })();
    }
    $("s4Go").addEventListener("click", play);
    $("s4Back").addEventListener("click", reset);
    $("s4T").addEventListener("input", function () { stop(); t = T() * this.value / 10; draw(); });
    function set(o) { for (var q in o) { P[q] = o[q]; if (pairs[q]) pairs[q].set(o[q]); } if (o.mode) seg.set(o.mode); reset(); }
    var PRE = {
      e125: { mode: "roll", m: 10, v0: 5, h0: 0, ref: 0 }, car: { mode: "roll", m: 4000, v0: 20, h0: 0, ref: 0 }, bottle: { mode: "fall", m: 0.5, h0: 12, v0: 0, ref: 0 },
      up: { mode: "fall", m: 1, h0: 0, v0: 10, ref: 0 }, neg: { mode: "fall", m: 2, h0: 8, v0: 0, ref: 5 }
    };
    on("s4Pre", function (v) { set(PRE[v]); });
    $("s4Reset").addEventListener("click", function () { set(DEF); });
    C1.drag(svg, function (q) { var top = state(0).y; var ymax = Math.max(P.mode === "roll" ? P.h0 : P.h0 + (P.v0 > 0 ? P.v0 * P.v0 / 20 : 0), P.ref, 5) * 1.1; return q.x < 184 && Math.abs(q.y - (244 - P.ref * 200 / ymax)) < 22 ? { ymax: ymax } : null; },
      function (q) { var ym = Math.max(P.mode === "roll" ? P.h0 : P.h0 + (P.v0 > 0 ? P.v0 * P.v0 / 20 : 0), P.ref, 5) * 1.1, v = cl(Math.round((244 - q.y) / 200 * ym * 2) / 2, 0, 20); P.ref = v; pairs.ref.set(v); reset(); });
    draw();
  })();

  /* 7: pendulum / swing */
  (function () {
    var svg = $("s7Svg"); if (!svg) return;
    var DEF = { L: 1, a: 37, m: 30 }, P = { L: 1, a: 37, m: 30 }, pairs = {}, raf = 0, th, w, t, drag = false;
    ["L", "a", "m"].forEach(function (q) { pairs[q] = C1.pair("s7" + q, function (v) { P[q] = v; reset(); }); });
    function E0() { return G * P.L * (1 - cosd(P.a)); }          /* per kg */
    function draw() {
      var e0 = E0(), h = P.L * (1 - Math.cos(th)), v = P.L * w;
      if (!raf && t === 0) h = e0 / G;
      var Ep = P.m * G * h, Ek = .5 * P.m * v * v, E = P.m * e0, Q = drag ? Math.max(0, E - Ep - Ek) : 0;
      if (!drag) { Ek = Math.max(0, E - Ep); v = Math.sqrt(2 * Ek / P.m); }
      var cx = 170, cy = 86, len = Math.min(160, 60 + P.L * 40, 130 / Math.max(Math.sin(P.a * D2R), .5)),   /* keep the swing inside the frame at large angles */
        bx = cx + len * Math.sin(th), by = cy + len * Math.cos(th), o = bg(300);
      o += hbar(8, "พลังงานศักย์", Ep, E, BL) + hbar(25, "พลังงานจลน์", Ek, E, GR) + hbar(42, "ความร้อน", Q, E, RD);
      o += rect(60, cy - 6, 220, 8, "#92400E", 2) + ln(70, cy, 40, 292, "#92400E", 6) + ln(270, cy, 300, 292, "#92400E", 6);
      o += ln(cx, cy, cx, cy + len + 24, MUT, 1, "4 4") + ln(cx - 100, cy + len, cx + 100, cy + len, MUT, 1, "4 4") + txt(cx + 104, cy + len + 4, "ต่ำสุด", 11.5, MUT, "start");
      o += '<g transform="rotate(' + f1(-th / D2R) + " " + cx + " " + cy + ')">' + ln(cx - 8, cy, cx - 8, cy + len, "#475569", 2) + ln(cx + 8, cy, cx + 8, cy + len, "#475569", 2) +
        kid(cx - 6, cy + len + 8, { s: .62, sit: true, arm: "hold", mood: Math.abs(v) > 5 ? "wow" : "happy" }) + rect(cx - 18, cy + len - 7, 36, 7, "#F59E0B", 3) + "</g>";
      o += txt(170, 292, "θ = " + num(Math.abs(th / D2R), 0) + "°  ·  v = " + num(Math.abs(v), 2) + " m/s", 13, INK, "middle", 500);
      render(svg, { h: 300, svg: o });
      outs("s7Out", [["ความสูงปล่อย h = L(1 − cosθ)", num(e0 / G, 3) + " m"], ["v ที่จุดต่ำสุด = √(2gh)", num(Math.sqrt(2 * e0), 2) + " m/s"], ["พลังงานกลเริ่มต้น mgh", num(P.m * e0, 1) + " J"], ["ขึ้นกับมวลไหม", "v ไม่ขึ้นกับ m"]]);
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function reset() { stop(); th = -P.a * D2R; w = 0; t = 0; draw(); }
    function play() {
      stop(); th = -P.a * D2R; w = 0; t = 0;
      if (C1.reduce) { th = 0; w = Math.sqrt(2 * E0()) / P.L; t = 1; draw(); return; }
      var last = null;
      (function loop() {
        raf = requestAnimationFrame(function (now) {
          var dt = last === null ? 0 : Math.min(.05, (now - last) / 1000); last = now; t += dt;
          for (var i = 0, n = 20; i < n; i++) { w += (-G / P.L * Math.sin(th) - (drag ? .25 * w : 0)) * dt / n; th += w * dt / n; }
          loop(); draw();
        });
      })();
    }
    $("s7Go").addEventListener("click", play);
    $("s7Back").addEventListener("click", reset);
    $("s7drag").addEventListener("change", function () { drag = this.checked; reset(); });
    function set(o) { for (var q in o) { P[q] = o[q]; pairs[q].set(o[q]); } reset(); }
    var PRE = { p37: { L: 1, a: 37 }, p90: { L: 5, a: 90 }, p60: { L: 1.6, a: 60 }, small: { L: 2, a: 10 } };
    on("s7Pre", function (v) { set(PRE[v]); });
    $("s7Reset").addEventListener("click", function () { drag = false; $("s7drag").checked = false; set(DEF); });
    var tries = 0;
    $("c7Go").addEventListener("click", function () {
      var v = Math.sqrt(2 * E0()), fb = $("c7Fb"); tries++;
      var ok = Math.abs(P.L - 2) < .001 && Math.abs(v - 3) <= .05;
      fb.className = "fb " + (ok ? "good" : "try");
      fb.textContent = ok ? "ถูกต้อง! L = 2 m ปล่อยที่ " + num(P.a, 0) + "° ได้ v ≈ " + num(v, 2) + " m/s" :
        Math.abs(P.L - 2) >= .001 ? "โจทย์กำหนดเชือกยาว 2 m ตั้ง L = 2 ก่อนนะ" : (v < 3 ? "ช้าไป (v = " + num(v, 2) + ")" : "เร็วไป (v = " + num(v, 2) + ")") + " คำใบ้: " + (tries < 2 ? "มุมมากขึ้น จุดปล่อยสูงขึ้น ความเร็วมากขึ้น" : "หา h จาก v² = 2gh แล้วหา cosθ จาก h = L(1 − cosθ)");
    });
    reset();
  })();
})(typeof window !== "undefined" ? window : globalThis);
