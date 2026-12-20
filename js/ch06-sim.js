/* M.4 chapter 6 (โมเมนตัมและการชน): scenes + simulations 1-8. Needs ch01-lib.js (C1). g = 10 m/s².
   Every scene is a pure function scene(params, t) -> {h, svg, done}; t = seconds since release.
   The same scenes are reused by the mission panels (ch06-play.js). */
(function (root) {
  "use strict";
  var G = 10, D2R = Math.PI / 180, INK = "#0F172A", GR = "#0d8458", RD = "#D9485F", BL = "#2457c5", OR = "#EA580C", PU = "#7C3AED", MUT = "#64748B", SKIN = "#FDDCBF";
  var C6 = root.C6 = {};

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
  function bg(h) { return rect(1, 1, 338, h - 2, "#F0F9FF", 14, "#BAE6FD", 2); }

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
  C6.h = { f1: f1, num: num, cl: cl, txt: txt, ln: ln, circ: circ, rect: rect, arrow: arrow, path: path, kid: kid, crate: crate, hbar: hbar, bg: bg, cosd: cosd, sind: sind };


  /* ---------- chapter 6 helpers ---------- */
  function sig(v, n) { /* signed number with + for momentum/velocity */
    var s = num(v, n); return v > 1e-9 ? "+" + s : s;
  }
  function big(v, d) { /* large or tiny values */
    if (!isFinite(v)) return "—";
    var a = Math.abs(v);
    if (a >= 1e5) { var e = Math.floor(Math.log10(a)); return num(v / Math.pow(10, e), 2) + "×10" + root.C1.sup(e); }
    return num(v, d == null ? (a < 1 ? 3 : a < 100 ? 2 : 1) : d);
  }
  C6.h.sig = sig; C6.h.big = big;
  function ease(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  /* signed bar centred at x = c; |val| / max of half width w */
  function sbar(y, c, w, val, max, color) {
    var L = w * cl(Math.abs(val) / (max || 1), 0, 1);
    return rect(c - w, y, 2 * w, 12, "#fff", 4, "#CBD5E1", 1) + rect(val < 0 ? c - L : c, y + 2, L, 8, color, 2, color, 0) + ln(c, y - 2, c, y + 14, INK, 1.4);
  }
  /* bar from the left */
  function lbar(x, y, w, val, max, color) {
    return rect(x, y, w, 12, "#fff", 4, "#CBD5E1", 1) + rect(x + 2, y + 2, (w - 4) * cl(val / (max || 1), 0, 1), 8, color, 2, color, 0);
  }
  function vcol(v) { return v < -1e-9 ? RD : BL; } /* + blue, − red */

  /* =================================================================== 1. compare momentum */
  function cmpModel(p) {
    var L = [p.a, p.b].map(function (q) { return { kind: q.kind, m: q.m, v: q.v, p: q.m * q.v, E: .5 * q.m * q.v * q.v }; });
    return { L: L, pmax: Math.max(Math.abs(L[0].p), Math.abs(L[1].p), p.pref || 0, 1e-9), Emax: Math.max(L[0].E, L[1].E, 1e-9) };
  }
  var KIND = { ball: "ลูกบอล", bike: "จักรยาน", truck: "รถบรรทุก", bullet: "กระสุน" };
  function thing(kind, x, gy, dir) { /* (x, gy) = middle of the object on the ground; dir = +1 faces right */
    var o = "";
    if (kind === "ball") o = circ(x, gy - 13, 13, "#BEF264") + '<path d="M' + f1(x - 11) + " " + f1(gy - 20) + 'q11 7 22 0" fill="none" stroke="#fff" stroke-width="2.4"/>';
    else if (kind === "bike") {
      o = circ(x - 17, gy - 11, 11, "#fff", INK, 2.6) + circ(x + 17, gy - 11, 11, "#fff", INK, 2.6) +
        path([[x - 17, gy - 11], [x - 3, gy - 27], [x + 11, gy - 27], [x + 17, gy - 11], [x, gy - 12], [x - 3, gy - 27]], "#2457c5", 2.6) +
        kid(x - 4 * dir, gy - 9, { s: .55, sit: true, arm: "hold", shirt: "#F59E0B" });
    } else if (kind === "truck") {
      var c = dir > 0 ? x + 14 : x - 45, b = dir > 0 ? x - 45 : x - 14;
      o = rect(b, gy - 46, 59, 36, "#FCA5A5", 4) + rect(c, gy - 36, 31, 26, "#FBBF24", 5) + rect(dir > 0 ? c + 14 : c + 4, gy - 32, 13, 10, "#E0F2FE", 2, INK, 1.4) +
        circ(x - 30, gy - 8, 8, "#334155") + circ(x + 30, gy - 8, 8, "#334155") + circ(x - 10, gy - 8, 8, "#334155");
    } else o = path([[x - 14 * dir, gy - 18], [x + 6 * dir, gy - 18], [x + 16 * dir, gy - 13], [x + 6 * dir, gy - 8], [x - 14 * dir, gy - 8], [x - 14 * dir, gy - 18]], INK, 2, "#FBBF24");
    return o;
  }
  function cmpScene(p) {
    var R = cmpModel(p), H = p.single ? 190 : p.total ? 366 : 344, o = bg(H);
    R.L.forEach(function (q, i) {
      if (p.single && !i) return;
      var y0 = 6 + (p.single ? 0 : i) * 169, gy = y0 + 88, dir = q.v < 0 ? -1 : 1;
      o += txt(12, y0 + 16, (i ? "B " : "A ") + (p.names ? p.names[i] : KIND[q.kind]), 13, INK, "start", 600);
      o += txt(328, y0 + 16, "m " + big(q.m) + " kg · v " + sig(q.v, 2) + " m/s", 12.5, INK, "end", 500);
      o += ln(10, gy, 330, gy, "#B45309", 2.4) + thing(q.kind, 170, gy, dir);
      var L = 104 * Math.abs(q.p) / R.pmax;
      if (L >= 3) o += arrow(170, gy - 62, 170 + dir * L, gy - 62, vcol(q.p), 5);
      else o += circ(170, gy - 62, 3, MUT, MUT);
      o += txt(q.v < 0 ? 262 : 78, gy - 57, "ลูกศร p", 11.5, MUT);
      o += txt(12, gy + 24, "p", 13, vcol(q.p), "start", 600) + sbar(gy + 14, 118, 90, q.p, R.pmax, vcol(q.p)) + txt(328, gy + 25, sig(q.p, 2).replace(/^([+−]?)(\d{6,})$/, function (s) { return big(q.p); }) + " kg·m/s", 12.5, vcol(q.p), "end", 500);
      o += txt(12, gy + 46, "Ek", 12.5, OR, "start", 600) + lbar(34, gy + 36, 174, q.E, R.Emax, OR) + txt(328, gy + 47, big(q.E) + " J", 12.5, OR, "end", 500);
    });
    if (p.single) o += txt(170, 178, p.goal, 13, PU, "middle", 600);
    if (p.total) o += txt(170, 358, "p รวม (A + B) = " + sig(R.L[0].p + R.L[1].p, 2) + " kg·m/s", 13.5, PU, "middle", 600);
    return { h: H, svg: o, done: true };
  }
  function cmpOuts(p) {
    var R = cmpModel(p), A = R.L[0], B = R.L[1], rp = Math.abs(A.p) > 1e-9 ? Math.abs(B.p / A.p) : null;
    return [["p ของ A = mv", sig(A.p, 2) + " kg·m/s"], ["p ของ B", sig(B.p, 2) + " kg·m/s"], ["Ek ของ A = ½mv²", big(A.E) + " J"], ["Ek ของ B", big(B.E) + " J"],
      ["p_B − p_A", sig(B.p - A.p, 2) + " kg·m/s"], ["ขนาด p_B / p_A", rp == null ? "—" : num(rp, 3) + " เท่า"]];
  }

  /* =================================================================== 2. bounce (wall / floor) */
  var SF = { hard: ["พื้นแข็ง", .002], wood: ["ไม้", .005], sponge: ["ฟองน้ำ", .03], pillow: ["หมอน", .08], hand: ["มือรับแล้วย่อ", 0] };
  function bounceModel(p) {
    var u, v, th = p.mode === "floor" ? 0 : p.th, pbx, pby, pax, pay;
    if (p.mode === "floor") { u = Math.sqrt(2 * G * p.h1); v = Math.sqrt(2 * G * Math.min(p.h2, p.h1)); pbx = 0; pby = -p.m * u; pax = 0; pay = p.m * v; }
    else {
      var e = p.e / 100; u = p.u;
      pbx = p.m * u * cosd(th); pby = p.m * u * sind(th); pax = -e * pbx; pay = pby;
      v = Math.hypot(pax, pay) / p.m;
    }
    var dx = pax - pbx, dy = pay - pby, J = Math.hypot(dx, dy);
    return { u: u, v: v, th: th, pbx: pbx, pby: pby, pax: pax, pay: pay, dx: dx, dy: dy, J: J, F: J / p.dt };
  }
  function bounceScene(p, t) {
    var R = bounceModel(p), o = bg(360), T1 = .9, Tc = .45, T2 = 1.3, phase = t <= 0 ? 0 : t < T1 ? 1 : t < T1 + Tc ? 2 : 3;
    if (p.mode === "floor") {
      var gy = 190, px = 30, y1 = gy - 9 - p.h1 * px, y2 = gy - 9 - Math.min(p.h2, p.h1) * px, x = 165, y = y1, sq = 0;
      if (phase === 1) y = y1 + (gy - 9 - y1) * Math.pow(t / T1, 2);
      else if (phase === 2) { y = gy - 9; sq = Math.sin(Math.PI * (t - T1) / Tc); }
      else if (phase === 3) { var k = Math.min(1, (t - T1 - Tc) / T2); y = gy - 9 - (gy - 9 - y2) * (1 - Math.pow(1 - k, 2)); }
      o += rect(2, gy, 336, 10, "#E7D3B5", 0, "none", 0) + ln(2, gy, 338, gy, INK, 2);
      o += ln(132, y1 + 9, 182, y1 + 9, MUT, 1.2, "4 3") + txt(124, Math.max(16, y1 + 13), "h₁ = " + num(p.h1, 2) + " m", 12, MUT, "end", 500);
      if (p.h2 > 0) o += ln(150, y2 + 9, 214, y2 + 9, GR, 1.2, "4 3") + txt(218, Math.max(16, Math.min(gy - 6, y2 + 13)), "h₂ = " + num(Math.min(p.h2, p.h1), 2) + " m", 12, GR, "start", 500);
      o += '<ellipse cx="' + x + '" cy="' + f1(y + 3 * sq) + '" rx="' + f1(9 + 3 * sq) + '" ry="' + f1(9 - 3 * sq) + '" fill="#F87171" stroke="' + INK + '" stroke-width="2"/>';
      o += kid(24, gy, { s: .8, mood: phase === 3 ? "wow" : "happy", arm: phase === 0 ? "none" : "cheer", hands: phase === 0 ? [[40, Math.max(y1, 100)], [42, Math.max(y1, 100)]] : null });
    } else {
      var hx = 288, hy = 96, c = cosd(R.th), s = sind(R.th), Lin = Math.min(200, s > .01 ? 78 / s : 200);
      var sx = hx - Lin * c, sy = hy + Lin * s, e = p.e / 100, ox = -e * c, oy = -s, on = Math.hypot(ox, oy);
      var Lout = on < 1e-3 ? 0 : Math.min(190 * Math.min(1, on), oy < -1e-3 ? 74 / (-oy / on) : 190);
      var ex = on < 1e-3 ? hx : hx + ox / on * Lout, ey = on < 1e-3 ? hy : hy + oy / on * Lout;
      var bx = sx, by = sy, sq2 = 0;
      if (phase === 1) { bx = sx + (hx - sx) * t / T1; by = sy + (hy - sy) * t / T1; }
      else if (phase === 2) { bx = hx; by = hy; sq2 = Math.sin(Math.PI * (t - T1) / Tc); }
      else if (phase === 3) { var k2 = Math.min(1, (t - T1 - Tc) / T2); bx = hx + (ex - hx) * k2; by = hy + (ey - hy) * k2; }
      o += rect(298, 16, 24, 196, "#CBD5E1", 4) + txt(310, 228, "กำแพง", 12, MUT);
      o += ln(150, hy, 298, hy, MUT, 1.2, "5 4") + txt(106, hy + 16, "เส้นตั้งฉาก", 11, MUT, "start");
      o += ln(sx, sy, hx, hy, BL, 1.4, "3 5");
      if (phase === 3 && Lout > 0) o += ln(hx, hy, ex, ey, RD, 1.4, "3 5");
      if (R.th > 0) o += txt(222, hy + 16, "θ = " + num(R.th, 0) + "°", 12, INK, "middle", 500);
      o += kid(Math.max(30, sx - 30), sy + 34, { s: .7, mood: "happy", arm: "none", hands: phase === 0 ? [[bx - 6, by + 6], [bx - 2, by + 8]] : [[sx - 10, sy - 14], [sx - 14, sy - 6]] });
      o += '<ellipse cx="' + f1(bx + 4 * sq2) + '" cy="' + f1(by) + '" rx="' + f1(10 - 4 * sq2) + '" ry="' + f1(10 + 3 * sq2) + '" fill="#FBBF24" stroke="' + INK + '" stroke-width="2"/>';
    }
    /* vector panel */
    o += rect(6, 234, 328, 120, "#fff", 10, "#99F6E4", 1.5);
    o += txt(14, 250, "p ก่อน " + big(Math.hypot(R.pbx, R.pby)), 12, BL, "start", 500) + txt(14, 267, "p หลัง " + big(Math.hypot(R.pax, R.pay)), 12, RD, "start", 500) + txt(14, 284, "Δp = " + big(R.J) + " kg·m/s", 12, PU, "start", 600);
    o += txt(14, 303, "J = " + big(R.J) + " N·s", 12.5, INK, "start", 600) + txt(14, 321, "F เฉลี่ย = " + big(R.F) + " N", 12.5, INK, "start", 600) + txt(14, 339, "(Δt = " + dtTxt(p.dt) + " s)", 11, MUT, "start");
    var show = phase === 0 || phase === 3 || t > T1;
    if (p.mode === "floor") {
      var mx = Math.max(Math.abs(R.pby), Math.abs(R.pay), 1e-9), k3 = 40 / mx, o0 = 296;
      o += ln(160, o0, 320, o0, MUT, 1, "3 3");
      o += arrow(180, o0 - Math.abs(R.pby) * k3, 180, o0, BL, 4) + txt(180, 345, "ก่อน (ลง)", 11.5, BL);
      if (show) o += arrow(240, o0, 240, o0 - R.pay * k3, RD, 4) + txt(240, 345, "หลัง (ขึ้น)", 11.5, RD) + arrow(300, o0 + 40 * .9, 300, o0 + 40 * .9 - R.J * k3 * .9, PU, 4.5) + txt(300, 345, "Δp (ขึ้น)", 11.5, PU);
    } else {
      var k4 = 66 / Math.max(p.m * p.u, 1e-9), Ox = 240, Oy = 340;
      var bX = Ox + R.pbx * k4, bY = Oy - R.pby * k4, aX = Ox + R.pax * k4, aY = Oy - R.pay * k4;
      o += arrow(Ox, Oy, bX, bY, BL, 4) + txt(Math.min(312, bX + 6), Math.min(Oy - 6, bY + 2), "ก่อน", 11.5, BL, "start", 500);
      if (show) {
        o += arrow(Ox, Oy, aX, aY, RD, 4);
        if (Math.hypot(aX - Ox, aY - Oy) > 8) o += txt(Math.max(156, aX - 5), Math.min(Oy - 6, aY + 2), "หลัง", 11.5, RD, "end", 500);
        var ly = Math.min(bY, aY) - 14;
        o += ln(bX, bY, bX, ly, MUT, 1, "2 3") + ln(aX, aY, aX, ly, MUT, 1, "2 3") + arrow(bX, ly, aX, ly, PU, 4.5) + txt((bX + aX) / 2, ly - 6, "Δp", 12.5, PU, "middle", 600);
      }
    }
    return { h: 360, svg: o, done: t >= T1 + Tc + T2 };
  }
  function dtTxt(dt) { return dt >= .001 ? num(dt, 4) : num(dt / Math.pow(10, Math.floor(Math.log10(dt) + 1e-9)), 2) + "×10" + root.C1.sup(Math.floor(Math.log10(dt) + 1e-9)); }
  function bounceOuts(p) {
    var R = bounceModel(p);
    var rows = p.mode === "floor" ? [["ความเร็วชนพื้น u = √(2gh₁)", num(R.u, 2) + " m/s ลง"], ["ความเร็วเด้ง v = √(2gh₂)", num(R.v, 2) + " m/s ขึ้น"]] : [["อัตราเร็วก่อนชน u", num(R.u, 2) + " m/s"], ["อัตราเร็วหลังชน v", num(R.v, 2) + " m/s"]];
    rows.push(["p ก่อน = mu", big(Math.hypot(R.pbx, R.pby)) + " kg·m/s"], ["p หลัง = mv", big(Math.hypot(R.pax, R.pay)) + " kg·m/s"], ["การดล J = ขนาด Δp", big(R.J) + " N·s"], ["แรงเฉลี่ย F = Δp/Δt (ไม่คิด mg)", big(R.F) + " N"]);
    return rows;
  }

  /* =================================================================== 3. catch the egg */
  var EGG = { m: .06, max: 15 };
  function eggModel(p) {
    var v = Math.sqrt(2 * G * p.h), dt = p.s === "hand" ? 2 * p.d / v : SF[p.s][1], dp = EGG.m * v, F = dp / dt + EGG.m * G;
    return { v: v, dt: dt, dp: dp, F: F, broke: F > EGG.max + 1e-9 };
  }
  function egg(x, y, rot) { return '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="7" ry="9" fill="#FFF7ED" stroke="' + INK + '" stroke-width="2"' + (rot ? ' transform="rotate(' + rot + " " + f1(x) + " " + f1(y) + ')"' : "") + "/>"; }
  function eggScene(p, t) {
    var R = eggModel(p), o = bg(300), gy = 272, catchY = 232, H = 32 * p.h, y0 = catchY - H, T1 = Math.min(1.1, Math.sqrt(2 * p.h / G)) , Tc = .8;
    var k = t <= 0 ? 0 : Math.min(1, t / T1), c = t <= T1 ? 0 : Math.min(1, (t - T1) / Tc), x = 188;
    var y = y0 + H * k * k - 9, hand = p.s === "hand", dip = hand ? 60 * p.d * ease(c) : 0;
    o += rect(2, gy, 336, 10, "#E7D3B5", 0, "none", 0) + ln(2, gy, 338, gy, INK, 2);
    var plat = y0 + 30;
    o += rect(112, plat, 50, gy - plat, "#FDE68A", 3, "#B45309", 1.6);
    for (var yy = plat + 16; yy < gy - 4; yy += 16) o += ln(112, yy, 162, yy, "#B45309", 1.2);
    o += kid(137, plat, { s: .78, shirt: "#60A5FA", arm: "none", hands: t <= 0 ? [[x - 8, y0 - 6], [x - 8, y0 - 2]] : [[x - 14, y0 - 16], [x - 12, y0 - 8]], mood: c >= 1 ? (R.broke ? "worry" : "happy") : "happy" });
    o += ln(54, y0, 54, catchY, MUT, 1.3) + ln(48, y0, 60, y0, MUT, 1.3) + ln(48, catchY, 60, catchY, MUT, 1.3) + txt(50, (y0 + catchY) / 2 + 4, "h " + num(p.h, 2) + " m", 12, MUT, "end", 500);
    if (hand) {
      o += kid(232, gy, { s: .8, shirt: "#F472B6", arm: "none", hands: [[x + 3, catchY + 3 + dip], [x - 5, catchY + 3 + dip]], mood: c >= 1 ? (R.broke ? "worry" : "happy") : "worry" });
      o += ln(x - 12, catchY + 3 + dip, x + 10, catchY + 3 + dip, INK, 3);
    } else {
      var th = { hard: 8, wood: 12, sponge: 22, pillow: 30 }[p.s], col = { hard: "#94A3B8", wood: "#D6A368", sponge: "#FDE047", pillow: "#BFDBFE" }[p.s];
      var sq = (p.s === "sponge" || p.s === "pillow") && c > 0 ? Math.sin(Math.PI * Math.min(1, c * 1.6)) * th * .45 : 0;
      o += rect(158, catchY + th, 60, gy - catchY - th, "#E2E8F0", 2, "#64748B", 1.4);
      o += rect(158, catchY + sq, 60, th - sq, col, p.s === "pillow" ? 12 : 3);
      dip = sq;
      o += txt(188, gy + 18, SF[p.s][0], 12, INK, "middle", 500);
      o += kid(262, gy, { s: .8, shirt: "#F472B6", mood: c >= 1 ? (R.broke ? "worry" : "happy") : "happy", arm: c >= 1 && !R.broke ? "cheer" : "stand" });
    }
    if (hand) o += txt(188, gy + 18, "ย่อมือ " + num(p.d, 2) + " m", 12, INK, "middle", 500);
    var ey = t > T1 ? catchY + dip - 9 : y;
    if (t > T1 && R.broke && c > .25) {
      o += '<path d="M' + (x - 26) + " " + f1(catchY + dip) + "q8 -9 16 -4q10 -10 20 0q10 -4 16 4q-6 6 -18 4q-8 6 -16 1q-12 2 -18 -5z" + '" fill="#FEF9C3" stroke="' + INK + '" stroke-width="1.5"/>' + circ(x + 1, catchY + dip - 4, 6, "#FBBF24", INK, 1.5);
      o += path([[x - 20, catchY + dip - 8], [x - 16, catchY + dip - 20], [x - 10, catchY + dip - 11], [x - 6, catchY + dip - 18]], INK, 1.8);
    } else o += egg(x, ey, 0);
    o += txt(330, 24, "v = " + num(R.v, 2) + " m/s", 12.5, INK, "end", 500) + txt(330, 42, "Δp = " + num(R.dp, 3) + " kg·m/s", 12.5, PU, "end", 600) + txt(330, 60, "Δt = " + num(R.dt, 3) + " s", 12.5, BL, "end", 500) + txt(330, 78, "F = " + num(R.F, 1) + " N", 13.5, R.broke ? RD : GR, "end", 600);
    if (c >= 1) o += txt(330, 100, R.broke ? "ไข่แตก!" : "ไข่ไม่แตก!", 16, R.broke ? RD : GR, "end", 600);
    return { h: 300, svg: o, done: t >= T1 + Tc };
  }
  function eggOuts(p) {
    var R = eggModel(p);
    return [["ความเร็วก่อนถึง v = √(2gh)", num(R.v, 2) + " m/s"], ["Δp = mv (เท่ากันทุกวัสดุ)", num(R.dp, 3) + " kg·m/s"], ["เวลาหยุด Δt", num(R.dt, 3) + " s"], ["แรงเฉลี่ย F = Δp/Δt + mg", num(R.F, 1) + " N"], ["ไข่ในเกมทนได้ " + EGG.max + " N", R.broke ? "แตก" : "ไม่แตก", true]];
  }

  /* =================================================================== 4. F–t graph */
  /* pts = [[t, F], ...] piecewise linear; unit = seconds per graph time unit */
  function ftModel(p) {
    var P = p.pts, unit = p.unit || 1, J = 0, pos = 0, neg = 0, i;
    for (i = 1; i < P.length; i++) {
      var a = P[i - 1], b = P[i], dt = (b[0] - a[0]) * unit;
      if (a[1] * b[1] < 0) { var k = a[1] / (a[1] - b[1]), A1 = a[1] * dt * k / 2, A2 = b[1] * dt * (1 - k) / 2; J += A1 + A2; (A1 > 0 ? (pos += A1, neg += A2) : (neg += A1, pos += A2)); }
      else { var A = (a[1] + b[1]) * dt / 2; J += A; if (A >= 0) pos += A; else neg += A; }
    }
    var T = (P[P.length - 1][0] - P[0][0]) * unit;
    return { J: J, pos: pos, neg: neg, T: T, dv: J / p.m, v: p.u + J / p.m, Fav: T > 0 ? J / T : 0 };
  }
  function ftAt(P, t) { for (var i = 1; i < P.length; i++) if (t <= P[i][0]) { var a = P[i - 1], b = P[i]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return P[P.length - 1][1]; }
  function ftGeom(p) {
    var x0 = 46, w = 274, y0 = 30, h = 164, hi = p.fmax, lo = p.fmin;
    return { X: function (t) { return x0 + t / p.tmax * w; }, Y: function (F) { return y0 + (hi - F) / (hi - lo) * h; }, x0: x0, w: w, y0: y0, h: h };
  }
  function ftScene(p, t) {
    var R = ftModel(p), g = ftGeom(p), P = p.pts, unit = p.unit || 1, o = bg(322), i, DUR = 3.5;
    var frac = t <= 0 ? 0 : Math.min(1, t / DUR), tg = P[0][0] + (P[P.length - 1][0] - P[0][0]) * frac;
    o += rect(g.x0, g.y0, g.w, g.h, "#fff", 4, "#CBD5E1", 1);
    for (i = 0; i <= 4; i++) {
      var F = p.fmin + (p.fmax - p.fmin) * i / 4, tt = p.tmax * i / 4;
      o += ln(g.x0, g.Y(F), g.x0 + g.w, g.Y(F), "#E2E8F0", 1) + txt(g.x0 - 5, g.Y(F) + 4, num(F, 1), 11, INK, "end");
      o += ln(g.X(tt), g.y0, g.X(tt), g.y0 + g.h, "#E2E8F0", 1) + txt(g.X(tt), g.y0 + g.h + 15, num(tt, 3), 11, INK);
    }
    var y0 = g.Y(0);
    for (i = 1; i < P.length; i++) {
      var a = P[i - 1], b = P[i], segs = [[a, b]];
      if (a[1] * b[1] < 0) { var zt = a[0] + (b[0] - a[0]) * a[1] / (a[1] - b[1]); segs = [[a, [zt, 0]], [[zt, 0], b]]; }
      segs.forEach(function (s) {
        var neg = s[0][1] + s[1][1] < 0;
        o += '<path d="M' + f1(g.X(s[0][0])) + " " + f1(y0) + "L" + f1(g.X(s[0][0])) + " " + f1(g.Y(s[0][1])) + "L" + f1(g.X(s[1][0])) + " " + f1(g.Y(s[1][1])) + "L" + f1(g.X(s[1][0])) + " " + f1(y0) + 'Z" fill="' + (neg ? "#FECACA" : "#BBF7D0") + '" opacity=".85"/>';
      });
    }
    o += ln(g.x0, y0, g.x0 + g.w + 6, y0, INK, 1.6);
    o += path(P.map(function (q) { return [g.X(q[0]), g.Y(q[1])]; }), "#0f766e", 3);
    if (R.T > 0) o += ln(g.X(P[0][0]), g.Y(R.Fav), g.X(P[P.length - 1][0]), g.Y(R.Fav), PU, 2, "6 4");
    if (t > 0 && frac < 1) o += ln(g.X(tg), g.y0, g.X(tg), g.y0 + g.h, OR, 2);
    (p.drag || []).forEach(function (d) { o += circ(g.X(P[d[0]][0]), g.Y(P[d[0]][1]), 8, "#fff", "#0f766e", 3); });
    o += txt(10, 15, "F (N)", 12.5, INK, "start", 500) + txt(324, g.y0 + g.h + 31, "t (" + (unit === 1 ? "s" : "ms") + ")", 12.5, INK, "end", 500);
    o += txt(110, g.y0 + g.h + 31, "- - F เฉลี่ย " + num(R.Fav, 1) + " N", 12, PU, "middle", 500);
    /* cart: position from integrating v(t) */
    var N = 120, xs = [0], x = 0, v = p.u, dT = R.T / N;
    for (i = 1; i <= N; i++) { var tm = P[0][0] + (P[P.length - 1][0] - P[0][0]) * (i - .5) / N, nv = v + ftAt(P, tm) / p.m * dT; x += (v + nv) / 2 * dT; v = nv; xs.push(x); }
    var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), span = hi - lo || 1, j = Math.round(frac * N);
    var cx = 40 + (hi - lo < 1e-9 ? 130 : (xs[j] - lo) / span * 260);
    var vn = p.u; for (i = 1; i <= j; i++) vn += ftAt(P, P[0][0] + (P[P.length - 1][0] - P[0][0]) * (i - .5) / N) / p.m * dT;
    o += ln(10, 274, 330, 274, "#B45309", 2.4) + rect(cx - 17, 250, 34, 16, "#FCD34D", 4) + circ(cx - 10, 270, 4, "#334155") + circ(cx + 10, 270, 4, "#334155") + txt(cx, 262, num(p.m, 2) + " kg", 10, INK);
    if (Math.abs(vn) > .05) o += arrow(cx, 241, cx + (vn > 0 ? 1 : -1) * 30, 241, vcol(vn), 3.6);
    o += txt(12, 296, "u = " + sig(p.u, 2) + " m/s", 13, vcol(p.u), "start", 500) + txt(170, 296, "J = " + sig(R.J, 2) + " N·s", 13, PU, "middle", 600);
    o += txt(328, 296, (frac >= 1 ? "v = " : t > 0 ? "v = " : "v หลัง = ") + sig(t > 0 ? vn : R.v, 2) + " m/s", 13, vcol(t > 0 ? vn : R.v), "end", 600);
    o += txt(170, 314, "พื้นที่เขียว = บวก · แดง = ลบ", 11.5, MUT);
    return { h: 322, svg: o, done: t >= DUR };
  }
  function ftOuts(p) {
    var R = ftModel(p);
    return [["การดล J = พื้นที่ใต้กราฟ", sig(R.J, 3) + " N·s"], ["ช่วงเวลา Δt", p.unit === 1 || !p.unit ? num(R.T, 3) + " s" : num(R.T * 1000, 2) + " ms"], ["F เฉลี่ย = J/Δt", sig(R.Fav, 2) + " N"],
      ["Δv = J/m", sig(R.dv, 3) + " m/s"], ["v หลัง = u + J/m", sig(R.v, 3) + " m/s"], ["Δp = mv − mu", sig(p.m * (R.v - p.u), 3) + " kg·m/s"]];
  }

  /* =================================================================== 5. one-dimensional collision */
  function colModel(p) {
    var m1 = p.m1, m2 = p.m2, u1 = p.u1, u2 = p.u2, e = p.mode === "elastic" ? 1 : p.mode === "stick" ? 0 : p.e;
    var hit = u1 - u2 > 1e-9, v1 = u1, v2 = u2;
    if (hit) { var P = m1 * u1 + m2 * u2; v1 = (P - m2 * e * (u1 - u2)) / (m1 + m2); v2 = (P + m1 * e * (u1 - u2)) / (m1 + m2); }
    var E0 = .5 * m1 * u1 * u1 + .5 * m2 * u2 * u2, E1 = .5 * m1 * v1 * v1 + .5 * m2 * v2 * v2;
    return { hit: hit, v1: v1, v2: v2, e: e, P0: m1 * u1 + m2 * u2, P1: m1 * v1 + m2 * v2, E0: E0, E1: E1, lost: Math.max(0, E0 - E1) };
  }
  function colScene(p, t) {
    var R = colModel(p), o = bg(346), tp = 1.5, W = 56, c1 = 141, c2 = 199, vm = Math.max(Math.abs(p.u1), Math.abs(p.u2), Math.abs(R.v1), Math.abs(R.v2), .001), k = 108 / (vm * tp);
    function at(tm) {
      var d = tm - tp;
      if (!R.hit) return [70 + p.u1 * k * .55 * tm, 270 + p.u2 * k * .55 * tm - 0];
      return d < 0 ? [c1 + p.u1 * k * d, c2 + p.u2 * k * d] : [c1 + R.v1 * k * d, c2 + R.v2 * k * d];
    }
    var tm = t <= 0 ? 0 : Math.min(2 * tp, t), X = at(tm), x1 = cl(X[0], 30, 310), x2 = cl(X[1], 30, 310), after = R.hit && tm >= tp;
    if (!R.hit) { if (x2 - x1 < W + 2) x2 = Math.min(310, x1 + W + 2); x1 = Math.min(x1, x2 - W - 2); }
    var shock = after && tm - tp < .35;
    o += txt(12, 18, "คัน 1: " + num(p.m1, 2) + " kg", 12.5, "#1D4ED8", "start", 600) + txt(328, 18, "คัน 2: " + num(p.m2, 2) + " kg", 12.5, "#BE185D", "end", 600);
    o += txt(12, 36, (after ? "v₁ = " + sig(R.v1, 2) : "u₁ = " + sig(p.u1, 2)) + " m/s", 13, vcol(after ? R.v1 : p.u1), "start", 500);
    o += txt(328, 36, (after ? "v₂ = " + sig(R.v2, 2) : "u₂ = " + sig(p.u2, 2)) + " m/s", 13, vcol(after ? R.v2 : p.u2), "end", 500);
    o += ln(2, 136, 338, 136, "#475569", 3);
    [[x1, "#93C5FD", "#1D4ED8", p.m1, after ? R.v1 : p.u1], [x2, "#F9A8D4", "#BE185D", p.m2, after ? R.v2 : p.u2]].forEach(function (c, i) {
      o += kid(c[0], 112, { s: .58, sit: false, arm: "none", shirt: c[2] === "#1D4ED8" ? "#60A5FA" : "#F472B6", mood: shock ? "wow" : "happy" });
      o += rect(c[0] - 27, 105, 54, 22, c[1], 5) + circ(c[0] - 16, 130, 5.5, "#334155") + circ(c[0] + 16, 130, 5.5, "#334155") + txt(c[0], 121, i ? "2" : "1", 13, INK, "middle", 600);
      if (Math.abs(c[4]) > .02) { var L = 8 + 18 * Math.min(1, Math.abs(c[4]) / vm), d = c[4] > 0 ? 1 : -1; o += arrow(c[0] - d * L / 2, 147, c[0] + d * L / 2, 147, vcol(c[4]), 3.6); }
    });
    if (shock) o += path([[170, 78], [175, 92], [188, 86], [180, 99], [192, 106]], OR, 2.4);
    if (!R.hit && t > 0) o += txt(170, 62, "ไม่ชนกัน (u₁ ≤ u₂)", 13.5, RD, "middle", 600);
    /* ticker tape of cart 1 */
    o += txt(12, 165, "แถบกระดาษจุดของคัน 1 (ทุก 0.25 s)", 11.5, MUT, "start") + rect(8, 169, 324, 34, "#FEF3C7", 4, "#FCD34D", 1);
    for (var s = 0; s <= tm + 1e-6; s += .25) {
      var q = at(s)[0], aft = R.hit && s > tp + 1e-6;
      o += circ(cl(q, 12, 328), aft ? 195 : 179, 3, aft ? OR : BL, aft ? OR : BL, 0);
    }
    o += txt(328, 182.5, "ก่อน", 10, BL, "end") + txt(328, 198.5, "หลัง", 10, OR, "end");
    /* bars */
    var shown = after || t <= 0, pm = Math.max(Math.abs(p.m1 * p.u1) + Math.abs(p.m2 * p.u2), 1e-9);
    o += txt(12, 222, "Σp ก่อน", 12, INK, "start", 500) + sbar(212, 160, 74, R.P0, pm, BL) + txt(328, 223, sig(R.P0, 2) + " kg·m/s", 12, vcol(R.P0), "end", 500);
    o += txt(12, 242, "Σp หลัง", 12, INK, "start", 500) + sbar(232, 160, 74, shown ? R.P1 : 0, pm, BL) + txt(328, 243, shown ? sig(R.P1, 2) + " kg·m/s" : "…", 12, vcol(R.P1), "end", 500);
    var Em = Math.max(R.E0, 1e-9);
    [["Ek ก่อน", R.E0, GR, true, 266], ["Ek หลัง", R.E1, OR, shown, 286], ["ความร้อน/เสียง", R.lost, RD, shown, 306]].forEach(function (b) {
      o += txt(12, b[4] + 10, b[0], 12, INK, "start", 500) + lbar(104, b[4], 140, b[3] ? b[1] : 0, Em, b[2]) + txt(328, b[4] + 11, b[3] ? num(b[1], 2) + " J" : "…", 12, b[2], "end", 500);
    });
    o += txt(170, 336, !R.hit ? "รถสองคันไม่เข้าหากัน" : R.lost < 1e-6 ? "ยืดหยุ่น: Ek ไม่หาย" : R.e < 1e-9 ? "ไม่ยืดหยุ่นสมบูรณ์: ติดกันไป" : "ไม่ยืดหยุ่น: Ek หายบางส่วน", 13, INK, "middle", 600);
    return { h: 346, svg: o, done: !R.hit ? t >= 1.5 : t >= 2 * tp };
  }
  function colOuts(p) {
    var R = colModel(p);
    return [["v₁ หลังชน", sig(R.v1, 3) + " m/s"], ["v₂ หลังชน", sig(R.v2, 3) + " m/s"], ["Σp ก่อน = Σp หลัง", sig(R.P0, 2) + " kg·m/s"], ["Ek ก่อน → หลัง", num(R.E0, 2) + " → " + num(R.E1, 2) + " J"],
      ["Ek ที่หายไป", num(R.lost, 2) + " J"], ["ชนิดการชน", !R.hit ? "ไม่ชน" : R.lost < 1e-6 ? "ยืดหยุ่น" : R.e < 1e-9 ? "ไม่ยืดหยุ่นสมบูรณ์" : "ไม่ยืดหยุ่น", true]];
  }

  /* =================================================================== 6. push apart */
  function recModel(p) {
    if (p.mode === "throw") { var V = p.mo * p.vo / p.M; return { v1: -V, v2: p.vo, p1: -p.M * V, p2: p.mo * p.vo, E: .5 * p.M * V * V + .5 * p.mo * p.vo * p.vo, m1: p.M, m2: p.mo }; }
    if (p.mode === "boat") { var Vb = p.mw * p.w / (p.Mb + p.mw), vw = Vb - p.w; return { v1: vw, v2: Vb, p1: p.mw * vw, p2: p.Mb * Vb, E: .5 * p.mw * vw * vw + .5 * p.Mb * Vb * Vb, m1: p.mw, m2: p.Mb, T: p.L / p.w, shift: p.mw * p.L / (p.mw + p.Mb) }; }
    if (p.mode === "rope") { var d1 = p.L * p.m2 / (p.m1 + p.m2); return { m1: p.m1, m2: p.m2, d1: d1, d2: p.L - d1, v1: null, p1: 0, p2: 0 }; }
    var v2 = p.m1 * p.v1 / p.m2;
    return { v1: -p.v1, v2: v2, p1: -p.m1 * p.v1, p2: p.m2 * v2, E: .5 * p.m1 * p.v1 * p.v1 + .5 * p.m2 * v2 * v2, m1: p.m1, m2: p.m2 };
  }
  function ksize(m) { return .72 + cl((m - 20) / 100, 0, 1) * .4; }
  function ice(o, h) { return o + rect(2, 196, 336, h - 198, "#E0F2FE", 0, "none", 0) + ln(2, 196, 338, 196, "#38BDF8", 2.4); }
  function recScene(p, t) {
    var R = recModel(p), o = bg(280), D = 2.4, k = t <= 0 ? 0 : Math.min(1, t / D), gy = 196;
    if (p.mode === "boat") {
      var px = Math.min(34, 240 / (p.L + R.shift)), walk = p.L * px, L = walk + 36, S = R.shift * px, x0 = 170 - L / 2 - S / 2, bx = x0 + S * k, wx = x0 + 18 + walk + (S - walk) * k, moving = t > 0 && k < 1;
      o += rect(2, 186, 336, 92, "#BAE6FD", 0, "none", 0);
      o += path([[bx - 14, 160], [bx + L + 26, 160], [bx + L, 196], [bx, 196], [bx - 14, 160]], INK, 2.2, "#D6A368");
      o += txt(cl(bx + L - 6, 40, 300), 214, "หัวเรือ ▶", 12, INK, "middle", 500) + txt(cl(bx + 16, 40, 300), 214, "ท้ายเรือ", 12, MUT);
      o += kid(wx, 160, { s: ksize(p.mw), mood: moving ? "worry" : "happy", arm: "stand" });
      o += ln(x0, 222, x0, 240, MUT, 1.4) + ln(bx, 222, bx, 240, GR, 1.4) + (S * k > 4 ? arrow(x0, 232, bx, 232, GR, 3) : "") + txt(170, 258, "เรือขยับไปทางหัวเรือ " + num(R.shift * k, 2) + " m", 13, GR, "middle", 600);
      o += txt(12, 22, "คนเดินไปท้ายเรือ " + (moving ? sig(R.v1, 2) + " m/s" : "0 m/s"), 13, vcol(-1), "start", 500) + txt(12, 40, "เรือ " + (moving ? sig(R.v2, 2) + " m/s" : "0 m/s"), 13, BL, "start", 500);
      o += txt(12, 58, "(ความเร็วเทียบน้ำ · Σp = 0 ตลอด)", 11.5, MUT, "start");
    } else if (p.mode === "rope") {
      o = ice(o, 280);
      var sc = 272 / p.L, ax = 34, bx2 = 306, meet = ax + R.d1 * sc, q = ease(k), pa = ax + (meet - 21 - ax) * q, pb = bx2 + (meet + 21 - bx2) * q;
      if (p.flag != null) { var fx = bx2 - p.flag * sc; o += ln(fx, 74, fx, 196, OR, 2.4) + path([[fx, 74], [fx + 20, 81], [fx, 90]], OR, 1.6, "#FDBA74") + txt(cl(fx, 80, 260), 66, "ธง: ห่างคนขวา " + num(p.flag, 1) + " m", 12.5, OR, "middle", 600); }
      o += ln(pa + 8, 170, pb - 8, 170, "#92400E", 3.4);
      o += kid(pa, gy, { s: ksize(p.m1), arm: "none", hands: [[pa + 16, 170], [pa + 20, 170]] }) + kid(pb, gy, { s: ksize(p.m2), shirt: "#F472B6", arm: "none", hands: [[pb - 16, 170], [pb - 20, 170]] });
      o += txt(12, 22, "ซ้าย " + num(p.m1) + " kg", 13, "#1D4ED8", "start", 600) + txt(328, 22, "ขวา " + num(p.m2) + " kg", 13, "#BE185D", "end", 600);
      o += ln(ax, 214, bx2, 214, MUT, 1.3) + ln(ax, 208, ax, 220, MUT, 1.3) + ln(bx2, 208, bx2, 220, MUT, 1.3) + txt(170, 232, "ห่างกันตอนเริ่ม " + num(p.L) + " m", 12, MUT);
      if (k >= 1) o += txt(170, 252, "พบกัน: ซ้ายเดิน " + num(R.d1, 2) + " m · ขวาเดิน " + num(R.d2, 2) + " m", 12.5, INK, "middle", 600);
      o += txt(170, 270, "Σp = 0 ตลอด (เชือกดึงทั้งคู่เท่ากัน)", 12, MUT);
    } else {
      o = ice(o, 280);
      var astro = p.mode === "throw", vm = Math.max(Math.abs(R.v1), Math.abs(R.v2), .001), x1 = (astro ? 150 : 152) - 112 * Math.abs(R.v1) / vm * k, x2 = 190 + 118 * Math.abs(R.v2) / vm * k;
      o += kid(x1, gy, { s: astro ? 1 : ksize(p.m1), arm: t > 0 ? "cheer" : "none", hands: t > 0 ? null : [[x2 - 14, 164], [x2 - 14, 158]], mood: t > 0 ? "wow" : "happy" });
      if (astro) {
        o += circ(x1, gy - 61, 21, "none", "#64748B", 2.4) + ln(24, 110, 24, 196, "#64748B", 5) + txt(24, 100, "ราว", 12, MUT);
        o += rect(x2 - 11, 150, 22, 18, "#A78BFA", 5) + txt(x2, 186, num(p.mo, 1) + " kg", 11.5, INK);
      } else o += kid(x2, gy, { s: ksize(p.m2), shirt: "#F472B6", arm: t > 0 ? "cheer" : "none", hands: t > 0 ? null : [[x1 + 14, 162], [x1 + 14, 156]], mood: t > 0 ? "wow" : "happy" });
      o += txt(12, 22, (astro ? "นักบิน " : "คนซ้าย ") + num(R.m1) + " kg", 13, "#1D4ED8", "start", 600) + txt(328, 22, (astro ? "ของ " : "คนขวา ") + num(R.m2, 1) + " kg", 13, "#BE185D", "end", 600);
      o += txt(12, 40, "v = " + (t > 0 ? sig(R.v1, 3) : "0") + " m/s", 13, t > 0 ? RD : MUT, "start", 500) + txt(328, 40, "v = " + (t > 0 ? sig(R.v2, 3) : "0") + " m/s", 13, t > 0 ? BL : MUT, "end", 500);
      if (t > 0) o += arrow(120, 62, 62, 62, RD, 5) + arrow(220, 62, 278, 62, BL, 5);
      o += txt(12, 82, "p = " + (t > 0 ? sig(R.p1, 2) : "0"), 13, t > 0 ? RD : MUT, "start", 600) + txt(328, 82, "p = " + (t > 0 ? sig(R.p2, 2) : "0"), 13, t > 0 ? BL : MUT, "end", 600);
      o += txt(170, 222, "Σp = 0 ทั้งก่อนและหลังผลัก", 13.5, INK, "middle", 600) + txt(170, 244, "Ek รวม = " + (t > 0 ? num(R.E, 2) : "0") + " J", 13, OR, "middle", 600) + txt(170, 264, t > 0 ? "พลังงานนี้มาจากกล้ามเนื้อ" : "ตอนแรกอยู่นิ่งทั้งคู่", 12, MUT);
    }
    return { h: 280, svg: o, done: t >= D };
  }
  function recOuts(p) {
    var R = recModel(p);
    if (p.mode === "rope") return [["คนซ้ายเดินไป", num(R.d1, 2) + " m"], ["คนขวาเดินไป", num(R.d2, 2) + " m"], ["m₁d₁ = m₂d₂", num(p.m1 * R.d1, 1) + " = " + num(p.m2 * R.d2, 1)], ["สรุป", "คนเบาเคลื่อนได้ไกลกว่า " + num(Math.max(p.m1, p.m2) / Math.min(p.m1, p.m2), 2) + " เท่า", true]];
    if (p.mode === "boat") return [["ความเร็วคนเทียบน้ำ", sig(R.v1, 3) + " m/s"], ["ความเร็วเรือเทียบน้ำ", sig(R.v2, 3) + " m/s"], ["p คน + p เรือ", "0 kg·m/s"], ["เรือเลื่อนเมื่อคนเดินสุดลำ", num(R.shift, 2) + " m"]];
    return [["v ฝั่งซ้าย", sig(R.v1, 3) + " m/s"], ["v ฝั่งขวา", sig(R.v2, 3) + " m/s"], ["p ซ้าย", sig(R.p1, 2) + " kg·m/s"], ["p ขวา", sig(R.p2, 2) + " kg·m/s"], ["Σp", "0 kg·m/s"], ["Ek รวมหลังผลัก", num(R.E, 2) + " J"]];
  }

  /* =================================================================== 7. ballistic pendulum */
  function penModel(p) {
    /* a bullet that passes through cannot leave slower than the block: lowest exit speed = embed case */
    var m = p.m / 1000, out = p.mode === "pass" ? Math.max(Math.min(p.vo, p.v), m * p.v / (p.M + m)) : 0;
    var V = p.mode === "pass" ? m * (p.v - out) / p.M : m * p.v / (p.M + m);
    var E0 = .5 * m * p.v * p.v, E1 = p.mode === "pass" ? .5 * p.M * V * V + .5 * m * out * out : .5 * (p.M + m) * V * V;
    return { V: V, h: V * V / (2 * G), s: p.mode === "table" ? V * V / (2 * p.mu * G) : 0, E0: E0, E1: E1, lost: (E0 - E1) / E0 * 100, out: out };
  }
  function penScene(p, t) {
    var R = penModel(p), o = bg(320), T1 = .6, T2 = .7, T3 = 1.4, table = p.mode === "table";
    var k1 = t <= 0 ? 0 : Math.min(1, t / T1), k3 = t <= T1 + T2 ? 0 : Math.min(1, (t - T1 - T2) / T3);
    var bx = 170, by = 180, L = 130, H = R.h, over = H > 1.6, th = H >= 2 ? Math.PI * 5 / 9 : Math.min(Math.PI * 5 / 9, Math.acos(1 - Math.min(H, 2)));
    var a = th * Math.sin(Math.PI / 2 * k3), cx = bx, cy = by, sx = 0;
    var kidY = 230;
    if (table) {
      var far = R.s > .6, px = 230, S = far ? 130 : R.s * px;
      sx = S * (1 - Math.pow(1 - k3, 2)); cx = bx + sx;
      o += rect(120, 196, 216, 10, "#D6A368", 2) + ln(132, 206, 132, 262, "#92400E", 6) + ln(324, 206, 324, 262, "#92400E", 6);
      cy = 180;
    } else {
      cx = bx + L * Math.sin(a); cy = by - L + L * Math.cos(a);
      o += rect(130, 40, 80, 8, "#92400E", 2) + ln(170, 48, cx, cy - 16, "#475569", 2);
      /* target label sits left of the string: the block swings to the right and would cover it */
      if (p.target != null) { var ty = by - p.target * L; o += ln(24, ty, 332, ty, OR, 2, "6 4") + txt(148, ty - 6, "เป้าหมาย h = " + num(p.target, 2) + " m", 12, OR, "end", 600); }
      o += ln(cx, by, 332, by, MUT, 1, "3 4");
    }
    o += rect(2, 262, 336, 10, "#E7D3B5", 0, "none", 0) + ln(2, 262, 338, 262, INK, 2);
    /* slingshot kid */
    o += kid(34, 262, { s: 1, shirt: "#60A5FA", arm: "none", hands: [[62, by - 2], [t > 0 ? 44 : 40, by + 8]], mood: k3 >= 1 ? "wow" : "happy" });
    o += path([[62, by + 18], [62, by + 2], [55, by - 12]], "#92400E", 3.5) + ln(62, by + 2, 71, by - 12, "#92400E", 3.5);
    o += ln(55, by - 12, t > 0 ? 63 : 45, by - 4, "#DC2626", 2) + ln(71, by - 12, t > 0 ? 63 : 45, by - 4, "#DC2626", 2);
    o += rect(cx - 22, cy - 16, 44, 32, "#D6A368", 5) + txt(cx, cy + 5, num(p.M, 2) + " kg", 10.5, INK);
    var bux = t <= 0 ? 48 : 70 + (bx - 22 - 70) * k1;
    if (p.mode === "pass") { if (t > T1) bux = bx + 22 + Math.min(1, (t - T1) / T2) * 130; if (t <= T1 + T2) o += circ(bux, by - 4, 5, "#7C3AED", INK, 1.6); }
    else if (t <= T1) o += circ(bux, by - 4, 5, "#7C3AED", INK, 1.6);
    else o += circ(cx - 8, cy - 4, 4, "#7C3AED", INK, 1.4);
    /* two-phase text */
    var ph1 = t > T1, ph2 = t >= T1 + T2 + T3;
    o += rect(8, 6, 150, 34, "#DBEAFE", 8, "#2457c5", 1.4) + txt(14, 20, "ช่วง 1 ชน (อนุรักษ์ p)", 10.5, BL, "start", 600) + txt(14, 35, ph1 ? "V = " + big(R.V) + " m/s · Ek หาย " + num(R.lost, 1) + "%" : "กด ▶ ยิง", 10.5, INK, "start", 500);
    o += rect(182, 6, 150, 34, "#DCFCE7", 8, "#0d8458", 1.4) + txt(188, 20, table ? "ช่วง 2 ไถล (แรงเสียดทาน)" : "ช่วง 2 แกว่ง (อนุรักษ์ E)", 10.5, GR, "start", 600) + txt(188, 35, ph2 ? (table ? "s = " + big(R.s) + " m" : "h = " + big(R.h) + " m") : "…", 11.5, INK, "start", 500);
    if (!table && ph2 && H > .005) {
      var hx = cl(cx + 34, 40, 322);
      if (!over) o += ln(hx, cy, hx, by, GR, 2) + ln(hx - 5, cy, hx + 5, cy, GR, 2) + ln(hx - 5, by, hx + 5, by, GR, 2);
      if (H > 1) o += txt(250, 240, "สูงเกินความยาวเชือกในภาพ (1 m)", 12, RD, "middle", 600);
    }
    if (table) {
      if (ph2) o += ln(bx, 222, bx + sx, 222, GR, 2.4) + ln(bx, 216, bx, 228, GR, 2) + ln(bx + sx, 216, bx + sx, 228, GR, 2) + txt(230, 244, far ? "ไถลไกลเกินโต๊ะ (" + big(R.s) + " m)" : "ไถลได้ " + big(R.s) + " m", 13, GR, "middle", 600);
      o += txt(230, 288, "μ = " + num(p.mu, 2), 12.5, INK);
    }
    o += txt(12, 292, "กระสุนดินน้ำมัน " + num(p.m, 1) + " g · " + num(p.v, 0) + " m/s", 12.5, "#7C3AED", "start", 500);
    if (p.mode === "pass") o += txt(12, 310, "ทะลุออกด้วย " + num(R.out, 1) + " m/s", 12.5, "#7C3AED", "start", 500);
    return { h: 320, svg: o, done: t >= T1 + T2 + T3 };
  }
  function penOuts(p) {
    var R = penModel(p), rows = [["ช่วงชน: ความเร็วเป้า V", big(R.V) + " m/s"], ["Ek ก่อนชน", big(R.E0) + " J"], ["Ek หลังชน", big(R.E1) + " J"], ["Ek ที่หายในการชน", num(R.lost, 2) + " %"]];
    if (p.mode === "table") rows.push(["ช่วงไถล s = V²/(2μg)", big(R.s) + " m"]); else rows.push(["ช่วงแกว่ง h = V²/(2g)", big(R.h) + " m"]);
    return rows;
  }

  /* =================================================================== 8. two-dimensional collision (top view) */
  function twoModel(p) {
    var m1 = p.m1, m2 = p.m2, A, B, u1, u2;
    if (p.mode === "perp") {
      u1 = [p.u, 0]; u2 = [0, p.u2];
      var M = m1 + m2; A = B = [m1 * p.u / M, m2 * p.u2 / M];
    } else {
      u1 = [p.u, 0]; u2 = [0, 0];
      if (p.mode === "stick") A = B = [m1 * p.u / (m1 + m2), 0];
      else {
        var c = cosd(p.phi), s = sind(p.phi), w = (1 + p.e) * m1 * p.u * c / (m1 + m2);
        B = [w * c, -w * s]; A = [p.u - m2 / m1 * w * c, m2 / m1 * w * s];
      }
    }
    var E0 = .5 * m1 * p.u * p.u + .5 * m2 * (u2[1] * u2[1]), E1 = .5 * m1 * (A[0] * A[0] + A[1] * A[1]) + .5 * m2 * (B[0] * B[0] + B[1] * B[1]);
    function deg(v) { return Math.atan2(v[1], v[0]) * 180 / Math.PI; }
    var sa = Math.hypot(A[0], A[1]), sb = Math.hypot(B[0], B[1]);
    return { u1: u1, u2: u2, A: A, B: B, sa: sa, sb: sb, ta: sa > 1e-6 ? deg(A) : null, tb: sb > 1e-6 ? deg(B) : null, between: sa > 1e-6 && sb > 1e-6 ? 180 - Math.abs(180 - Math.abs(deg(A) - deg(B))) : null, E0: E0, E1: E1, Px: m1 * u1[0] + m2 * u2[0], Py: m1 * u1[1] + m2 * u2[1] };
  }
  var TB = { x0: 8, y0: 34, x1: 332, y1: 238, cx: 170, cy: 134 };
  function reach(x, y, vx, vy) { var d = 1e9; if (vx > 1e-9) d = Math.min(d, (TB.x1 - 14 - x) / vx); if (vx < -1e-9) d = Math.min(d, (TB.x0 + 14 - x) / vx); if (vy > 1e-9) d = Math.min(d, (TB.y1 - 14 - y) / vy); if (vy < -1e-9) d = Math.min(d, (TB.y0 + 14 - y) / vy); return d; }
  function twoScene(p, t) {
    var R = twoModel(p), o = bg(362), T = 1.1, perp = p.mode === "perp", bounce = p.mode === "bounce";
    var r1 = 8 + Math.sqrt(p.m1 / (p.m1 + p.m2)) * 6, r2 = 8 + Math.sqrt(p.m2 / (p.m1 + p.m2)) * 6, D = r1 + r2, cx = TB.cx, cy = TB.cy;
    var phi = bounce ? p.phi : 0, hit1 = [cx - D * cosd(phi), cy - D * sind(phi)], hit2 = [cx, cy];
    if (perp) { hit1 = [cx - r1, cy]; hit2 = [cx + r2 * .2, cy + r2]; }
    var vm = Math.max(p.u, perp ? p.u2 : 0, R.sa, R.sb, .001), k = (p.pocket != null ? 250 : 112) / vm; /* px per m/s for one time unit */
    var q = t <= 0 ? 0 : Math.min(1, t / T), w = t <= T ? 0 : Math.min(1, (t - T) / 1.3), after = t > T;
    var pa, pb;
    function place(h, v, lim) { var d = reach(h[0], h[1], v[0] * k, -v[1] * k), f = Math.min(w, Math.max(0, d)); return [h[0] + v[0] * k * f, h[1] - v[1] * k * f]; }
    var s1 = [perp ? hit1[0] - 100 : 40, hit1[1]], s2 = perp ? [hit2[0], hit2[1] + 82] : hit2;
    if (!after) { pa = [s1[0] + (hit1[0] - s1[0]) * q, s1[1] + (hit1[1] - s1[1]) * q]; pb = [s2[0] + (hit2[0] - s2[0]) * q, s2[1] + (hit2[1] - s2[1]) * q]; }
    else if (bounce) { pa = place(hit1, R.A); pb = place(hit2, R.B); }
    else { var c = place([cx, cy], R.A), ang = R.ta == null ? 0 : R.ta * Math.PI / 180; pa = [c[0] - Math.cos(ang) * r1 * .8 * (R.sa > 1e-6 ? 1 : 1), c[1] + Math.sin(ang) * r1 * .8]; pb = [c[0] + Math.cos(ang) * r2 * .8, c[1] - Math.sin(ang) * r2 * .8]; }
    o += rect(TB.x0, TB.y0, TB.x1 - TB.x0, TB.y1 - TB.y0, "#A7F3D0", 12, "#92400E", 6);
    if (p.pocket != null) {
      var pv = [cosd(p.pocket), (p.side === "B" ? 1 : -1) * sind(p.pocket)], from = p.side === "A" ? [TB.cx - D * cosd(p.paim), TB.cy - D * sind(p.paim)] : [TB.cx, TB.cy];
      var dd = reach(from[0], from[1], pv[0], pv[1]), qx = from[0] + pv[0] * dd, qy = from[1] + pv[1] * dd;
      o += ln(from[0], from[1], qx, qy, "#065F46", 1.4, "3 5") + circ(qx, qy, 14, "#1F2937", "#FBBF24", 3);
      /* label beside the pocket on the side away from the incoming path, so the ball that drops in does not cover it */
      var plab = (p.side === "A" ? "หลุม A " : p.side === "B" ? "หลุม B " : "ช่อง ") + num(p.pocket, 0) + "°", side = qx > TB.x1 - 30;
      o += side ? txt(qx - 30, qy > cy ? qy + 16 : qy - 8, plab, 12, INK, "end", 600) : txt(qx - 36, qy + 5, plab, 12, INK, "end", 600);
    }
    if (!after && bounce) o += ln(hit1[0], hit1[1], hit2[0], hit2[1], MUT, 1.2, "3 3") + ln(hit2[0], hit2[1], hit2[0] + 46 * cosd(phi), hit2[1] + 46 * sind(phi), MUT, 1.2, "3 3");
    if (after) o += ln(hit1[0], hit1[1], pa[0], pa[1], BL, 2, "4 4") + ln(hit2[0], hit2[1], pb[0], pb[1], RD, 2, "4 4") + ln(cx, cy, cx + 90, cy, MUT, 1, "2 5");
    o += circ(pa[0], pa[1], f1(r1), "#60A5FA") + txt(pa[0], pa[1] + 4, "A", 12, INK, "middle", 600) + circ(pb[0], pb[1], f1(r2), "#F472B6") + txt(pb[0], pb[1] + 4, "B", 12, INK, "middle", 600);
    o += txt(12, 22, "A " + num(p.m1, 2) + " kg · " + num(p.u, 3) + " m/s →", 12.5, "#1D4ED8", "start", 600) + txt(328, 22, "B " + num(p.m2, 2) + " kg · " + (perp ? num(p.u2, 2) + " m/s ↑" : "อยู่นิ่ง"), 12.5, "#BE185D", "end", 600);
    /* kid with cue, bottom left, and vector triangle */
    o += kid(30, 348, { s: .72, arm: "none", hands: [[50, 318], [44, 326]], mood: after && w >= 1 ? "wow" : "happy" }) + ln(30, 340, 66, 304, "#92400E", 3.6);
    o += txt(78, 256, "สามเหลี่ยมโมเมนตัม", 11.5, MUT, "start");
    var P = Math.max(Math.hypot(R.Px, R.Py), 1e-9), kk = 140 / P, Ox = 90, Oy = 318;
    if (perp) { kk = Math.min(140 / Math.max(R.Px, 1e-9), 74 / Math.max(R.Py, 1e-9)); Oy = 346; Ox = 100; }
    var pA = [p.m1 * R.A[0], p.m1 * R.A[1]], pB = [p.m2 * R.B[0], p.m2 * R.B[1]];
    if (perp) {
      var x1 = Ox + p.m1 * p.u * kk, y1 = Oy - p.m2 * p.u2 * kk;
      o += arrow(Ox, Oy, x1, Oy, BL, 3.5) + arrow(x1, Oy, x1, y1, RD, 3.5) + (after ? arrow(Ox, Oy, x1, y1, PU, 4) : "");
      o += txt(x1 + 8, Oy - 4, "p_A", 12, BL, "start", 600) + txt(x1 + 8, Math.min(Oy - 22, (Oy + y1) / 2), "p_B", 12, RD, "start", 600);
      if (after) o += txt(330, 272, "p รวม " + big(Math.hypot(R.Px, R.Py)), 12.5, PU, "end", 600) + txt(330, 290, "มุม " + num(R.ta, 1) + "°", 12.5, PU, "end", 600);
    } else {
      var total = [Ox + R.Px * kk, Oy];
      o += arrow(Ox, Oy + 22, total[0], Oy + 22, MUT, 3) + txt(total[0] + 8, Oy + 26, "p ก่อน", 11.5, MUT, "start", 600);
      if (after) {
        if (bounce) {
          var m = [Ox + pA[0] * kk, Oy - cl(pA[1] * kk, -56, 56)];
          o += arrow(Ox, Oy, m[0], m[1], BL, 3.5) + arrow(m[0], m[1], total[0], Oy, RD, 3.5);
          o += txt(250, 290, "p_A' " + big(p.m1 * R.sa), 12, BL, "start", 600) + txt(250, 307, "p_B' " + big(p.m2 * R.sb), 12, RD, "start", 600);
        } else o += arrow(Ox, Oy, total[0], Oy, PU, 4) + txt(Ox + 60, Oy - 10, "p ก้อนรวม", 11.5, PU, "start", 600);
      }
    }
    if (after && bounce && R.between != null && Math.abs(R.between - 90) < .3) o += rect(196, 244, 136, 24, "#FEF3C7", 8, "#B45309", 1.6) + txt(264, 261, "แยกกันทำมุม 90°!", 12.5, "#92400E", "middle", 600);
    else if (after && R.between != null && bounce) o += txt(328, 260, "มุมระหว่าง " + num(R.between, 1) + "°", 12.5, INK, "end", 600);
    return { h: 362, svg: o, done: t >= T + 1.3 };
  }
  function twoOuts(p) {
    var R = twoModel(p), m1 = p.m1, m2 = p.m2;
    function ang(a) { return a == null ? "—" : num(Math.abs(a), 1) + "°" + (a > .05 ? " ขึ้น" : a < -.05 ? " ลง" : ""); }
    var rows = [["A หลังชน", num(R.sa, 2) + " m/s · " + ang(R.ta)], ["B หลังชน", num(R.sb, 2) + " m/s · " + ang(R.tb)],
      ["Σpₓ ก่อน = หลัง", num(R.Px, 2) + " = " + num(m1 * R.A[0] + m2 * R.B[0], 2)], ["Σp_y ก่อน = หลัง", num(R.Py, 2) + " = " + num(Math.abs(m1 * R.A[1] + m2 * R.B[1]) < 1e-9 ? 0 : m1 * R.A[1] + m2 * R.B[1], 2)],
      ["Ek ก่อน → หลัง", num(R.E0, 2) + " → " + num(R.E1, 2) + " J"], ["ชนิด", Math.abs(R.E0 - R.E1) < 1e-6 * Math.max(1, R.E0) ? "ยืดหยุ่น (Ek ไม่หาย)" : "ไม่ยืดหยุ่น (Ek หาย " + num(R.E0 - R.E1, 2) + " J)"]];
    if (p.mode === "bounce") rows.push(["ระยะเยื้องจากแนวกลาง", num(sind(p.phi), 2) + " × (รัศมี A + B)"]);
    return rows;
  }

  C6.S = {
    cmp: { scene: cmpScene, model: cmpModel }, bounce: { scene: bounceScene, model: bounceModel }, egg: { scene: eggScene, model: eggModel },
    ft: { scene: ftScene, model: ftModel, geom: ftGeom }, col: { scene: colScene, model: colModel }, rec: { scene: recScene, model: recModel },
    pen: { scene: penScene, model: penModel }, two: { scene: twoScene, model: twoModel }
  };
  C6.SF = SF;

  /* ---------- default values and worksheet presets ---------- */
  var DEF = {
    s1: { aKind: "ball", am: 4, av: 30, bKind: "ball", bm: 4, bv: -10 },
    s2: { mode: "wall", m: 3, u: 20, e: 100, th: 0, dt: .01, h1: 1.8, h2: 1.25 },
    s3: { h: 1.25, s: "hard", d: .1 },
    s5: { mode: "elastic", m1: 4, m2: 2, u1: 10, u2: 0, e: .5 },
    s6: { mode: "throw", M: 90, mo: 3, vo: 15, m1: 80, m2: 40, v1: .2, mw: 60, Mb: 120, w: 1, L: 4, r1: 50, r2: 100, rL: 9 },
    s7: { mode: "embed", m: 10, v: 500, M: 2, vo: 100, mu: .25 },
    s8: { mode: "bounce", m1: 1, m2: 1, u: 10, u2: 6, phi: 53, e: 1 }
  };
  var PRE = {
    s1: {
      up: { aKind: "ball", am: 4, av: 30, bKind: "ball", bm: 4, bv: -10 },
      ek: { aKind: "ball", am: 2, av: 10, bKind: "ball", bm: 1, bv: 14.14 },
      mass: { aKind: "bike", am: 60, av: 10, bKind: "truck", bm: 3000, bv: 10 },
      fast: { aKind: "bullet", am: .01, av: 500, bKind: "bike", bm: 60, bv: 2 },
      zero: { aKind: "truck", am: 2000, av: 0, bKind: "bike", bm: 50, bv: -5 }
    },
    s2: {
      j120: { mode: "wall", m: 3, u: 20, e: 100, th: 0, dt: .01 },
      floor: { mode: "floor", m: .2, h1: 1.8, h2: 1.25, dt: .01 },
      a30: { mode: "wall", m: .2, u: 40, e: 100, th: 60, dt: .01 },
      q15: { mode: "wall", m: .5, u: 5, e: 100, th: 30, dt: .00001 },
      kick: { mode: "wall", m: .2, u: 5, e: 100, th: 0, dt: .05 }
    },
    s3: { hard: { h: 1.25, s: "hard" }, sponge: { h: 1.25, s: "sponge" }, high: { h: 5, s: "pillow" }, high2: { h: 5, s: "sponge" }, hand: { h: 5, s: "hand", d: .3 } },
    s5: {
      p42: { mode: "elastic", m1: 4, m2: 2, u1: 10, u2: 0 },
      ex1: { mode: "inelastic", m1: 5, m2: 3, u1: 6, u2: -10, e: .5 },
      ex2: { mode: "elastic", m1: 3, m2: 3, u1: 5, u2: 0 },
      ex3: { mode: "elastic", m1: 6, m2: 3, u1: 6, u2: 0 },
      half: { mode: "stick", m1: 1, m2: 1, u1: .4, u2: 0 },
      m3m: { mode: "elastic", m1: 1, m2: 3, u1: 4, u2: -4 }
    },
    s6: {
      astro: { mode: "throw", M: 90, mo: 3, vo: 15 }, push: { mode: "push", m1: 80, m2: 40, v1: .2 },
      rope: { mode: "rope", r1: 50, r2: 100, rL: 9 }, boat: { mode: "boat", mw: 60, Mb: 120, w: 1, L: 4 }, same: { mode: "push", m1: 60, m2: 60, v1: 1 }
    },
    s7: {
      p31: { mode: "embed", m: 10, v: 500, M: 2 }, p84: { mode: "pass", m: 20, v: 400, M: 2, vo: 84 },
      tab: { mode: "table", m: 5, v: 1000, M: 5, mu: .25 }, light: { mode: "embed", m: 10, v: 500, M: .5 }
    },
    s8: {
      a37: { mode: "bounce", m1: 1, m2: 1, u: 10, phi: 53, e: 1 }, b30: { mode: "bounce", m1: 1, m2: 1, u: 1.15, phi: 30, e: 1 },
      perp: { mode: "perp", m1: 8, u: 10, m2: 10, u2: 6 }, m2m: { mode: "bounce", m1: 1, m2: 2, u: 20, phi: 30, e: .5 }, stick: { mode: "stick", m1: 1, m2: 1, u: 10 }
    }
  };
  /* F–t presets */
  var FT = {
    trap: { pts: [[0, 0], [.2, 20], [.4, 20], [1, 0]], unit: 1, tmax: 1.2, fmax: 30, fmin: -10, m: 2, u: 0 },
    q9: { pts: [[0, 0], [.25, 10], [.5, 0]], unit: 1, tmax: .6, fmax: 20, fmin: -10, m: .5, u: 0 },
    q10: { pts: [[0, 10], [2, 20], [4, 20]], unit: 1, tmax: 4.8, fmax: 30, fmin: -10, m: 4, u: 10 },
    q11: { pts: [[20, 0], [30, 1000], [40, 0]], unit: .001, tmax: 48, fmax: 1200, fmin: -400, m: .2, u: -25 },
    q12: { pts: [[0, 0], [15, 1000], [30, 0]], unit: .001, tmax: 36, fmax: 1200, fmin: -400, m: .4, u: -10 },
    q13: { pts: [[0, 12], [10, 12], [14, 0]], unit: 1, tmax: 20, fmax: 20, fmin: -10, m: 8, u: 0 },
    box: { pts: [[0, 10], [4, 10]], unit: 1, tmax: 6, fmax: 20, fmin: -10, m: 4, u: 10 },
    brake: { pts: [[0, 0], [1, -15], [3, -15], [4, 0]], unit: 1, tmax: 5, fmax: 10, fmin: -30, m: 3, u: 12 }
  };
  C6.DEF = DEF; C6.PRE = PRE; C6.FT = FT;
  /* scene parameters from flat values */
  var READ = {
    s1: function (P) { return { a: { kind: P.aKind, m: P.am, v: P.av }, b: { kind: P.bKind, m: P.bm, v: P.bv } }; },
    s6: function (P) { return P.mode === "rope" ? { mode: "rope", m1: P.r1, m2: P.r2, L: P.rL } : P; }
  };
  C6.READ = READ;
  if (typeof document === "undefined") { if (typeof module !== "undefined") module.exports = C6; return; }

  /* =================================================================== DOM */
  var C1 = root.C1, $ = C1.$;
  function render(svg, r) { svg.setAttribute("viewBox", "0 0 340 " + r.h); svg.innerHTML = r.svg; }
  /* one animation player per svg: play(scene, params). Stops while the tab is hidden. */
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
            if (last !== null && !document.hidden) t += Math.min(.05, (now - last) / 1000);
            last = now;
            var r = frame(S, p, Math.max(t, 1e-4));
            if (!r.done) loop(); else { raf = 0; if (onDone) onDone(); }
          });
        })();
      }
    };
  }
  C6.player = player;
  function box(label, value, wide) { return '<div class="rbox' + (wide ? " wide" : "") + '"><small>' + label + "</small><b>" + value + "</b></div>"; }
  function outs(id, rows) { $(id).innerHTML = rows.map(function (r) { return box(r[0], r[1], r[2]); }).join(""); }
  function on(id, fn) { var e = $(id); if (e) e.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) fn(b.getAttribute("data-v")); }); }
  function copy(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }

  /* log slider (value = exponent) with a text box showing the real number */
  function logPair(id, cb) {
    var r = $(id), n = $(id + "n");
    function show(x) { n.value = x >= .001 ? String(+x.toPrecision(2)) : x.toExponential(1).replace("e-", "×10^-"); }
    r.addEventListener("input", function () { var x = +Math.pow(10, +r.value).toPrecision(2); show(x); cb(x); });
    n.addEventListener("change", function () {
      var q = C1.parse(n.value), x = q ? C1.toFloat(C1.toDec(q)) * 1 : NaN;
      if (!(x > 0)) x = Math.pow(10, +r.value);
      x = C1.clamp(x, Math.pow(10, +r.min), Math.pow(10, +r.max)); r.value = Math.log10(x); show(x); cb(x);
    });
    return { set: function (x) { r.value = Math.log10(x); show(x); } };
  }

  /* generic bound simulation: ids are pre+key sliders; presets set values */
  function sim(cfg) {
    var svg = $(cfg.pre + "Svg"); if (!svg) return;
    var P = copy(DEF[cfg.pre]), pairs = {}, segs = {}, pl = player(svg);
    function read() { return READ[cfg.pre] ? READ[cfg.pre](P) : P; }
    function update() { if (cfg.sync) cfg.sync(P, pairs); pl.still(cfg.S, read()); outs(cfg.pre + "Out", cfg.outs(read(), P)); }
    Object.keys(P).forEach(function (k) {
      var id = cfg.pre + k;
      if (cfg.log === k) pairs[k] = logPair(id, function (v) { P[k] = v; update(); });
      else if ($(id) && $(id + "n")) pairs[k] = C1.pair(id, function (v) { P[k] = v; update(); });
      else if ($(id)) segs[k] = C1.seg(id, function (v) { P[k] = v; if (cfg.pick) cfg.pick(k, P); update(); });
    });
    function set(o) {
      Object.keys(o).forEach(function (k) { P[k] = o[k]; if (segs[k]) segs[k].set(o[k]); });
      if (cfg.sync) cfg.sync(P, pairs);
      Object.keys(o).forEach(function (k) { if (pairs[k]) pairs[k].set(o[k]); });
      update();
    }
    on(cfg.pre + "Pre", function (v) { set(PRE[cfg.pre][v]); if (cfg.auto) pl.play(cfg.S, read()); });
    if ($(cfg.pre + "Go")) $(cfg.pre + "Go").addEventListener("click", function () { pl.play(cfg.S, read()); });
    if ($(cfg.pre + "Back")) $(cfg.pre + "Back").addEventListener("click", update);
    $(cfg.pre + "Reset").addEventListener("click", function () { set(DEF[cfg.pre]); });
    set(DEF[cfg.pre]);
  }

  /* 1: slider ranges follow the kind of object */
  var RANGE = { ball: [.05, 10, .01, 40, .01], bike: [50, 120, 1, 20, .5], truck: [1000, 10000, 100, 30, .5], bullet: [.005, .05, .001, 600, 1] };
  function setRange(id, lo, hi, step) { [$(id), $(id + "n")].forEach(function (e) { e.min = lo; e.max = hi; e.step = step; }); }
  sim({
    pre: "s1", S: C6.S.cmp, outs: cmpOuts,
    sync: function (P, pairs) {
      ["a", "b"].forEach(function (x) {
        var r = RANGE[P[x + "Kind"]];
        setRange("s1" + x + "m", r[0], r[1], r[2]); setRange("s1" + x + "v", -r[3], r[3], r[4]);
        if (pairs[x + "m"]) { P[x + "m"] = C1.clamp(P[x + "m"], r[0], r[1]); P[x + "v"] = C1.clamp(P[x + "v"], -r[3], r[3]); pairs[x + "m"].set(P[x + "m"]); pairs[x + "v"].set(P[x + "v"]); }
      });
    }
  });
  function show(id, yes) { var e = $(id); if (e) e.hidden = !yes; }
  sim({ pre: "s2", S: C6.S.bounce, outs: bounceOuts, log: "dt", sync: function (P) { show("s2Wall", P.mode === "wall"); show("s2Floor", P.mode === "floor"); } });
  sim({ pre: "s3", S: C6.S.egg, outs: eggOuts, sync: function (P) { show("s3Dbox", P.s === "hand"); } });
  sim({ pre: "s5", S: C6.S.col, outs: colOuts, sync: function (P) { show("s5Ebox", P.mode === "inelastic"); } });
  sim({ pre: "s6", S: C6.S.rec, outs: recOuts, sync: function (P) { ["throw", "push", "boat", "rope"].forEach(function (m) { show("s6_" + m, P.mode === m); }); } });
  sim({ pre: "s7", S: C6.S.pen, outs: penOuts, sync: function (P) { show("s7VoBox", P.mode === "pass"); show("s7MuBox", P.mode === "table"); } });
  sim({ pre: "s8", S: C6.S.two, outs: twoOuts, sync: function (P) { show("s8Phi", P.mode === "bounce"); show("s8U2", P.mode === "perp"); } });

  /* 4: F–t graph with draggable points; the axes never change while dragging */
  (function () {
    var svg = $("s4Svg"); if (!svg) return;
    var pl = player(svg), P, name, box4 = $("s4Pts");
    function handles() { return P.pts.map(function (q, i) { return [i]; }); }
    function scene() { var o = copy(P); o.drag = handles(); return o; }
    function draw() { pl.still(C6.S.ft, scene()); outs("s4Out", ftOuts(P)); }
    function fields() {
      box4.innerHTML = P.pts.map(function (q, i) {
        return '<div class="ptrow"><b>จุด ' + (i + 1) + '</b><label>t <input type="number" data-i="' + i + '" data-k="0" value="' + q[0] + '" step="any" inputmode="decimal"></label><label>F <input type="number" data-i="' + i + '" data-k="1" value="' + q[1] + '" step="any" inputmode="decimal"></label></div>';
      }).join("");
    }
    function limit(i, k, v) {
      if (k === 1) return C1.clamp(v, P.fmin, P.fmax);
      return C1.clamp(v, i > 0 ? P.pts[i - 1][0] : 0, i < P.pts.length - 1 ? P.pts[i + 1][0] : P.tmax);
    }
    /* P.keep: moving a point in time carries every later point with it (keeps later gaps, e.g. a 4 s ramp) */
    function moveT(i, v) {
      var last = P.pts.length - 1;
      if (!P.keep || i === 0) { P.pts[i][0] = limit(i, 0, v); return; }
      var d = Math.max(P.pts[i - 1][0], v) - P.pts[i][0], j;
      d = Math.min(d, P.tmax - P.pts[last][0]);
      for (j = i; j <= last; j++) P.pts[j][0] = +(P.pts[j][0] + d).toFixed(3);
    }
    box4.addEventListener("change", function (e) {
      var el = e.target, i = +el.getAttribute("data-i"), k = +el.getAttribute("data-k"), v = parseFloat(el.value);
      if (isFinite(v)) { if (k === 0) moveT(i, v); else P.pts[i][k] = limit(i, k, v); }
      fields(); draw();
    });
    var pm = C1.pair("s4m", function (v) { P.m = v; draw(); }), pu = C1.pair("s4u", function (v) { P.u = v; draw(); });
    function load(n) { name = n; P = JSON.parse(JSON.stringify(FT[n])); pm.set(P.m); pu.set(P.u); fields(); draw(); }
    on("s4Pre", load);
    $("s4Go").addEventListener("click", function () { pl.play(C6.S.ft, scene()); });
    $("s4Back").addEventListener("click", draw);
    $("s4Reset").addEventListener("click", function () { load("trap"); });
    C1.drag(svg, function (pt) {
      var g = ftGeom(P), best = null, bd = 26;
      P.pts.forEach(function (q, i) { var d = Math.hypot(g.X(q[0]) - pt.x, g.Y(q[1]) - pt.y); if (d < bd) { bd = d; best = i + 1; } });
      return best;
    }, function (pt, type, h) {
      if (type !== "move") return;
      var i = h - 1, g = ftGeom(P), F = (P.fmax - P.fmin) / 40, tstep = P.tmax / 48;
      F = P.fmax >= 1000 ? 50 : P.fmax >= 30 ? 1 : .5;
      var v = P.fmax - (pt.y - g.y0) / g.h * (P.fmax - P.fmin);
      if (!P.lockF) P.pts[i][1] = limit(i, 1, Math.round(v / F) * F);
      if (i > 0 && i < P.pts.length - 1) { tstep = P.tmax > 30 ? 1 : P.tmax >= 4 ? .1 : .01; var tv = (pt.x - g.x0) / g.w * P.tmax; moveT(i, +(Math.round(tv / tstep) * tstep).toFixed(3)); }
      fields(); draw();
    });
    load("trap");
    C6.ftState = function () { return P; };
    C6.ftLoad = function (o) { P = JSON.parse(JSON.stringify(o)); pm.set(P.m); pu.set(P.u); fields(); draw(); };
  })();
})(typeof window !== "undefined" ? window : globalThis);
