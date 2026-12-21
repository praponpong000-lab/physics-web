/* M.4 chapter 7 (การเคลื่อนที่แนวโค้ง): scenes + simulations 1-8. Needs ch01-lib.js (C1). g = 10 m/s².
   Every scene is a pure function scene(params, t) -> {h, svg, done}; t = seconds since release.
   The same scenes are reused by the mission panels (ch07-play.js). */
(function (root) {
  "use strict";
  var G = 10, D2R = Math.PI / 180, INK = "#0F172A", GR = "#0d8458", RD = "#D9485F", BL = "#2457c5", OR = "#EA580C", PU = "#7C3AED", MUT = "#64748B", SKIN = "#FDDCBF";
  var C7 = root.C7 = {};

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
    s = String(s).replace(/([uvafF])_([ystc])/g, '$1<tspan dy="3" font-size="72%">$2</tspan><tspan dy="-3">\u200b</tspan>');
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
  C7.h = { f1: f1, num: num, cl: cl, txt: txt, ln: ln, circ: circ, rect: rect, arrow: arrow, path: path, kid: kid, crate: crate, hbar: hbar, bg: bg, cosd: cosd, sind: sind };


  /* ---------- chapter 7 helpers ---------- */
  function sig(v, n) { /* signed number with + for momentum/velocity */
    var s = num(v, n); return v > 1e-9 ? "+" + s : s;
  }
  function big(v, d) { /* large or tiny values */
    if (!isFinite(v)) return "—";
    var a = Math.abs(v);
    if (a >= 1e5) { var e = Math.floor(Math.log10(a)); return num(v / Math.pow(10, e), 2) + "×10" + root.C1.sup(e); }
    return num(v, d == null ? (a < 1 ? 3 : a < 100 ? 2 : 1) : d);
  }
  C7.h.sig = sig; C7.h.big = big;
  /* bar from the left */
  function lbar(x, y, w, val, max, color) {
    return rect(x, y, w, 12, "#fff", 4, "#CBD5E1", 1) + rect(x + 2, y + 2, (w - 4) * cl(val / (max || 1), 0, 1), 8, color, 2, color, 0);
  }
  /* =================================================================== shared */
  function tanD(a) { return a === 37 ? 0.75 : a === 53 ? 4 / 3 : Math.tan(a * D2R); }
  /* display speed: physical duration T is shown in 1.5-6 s */
  function tau(t, T) { return T > 0 ? Math.min(T, t * T / cl(T, 1.5, 6)) : 0; }
  function pick(list, ok) { for (var i = 0; i < list.length; i++) if (ok(list[i])) return list[i]; return list[list.length - 1]; }
  function ball(x, y, r, fill) { return circ(x, y, r || 7, fill || "#FBBF24"); }
  function vec(x, y, vx, vy, k, c, w) { return arrow(x, y, x + vx * k, y - vy * k, c, w || 3); }
  function varrows(x, y, vx, vy, vref, len) {
    var k = (len || 34) / (vref || 1);
    return vec(x, y, vx, 0, k, BL, 2.6) + vec(x, y, 0, vy, k, RD, 2.6) + vec(x, y, vx, vy, k, INK, 3);
  }
  function vlegend(y) { return txt(96, y, "→ v", 12.5, INK, "middle", 600) + txt(170, y, "→ vₓ", 12.5, BL, "middle", 600) + txt(244, y, "→ v_y", 12.5, RD, "middle", 600); }
  function basket(x, y, halfw) {
    var w = Math.max(5, halfw);
    return path([[x - w, y - 12], [x - w * .75, y], [x + w * .75, y], [x + w, y - 12]], "#92400E", 2.6, "#FDE68A");
  }
  function ground(y, fill) { return rect(2, y, 336, 8, fill || "#BBF7D0", 0, "none", 0) + ln(4, y, 336, y, "#15803D", 2.2); }
  function dashed(svg, d) { return svg.replace("/>", ' stroke-dasharray="' + d + '"/>'); }

  /* =================================================================== 1. cannon */
  function prjModel(p) {
    var ux = p.u * cosd(p.th), uy = p.u * sind(p.th), h = p.h || 0;
    if (Math.abs(ux) < 1e-9) ux = 0;
    var T = (uy + Math.sqrt(uy * uy + 2 * G * h)) / G, H = uy > 0 ? uy * uy / (2 * G) : 0;
    var vy = uy - G * T;
    return { ux: ux, uy: uy, h: h, T: T, H: H, top: h + H, dx: ux * T, vy: vy, v: Math.hypot(ux, vy), ang: Math.atan2(-vy, ux) / D2R };
  }
  function at(R, s) { return { x: R.ux * s, y: R.h + R.uy * s - G * s * s / 2, vx: R.ux, vy: R.uy - G * s }; }
  function cannon(x, y, th) {
    return '<g transform="translate(' + f1(x) + " " + f1(y) + ')"><g transform="rotate(' + f1(-th) + ')">' + rect(-5, -6, 23, 12, "#F472B6", 6) + rect(13, -7, 5, 14, "#FDE047", 2) + "</g>" + circ(0, 1, 7, "#60A5FA") + circ(0, 1, 2, "#fff") + "</g>";
  }
  function prjScene(p, t) {
    var R = prjModel(p), H = 330, o = bg(H), x0 = 46, gy = 290, i;
    var need = Math.max(R.dx, p.basket ? p.basket + 2 : 0, p.wallX || 0);
    var Xw = pick([40, 60, 100, 150, 200, 300, 400, 500], function (w) { return w >= need * 1.02 && w * .8 >= R.top * 1.02; });
    var k = 244 / Xw, X = function (m) { return x0 + m * k; }, Y = function (m) { return gy - m * k; };
    var T = R.T, s = t > 0 ? tau(t, T) : 0, done = !(t > 0) || s >= T - 1e-9;
    var wallHit = null;
    if (p.wallX && R.ux > 0) { var tw = p.wallX / R.ux; if (tw < T && at(R, tw).y <= p.wallH + .2) wallHit = tw; }
    if (wallHit != null && t > 0) { s = Math.min(tau(t, T), wallHit); done = s >= wallHit - 1e-9; }
    for (i = 1; i <= 4; i++) o += ln(X(i * Xw / 4), gy, X(i * Xw / 4), gy + 5, MUT, 1.5) + txt(X(i * Xw / 4), gy + 20, num(i * Xw / 4, 0) + (i === 4 ? " m" : ""), 11, MUT);
    o += ground(gy);
    if (p.basket) o += basket(X(p.basket), gy, 1.5 * k) + txt(cl(X(p.basket), 60, 280), gy + 34, "ตะกร้าที่ " + num(p.basket, 0) + " m", 11.5, "#92400E", "middle", 600);
    if (p.wallX) o += rect(X(p.wallX) - 3, Y(p.wallH), 6, p.wallH * k, "#FCA5A5", 2) + txt(X(p.wallX), Y(p.wallH) - 6, "สูง " + num(p.wallH, 0) + " m", 11.5, "#B91C1C", "middle", 600);
    var py = Y(R.h);
    if (R.h > 0) o += rect(4, py, x0 - 2, gy - py, "#E7D3B5", 2);
    o += kid(17, py, { s: .46, mood: done && t > 0 && (p.hit === false || wallHit != null) ? "worry" : "happy", hands: [[31, py - 9], [5, py - 8]] }) + cannon(x0, py - 1, p.th);
    var dtF = T > 8 ? 1 : .5, pts = [];
    if (t > 0) {
      for (i = 0; i <= 40; i++) { var q = at(R, s * i / 40); pts.push([X(q.x), Y(q.y)]); }
      o += path(pts, PU, 2.4, "none", "6 4");
      for (i = 1; i * dtF <= s + 1e-9; i++) { var d = at(R, i * dtF); o += circ(X(d.x), Y(d.y), 3, PU, "#fff", 1) + circ(X(d.x), gy, 2.6, BL, BL, 0) + circ(x0, Y(Math.max(0, d.y)), 2.6, RD, RD, 0); }
    }
    var c = at(R, s), bx = X(c.x), byy = Y(Math.max(0, c.y));
    o += ball(bx, byy, 6) + varrows(bx, byy, c.vx, c.vy, Math.max(p.u, R.v), 32);
    o += vlegend(36);
    if (t > 0) o += txt(170, 18, "t = " + num(s, 2) + " s · สูงจากพื้น " + num(Math.max(0, c.y), 1) + " m" + (wallHit != null && done ? " · ชนกำแพง!" : ""), 12.5, wallHit != null && done ? RD : INK, "middle", 600);
    else o += txt(170, 18, "u = " + num(p.u, 2) + " m/s · θ = " + num(p.th, 1) + "°" + (R.h > 0 ? " · แท่นสูง " + num(R.h, 0) + " m" : ""), 12.5, INK, "middle", 600);
    if (t > 0 && done && wallHit == null) o += txt(170, 54, "ตกที่ " + num(R.dx, 1) + " m · เวลา " + num(T, 2) + " s", 12.5, PU, "middle", 600);
    else o += txt(170, 54, "จุดภาพทุก " + num(dtF, 1) + " s · เงาแกน x (น้ำเงิน) y (แดง)", 11, MUT);
    return { h: H, svg: o, done: done };
  }
  function prjOuts(p) {
    var R = prjModel(p), rows = [["uₓ = u cosθ", num(R.ux, 2) + " m/s"], ["u_y = u sinθ", num(R.uy, 2) + " m/s"], ["เวลาลอย t", num(R.T, 2) + " s"],
      ["สูงสุดเหนือจุดยิง H", num(R.H, 2) + " m"], ["ระยะตกไกล Δx", num(R.dx, 1) + " m"], ["ความเร็วตอนตก v", num(R.v, 1) + " m/s"], ["มุมตอนตก (ใต้แนวระดับ)", num(R.ang, 1) + "°"]];
    if (R.h === 0 && p.th > 0 && p.th < 90) rows.push(["มุมคู่ " + num(90 - p.th, 1) + "° ได้ Δx", num(prjModel({ u: p.u, th: 90 - p.th, h: 0 }).dx, 1) + " m (เท่ากัน)"]);
    else rows.push(["มุมคู่ θ กับ 90°−θ", "Δx เท่ากันเมื่อตกระดับเดิมเท่านั้น"]);
    return rows;
  }

  /* =================================================================== 2. horizontal throw / plane drop */
  function horModel(p) { var T = Math.sqrt(2 * p.h / G); return { T: T, dx: p.u * T, vy: G * T, v: Math.hypot(p.u, G * T), ang: Math.atan2(G * T, p.u) / D2R }; }
  function plane(x, y) {
    return '<g transform="translate(' + f1(x) + " " + f1(y) + ')" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round">' +
      '<path d="M-22 0q4 -8 22 -8h12q14 2 14 8q-2 6 -16 6h-22q-8 -1 -10 -6z" fill="#FBBF24"/><path d="M-20 -2l-6 -12h8l8 10z" fill="#F472B6"/><path d="M-4 2l-10 12h9l14 -12z" fill="#F472B6"/>' +
      '<circle cx="12" cy="-2" r="5.5" fill="#FDDCBF"/><path d="M10 -3h.1M15 -3h.1M10 0q2 2 5 0" fill="none" stroke-linecap="round"/></g>';
  }
  function parcel(x, y) { return rect(x - 7, y - 6, 14, 12, "#FCD34D", 2) + ln(x, y - 6, x, y + 6, "#DC2626", 2) + ln(x - 7, y, x + 7, y, "#DC2626", 2); }
  function horScene(p, t) {
    var R = horModel(p), air = p.mode === "plane", H = 310, o = bg(H), x0 = 48, gy = 262, i;
    var lead = p.lead != null ? p.lead : null;          /* mission: the release flag is "lead" metres before the raft */
    var far = lead != null ? Math.max(lead, p.target) : 0;
    var need = lead != null ? Math.max(far, far - lead + R.dx) : R.dx;
    var Xw = pick([5, 10, 20, 40, 60, 100, 160, 250, 400, 600, 1000, 1600, 2500, 4000, 6500, 10000, 15000], function (w) { return w >= need * 1.01 && w >= p.h * 1.3; });
    var k = 238 / Xw, X = function (m) { return x0 + m * k; }, Y = function (m) { return gy - Math.max(0, m) * k; };
    var relX = lead != null ? far - lead : 0;
    var T = R.T, s = t > 0 ? tau(t, T) : 0, done = !(t > 0) || s >= T - 1e-9;
    var py = Y(p.h), now = Math.max(0, p.h - G * s * s / 2), bx = X(relX + p.u * s), byy = Y(now);
    for (i = 1; i <= 4; i++) o += ln(X(i * Xw / 4), gy, X(i * Xw / 4), gy + 5, MUT, 1.5) + txt(X(i * Xw / 4), gy + 20, num(i * Xw / 4, 1) + (i === 4 ? " m" : ""), 11, MUT);
    o += ground(gy, air ? "#BAE6FD" : "#BBF7D0");
    if (lead != null) o += basket(X(far), gy, 13) + ln(X(relX), py, X(relX), gy, RD, 1.5, "3 4") + ln(X(relX), py + 6, X(relX), py + 26, INK, 2) + path([[X(relX), py + 6], [X(relX) + 16, py + 11], [X(relX), py + 16]], RD, 1, RD);
    if (!air) {
      o += rect(4, py, x0 - 3, gy - py, "#E7D3B5", 2);
      o += kid(22, py, { s: .5, arm: "none", mood: done && t > 0 ? "wow" : "happy", hands: [[x0 - 4, py - 13], [x0 - 5, py - 10]] });
    }
    if (t > 0) {
      var pts = [], dtF = T / 8;
      for (i = 0; i <= 30; i++) { var a = s * i / 30; pts.push([X(relX + p.u * a), Y(p.h - G * a * a / 2)]); }
      o += path(pts, PU, 2.2, "none", "6 4");
      for (i = 1; i * dtF <= s + 1e-9; i++) o += circ(X(relX + p.u * i * dtF), Y(p.h - G * Math.pow(i * dtF, 2) / 2), 2.6, PU, "#fff", 1);
    }
    if (air) {
      var px = t > 0 ? bx : x0;
      if (t > 0) o += ln(px, py - 6, bx, byy - 6, MUT, 1.5, "4 4") + parcel(bx, byy - 5) + plane(px, py - 12);
      else o += plane(px, py - 12);
    } else o += ball(bx, t > 0 ? byy - 2 : py - 11, 6);
    if (t > 0) o += varrows(bx, air ? byy - 5 : byy - 2, p.u, -G * s, Math.max(R.v, 1), 28);
    o += vlegend(38) + txt(170, 19, t > 0 ? "t = " + num(s, 2) + " s · สูง " + num(now, 1) + " m" : (air ? "เครื่องบิน " : "ขว้างแนวระดับ ") + num(p.u, 2) + " m/s · สูง " + num(p.h, 2) + " m", 12.5, INK, "middle", 600);
    if (t > 0 && done) o += txt(170, 300, lead != null ? "ตกห่างแพ " + num(Math.abs(relX + R.dx - far), 0) + " m" : "ไกลจากจุดปล่อย Δx = " + num(R.dx, 2) + " m", 12.5, PU, "middle", 600);
    else o += txt(170, 300, lead != null ? "ธงแดง = จุดปล่อย (ก่อนถึงแพ " + num(lead, 0) + " m)" : air ? "กล่องตกเป็นพาราโบลา อยู่ใต้เครื่องบินตลอด" : "แกนราบและดิ่งใช้มาตราส่วนเดียวกัน", 11.5, MUT);
    return { h: H, svg: o, done: done };
  }
  function horOuts(p) { var R = horModel(p); return [["เวลาตก t = √(2h/g)", num(R.T, 2) + " s"], ["Δx = u t", num(R.dx, 2) + " m"], ["vₓ (คงที่)", num(p.u, 2) + " m/s"], ["v_y ตอนตก (ทิศลง)", num(-R.vy, 2) + " m/s"], ["ความเร็วตอนตก v", num(R.v, 2) + " m/s"], ["มุมใต้แนวระดับ", num(R.ang, 1) + "°"]]; }

  /* two buildings (mission level 3 of sim 2) */
  function twinScene(p, t) {
    var H = 300, o = bg(H), gy = 262, k = 3.9, xa = 62, xb = xa + 40 * k, i;
    var s = t > 0 ? Math.min(3, t * 3 / 4) : 0, sa = Math.min(s, 2), Y = function (m) { return gy - m * k; }, BX = function (a) { return Math.max(10, xb - p.u * a * k); };
    o += ground(gy) + rect(6, Y(20), xa - 6, 20 * k, "#E7D3B5", 2) + rect(xb, Y(45), 336 - xb, 45 * k, "#CBD5E1", 2);
    o += txt(34, Y(20) + 24, "ตึก ก", 12, INK, "middle", 600) + txt(34, Y(20) + 40, "20 m", 12) + txt(287, Y(45) + 24, "ตึก ข", 12, INK, "middle", 600) + txt(287, Y(45) + 40, "45 m", 12);
    o += kid(40, Y(20), { s: .5, arm: "none", hands: [[xa - 2, Y(20) - 14], [xa - 3, Y(20) - 12]] }) + kid(xb + 20, Y(45), { s: .46, arm: "none", shirt: "#F472B6", hands: [[xb + 3, Y(45) - 13], [xb + 4, Y(45) - 11]] });
    if (t > 0) {
      var A = [], B = [];
      for (i = 0; i <= 24; i++) { var a = sa * i / 24, b = s * i / 24; A.push([xa + 5 * a * k, Y(20 - 5 * a * a)]); B.push([BX(b), Y(45 - 5 * b * b)]); }
      o += path(A, BL, 2.2, "none", "5 4") + path(B, RD, 2.2, "none", "5 4");
    }
    o += ball(xa + 5 * sa * k, (t > 0 ? Y(20 - 5 * sa * sa) : Y(20) - 9) - 2, 6, "#93C5FD") + ball(BX(s), (t > 0 ? Y(45 - 5 * s * s) : Y(45) - 9) - 2, 6, "#F9A8D4");
    o += txt(170, 17, t > 0 ? "t = " + num(s, 2) + " s" : "ขว้างแนวระดับพร้อมกัน ตึกห่างกัน 40 m", 12.5, INK, "middle", 600) + txt(170, 36, "ตึก ก ขว้าง 5 m/s · ตึก ข ขว้าง " + num(p.u, 1) + " m/s", 12, MUT);
    var done = !(t > 0) || s >= 3 - 1e-9;
    if (t > 0 && done) o += txt(170, 290, "ลูก ก ตกห่างตึก ก 10 m · ลูก ข ตกห่างตึก ก " + num(40 - 3 * p.u, 1) + " m", 11.5, PU, "middle", 600);
    return { h: H, svg: o, done: done };
  }

  /* =================================================================== 3. drop vs horizontal throw */
  function airPath(h, u, m) { /* quadratic drag, only for looking */
    var x = 0, y = h, vx = u, vy = 0, t = 0, dt = .005, c = .012 / m, P = [[0, 0, h]];
    while (y > 0 && t < 12) { var v = Math.hypot(vx, vy); vx += -c * v * vx * dt; vy += (-G - c * v * vy) * dt; x += vx * dt; y += vy * dt; t += dt; P.push([t, x, y]); }
    return P;
  }
  function dropModel(p) {
    var T = Math.sqrt(2 * p.h / G);
    if (p.air) { var A = airPath(p.h, 0, .5), B = airPath(p.h, p.u, .5 * (p.ratio || 1)); return { T: Math.max(A[A.length - 1][0], B[B.length - 1][0]), TA: A[A.length - 1][0], TB: B[B.length - 1][0], A: A, B: B, dx: B[B.length - 1][1] }; }
    return { T: T, TA: T, TB: T, dx: p.u * T };
  }
  function dropPos(R, p, which, s) {
    if (R.A) { var P = which ? R.B : R.A, q = P[Math.min(P.length - 1, Math.round(s / .005))]; return [q[1], Math.max(0, q[2])]; }
    s = Math.min(s, R.T);
    return [which ? p.u * s : 0, Math.max(0, p.h - G * s * s / 2)];
  }
  function dropScene(p, t) {
    var R = dropModel(p), H = 330, o = bg(H), gy = 290, k = 188 / Math.max(p.h, 1), Y = function (m) { return gy - m * k; }, i;
    var kx = 236 / Math.max(p.u * Math.sqrt(2 * p.h / G), 24), xa = 64, xb = 78, X = function (m) { return xb + m * kx; };
    var T = R.T, s = t > 0 ? tau(t, T) : 0, done = !(t > 0) || s >= T - 1e-9, top = Y(p.h);
    o += ground(gy) + rect(4, top, 56, gy - top, "#E7D3B5", 2);
    if (!(t > 0)) o += rect(56, top - 1, xb + 8 - 56, 5, "#A16207", 2);
    o += kid(20, top, { s: .46, shirt: "#F472B6" }) + kid(46, top, { s: .46, shirt: "#60A5FA" });
    var rB = (p.ratio || 1) > 1 ? 9 : 6, A = dropPos(R, p, 0, s), B = dropPos(R, p, 1, s), dtF = .2;
    if (t > 0) for (i = 1; i * dtF <= s + 1e-9; i++) {
      var a = dropPos(R, p, 0, i * dtF), b = dropPos(R, p, 1, i * dtF);
      o += ln(xa, Y(a[1]), X(b[0]), Y(b[1]), MUT, 1, "3 3") + circ(xa, Y(a[1]), 3, "#93C5FD", INK, 1) + circ(X(b[0]), Y(b[1]), 3, "#F9A8D4", INK, 1);
    }
    var ay = Y(t > 0 ? A[1] : p.h) - 6, byy = Y(t > 0 ? B[1] : p.h) - 6, bx = X(t > 0 ? B[0] : 0);
    if (t > 0) o += ln(xa, ay, bx, byy, PU, 1.6, "5 4");
    else { ay = byy = top - 6; }
    o += ball(xa, ay, 6, "#93C5FD") + ball(bx, byy, rB, "#F9A8D4");
    o += txt(170, 17, t > 0 ? "t = " + num(s, 2) + " s" : "ฟ้า: ปล่อยตก · ชมพู: โยนราบ " + num(p.u, 0) + " m/s" + ((p.ratio || 1) > 1 ? " (หนัก " + p.ratio + " เท่า)" : ""), 12.5, INK, "middle", 600) + txt(170, 35, "สูง " + num(p.h, 0) + " m · " + (p.air ? "เปิดแรงต้านอากาศ" : "ไม่คิดแรงต้านอากาศ") + " · ภาพแฟลชทุก 0.2 s", 11.5, MUT);
    if (t > 0 && done) o += txt(170, 317, Math.abs(R.TA - R.TB) < .006 ? "ถึงพื้นพร้อมกัน t = " + num(R.TA, 2) + " s" : "ปล่อยตก " + num(R.TA, 2) + " s · โยนราบ " + num(R.TB, 2) + " s", 13.5, PU, "middle", 600);
    else o += txt(170, 317, "แกนราบย่อส่วนต่างจากแกนดิ่ง", 11.5, MUT);
    return { h: H, svg: o, done: done };
  }
  function dropOuts(p) { var R = dropModel(p); return [["เวลาลูกปล่อยตก", num(R.TA, 2) + " s"], ["เวลาลูกโยนราบ", num(R.TB, 2) + " s"], ["ลูกโยนราบตกไกล Δx", num(R.dx, 1) + " m"], ["สรุป", p.air ? "มีแรงต้าน เวลาไม่เท่ากันแล้ว" : "เวลาตกขึ้นกับความสูงอย่างเดียว"]]; }

  /* =================================================================== 4. x and y separately, with graphs */
  function nice(v) { var e = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1e-6)))), m = v / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e; }
  function graph(gx, gy, title, color, T, lo, hi, f, s) {
    if (!T) { var f0 = f(0); f = function () { return f0; }; T = 1; }
    var w = 112, h = 74, X = function (v) { return gx + v / T * w; }, Y = function (v) { return gy + h - (v - lo) / (hi - lo) * h; }, pts = [], i, o;
    o = rect(gx, gy, w, h, "#fff", 4, "#CBD5E1", 1) + ln(gx, gy, gx, gy + h, INK, 1.4) + ln(gx, Y(0), gx + w, Y(0), INK, 1.4);
    for (i = 0; i <= 30; i++) pts.push([X(T * i / 30), Y(f(T * i / 30))]);
    o += path(pts, color, 2.4) + ln(X(s), gy, X(s), gy + h, MUT, 1, "3 3") + circ(X(s), Y(f(s)), 4, color, "#fff", 1.5);
    o += txt(gx - 4, gy + 9, num(hi, 1), 10.5, MUT, "end") + txt(gx - 4, Y(0) + 4, "0", 10.5, MUT, "end");
    if (lo < 0) o += txt(gx - 4, gy + h + 1, num(lo, 1), 10.5, MUT, "end");
    o += txt(gx + w, gy + h + 13, "t = " + num(T, 1) + " s", 10.5, MUT, "end");
    return o + txt(gx - 26, gy - 7, title + " = " + num(f(s), 1), 12, color, "start", 600);
  }
  function xyScene(p) {
    var R = prjModel(p), H = 450, o = bg(H), x0 = 52, gy = 170, s = cl(p.t || 0, 0, R.T), c = at(R, s), i;
    var Xm = nice(Math.max(R.dx, 1)), Ym = nice(Math.max(R.top, 1));
    var k = Math.min(246 / Xm, 112 / Ym), X = function (m) { return x0 + m * k; }, Y = function (m) { return gy - m * k; }, pts = [];
    o += ground(gy) + rect(x0 - 12, 44, 10, gy - 44, "#FDE68A", 2, "#D97706", 1);
    for (i = 0; i <= 40; i++) { var q = at(R, R.T * i / 40); pts.push([X(q.x), Y(Math.max(0, q.y))]); }
    o += path(pts, "#C4B5FD", 2, "none", "5 4");
    for (i = 1; i <= Math.floor(s + 1e-9); i++) { var d = at(R, i); o += circ(X(d.x), gy, 2.8, BL, BL, 0) + circ(x0 - 7, Y(Math.max(0, d.y)), 2.8, RD, RD, 0); }
    var bx = X(c.x), byy = Y(Math.max(0, c.y));
    o += ln(bx, byy, bx, gy, BL, 1, "3 3") + ln(bx, byy, x0 - 7, byy, RD, 1, "3 3") + circ(bx, gy, 5, BL, "#fff", 1.5) + circ(x0 - 7, byy, 5, RD, "#fff", 1.5);
    o += ball(bx, byy, 6) + varrows(bx, byy, c.vx, c.vy, Math.max(p.u, R.v, 1), 28);
    o += txt(170, 18, "t = " + num(s, 2) + " s · v = " + num(Math.hypot(c.vx, c.vy), 1) + " m/s · สูง " + num(Math.max(0, c.y), 1) + " m", 12.5, INK, "middle", 600) + txt(170, 188, "เงาทุก 1 s: พื้น (น้ำเงิน) ห่างเท่ากัน · ผนัง (แดง) แบบโยนขึ้นตรง", 11, MUT);
    var vm = nice(Math.max(Math.abs(R.uy), Math.abs(R.vy), 1)), um = nice(Math.max(R.ux, 1));
    o += graph(40, 214, "x (m)", BL, R.T, 0, nice(Math.max(R.dx, 1)), function (a) { return R.ux * a; }, s);
    o += graph(212, 214, "vₓ (m/s)", BL, R.T, 0, um, function () { return R.ux; }, s);
    o += graph(40, 334, "y (m)", RD, R.T, 0, nice(Math.max(R.top, 1)), function (a) { return Math.max(0, at(R, a).y); }, s);
    o += graph(212, 334, "v_y (m/s)", RD, R.T, -vm, vm, function (a) { return R.uy - G * a; }, s);
    o += txt(170, 441, R.T > 0 ? "y วัดจากพื้น · กราฟ v_y เป็นเส้นตรงชัน −g" : "ขว้างไม่ขึ้นจากพื้น จึงไม่ลอย ลองเพิ่มความสูงจุดโยน", 11, MUT);
    return { h: H, svg: o, done: true };
  }
  function xyOuts(p) {
    var R = prjModel(p), s = cl(p.t || 0, 0, R.T), c = at(R, s);
    return [["x = uₓt", num(c.x, 1) + " m"], ["Δy จากจุดโยน", num(c.y - R.h, 1) + " m"], ["vₓ", num(c.vx, 2) + " m/s"], ["v_y = u_y − gt", num(c.vy, 2) + " m/s"], ["อัตราเร็ว v", num(Math.hypot(c.vx, c.vy), 1) + " m/s"], ["สูงจากพื้น", num(Math.max(0, c.y), 1) + " m"]];
  }

  /* =================================================================== 5. ball on a string (top view) and conical pendulum */
  function cirModel(p) {
    var w = p.mode === "cone" ? p.w : 2 * Math.PI * p.f, r = p.r, c = 1, T;
    if (p.mode === "cone") { c = Math.min(1, G / (w * w * p.L)); r = p.L * Math.sqrt(1 - c * c); T = p.m * G / c; }
    else T = p.m * w * w * r;
    var F = p.mode === "cone" ? p.m * w * w * r : T;
    return { w: w, f: w / (2 * Math.PI), Tp: 2 * Math.PI / w, r: r, v: w * r, a: w * w * r, F: F, T: T, th: Math.acos(c) / D2R };
  }
  /* mission "cut into the basket": ball at angle deg (counter-clockwise from east) on a circle of radius 1 m, basket 3 m north */
  function cutAim(deg) {
    var a = deg * D2R, px = Math.cos(a), py = Math.sin(a), vx = -Math.sin(a), vy = Math.cos(a), dx = -px, dy = 3 - py, L = Math.hypot(dx, dy);
    return Math.acos(cl((vx * dx + vy * dy) / L, -1, 1)) / D2R;
  }
  function whirlScene(p, t) {
    if (p.mode === "cone") return coneScene(p, t);
    var R = cirModel(p), H = 350, o = bg(H), cx = 170, cy = p.basket ? 250 : 192, rp = p.basket ? 48 : 36 + p.r * 40, wv = Math.min(R.w, 7);
    var bk = p.basket ? { x: cx, y: cy - p.basket * rp } : null;
    var cutA = p.cut != null ? p.cut * D2R : Math.PI / 2, broke = p.tmax != null && R.T > p.tmax + 1e-9;
    var willCut = !p.hold || broke, T0 = p.hold ? 1.2 : 1.1, tEnd = willCut ? T0 + 1.3 : 2.4;
    var tt = t > 0 ? Math.min(t, tEnd) : 0, done = !(t > 0) || t >= tEnd;
    var ang = t > 0 ? (willCut ? cutA - wv * Math.max(0, T0 - tt) : cutA + wv * tt) : cutA;
    var cut = t > 0 && willCut && tt >= T0;
    o += dashed(circ(cx, cy, rp, "none", "#94A3B8", 1.5), "5 4");
    if (bk) o += circ(bk.x, bk.y, 17, "#FDE68A", "#92400E", 2.4) + txt(bk.x + 24, bk.y + 4, "ตะกร้า (ห่าง 3 m)", 11.5, "#92400E", "start", 600);
    var px = cx + rp * Math.cos(ang), py = cy - rp * Math.sin(ang), vx = -Math.sin(ang), vy = Math.cos(ang), bx = px, byy = py;
    o += kid(cx, cy + 14, { s: .4, arm: "up", mood: broke && cut ? "wow" : "happy" });
    if (cut) {
      var L = rp * 4 * (tt - T0) / 1.3 * (bk ? 1.5 : 1), maxL = 1e9;
      if (vx > 1e-6) maxL = Math.min(maxL, (326 - px) / vx); if (vx < -1e-6) maxL = Math.min(maxL, (14 - px) / vx);
      if (vy > 1e-6) maxL = Math.min(maxL, (py - 52) / vy); if (vy < -1e-6) maxL = Math.min(maxL, (py - 318) / vy);
      if (bk && p.hit) maxL = Math.min(maxL, (bk.x - px) * vx + (py - bk.y) * vy);
      L = Math.min(L, Math.max(0, maxL));
      bx = px + vx * L; byy = py - vy * L;
      o += ln(px, py, bx, byy, PU, 2.4, "6 4") + circ(px, py, 3.5, PU, PU, 0) + arrow(bx, byy, bx + vx * 30, byy - vy * 30, INK, 3);
    } else {
      o += ln(cx, cy, px, py, "#92400E", 2.4);
      var fl = cl(14 + 14 * Math.log10(1 + R.F), 16, rp - 8);
      o += arrow(px, py, px - Math.cos(ang) * fl, py + Math.sin(ang) * fl, OR, 4) + arrow(px, py, px + vx * 34, py - vy * 34, INK, 3);
    }
    o += ball(bx, byy, 8, "#F87171");
    o += txt(170, 17, p.basket ? "มองจากด้านบน · บอลวิ่งทวนเข็มนาฬิกา" : "มองจากด้านบน · r = " + num(p.r, 2) + " m · v = " + num(R.v, 2) + " m/s", 12.5, INK, "middle", 600);
    o += txt(170, 36, broke && cut ? "เชือกขาด! บอลพุ่งตามแนวสัมผัส" : cut ? "ตัดแล้ว: บอลวิ่งเส้นตรงตามแนวสัมผัส" : "ดำ = v (แนวสัมผัส) · ส้ม = F_c (เข้าศูนย์กลาง)", 11.5, broke && cut ? RD : MUT);
    if (p.tmax != null) o += txt(170, 340, "แรงตึงเชือก " + num(R.T, 1) + " N (เชือกทนได้ " + p.tmax + " N)", 12.5, broke ? RD : GR, "middle", 600);
    else if (!p.basket) o += txt(170, 340, "F_c = แรงตึงเชือก = " + num(R.F, 2) + " N" + (R.w > 7 ? " · ภาพหมุนช้าลง" : ""), 12.5, OR, "middle", 600);
    else o += txt(170, 340, "จุดตัดอยู่ที่มุม " + num(p.cut, 0) + "° (ลากบนวงได้)", 12, PU, "middle", 600);
    return { h: H, svg: o, done: done };
  }
  function coneScene(p, t) {
    var R = cirModel(p), H = 346, o = bg(H), cx = 170, top = 80, Lp = 70 + p.L * 48, th = R.th * D2R, rp = Lp * Math.sin(th), by0 = top + Lp * Math.cos(th);
    var dur = 3, tt = t > 0 ? Math.min(t, dur) : 0, ph = Math.min(R.w, 7) * tt, done = !(t > 0) || t >= dur;
    var bx = cx + rp * Math.cos(ph), byy = by0 + rp * .2 * Math.sin(ph);
    o += ground(306) + rect(cx - 60, top - 8, 120, 8, "#A16207", 3) + '<ellipse cx="' + cx + '" cy="' + f1(by0) + '" rx="' + f1(rp) + '" ry="' + f1(rp * .2) + '" fill="none" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="5 4"/>';
    o += ln(cx, top, cx, by0, MUT, 1.2, "4 4") + ln(cx, top, bx, byy, "#92400E", 2.4);
    o += kid(30, 306, { s: .55, arm: "cheer" });
    var ux = cx - bx, uy = top - byy, ul = Math.hypot(ux, uy) || 1;
    o += arrow(bx, byy, bx + ux / ul * 44, byy + uy / ul * 44, GR, 3.6) + arrow(bx, byy, bx, byy + 36, PU, 3.6);
    if (rp > 8) o += arrow(bx, byy, bx - Math.min(36, rp - 4) * Math.cos(ph), by0 + (byy - by0) * .2, OR, 3.4);
    o += ball(bx, byy, 9, "#F87171");
    o += txt(170, 17, "มองด้านข้าง · L = " + num(p.L, 2) + " m · ω = " + num(p.w, 2) + " rad/s", 12.5, INK, "middle", 600);
    o += txt(170, 36, "เขียว = แรงตึงเชือก T · ม่วง = mg · ส้ม = F_c (แรงลัพธ์)", 11.5, MUT);
    o += txt(170, 326, "θ = " + num(R.th, 1) + "° กับแนวดิ่ง · r = " + num(R.r, 3) + " m", 12.5, INK, "middle", 600);
    o += txt(170, 341, p.mis ? "" : "แรงตึงเชือก T = " + num(R.T, 2) + " N" + (R.th < .5 ? " (หมุนช้าไป ห้อยตรง)" : ""), 12, GR, "middle", 600);
    return { h: H, svg: o, done: done };
  }
  function whirlOuts(p) {
    var R = cirModel(p), rows = [["คาบ = 1/f", num(R.Tp, 3) + " s"], ["ความถี่ f", num(R.f, 3) + " Hz"], ["ω = 2πf", num(R.w, 2) + " rad/s"], ["v = ωr", num(R.v, 2) + " m/s"], ["a_c = ω²r", big(R.a, 2) + " m/s²"], ["F_c = mω²r", big(R.F, 2) + " N"], ["แรงตึงเชือก T", big(R.T, 2) + " N"]];
    if (p.mode === "cone") rows.push(["r = L sinθ", num(R.r, 3) + " m"], ["มุม θ (กับแนวดิ่ง)", num(R.th, 1) + "°"]);
    return rows;
  }

  /* =================================================================== 6. vertical circle (extension) */
  function verModel(p) {
    var r = p.r, m = p.m, vt = p.v, vb = p.free ? Math.sqrt(vt * vt + 4 * G * r) : vt, vs = p.free ? Math.sqrt(vt * vt + 2 * G * r) : vt;
    var Tt = m * vt * vt / r - m * G, Tb = m * vb * vb / r + m * G, spill = vt * vt < G * r - .02, lx = null, tl = 0;
    if (p.at === "top") { tl = Math.sqrt(6 * r / G); lx = vt * tl; }
    if (p.at === "bottom") { tl = Math.sqrt(2 * r / G); lx = -vb * tl; }
    if (p.at === "side") { tl = (-vs + Math.sqrt(vs * vs + 4 * G * r)) / G; lx = r; }
    return { Tt: Tt, Tb: Tb, vb: vb, vs: vs, spill: spill, lx: lx, tl: tl };
  }
  function bucket(x, y, a, water) {
    return '<g transform="translate(' + f1(x) + " " + f1(y) + ") rotate(" + f1(a / D2R - 90) + ')">' + path([[-9, -9], [-7, 8], [7, 8], [9, -9]], INK, 2, "#FBBF24") + (water ? rect(-7, -3, 14, 10, "#38BDF8", 2, "none", 0) : "") + "</g>";
  }
  function verScene(p, t) {
    var broke0 = p.tmax != null && verModel(p).Tb > p.tmax + 1e-9;
    var at0 = broke0 ? "bottom" : p.at, R = verModel({ r: p.r, m: p.m, v: p.v, free: p.free, at: at0 });
    var H = 336, o = bg(H), k = 28, cx = 120, gy = 268, r = p.r, cy = gy - 2 * r * k, rp = r * k, i;
    var cutting = at0 && at0 !== "none" && !R.spill;   /* too slow: the rope goes slack at the top before any cut point */
    /* screen angle: -90 deg = top, turning clockwise */
    var aCut = at0 === "top" ? -Math.PI / 2 : at0 === "side" ? 0 : Math.PI / 2;
    var w = cl(p.v / r, 2.2, 6), spin = 2.4, fly = 1.5, dur = cutting ? spin + fly : 3.2;
    var tt = t > 0 ? Math.min(t, dur) : 0, done = !(t > 0) || t >= dur;
    var cut = cutting && t > 0 && tt >= spin;
    var ang = !(t > 0) ? Math.PI / 2 : cutting ? aCut - w * Math.max(0, spin - tt) : Math.PI / 2 + w * tt;
    var bx = cx + rp * Math.cos(ang), byy = cy + rp * Math.sin(ang);
    var wet = t > 0 && !cutting && R.spill && w * tt >= Math.PI;
    o += ground(gy) + rect(cx - 4, cy, 8, gy - cy, "#94A3B8", 2) + dashed(circ(cx, cy, rp, "none", "#94A3B8", 1.4), "5 4");
    if (p.basket) o += basket(cx + p.basket * k, gy, 12) + txt(cx + p.basket * k, gy + 20, "ตะกร้า " + p.basket + " m", 11.5, "#92400E", "middle", 600);
    o += kid(62, gy, { s: .62, mood: wet || broke0 && cut ? "worry" : "happy", hands: [[cx - 8, gy - 22], [50, gy - 20]] }) + rect(cx - 11, gy - 28, 22, 12, "#F87171", 3);
    if (cut) {
      var vx = at0 === "top" ? p.v : at0 === "bottom" ? -R.vb : 0, vy = at0 === "side" ? -R.vs : 0;
      var s = R.tl * Math.min(1, (tt - spin) / (fly * .8)), x0m = r * Math.cos(aCut), y0m = 2 * r - r * Math.sin(aCut), pts = [];
      for (i = 0; i <= 20; i++) { var a = s * i / 20; pts.push([cl(cx + (x0m + vx * a) * k, 10, 330), gy - Math.max(0, y0m + vy * a - 5 * a * a) * k]); }
      o += path(pts, PU, 2.4, "none", "6 4") + ball(pts[20][0], pts[20][1] - 6, 8, "#F87171");
      if (done) o += txt(170, 312, "ตกห่างเสา " + num(Math.abs(R.lx), 2) + " m" + (R.lx < 0 ? " (ด้านซ้าย)" : ""), 13, PU, "middle", 600);
    } else {
      o += ln(cx, cy, bx, byy, "#92400E", 2.2) + bucket(bx, byy, ang, !wet);
      if (wet) { var d = Math.min(1, (w * tt - Math.PI) / 2); for (var j = 0; j < 5; j++) o += circ(cx - 16 + j * 8, cy - rp + d * (gy - 48 - (cy - rp)) + (j % 2) * 7, 3.4, "#38BDF8", "#0369A1", 1); }
    }
    o += circ(cx, cy, 4, INK, INK, 0);
    o += txt(170, 18, "r = " + num(r, 2) + " m · " + (p.free ? "แกว่งอิสระ v บนสุด = " : "อัตราเร็วคงตัว v = ") + num(p.v, 2) + " m/s", 12.5, INK, "middle", 600);
    o += txt(170, 37, broke0 && cut ? "เชือกขาดที่จุดล่างสุด!" : wet ? "น้ำหก! เชือกหย่อนที่จุดบนสุด" : "ส่วนเสริม (เกินหลักสูตรเล็กน้อย)", 12, broke0 && cut || wet ? RD : MUT, "middle", broke0 && cut || wet ? 600 : 400);
    if (p.basket || p.mis) o += txt(170, 327, p.mis ? "ศูนย์กลางสูง " + num(2 * r, 1) + " m จากพื้น" : "", 11.5, MUT);
    else {
      var fx = 300, mg = p.m * G, sc = 38 / Math.max(Math.abs(R.Tb), mg, 1);
      o += txt(fx - 6, 66, "จุดบนสุด", 11.5, INK, "middle", 600) + circ(fx - 8, 80, 6, "#F87171") + arrow(fx - 16, 86, fx - 16, 86 + mg * sc, PU, 3) + (R.Tt > .05 ? arrow(fx, 86, fx, 86 + R.Tt * sc, GR, 3) : "") + txt(fx - 6, 140, R.Tt < -.02 ? "หย่อน" : "T " + num(Math.max(0, R.Tt), 1) + " N", 11.5, GR, "middle", 600);
      o += txt(fx - 6, 164, "จุดล่างสุด", 11.5, INK, "middle", 600) + circ(fx - 8, 222, 6, "#F87171") + arrow(fx - 16, 222, fx - 16, 222 + mg * sc * .8, PU, 3) + arrow(fx, 216, fx, 216 - Math.min(38, R.Tb * sc), GR, 3) + txt(fx - 6, 260, "T " + num(R.Tb, 1) + " N", 11.5, GR, "middle", 600);
      o += txt(170, 327, "เขียว = แรงตึง T · ม่วง = mg", 11.5, MUT);
    }
    return { h: H, svg: o, done: done };
  }
  function verOuts(p) {
    var R = verModel(p), top = verModel({ r: p.r, m: p.m, v: p.v, free: p.free, at: "top" }), side = verModel({ r: p.r, m: p.m, v: p.v, free: p.free, at: "side" });
    return [["v บนสุด / ล่างสุด", num(p.v, 2) + " / " + num(R.vb, 2) + " m/s"], ["อัตราเร็วน้อยสุดที่บนสุด √(gr)", num(Math.sqrt(G * p.r), 2) + " m/s"], ["แรงตึงบนสุด mv²/r − mg", R.Tt < -.02 ? "เชือกหย่อน (น้ำหก)" : num(Math.max(0, R.Tt), 1) + " N"], ["แรงตึงล่างสุด mv²/r + mg", num(R.Tb, 1) + " N"], ["ตัดที่บนสุด ตกห่างเสา", R.spill ? "เชือกหย่อนก่อนถึง" : num(top.lx, 2) + " m"], ["ตัดที่ด้านข้าง (กำลังลง) ตกห่างเสา", R.spill ? "เชือกหย่อนก่อนถึง" : num(side.lx, 2) + " m"]];
  }

  /* =================================================================== 7. cars on a curve */
  function roadModel(p) {
    var r = p.r, mu = p.mu, v = p.v, m = p.veh === "moto" ? 200 : 1000, lean = Math.atan(v * v / (r * G)) / D2R;
    if (p.place === "drum") {
      var vmin = mu > 0 ? Math.sqrt(r * G / mu) : Infinity;
      return { m: m, vmin: vmin, vmax: Infinity, state: v >= vmin - 1e-9 ? "ok" : "drop", N: m * v * v / r, lean: lean, need: v * v / r, design: null, wmin: vmin / r };
    }
    var tn = tanD(p.bank), vmax = mu * tn < 1 ? Math.sqrt(r * G * (tn + mu) / (1 - mu * tn)) : Infinity, low = tn > mu ? Math.sqrt(r * G * (tn - mu) / (1 + mu * tn)) : 0;
    var design = p.bank > 0 ? Math.sqrt(r * G * tn) : null, tol = mu < .001 && design ? Math.max(.3, .035 * design) : 1e-9;
    var state = v > vmax + tol ? "out" : v < low - tol ? "in" : "ok";
    var cos = cosd(p.bank), sin = sind(p.bank), N = mu < .001 ? m * G / cos : m * G * cos + m * v * v / r * sin;
    return { m: m, vmin: low, vmax: vmax, state: state, N: N, lean: lean, need: v * v / r, amax: vmax * vmax / r, design: design };
  }
  function vehicle(x, y, moto, mood, ang) {
    var g = '<g transform="translate(' + f1(x) + " " + f1(y) + ") rotate(" + f1(ang) + ')">';
    if (moto) g += rect(-4, -12, 8, 12, "#334155", 4) + ln(0, -12, 0, -26, "#2457c5", 6) + kid(0, -8, { s: .5, sit: true, arm: "none", mood: mood, shirt: "#F59E0B" });
    else g += rect(-30, -26, 60, 20, "#FF7A8A", 7) + rect(-20, -44, 40, 20, "#FCA5A5", 8) + circ(0, -34, 9, SKIN) + circ(-3.5, -35, 1.4, INK, INK, 0) + circ(3.5, -35, 1.4, INK, INK, 0) + (mood === "wow" ? circ(0, -30, 2.4, "#7F1D1D", INK, 1) : '<path d="M-3 -31q3 3 6 0" fill="none" stroke="' + INK + '" stroke-width="1.4"/>') + rect(-30, -8, 13, 9, "#334155", 3) + rect(17, -8, 13, 9, "#334155", 3) + circ(-20, -17, 3.5, "#FEF08A", INK, 1) + circ(20, -17, 3.5, "#FEF08A", INK, 1);
    return g + "</g>";
  }
  function roadScene(p, t) {
    var R = roadModel(p), H = 402, o = bg(H), dur = 3.4, tt = t > 0 ? Math.min(t, dur) : 0, done = !(t > 0) || t >= dur;
    var drum = p.place === "drum", bad = R.state !== "ok", mood = t > 0 && bad && tt > 1.4 ? "wow" : "happy", moto = p.veh === "moto", i;
    var cx = 170, cy = 180, rr = 118, a0 = 25 * D2R, a1 = 155 * D2R;
    o += txt(12, 19, "มองจากด้านบน", 12.5, INK, "start", 600);
    if (drum) {
      o += circ(170, 96, 62, "#FEF3C7", "#A16207", 8);
      var da = -Math.PI / 2 + (t > 0 ? tt * cl(p.v / p.r, 1, 4) : 0);
      o += circ(170 + 53 * Math.cos(da), 96 + 53 * Math.sin(da), 8, "#F59E0B") + arrow(170 + 53 * Math.cos(da), 96 + 53 * Math.sin(da), 170 + 20 * Math.cos(da), 96 + 20 * Math.sin(da), OR, 3.4);
      o += txt(170, 180, "ถังรัศมี " + num(p.r, 0) + " m · v = " + num(p.v, 1) + " m/s", 12, INK, "middle", 500);
    } else {
      var arc = function (rad) { var P = []; for (i = 0; i <= 24; i++) { var a = a0 + (a1 - a0) * i / 24; P.push([cx + rad * Math.cos(a), cy - rad * Math.sin(a)]); } return P; };
      o += path(arc(rr), "#94A3B8", 34) + path(arc(rr), "#fff", 1.6, "none", "8 8");
      var u = t > 0 ? tt / dur : 0, x, y;
      if (bad && u > .4) {
        var aa = a0 + (a1 - a0) * .4, L = (u - .4) * 150, sign = R.state === "out" ? 1 : -1;
        var sx = cx + rr * Math.cos(aa), sy = cy - rr * Math.sin(aa);
        x = cl(sx - Math.sin(aa) * L + sign * Math.cos(aa) * L * L / 190, 16, 324);
        y = cl(sy - Math.cos(aa) * L - sign * Math.sin(aa) * L * L / 190, 34, 172);
        o += ln(sx, sy, x, y, RD, 2.4, "5 4");
      } else { var ag = a0 + (a1 - a0) * (t > 0 ? u : .5); x = cx + rr * Math.cos(ag); y = cy - rr * Math.sin(ag); o += arrow(x, y, x + (cx - x) * .3, y + (cy - y) * .3, OR, 3.4); }
      o += circ(x, y, 9, bad && u > .4 ? "#F87171" : "#FBBF24");
      o += txt(170, 148, "r = " + num(p.r, 0) + " m", 12, INK, "middle", 500) + txt(170, 165, "v = " + num(p.v, 1) + " m/s (" + num(p.v * 3.6, 0) + " km/h)", 12, INK, "middle", 500);
    }
    o += ln(8, 194, 332, 194, "#BAE6FD", 2) + txt(12, 212, drum ? "มองด้านข้าง" : "มองจากด้านหลัง", 12.5, INK, "start", 600);
    var th = drum ? 0 : p.bank * D2R, bx = 150, by = 296, half = 66, sl = Math.tan(th) * .5;
    if (drum) {
      o += rect(92, 220, 14, 108, "#D6B38A", 2);
      var slide = t > 0 && R.state === "drop" ? Math.min(32, tt * 16) : 0;
      o += vehicle(106, 270 + slide, moto, mood, 90);
      o += arrow(136, 270 + slide, 190, 270 + slide, GR, 3.6) + txt(196, 275 + slide, "N", 13, GR, "start", 600) + arrow(122, 262 + slide, 122, 230 + slide, RD, 3.6) + txt(134, 234 + slide, "f_s", 13, RD, "start", 600) + arrow(122, 280 + slide, 122, 312 + slide, PU, 3.6) + txt(134, 312 + slide, "mg", 13, PU, "start", 600);
    } else {
      /* the curve centre is on the left, so the right side of the road is raised */
      var roadY = function (x) { return by - (x - bx) * sl; };
      o += path([[bx - half, roadY(bx - half)], [bx + half, roadY(bx + half)], [bx + half, by + 40], [bx - half, by + 40]], "#475569", 2, "#94A3B8");
      var slideX = t > 0 && bad && tt > 1.4 ? (R.state === "out" ? 1 : -1) * Math.min(20, (tt - 1.4) * 14) : 0;
      var vx = bx + slideX, vy = roadY(vx) - 1, roll = -Math.atan(sl) / D2R;
      o += vehicle(vx, vy, moto, mood, moto ? -R.lean : roll);
      var tv = Math.atan(sl), ox = vx, oy = vy - 16, ex = ox - Math.sin(tv) * 56, ey = oy - Math.cos(tv) * 56;
      o += arrow(ox, oy, ex, ey, GR, 3.6) + txt(ex - 7, ey + 6, "N", 13, GR, "end", 600);
      o += arrow(ox, oy, ox, oy + 44, PU, 3.6) + txt(ox + 6, oy + 46, "mg", 13, PU, "start", 600);
      var needF = R.need * Math.cos(th) - G * Math.sin(th);
      if (p.mu > 0 && Math.abs(needF) > .05) {
        var dir = needF > 0 ? -1 : 1, fx = vx + dir * 56;
        o += arrow(vx + dir * 6, roadY(vx + dir * 6) - 3, fx, roadY(fx) - 3, RD, 3.6) + txt(fx + dir * 4, roadY(fx) - 8, "f_s", 13, RD, dir < 0 ? "end" : "start", 600);
      }
      o += txt(12, 230, "← เข้าศูนย์กลาง", 11.5, OR, "start", 600) + txt(328, 212, p.bank > 0 ? "ถนนเอียง " + num(p.bank, 1) + "°" : "ถนนราบ", 12, INK, "end", 500) + (moto ? txt(328, 230, "ผู้ขับเอียง " + num(R.lean, 1) + "°", 12, BL, "end", 500) : "");
    }
    var mx = drum ? Math.max(G, p.mu * R.need) : Math.max(R.need, isFinite(R.amax) ? R.amax : R.need, .1) * 1.05;
    if (drum) o += txt(12, 357, "ต้องการ f = mg", 12, INK, "start") + lbar(122, 347, 130, G, mx, PU) + txt(328, 357, "10 N/kg", 12, PU, "end", 500) + txt(12, 376, "ผนังให้ได้ μN", 12, INK, "start") + lbar(122, 366, 130, p.mu * R.need, mx, GR) + txt(328, 376, num(p.mu * R.need, 1) + " N/kg", 12, GR, "end", 500);
    else o += txt(12, 357, "ต้องการ v²/r", 12, INK, "start") + lbar(122, 347, 120, R.need, mx, OR) + txt(328, 357, num(R.need, 2) + " m/s²", 12, OR, "end", 500) + txt(12, 376, "ถนนให้ได้สูงสุด", 12, INK, "start") + lbar(122, 366, 120, isFinite(R.amax) ? R.amax : mx, mx, GR) + txt(328, 376, isFinite(R.amax) ? num(R.amax, 2) + " m/s²" : "ไม่จำกัด", 12, GR, "end", 500);
    if (t > 0 && done) o += txt(170, 394, R.state === "ok" ? (drum ? "เกาะผนังได้ ไม่ร่วง" : "เข้าโค้งได้ ไม่ไถล") : R.state === "out" ? "ไถลออกนอกโค้ง!" : R.state === "in" ? "ช้าไป ไถลลงด้านในโค้ง!" : "ช้าไป รถร่วงลง!", 13.5, R.state === "ok" ? GR : RD, "middle", 600);
    else o += txt(170, 394, "กดปุ่ม ▶ เพื่อดูผล", 12, MUT);
    return { h: H, svg: o, done: done };
  }
  function roadOuts(p) {
    var R = roadModel(p);
    if (p.place === "drum") return [["v น้อยสุด √(rg/μ)", isFinite(R.vmin) ? num(R.vmin, 2) + " m/s" : "ลื่นสนิท เกาะไม่ได้"], ["ω น้อยสุด = v/r", isFinite(R.vmin) ? num(R.wmin, 2) + " rad/s" : "—"], ["N = mv²/r (" + R.m + " kg)", big(R.N, 0) + " N"], ["แรงเสียดทานที่ต้องการ = mg", big(R.m * G, 0) + " N"]];
    var rows = [["F_c ที่ต้องการ (" + R.m + " kg)", big(R.m * R.need, 0) + " N"], ["เร็วสุดไม่ไถลออก", isFinite(R.vmax) ? num(R.vmax, 2) + " m/s" : "ไม่จำกัด"], ["ช้าสุดไม่ไถลเข้า", R.vmin > 0 ? num(R.vmin, 2) + " m/s" : "ช้าได้ถึงหยุด"], ["อัตราเร็วออกแบบ √(rg tanθ)", R.design ? num(R.design, 2) + " m/s (" + num(R.design * 3.6, 0) + " km/h)" : "ถนนราบ ไม่มี"]];
    if (p.veh === "moto") rows.push(["มุมเอียงผู้ขับ tan⁻¹(v²/rg)", num(R.lean, 1) + "°"]);
    if (p.bank > 0) rows.push(["N จากพื้น", big(R.N, 0) + " N"]);
    return rows;
  }

  /* =================================================================== 8. satellite */
  var RE = 6.4e6, GM = 4.0e14;
  function satPath(r, v) { /* launched tangentially at distance r */
    var x = 0, y = r, vx = v, vy = 0, t = 0, ang = 0, last = Math.PI / 2, P = [[0, x, y]], end = "open", n = 0, lim = Math.max(3 * r, 6e7);
    while (n++ < 6000) {
      var d = Math.hypot(x, y), dt = .006 * Math.sqrt(d * d * d / GM), k = -GM / (d * d * d);
      vx += k * x * dt / 2; vy += k * y * dt / 2; x += vx * dt; y += vy * dt; d = Math.hypot(x, y); k = -GM / (d * d * d); vx += k * x * dt / 2; vy += k * y * dt / 2; t += dt;
      var a = Math.atan2(y, x), da = last - a; if (da < -Math.PI) da += 2 * Math.PI; if (da > Math.PI) da -= 2 * Math.PI; ang += da; last = a;
      P.push([t, x, y]);
      if (d < RE) { end = "crash"; break; }
      if (d > lim) { end = "far"; break; }
      if (ang >= 2 * Math.PI) { end = "loop"; break; }
    }
    return { P: P, end: end };
  }
  function satModel(p) {
    var r = p.rr != null ? p.rr : RE + p.h * 1000, vc = Math.sqrt(GM / r), v = p.v != null ? p.v * 1000 : vc, q = v / vc;
    var kind = Math.abs(v - vc) <= .0133 * vc ? "circle" : q >= Math.SQRT2 ? "escape" : q < 1 ? "in" : "out";
    if (kind === "in") { var e = 1 - q * q, rp = r * (1 - e) / (1 + e); if (rp < RE) kind = "crash"; }
    return { r: r, vc: vc, v: v, q: q, kind: kind, w: vc / r, T: 2 * Math.PI * r / vc, a: GM / (r * r) };
  }
  var SATNAME = { circle: "โคจรเป็นวงกลม", "in": "วงรีเข้าใกล้โลก", out: "วงรีออกไกลกว่าเดิม", crash: "ช้าไป ตกลงทะเล", escape: "เร็วเกิน หลุดจากโลก (นอกหลักสูตร)" };
  function satFace(x, y) { return rect(x - 19, y - 4, 10, 8, "#60A5FA", 1) + rect(x + 9, y - 4, 10, 8, "#60A5FA", 1) + circ(x, y, 9, "#FDE047") + circ(x - 3, y - 2, 1.3, INK, INK, 0) + circ(x + 3, y - 2, 1.3, INK, INK, 0) + '<path d="M' + f1(x - 4) + " " + f1(y + 2) + 'q4 4 8 0" fill="none" stroke="' + INK + '" stroke-width="1.4"/>'; }
  function satScene(p, t) {
    var M = satModel(p), H = 346, o = bg(H), cx = 170, cy = 186;
    var path0 = satPath(M.r, M.kind === "circle" ? M.vc : M.v);
    var view = pick([1.2e7, 2.4e7, 4.8e7, 1e8, 2e8], function (w) { return w >= M.r * 1.12; }), k = 128 / view;
    var P = path0.P, dur = path0.end === "loop" ? 6 : 4, tt = t > 0 ? Math.min(t, dur) : 0, done = !(t > 0) || t >= dur, i;
    var now = P[P.length - 1][0] * tt / dur, idx = 0;
    while (idx < P.length - 1 && P[idx + 1][0] <= now) idx++;
    var XY = function (q) { return [cx + q[1] * k, cy - q[2] * k]; };
    var er = RE * k;
    o += circ(cx, cy, f1(er), "#60A5FA", "#1D4ED8", 2) + circ(cx - er * .3, cy - er * .2, f1(er * .34), "#4ADE80", "none", 0) + circ(cx + er * .35, cy + er * .3, f1(er * .22), "#4ADE80", "none", 0);
    o += dashed(circ(cx, cy, f1(M.r * k), "none", "#94A3B8", 1.3), "4 5");
    var inside = function (q) { return q[0] > 14 && q[0] < 326 && q[1] > 46 && q[1] < 322; };
    if (t > 0) { var seg = []; for (i = 0; i <= idx; i++) { var q = XY(P[i]); if (inside(q)) seg.push(q); else break; } if (seg.length > 1) o += path(seg, M.kind === "circle" ? GR : PU, 2.4); }
    var s = XY(P[idx]), gone = !inside(s);
    if (!gone) o += satFace(s[0], s[1]);
    if (!(t > 0)) o += arrow(s[0] + 21, s[1], s[0] + 52, s[1], INK, 3);
    else if (!gone && !(path0.end === "crash" && done)) o += arrow(s[0], s[1], s[0] + (cx - s[0]) * .3, s[1] + (cy - s[1]) * .3, OR, 3);
    o += txt(170, 18, "r = R + h = " + big(M.r, 0) + " m · ปล่อย " + num(M.v / 1000, 2) + " km/s", 12.5, INK, "middle", 600);
    o += txt(170, 36, "เส้นประ = วงกลมรัศมี r · เวลาในภาพเร่งขึ้นมาก", 11.5, MUT);
    if (t > 0 && done) o += txt(170, 338, SATNAME[M.kind] + (M.kind === "circle" ? " · คาบ " + num(M.T / 3600, 2) + " ชม." : ""), 13.5, M.kind === "circle" ? GR : RD, "middle", 600);
    return { h: H, svg: o, done: done };
  }
  function satGraph(p) {
    var M = satModel(p), gx = 46, gy = 30, w = 270, h = 112, o = bg(188), rmax = 4.7e7, x3 = rmax * rmax * rmax, K = 4 * Math.PI * Math.PI / GM, Tm = K * x3;
    var r = Math.min(M.r, rmax), X = gx + r * r * r / x3 * w, Y = gy + h - K * r * r * r / Tm * h;
    o += ln(gx, gy, gx, gy + h, INK, 1.5) + ln(gx, gy + h, gx + w, gy + h, INK, 1.5) + ln(gx, gy + h, gx + w, gy, GR, 2.6) + circ(X, Y, 5, OR, "#fff", 1.5);
    o += txt(10, 18, "กราฟ T² กับ r³ เป็นเส้นตรง", 12, INK, "start", 600) + txt(gx - 8, gy + 10, "T²", 12, INK, "end", 500) + txt(gx + w, gy + h + 17, "r³", 12, INK, "end", 500) + txt(170, 178, "จุดส้ม: T² = " + big(M.T * M.T, 0) + " s² · r³ = " + big(M.r * M.r * M.r, 0) + " m³", 11.5, MUT);
    return { h: 188, svg: o };
  }
  function satOuts(p) {
    var M = satModel(p);
    return [["r = R + h", big(M.r, 0) + " m"], ["v วงกลม = √(GM/r)", num(M.vc / 1000, 2) + " km/s"], ["ω = v/r", num(M.w * 1000, 3) + "×10⁻³ rad/s"], ["คาบ T", num(M.T / 3600, 2) + " ชั่วโมง"], ["a_c = GM/r²", num(M.a, 2) + " m/s²"], ["ผลของการปล่อย", SATNAME[M.kind]], ["ถ้า r เป็น 2 เท่า", "v เหลือ 0.71 เท่า · T เป็น 2√2 เท่า", true]];
  }

  C7.S = {
    prj: { scene: prjScene, model: prjModel }, hor: { scene: horScene, model: horModel }, twin: { scene: twinScene }, drop: { scene: dropScene, model: dropModel },
    xy: { scene: xyScene, model: prjModel }, whirl: { scene: whirlScene, model: cirModel }, ver: { scene: verScene, model: verModel },
    road: { scene: roadScene, model: roadModel }, sat: { scene: satScene, model: satModel }
  };

  /* ---------- default values and worksheet presets ---------- */
  var DEF = {
    s1: { u: 20, th: 45, h: 0 }, s2: { mode: "roof", u: 25, h: 20, pv: 100, ph: 500 }, s3: { h: 20, u: 10, ratio: 1, air: false },
    s4: { u: 50, th: 53, h: 0, t: 2 }, s5: { mode: "flat", unit: "f", m: 0.5, r: 1, f: 1, w: 6.28, v: 6.28, L: 0.5 }, s6: { r: 1, m: 1, v: 4, free: false, at: "none" },
    s7: { place: "road", veh: "car", v: 15, r: 100, mu: 0.5, bank: 0 }, s8: { h: 600, v: 7.56 }
  };
  var PRE = {
    s1: { p53: { u: 50, th: 53, h: 0 }, p37: { u: 40, th: 37, h: 0 }, cliff: { u: 34.64, th: 60, h: 200 }, up: { u: 20, th: 90, h: 0 } },
    s2: { cliff: { mode: "roof", u: 25, h: 20 }, roof: { mode: "roof", u: 15, h: 20 }, table: { mode: "roof", u: 4.47, h: 1 }, air: { mode: "plane", pv: 300, ph: 2000 } },
    s4: { a: { u: 50, th: 53, h: 0, t: 0 }, b: { u: 40, th: 30, h: 0, t: 0 }, c: { u: 10, th: -30, h: 30, t: 0 } },
    s5: { big: { mode: "flat", m: 5, r: .8, f: 2.5 }, small: { mode: "flat", m: .05, r: .25, f: 2 }, cone: { mode: "cone", m: 2, L: .5, w: 5 } },
    s6: { q26: { r: 1, m: 1, v: 7.75, free: false, at: "none" }, min: { r: 1, m: 1, v: 3.16, free: false, at: "none" }, slow: { r: 1, m: 1, v: 2, free: false, at: "none" } },
    s7: {
      moto: { place: "road", veh: "moto", v: 50, r: 500, mu: .5, bank: 0 }, k108: { place: "road", veh: "moto", v: 30, r: 100, mu: .9, bank: 0 },
      b37: { place: "road", veh: "car", v: 60, r: 480, mu: 0, bank: 37 }, b18: { place: "road", veh: "car", v: 20, r: 320, mu: 0, bank: 7.1 }, drum: { place: "drum", veh: "moto", v: 10, r: 5, mu: .5, bank: 0 }
    },
    s8: { ex2: { h: 600, v: 7.56 }, ex3: { h: 6400, v: 5.59 }, geo: { h: 35900, v: 3.08 }, slow: { h: 600, v: 6.5 }, fast: { h: 600, v: 9 } }
  };
  C7.DEF = DEF; C7.PRE = PRE;
  /* scene parameters from flat values */
  var READ = {
    s2: function (P) { return P.mode === "plane" ? { mode: "plane", u: P.pv, h: P.ph } : { mode: "roof", u: P.u, h: P.h }; }
  };
  C7.READ = READ; C7.cirModel = cirModel; C7.prjModel = prjModel; C7.satGraph = satGraph; C7.cutAim = cutAim;
  C7.outs = { s1: prjOuts, s2: horOuts, s3: dropOuts, s4: xyOuts, s5: whirlOuts, s6: verOuts, s7: roadOuts, s8: satOuts };
  if (typeof document === "undefined") { if (typeof module !== "undefined") module.exports = C7; return; }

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
  C7.player = player;
  function box(label, value, wide) { label = label.replace(/([uvafF])_([ystc])/g, "$1<sub>$2</sub>"); return '<div class="rbox' + (wide ? " wide" : "") + '"><small>' + label + "</small><b>" + value + "</b></div>"; }
  function outs(id, rows) { $(id).innerHTML = rows.map(function (r) { return box(r[0], r[1], r[2]); }).join(""); }
  function on(id, fn) { var e = $(id); if (e) e.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) fn(b.getAttribute("data-v")); }); }
  function copy(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }

  /* generic bound simulation: ids are pre+key; presets set values */
  function show(id, yes) { var e = $(id); if (e) e.hidden = !yes; }
  function sim(cfg) {
    var svg = $(cfg.pre + "Svg"); if (!svg) return;
    var P = copy(DEF[cfg.pre]), pairs = {}, segs = {}, checks = {}, pl = player(svg), out = C7.outs[cfg.pre];
    function read() { return READ[cfg.pre] ? READ[cfg.pre](P) : P; }
    function paint() { pl.still(cfg.S, read()); outs(cfg.pre + "Out", out(read())); if (cfg.after) cfg.after(P); }
    function update() { if (cfg.sync) cfg.sync(P, pairs); paint(); }
    Object.keys(P).forEach(function (k) {
      var id = cfg.pre + k;
      if ($(id) && $(id + "n")) pairs[k] = C1.pair(id, function (v) { P[k] = v; if (cfg.edit) cfg.edit(k, P); update(); });
      else if ($(id) && $(id).type === "checkbox") { checks[k] = $(id); $(id).addEventListener("change", function () { P[k] = this.checked; update(); }); }
      else if ($(id)) segs[k] = C1.seg(id, function (v) { P[k] = k === "ratio" ? +v : v; if (cfg.edit) cfg.edit(k, P); update(); });
    });
    function set(o) {
      Object.keys(o).forEach(function (k) { P[k] = o[k]; if (segs[k]) segs[k].set(o[k]); if (checks[k]) checks[k].checked = o[k]; });
      if (cfg.edit) cfg.edit("preset", P, o);
      if (cfg.sync) cfg.sync(P, pairs);
      Object.keys(pairs).forEach(function (k) { pairs[k].set(P[k]); });
      paint();
    }
    on(cfg.pre + "Pre", function (v) { set(PRE[cfg.pre][v]); });
    if ($(cfg.pre + "Go")) $(cfg.pre + "Go").addEventListener("click", function () { if (cfg.go) cfg.go(P); pl.play(cfg.S, read()); });
    if ($(cfg.pre + "Back")) $(cfg.pre + "Back").addEventListener("click", function () { if (cfg.back) cfg.back(P); update(); });
    $(cfg.pre + "Reset").addEventListener("click", function () { set(DEF[cfg.pre]); });
    set(DEF[cfg.pre]);
    return { set: set, P: P, paint: paint, play: function (q) { pl.play(cfg.S, q); } };
  }
  sim({ pre: "s1", S: C7.S.prj });
  sim({ pre: "s2", S: C7.S.hor, sync: function (P) { show("s2Roof", P.mode === "roof"); show("s2Plane", P.mode === "plane"); } });
  sim({ pre: "s3", S: C7.S.drop });
  sim({
    pre: "s5", S: C7.S.whirl,
    /* f is the master value of the flat mode; w and v are other ways to type it */
    edit: function (k, P) {
      if (P.mode !== "flat") return;
      if (k === "w") P.f = C1.clamp(P.w / (2 * Math.PI), .1, 5);
      else if (k === "v") P.f = C1.clamp(P.v / (2 * Math.PI * P.r), .1, 5);
      if (k !== "w") P.w = +(2 * Math.PI * P.f).toFixed(2);
      if (k !== "v") P.v = +(2 * Math.PI * P.f * P.r).toFixed(2);
    },
    sync: function (P) {
      var cone = P.mode === "cone";
      show("s5Flat", !cone); show("s5Cone", cone); show("s5unit_box", !cone); show("s5f_box", !cone && P.unit === "f"); show("s5w_box", cone || P.unit === "w"); show("s5v_box", !cone && P.unit === "v");
      $("s5Go").textContent = cone ? "▶ แกว่ง" : "▶ หมุนแล้วตัดเชือก";
    }
  });
  var s6 = sim({ pre: "s6", S: C7.S.ver, go: function (P) { P.at = "none"; }, back: function (P) { P.at = "none"; } });
  if (s6) ["top", "side"].forEach(function (w) {
    $("s6cut_" + w).addEventListener("click", function () { var q = copy(s6.P); q.at = w; s6.play(q); });
  });
  sim({ pre: "s7", S: C7.S.road, sync: function (P) { show("s7Bank", P.place === "road"); } });
  sim({ pre: "s8", S: C7.S.sat, edit: function (k, P) { if (k === "h") P.v = +(Math.sqrt(4e14 / (6.4e6 + P.h * 1000)) / 1000).toFixed(2); }, after: function (P) { var g = C7.satGraph(P); render($("s8Graph"), g); } });

  /* 4: time slider over the trajectory and graphs */
  (function () {
    var svg = $("s4Svg"); if (!svg) return;
    var raf = 0;
    function maxT(P) { return Math.floor(prjModel(P).T * 100 + 1e-6) / 100; }
    var S4 = sim({
      pre: "s4", S: C7.S.xy,
      sync: function (P) { var m = maxT(P); $("s4t").max = $("s4tn").max = m; if (P.t > m) P.t = m; }
    });
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; $("s4Play").textContent = "▶ เล่นเวลา"; }
    function setT(t) { S4.P.t = t; $("s4t").value = t; $("s4tn").value = t; S4.paint(); }
    $("s4Play").addEventListener("click", function () {
      if (raf) { stop(); return; }
      var m = maxT(S4.P), t = S4.P.t >= m - 1e-9 ? 0 : S4.P.t, last = null, k = m / C1.clamp(m, 1.5, 8);
      this.textContent = "⏸ หยุด";
      (function loop() {
        raf = requestAnimationFrame(function (now) {
          if (last !== null && !document.hidden) t += Math.min(.05, (now - last) / 1000) * k;
          last = now;
          setT(+Math.min(m, t).toFixed(2));
          if (t < m) loop(); else stop();
        });
      })();
    });
    ["s4Pre", "s4Reset"].forEach(function (id) { $(id).addEventListener("click", stop); });
    ["s4t", "s4tn", "s4u", "s4un", "s4th", "s4thn", "s4h", "s4hn"].forEach(function (id) { var e = $(id); if (e) e.addEventListener("input", stop); });
    C7.xy = { state: function () { return S4.P; }, load: function (o) { stop(); S4.set(o); } };
  })();
})(typeof window !== "undefined" ? window : globalThis);
