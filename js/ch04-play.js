/* M.4 chapter 4 (สมดุลกล) mission panels: animated scenes with cartoon kids + mini-games for sims 1-8.
   Needs ch01-lib.js (C1), ch04-sim.js (C4.h) and window.C4M (level data, embedded by the builder). g = 10 N/kg.
   No sound, no timers for scoring, unlimited retries. Stars = fewer releases (tries) -> more stars. Honours prefers-reduced-motion. */
(function (root) {
  "use strict";
  var G = 10, D2R = Math.PI / 180;

  /* ============ pure physics / judging (also loaded in node by the checker) ============ */
  var J = {};
  J.g1 = function (lv, v) {
    var sx = 0, sy = 0;
    lv.F.forEach(function (f) { sx += f[0] * Math.cos(f[1] * D2R); sy += f[0] * Math.sin(f[1] * D2R); });
    var fx = sx + v.m * Math.cos(v.a * D2R), fy = sy + v.m * Math.sin(v.a * D2R), r = Math.hypot(fx, fy);
    return { x: fx, y: fy, r: r, ang: (Math.atan2(fy, fx) / D2R + 360) % 360, ok: r <= lv.tol + 1e-9, needM: Math.hypot(sx, sy), needA: (Math.atan2(-sy, -sx) / D2R + 360) % 360 };
  };
  J.g2 = function (lv, v) {
    var M = v.F * v.r * Math.sin(v.phi * D2R), over = lv.Fmax != null && v.F > lv.Fmax + 1e-9;
    return { M: M, ok: Math.abs(M - lv.M0) <= lv.tol + 1e-9 && !over, over: over, small: M < lv.M0 - lv.tol, big: M > lv.M0 + lv.tol, psi: M / lv.k };
  };
  J.g3 = function (lv, v) {
    var m = lv.pick[v.pick || 0].m, left = 0, right = 0, net = 0, i = 0;
    var add = function (mm, x) { var t = mm * (x - lv.p); net += t; if (t < 0) left -= t; else right += t; };
    if (lv.mb > 0) add(lv.mb, lv.L / 2);
    lv.fixed.forEach(function (f) { add(f.m, f.x); });
    add(m, v.x);
    return { net: net, left: left, right: right, ok: Math.abs(net) <= lv.tol + 1e-9, m: m };
  };
  J.g4 = function (lv, v) {
    var W = lv.m * G, T1, T2 = 0, P = 0, depth = null, al = v.al, be = v.be;
    if (lv.mode === "two") {
      if (lv.sym) be = al;
      var sab = Math.sin((al + be) * D2R);
      T1 = W * Math.cos(be * D2R) / sab; T2 = W * Math.cos(al * D2R) / sab;
      depth = lv.span / (1 / Math.tan(al * D2R) + 1 / Math.tan(be * D2R));
    } else { T1 = W / Math.cos(v.th * D2R); P = W * Math.tan(v.th * D2R); }
    var o1 = T1 > lv.Tmax + 1e-9, o2 = T2 > lv.Tmax + 1e-9, deep = lv.depthMax != null && depth > lv.depthMax + 1e-9, weak = lv.Pmin != null && P < lv.Pmin - 1e-9;
    return { W: W, T1: T1, T2: T2, P: P, depth: depth, al: al, be: be, o1: o1, o2: o2, deep: deep, weak: weak, ok: !o1 && !o2 && !deep && !weak };
  };
  J.g5 = function (lv, v) {
    var Wl = lv.ml * G, Wp = lv.mp * G, Nf = Wl + Wp, t = Math.tan(v.th * D2R);
    var req = function (s) { return (Wl * 0.5 + Wp * s) / t / Nf; };
    var smax = (v.mu * Nf * t - Wl * 0.5) / Wp, foot = lv.L * Math.cos(v.th * D2R), unsafe = lv.dmin != null && foot < lv.dmin - 1e-9;
    return { req: req, req1: req(1), smax: smax, foot: foot, unsafe: unsafe, ok: !unsafe && req(1) <= v.mu + 1e-9 };
  };
  J.g6 = function (lv, v) {
    var hc = v.hc != null ? v.hc : lv.hc, th = v.th != null ? v.th : lv.th;
    var thc = Math.atan((lv.w / 2) / hc) / D2R, ths = Math.atan(lv.mu) / D2R, crit = Math.min(thc, ths), tipFirst = thc < ths, holds = th < crit, ok;
    if (lv.kind === "load") ok = holds && hc >= lv.hcMin - 1e-9; else ok = holds && th >= crit - lv.band - 1e-9;
    return { thc: thc, ths: ths, crit: crit, tipFirst: tipFirst, holds: holds, th: th, hc: hc, ok: ok };
  };
  J.g7 = function (lv, v) {
    var k = v.k / 100, M = v.F * v.d * (1 + k) / 2, net = Math.abs(v.F * (1 - k)), couple = net < 1e-9;
    return { M: M, net: net, netS: v.F * (1 - k), couple: couple, ok: Math.abs(M - lv.M0) <= lv.tol + 1e-9 && couple };
  };
  J.g8kind = function (d) { return d > 0.004 ? "stable" : d < -0.004 ? "unstable" : "neutral"; };
  J.g8 = function (lv, v) {
    if (lv.mode === "ball") return { ok: v.pick === lv.ans, kind: lv.ans };
    return { ok: Math.abs(v.d) <= 0.004, kind: J.g8kind(v.d) };
  };
  J.stars = function (tries) { return tries <= 2 ? 3 : tries <= 4 ? 2 : 1; };
  root.C4J = J;
  if (typeof document === "undefined") return;

  var C1 = root.C1, H = root.C4 && root.C4.h, MS = root.C4M;
  if (!C1 || !H || !MS) return;
  var $ = C1.$, f1 = H.f1, num = H.num, txt = H.txt, txtH = H.txtH, ln = H.ln, dot = H.dot, arrow = H.arrow, rbox = H.rbox, cl = H.cl, curveArrow = H.curveArrow;
  var INK = H.C.INK, CW = H.C.CW, CN = H.C.CN, CF = H.C.CF, CT = H.C.CT, CR = H.C.CR;
  var SKIN = "#FDDCBF", KC = ["#F87171", "#60A5FA", "#34D399", "#FBBF24", "#A78BFA"], MUT = "#64748B";

  /* ============ cartoon kid (same look as ch04_cartoon.kid) with moods and poses ============ */
  function kid(x, y, o) {
    o = o || {};
    var s = o.s || 1, sx = o.flip ? -s : s, ph = o.ph || 0, pose = o.pose || "stand", mood = o.mood || "happy", arm = o.arm || pose;
    var shirt = o.shirt || "#60A5FA", hair = o.hair || "#3F2A1D", pants = o.pants || "#334155", sw = Math.sin(ph * 2 * Math.PI);
    var legs, arms;
    switch (pose) {
      case "sit": legs = "M-3 -24L12 -24L12 -5M3 -24L18 -24L18 -5"; break;
      case "walk": legs = "M-4 -24L" + f1(-9 * sw) + " -2M4 -24L" + f1(9 * sw) + " -2"; break;
      case "climb": legs = "M-3 -24L5 " + f1(-2 - 10 * (1 + sw) / 2) + "M3 -24L10 " + f1(-2 - 10 * (1 - sw) / 2); break;
      case "pull": legs = "M-5 -24L-12 -2M5 -24L8 -2"; break;
      case "push": legs = "M-5 -24L-15 -2M5 -24L7 -2"; break;
      default: legs = "M-5 -24L-6 -2M5 -24L6 -2";
    }
    switch (arm) {
      case "sit": arms = "M-8 -42L2 -31L12 -29M8 -42L8 -32L16 -30"; break;
      case "walk": arms = "M-10 -42L" + f1(8 * sw - 14) + " -29M10 -42L" + f1(-8 * sw + 14) + " -29"; break;
      case "climb": arms = "M-8 -42L2 " + f1(-54 - 6 * sw) + "L6 " + f1(-66 - 6 * sw) + "M8 -42L12 " + f1(-54 + 6 * sw) + "L14 " + f1(-66 + 6 * sw); break;
      case "pull": arms = "M-10 -42L24 -38M10 -42L30 -34"; break;
      case "push": arms = "M-10 -42L20 -40M10 -42L30 -37"; break;
      case "cheer": arms = "M-10 -42L-18 -58L-21 -72M10 -42L18 -58L21 -72"; break;
      case "fall": arms = "M-10 -42L-21 -52L-24 -62M10 -42L21 -52L24 -62"; break;
      default: arms = "M-10 -42L-16 -27M10 -42L16 -27";
    }
    var shoes = legs.split("M").slice(1).map(function (sg) {
      var n = sg.replace(/L/g, " ").trim().split(/\s+/); return '<ellipse cx="' + f1(+n[n.length - 2] + 2.5) + '" cy="' + f1(+n[n.length - 1] + .5) + '" rx="5" ry="3" fill="#1E293B" stroke="none"/>';
    }).join("");
    var eyes = '<ellipse cx="-5.5" cy="-59" rx="2.3" ry="2.8" fill="' + INK + '" stroke="none"/><ellipse cx="5.5" cy="-59" rx="2.3" ry="2.8" fill="' + INK + '" stroke="none"/><circle cx="-4.6" cy="-60.2" r=".9" fill="#fff" stroke="none"/><circle cx="6.4" cy="-60.2" r=".9" fill="#fff" stroke="none"/>';
    var mouth = '<path d="M-4 -53q4 4.5 8 0" fill="none" stroke-width="1.7"/>', extra = "";
    if (mood === "worry") { mouth = '<path d="M-3.5 -50.5q3.5 -3.5 7 0" fill="none" stroke-width="1.7"/>'; extra = '<path d="M-10 -66l6 2M10 -66l-6 2" fill="none" stroke-width="1.5"/><path d="M13 -68q3.5 5 0 7.5q-3.5 -2.5 0 -7.5z" fill="#7DD3FC" stroke-width="1"/>'; }
    else if (mood === "wow") { mouth = '<ellipse cx="0" cy="-51.5" rx="2.6" ry="3.4" fill="' + INK + '" stroke="none"/>'; extra = '<path d="M-10 -67l6 -2M10 -67l-6 -2" fill="none" stroke-width="1.5"/>'; }
    else if (mood === "cheer") { mouth = '<path d="M-5.5 -54q5.5 9 11 0z" fill="#fff" stroke-width="1.5"/>'; }
    else if (mood === "dizzy") { eyes = '<path d="M-8 -62l5 5M-3 -62l-5 5M3 -62l5 5M8 -62l-5 5" fill="none" stroke-width="1.6"/>'; mouth = '<path d="M-4 -51q2 -2 4 0q2 2 4 0" fill="none" stroke-width="1.5"/>'; }
    var hairD = "M-15 -60q-2 -20 15 -20q17 0 15 20q-4 -7 -9 -8q-2 5 -8 5q2 -3 1 -6q-9 1 -14 9z" + (o.girl ? "M-15 -60q-7 11 -2 20l5 -2q-3 -9 -1 -15zM15 -60q7 11 2 20l-5 -2q3 -9 1 -15z" : "");
    return '<g transform="translate(' + f1(x) + " " + f1(y) + ")" + (o.rot ? " rotate(" + f1(o.rot) + ")" : "") + " scale(" + f1(sx * 100) / 100 + " " + s + ')" stroke="' + INK + '" stroke-linecap="round" stroke-linejoin="round"><g' + (o.bob ? ' class="bob"' : "") + ">" +
      '<ellipse cx="0" cy="1" rx="17" ry="3.2" fill="#0F172A" opacity=".12" stroke="none"/>' +
      '<path d="' + legs + '" fill="none" stroke-width="5.5"/><path d="' + legs + '" fill="none" stroke="' + pants + '" stroke-width="3"/>' + shoes +
      '<path d="' + arms + '" fill="none" stroke-width="4.6"/><path d="' + arms + '" fill="none" stroke="' + SKIN + '" stroke-width="2.4"/>' +
      '<rect x="-11" y="-47" width="22" height="25" rx="9" fill="' + shirt + '" stroke-width="2"/><path d="M-10 -36h20" stroke="#fff" stroke-width="2.2" opacity=".55"/>' +
      '<circle cx="0" cy="-61" r="15.5" fill="' + SKIN + '" stroke-width="2"/><path d="' + hairD + '" fill="' + hair + '" stroke-width="1.6"/>' + eyes +
      '<ellipse cx="-9.5" cy="-53.5" rx="3" ry="1.8" fill="#FCA5A5" stroke="none"/><ellipse cx="9.5" cy="-53.5" rx="3" ry="1.8" fill="#FCA5A5" stroke="none"/>' + mouth + extra + "</g></g>";
  }
  function bg(h, c) { return '<rect x="0" y="0" width="340" height="' + h + '" rx="14" fill="' + (c || "#FFFDF5") + '"/>'; }
  function lampShape(x, y, rot, s) {
    return '<g transform="translate(' + f1(x) + " " + f1(y) + ") rotate(" + f1(rot || 0) + ")" + (s ? " scale(" + s + ")" : "") + '" stroke="' + INK + '" stroke-linejoin="round"><path d="M-8 0h16l18 30h-52z" fill="#F472B6" stroke-width="2"/><path d="M-26 30h52" stroke-width="2"/><path d="M-4 4l-10 20" stroke="#fff" stroke-width="2.4" opacity=".5" stroke-linecap="round"/><path d="M-9 30q9 12 18 0z" fill="#FEF08A" stroke-width="1.6"/></g>';
  }

  /* ============ game definitions ============ */
  var D = {};

  /* ---- 1. tug of war: net force zero ---- */
  D[1] = (function () {
    var RC = [170, 148], RR = [108, 62], K = 1.5;
    function forces(lv, v) { return lv.F.map(function (f) { return { m: f[0], a: f[1] }; }).concat([{ m: v.m, a: v.a }]); }
    return {
      h: 290, go: "▶ ปล่อยห่วง",
      judge: J.g1,
      begin: function (lv, v, R) { return { t: 0, off: [0, 0], vel: [0, 0], R: R }; },
      step: function (A, dt) {
        var R = A.R, a = [R.x * 14, -R.y * 14], i, n = 4;
        for (i = 0; i < n; i++) {
          A.vel[0] += (a[0] - 0.9 * A.vel[0]) * dt / n; A.vel[1] += (a[1] - 0.9 * A.vel[1]) * dt / n;
          A.off[0] += A.vel[0] * dt / n; A.off[1] += A.vel[1] * dt / n;
        }
        var L = Math.hypot(A.off[0], A.off[1]);
        if (L > 56) { A.off[0] *= 56 / L; A.off[1] *= 56 / L; A.vel = [0, 0]; }
        A.t += dt; return A.t > 2.6;
      },
      draw: function (lv, v, A) {
        var R = A ? A.R : J.g1(lv, v), off = A ? A.off : [0, 0], rc = [RC[0] + off[0], RC[1] + off[1]], fs = forces(lv, v), o = bg(290, "#F4FBEA"), ks = [], labs = [];
        var net = R.r > lv.tol, nu = R.r > 1e-6 ? [R.x / R.r, R.y / R.r] : [0, 0];
        fs.forEach(function (f, j) {
          if (f.m <= 0) return;
          var ux = Math.cos(f.a * D2R), uy = -Math.sin(f.a * D2R), kx = cl(RC[0] + ux * RR[0], 34, 306), ky = cl(RC[1] + uy * RR[1] + 22, 96, 250);
          var side = ux > 0 ? 1 : -1, hx = kx - side * 8, hy = ky - 22, align = Math.cos(f.a * D2R) * nu[0] + Math.sin(f.a * D2R) * nu[1];
          var mood = !A ? "happy" : (!net ? "cheer" : align > 0.2 ? "cheer" : "worry");
          o += ln(rc[0], rc[1], hx, hy, "#A16207", 3.4);
          ks.push(kid(kx, ky, { s: 0.62, shirt: KC[j % 5], pose: "pull", arm: A && !net ? "cheer" : "pull", flip: ux > 0, rot: side * 6 - (A && net && align < -.2 ? side * 14 : 0), mood: mood, girl: j % 2 === 1, bob: !A }));
          var len = Math.min(f.m * K, 62), ex = rc[0] + ux * (len + 14), ey = rc[1] + uy * (len + 14);
          o += arrow(rc[0] + ux * 14, rc[1] + uy * 14, ex, ey, KC[j % 5], 3.6);
          var lx = cl(kx, 30, 310), ly = ky - 56;
          labs.forEach(function (q) { if (Math.abs(q[0] - lx) < 64 && Math.abs(q[1] - ly) < 16) ly = q[1] - 17; }); labs.push([lx, ly]);
          o += txtH(lx, ly, "F" + "₁₂₃₄"[j] + " " + num(f.m, 1) + " N", 12, KC[j % 5] === "#FBBF24" ? "#B45309" : "#334155", "middle", 500);
        });
        o += ks.join("") + '<circle cx="' + f1(rc[0]) + '" cy="' + f1(rc[1]) + '" r="13" fill="#FDE68A" stroke="' + INK + '" stroke-width="2.6"/><circle cx="' + f1(rc[0]) + '" cy="' + f1(rc[1]) + '" r="5" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>';
        o += txt(170, 280, R.r <= lv.tol ? "แรงลัพธ์ ΣF ≈ 0  ห่วงจะอยู่นิ่ง" : "แรงลัพธ์ ΣF = " + num(R.r, 1) + " N ห่วงจะเคลื่อนที่", 14, R.r <= lv.tol ? CN : CR, "middle", 500);
        return o;
      },
      fail: function (lv, v, R, tries) {
        var s = "ห่วงถูกดึงไปทางที่แรงชนะ ΣF = " + num(R.r, 1) + " N แรงที่ขาดไปคือแรงสวนทางกับแรงลัพธ์ ลองปรับคนที่ " + (lv.F.length + 1) + " ให้ดึงสวนทางกับแรงรวมของคนอื่น";
        if (tries >= 3) s += " (ต้องการประมาณ " + num(Math.round(R.needM), 0) + " N ที่ทิศราว " + num(Math.round(R.needA / 5) * 5, 0) + "°)";
        return s;
      },
      praise: function () { return "ยอดเยี่ยม! แรงทุกแรงหักล้างกันพอดี (ΣF ≈ 0) ห่วงจึงอยู่นิ่ง และทุกคนดีใจ"; }
    };
  })();

  /* ---- 2. moment: door with a return spring / torque wrench ---- */
  D[2] = (function () {
    var O = [40, 222], PSIMAX = 100 * D2R, LP = 200;
    function vv(lv, v) { var o = {}, k; for (k in lv.fix) o[k] = lv.fix[k]; for (k in v) o[k] = v[k]; return o; }
    return {
      h: 262, go: "▶ ปล่อยมือ",
      judge: function (lv, v) { return J.g2(lv, vv(lv, v)); },
      begin: function (lv, v, R) { var c = 2 * 0.45 * Math.sqrt(lv.k * (lv.I || 1)); return { t: 0, psi: 0, w: 0, c: c, hit: false, R: R, eq: cl(R.M / lv.k, 0, PSIMAX) }; },
      step: function (A, dt, lv) {
        var i, n = 8, I = lv.I || 1;
        for (i = 0; i < n; i++) {
          var a = (A.R.M - lv.k * A.psi - A.c * A.w) / I;
          A.w += a * dt / n; A.psi += A.w * dt / n;
          if (A.psi < 0) { A.psi = 0; A.w = 0; }
          if (A.psi > PSIMAX) { A.psi = PSIMAX; if (A.w > 1) A.hit = true; A.w = 0; }
        }
        A.t += dt; return A.t > 5 || (A.t > 1 && Math.abs(A.w) < 0.04 && Math.abs(A.psi - A.eq) < 0.012);
      },
      draw: function (lv, v, A) {
        var x = vv(lv, v), R = A ? A.R : J.g2(lv, x), psi = A ? A.psi : 0, door = lv.mode === "door", k = LP / lv.L, o = bg(262, "#F8FAFC"), d = [Math.cos(psi), -Math.sin(psi)];
        var psi0 = lv.M0 / lv.k, tolp = lv.tol / lv.k, E = [O[0] + LP * d[0], O[1] + LP * d[1]], i, p;
        // target sector (green) and its centre line
        var a0 = psi0 - tolp, a1 = psi0 + tolp, pts = [];
        for (i = 0; i <= 10; i++) { var a = a0 + (a1 - a0) * i / 10; pts.push((i ? "L" : "M") + f1(O[0] + (LP + 20) * Math.cos(a)) + " " + f1(O[1] - (LP + 20) * Math.sin(a))); }
        o += '<path d="' + pts.join("") + '" fill="none" stroke="#34D399" stroke-width="9" stroke-linecap="round" opacity=".75"/>' + ln(O[0], O[1], O[0] + (LP + 10) * Math.cos(psi0), O[1] - (LP + 10) * Math.sin(psi0), "#34D399", 2, "5 5");
        o += txt(Math.min(O[0] + (LP + 26) * Math.cos(psi0) + 6, 300), O[1] - (LP + 26) * Math.sin(psi0) + 4, "เป้าหมาย", 11.5, "#059669", "start", 500);
        o += ln(O[0], O[1], O[0] + LP + 10, O[1], "#CBD5E1", 1.6, "4 4") + ln(O[0], O[1], O[0] + (LP + 12) * Math.cos(PSIMAX), O[1] - (LP + 12) * Math.sin(PSIMAX), CR, 2.4, "2 5");
        if (door) o += rbox(34, 184, 10, 76, "#94A3B8", 2) + ln(O[0], O[1], E[0], E[1], INK, 16) + ln(O[0], O[1], E[0], E[1], "#FCD34D", 12) + dot(O[0], O[1], 6, "#475569");
        else {
          o += ln(O[0], O[1], E[0], E[1], INK, 14) + ln(O[0], O[1], E[0], E[1], "#CBD5E1", 10);
          var hx = ""; for (i = 0; i < 6; i++) hx += (i ? "L" : "M") + f1(O[0] + 17 * Math.cos(i * Math.PI / 3)) + " " + f1(O[1] + 17 * Math.sin(i * Math.PI / 3));
          o += '<path d="' + hx + 'Z" fill="#94A3B8" stroke="' + INK + '" stroke-width="2.4"/>' + dot(O[0], O[1], 5, "#475569");
        }
        var pp = [O[0] + x.r * k * d[0], O[1] + x.r * k * d[1]], fa = psi + x.phi * D2R, fd = [Math.cos(fa), -Math.sin(fa)], len = 22 + x.F * 1.1;
        len = Math.min(len, 85);
        var kp = [cl(pp[0] - fd[0] * (len + 26), 24, 316), cl(pp[1] - fd[1] * (len + 26) + 24, 84, 256)];
        var mood = A ? (A.hit ? "wow" : R.ok ? "cheer" : "worry") : "happy";
        o += kid(kp[0], kp[1], { s: 0.62, shirt: "#F87171", pose: "push", arm: A && R.ok ? "cheer" : "push", flip: fd[0] < 0, mood: mood, bob: !A });
        o += arrow(pp[0], pp[1], pp[0] + fd[0] * len, pp[1] + fd[1] * len, CF, 4.6) + dot(pp[0], pp[1], 5, CF);
        o += txtH(cl(pp[0] + fd[0] * (len + 14), 30, 312), cl(pp[1] + fd[1] * (len + 14) + 4, 40, 236), "F " + num(x.F, 1) + " N", 12.5, CF, "middle", 500);
        o += txt(O[0] - 4, 256, door ? "บานพับ O" : "น็อต O", 12, "#475569", "start");
        o += txt(332, 18, "M = F·r·sinφ = " + num(R.M, 2) + " N·m" + (A ? "  เปิด " + num(psi / D2R, 0) + "°" : ""), 13.5, CW, "end", 500);
        o += txt(332, 256, door ? "ผังมองจากด้านบน" : "ประแจมองจากด้านบน", 11, MUT, "end");
        return o;
      },
      fail: function (lv, v, R) {
        var x = vv(lv, v), tg = num(lv.M0 / lv.k / D2R, 0);
        if (R.over) return "ใช้แรงเกิน " + lv.Fmax + " N ช่างออกแรงได้ไม่เกินนี้ ลองจับประแจให้ไกลขึ้นแทน (r มากขึ้น) แล้วดึงตั้งฉากกับประแจ";
        if (R.small) return (lv.mode === "door" ? "ประตูเปิดแค่ " + num(R.psi / D2R, 0) + "° ยังไม่ถึงเป้า " : "เข็มยังต่ำกว่าเป้า ") + "โมเมนต์ M = " + num(R.M, 2) + " N·m น้อยไป ลองเพิ่มระยะ r หรือทำให้แรงตั้งฉากกับคานมากขึ้น (φ ใกล้ 90°)";
        return (lv.mode === "door" ? "ประตูเปิดกว้างเกินเป้าไปที่ " + num(Math.min(R.psi, PSIMAX) / D2R, 0) + "° " : "เข็มเกินเป้าไปแล้ว ") + "โมเมนต์ M = " + num(R.M, 2) + " N·m มากไป ลองลดระยะ r หรือผลักเฉียงเพื่อลด sinφ";
      },
      praise: function (lv) { return lv.mode === "door" ? "พอดีเลย! ประตูเปิดตรงเป้า สปริงดันกลับสมดุลกับโมเมนต์ที่ผลักพอดี" : "เข็มอยู่ในช่วงเขียว ขันได้ 12 N·m พอดี!"; }
    };
  })();

  /* ---- 3. seesaw ---- */
  D[3] = (function () {
    var X0 = 20, BY = 150, FLR = 236;
    function beamI(lv, v, R) {
      var I = lv.mb > 0 ? lv.mb * (lv.L * lv.L / 12 + Math.pow(lv.L / 2 - lv.p, 2)) : 0;
      lv.fixed.forEach(function (f) { I += f.m * Math.pow(f.x - lv.p, 2); });
      return I + R.m * Math.pow(v.x - lv.p, 2) + 1;
    }
    return {
      h: 268, go: "▶ ปล่อยกระดาน", pick: function (lv) { return lv.pick.map(function (q, i) { return [i, q.m + " kg"]; }); }, pickLabel: "เลือกเด็กด้านขวา",
      judge: J.g3,
      begin: function (lv, v, R) { return { t: 0, th: 0, w: 0, R: R, I: beamI(lv, v, R), mx: 14 * D2R }; },
      step: function (A, dt) {
        var i, n = 8;
        for (i = 0; i < n; i++) {
          var tau = A.R.ok ? 0 : G * A.R.net, a = tau / A.I * Math.cos(A.th) - 1.6 * A.w;
          A.w += a * dt / n; A.th += A.w * dt / n;
          if (Math.abs(A.th) >= A.mx) { A.th = A.th > 0 ? A.mx : -A.mx; A.w = Math.abs(A.w) > 0.4 ? -A.w * 0.25 : 0; }
        }
        A.t += dt; return A.t > 5 || (A.t > 1.4 && Math.abs(A.w) < 0.03 && (A.R.ok || Math.abs(A.th) >= A.mx - 0.002));
      },
      draw: function (lv, v, A) {
        var R = J.g3(lv, v), k = 300 / lv.L, px0 = X0 + lv.p * k, th = A ? A.th : 0, c = Math.cos(th), s = Math.sin(th), o = bg(268, "#F0F9FF"), i;
        var P = function (x) { var dx = (x - lv.p) * k; return [px0 + dx * c, BY + dx * s]; };
        o += rbox(0, FLR, 340, 32, "#BBF7D0", 0) + ln(0, FLR, 340, FLR, INK, 2);
        o += '<path d="M' + f1(px0) + " " + (BY + 6) + "L" + f1(px0 - 24) + " " + FLR + "L" + f1(px0 + 24) + " " + FLR + 'Z" fill="#CBD5E1" stroke="' + INK + '" stroke-width="2"/>';
        if (!A) o += rbox(X0 - 8, BY + 8, 16, FLR - BY - 8, "#E7D3B5", 2) + rbox(X0 + 300 - 8, BY + 8, 16, FLR - BY - 8, "#E7D3B5", 2);
        var a = P(0), b = P(lv.L);
        o += ln(a[0], a[1], b[0], b[1], INK, 15) + ln(a[0], a[1], b[0], b[1], "#FCD34D", 11) + dot(px0, BY, 5, INK);
        if (lv.mb > 0) { var cm = P(lv.L / 2); o += arrow(cm[0], cm[1] + 8, cm[0], cm[1] + 8 + 30, CW, 3) + txt(cm[0] + 6, cm[1] + 44, "คาน " + lv.mb + " kg", 11.5, CW, "middle", 500); }
        var all = lv.fixed.map(function (f, j) { return { m: f.m, x: f.x, c: KC[(j * 2) % 5] }; }); all.push({ m: R.m, x: v.x, c: "#60A5FA" });
        var happy = A && R.ok && A.t > 0.6, mood, labs = [];
        all.forEach(function (q, j) {
          var pp = P(q.x), sc = 0.5 + 0.1 * cl((q.m - 10) / 70, 0, 1), side = q.x < lv.p ? 1 : -1, up = (q.x < lv.p) === (th > 0) && Math.abs(th) > 0.08;
          mood = !A ? "happy" : happy ? "cheer" : up ? "worry" : "happy";
          var hh = 24 * sc, off = 8 - hh, ox = pp[0] + off * s, oy = pp[1] - off * c;
          o += kid(ox, oy, { s: sc, shirt: q.c, pose: "sit", arm: happy ? "cheer" : "sit", flip: side < 0, rot: th / D2R * 0.5, mood: mood, girl: j === 1, bob: !A });
          var ly = pp[1] - 24 * sc * 2.8 - 6; labs.forEach(function (z) { if (Math.abs(z[0] - pp[0]) < 44 && Math.abs(z[1] - ly) < 15) ly = z[1] - 16; }); labs.push([pp[0], ly]);
          o += txtH(pp[0], ly, num(q.m, 0) + " kg", 11.5, "#334155", "middle", 500);
        });
        o += txt(170, 20, "โมเมนต์ซ้าย " + num(R.left * G, 0) + "  |  ขวา " + num(R.right * G, 0) + " N·m", 13.5, R.ok ? CN : CR, "middle", 500);
        o += txt(px0, FLR + 20, "จุดหมุน", 11.5, "#475569", "middle", 500);
        return o;
      },
      fail: function (lv, v, R) {
        return (R.net > 0 ? "ด้านขวาจม โมเมนต์ขวา " + num(R.right * G, 0) + " N·m มากกว่าซ้าย " + num(R.left * G, 0) + " N·m ลองเลื่อนเด็กด้านขวาเข้าใกล้จุดหมุน" : "ด้านซ้ายจม โมเมนต์ซ้าย " + num(R.left * G, 0) + " N·m มากกว่าขวา " + num(R.right * G, 0) + " N·m ลองเลื่อนเด็กด้านขวาให้ไกลจุดหมุนขึ้น หรือเลือกเด็กที่หนักกว่า") + " (ผลต่าง " + num(Math.abs(R.net) * G, 0) + " N·m)";
      },
      praise: function () { return "กระดานหกสมดุล! โมเมนต์ซ้ายเท่ากับขวา ทั้งสองคนยกแขนดีใจ"; }
    };
  })();

  /* ---- 4. ropes: lamp, rope limits ---- */
  D[4] = (function () {
    var CY = 26, BXC = 170, SC = 100;
    function geo(lv, v, R) {
      var al = R.al * D2R, be = R.be * D2R;
      if (lv.mode === "two") {
        var xl = BXC - lv.span * SC / 2, xr = BXC + lv.span * SC / 2, dep = (xr - xl) / (1 / Math.tan(al) + 1 / Math.tan(be)), bx = xl + dep / Math.tan(al);
        return { a1: [xl, CY], a2: [xr, CY], b: [bx, CY + dep] };
      }
      var th = v.th * D2R, Lr = 190, an = [110, CY];
      return { a1: an, a2: null, b: [an[0] + Lr * Math.sin(th), CY + Lr * Math.cos(th)] };
    }
    function vv(lv, v) { var o = {}, k; for (k in lv.fix) o[k] = lv.fix[k]; for (k in v) o[k] = v[k]; return o; }
    return {
      h: 320, go: "▶ ปล่อยโคม",
      judge: function (lv, v) { return J.g4(lv, vv(lv, v)); },
      begin: function (lv, v, R) {
        var x = vv(lv, v), g = geo(lv, x, R), mode = (R.o1 || R.o2) ? ((R.o1 && R.o2) || lv.mode === "side" ? "free" : "swing") : "sway", A = { t: 0, R: R, g: g, mode: mode, pos: g.b.slice(), vy: 0, rot: 0, phi: 0, w: 0 };
        if (mode === "swing") { var piv = R.o1 ? g.a2 : g.a1; A.piv = piv; A.Lr = Math.hypot(g.b[0] - piv[0], g.b[1] - piv[1]); A.phi = Math.atan2(g.b[0] - piv[0], g.b[1] - piv[1]); }
        return A;
      },
      step: function (A, dt) {
        var i, n = 6;
        if (A.mode === "sway") { A.rot = 7 * Math.sin(5.5 * A.t) * Math.exp(-1.5 * A.t); A.t += dt; return A.t > 2.4; }
        if (A.mode === "free") {
          for (i = 0; i < n; i++) { A.vy += 900 * dt / n; A.pos[1] += A.vy * dt / n; if (A.pos[1] > 252) { A.pos[1] = 252; A.vy = Math.abs(A.vy) > 160 ? -A.vy * 0.28 : 0; } }
          A.t += dt; return A.t > 2.4;
        }
        for (i = 0; i < n; i++) { var a = -(700 / A.Lr) * Math.sin(A.phi) - 0.9 * A.w; A.w += a * dt / n; A.phi += A.w * dt / n; }
        A.pos = [A.piv[0] + A.Lr * Math.sin(A.phi), Math.min(A.piv[1] + A.Lr * Math.cos(A.phi), 256)];
        A.t += dt; return A.t > 3.4;
      },
      draw: function (lv, v, A) {
        var x = vv(lv, v), R = A ? A.R : J.g4(lv, x), g = A ? A.g : geo(lv, x, R), o = bg(320, "#FFF7ED"), b = A ? A.pos : g.b, two = lv.mode === "two", mx = Math.max(R.T1, R.T2), snap = A && (A.mode !== "sway");
        o += rbox(6, 12, 328, 14, "#CBD5E1", 0) + ln(0, 290, 340, 290, INK, 2);
        if (lv.depthMax != null) { var yl = CY + lv.depthMax * SC; o += ln(14, yl, 326, yl, CR, 1.6, "6 5") + txt(326, yl - 5, "ลึกสุดที่ยอมได้", 11, CR, "end", 500); }
        function rope(an, Tv, over) {
          var dx = b[0] - an[0], dy = b[1] - an[1], col = over ? CR : "#64748B";
          if (snap && over) { return ln(an[0], an[1], an[0] + dx * .32, an[1] + dy * .32, col, 3) + ln(an[0] + dx * .32, an[1] + dy * .32, an[0] + dx * .32 + 6, an[1] + dy * .32 + 7, col, 2) + ln(b[0], b[1], b[0] - dx * .12, b[1] - dy * .12, col, 3, "3 4") + dot(an[0], an[1], 5, "#475569"); }
          return ln(an[0], an[1], b[0], b[1], col, 3, over ? "7 5" : null) + dot(an[0], an[1], 5, "#475569") + (function () { var mx = an[0] + dx * .5, left = dx < 0 || mx > 262; return txtH(mx + (left ? -6 : 6), Math.max(an[1] + dy * .5 + 4, 64), num(Tv, 1) + " N", 12, over ? CR : "#334155", left ? "end" : "start", 500); })();
        }
        o += rope(g.a1, R.T1, R.o1);
        if (two) o += rope(g.a2, R.T2, R.o2);
        else {
          var kx = 300, ky = Math.min(b[1] + 26, 262), len = kx - b[0] - 22;
          o += rbox(kx - 24, ky, 48, 290 - ky, "#E7D3B5", 3) + ln(b[0] + 8, b[1] + 18, kx - 14, b[1] + 18, "#A16207", 3) + arrow(b[0] + 8, b[1] + 18, b[0] + 8 + Math.min(R.P * 1.2, len), b[1] + 18, CT, 3.6);
          o += txtH(Math.min(b[0] + 20, 282), b[1] + 38, "P " + num(R.P, 1) + " N", 12, CT, "start", 500);
          o += kid(kx, ky, { s: 0.7, shirt: "#34D399", pose: "pull", flip: true, mood: snap ? "wow" : "happy", bob: !A });
        }
        o += lampShape(b[0], b[1], A ? (A.mode === "sway" ? A.rot : 0) : 0, 1);
        o += arrow(b[0], b[1] + 40, b[0], b[1] + 40 + Math.min(R.W * 0.8, 60), CW, 3) + txtH(b[0] + 8, Math.min(b[1] + 48 + Math.min(R.W * 0.8, 60) / 2, 280), "W " + num(R.W, 0) + " N", 12, CW, "start", 500);
        if (two) {
          var kx2 = 170, fl2 = true;
          if (snap) { var pvx = A.piv ? A.piv[0] : 310; kx2 = pvx > 170 ? 40 : 300; fl2 = pvx > 170 ? false : true; }
          o += kid(kx2, 290, { s: 0.62, shirt: "#34D399", flip: fl2, pose: "stand", arm: snap ? "fall" : "stand", mood: snap ? "wow" : (R.ok ? "happy" : "worry"), bob: !A });
        }
        o += rbox(6, 296, 328, 20, "#fff", 8) + txt(170, 311, two ? "T₁ " + num(R.T1, 1) + " N   T₂ " + num(R.T2, 1) + " N  (ทนได้ " + lv.Tmax + " N)" : "T " + num(R.T1, 1) + " N (ทนได้ " + lv.Tmax + " N)", 12.5, (R.o1 || R.o2) ? CR : CN, "middle", 500);
        return o;
      },
      fail: function (lv, v, R) {
        var s = "";
        if (R.o1 || R.o2) {
          s = "เชือก" + (lv.mode === "side" ? "หลัก" : R.o1 && R.o2 ? "ทั้งสองเส้น" : R.o1 ? "ซ้าย" : "ขวา") + "ขาด! แรงดึง " + num(Math.max(R.T1, R.T2), 1) + " N เกินขีดจำกัด " + lv.Tmax + " N";
          s += lv.mode === "two" ? " เชือกที่เกือบแนวนอนต้องดึงแรงมากเพื่อรับน้ำหนัก ลองเพิ่มมุมให้ชันขึ้น" : " ดึงข้างมากเกินไป ลองลดมุม θ ลง";
        } else if (R.deep) s = "เชือกไม่ขาด แต่โคมห้อยต่ำเกินกำหนด (" + num(R.depth, 2) + " m เกิน " + lv.depthMax + " m) ลองลดมุมให้เชือกแบนขึ้นเล็กน้อย";
        else if (R.weak) s = "เชือกไม่ขาด แต่แรงดึงข้าง P = " + num(R.P, 1) + " N ยังไม่ถึง " + lv.Pmin + " N ลองเพิ่มมุม θ ขึ้นอีกหน่อย";
        return s;
      },
      praise: function (lv, R) { return "เชือกปลอดภัย! โคมแกว่งนิด ๆ แล้วนิ่ง แรงดึงสูงสุด " + num(Math.max(R.T1, R.T2), 1) + " N ไม่เกินขีดจำกัด"; }
    };
  })();

  /* ---- 5. ladder: climb without slipping ---- */
  D[5] = (function () {
    var FL = 262, WX = 300;
    function vv(lv, v) { var o = {}, k; for (k in lv.fix) o[k] = lv.fix[k]; for (k in v) o[k] = v[k]; return o; }
    function Lpx(th) { var s = Math.sin(th * D2R), c = Math.cos(th * D2R); return Math.min(205 / s, 190 / c, 240); }
    return {
      h: 300, go: "▶ ให้เด็กปีน",
      judge: function (lv, v) { return J.g5(lv, vv(lv, v)); },
      begin: function (lv, v, R) {
        var x = vv(lv, v), A = { t: 0, s: 0, ph: 0, th: x.th, L: Lpx(x.th), R: R, mode: R.unsafe ? "refuse" : "climb", vth: 0, ts: 0, tt: 0, x: x };
        A.slipS = (!R.unsafe && R.req1 > x.mu + 1e-9) ? cl(R.smax, 0, 1) : null; return A;
      },
      step: function (A, dt) {
        A.t += dt;
        if (A.mode === "refuse") return A.t > 2;
        if (A.mode === "climb") {
          A.s = Math.min(1, A.s + dt * 0.26); A.ph += dt * 1.6;
          if (A.slipS != null && A.s >= A.slipS) { A.mode = "slip"; A.s = A.slipS; }
          else if (A.s >= 1) A.mode = "top";
        } else if (A.mode === "slip") {
          A.ts += dt; A.vth += 1.8 * dt; A.th = Math.max(10, A.th - A.vth * dt / D2R); return A.ts > 1.5 || A.th <= 10;
        } else { A.tt += dt; return A.tt > 1.4; }
        return false;
      },
      draw: function (lv, v, A) {
        var x = A ? A.x : vv(lv, v), R = A ? A.R : J.g5(lv, x), th = A ? A.th : x.th, Lp = A ? A.L : Lpx(x.th), o = bg(300, "#F5F8FF"), c = Math.cos(th * D2R), s = Math.sin(th * D2R);
        var fx = WX - Lp * c, tx = WX, ty = FL - Lp * s, i;
        o += rbox(WX, 20, 40, FL - 20, "#E5E7EB", 0) + ln(WX, 20, WX, FL, INK, 2.4) + rbox(0, FL, 340, 38, "#E7D3B5", 0) + ln(0, FL, 340, FL, INK, 2.4);
        o += rbox(6, FL - 8, 70, 8, "#FDA4AF", 4) + txt(41, FL + 16, "เบาะนุ่ม", 11, "#9F1239", "middle", 500);
        o += ln(fx, FL, tx, ty, INK, 9) + ln(fx, FL, tx, ty, "#FBBF24", 5.5);
        for (i = 1; i < 12; i++) { var q = i / 12, rx = fx + (tx - fx) * q, ry = FL + (ty - FL) * q; o += ln(rx - s * 5, ry - c * 5, rx + s * 5, ry + c * 5, INK, 1.6); }
        o += dot(fx, FL, 5, INK);
        var sp = A ? A.s : 0, kx = fx + (tx - fx) * sp - 6, ky = FL + (ty - FL) * sp, mood = "happy", pose = "stand", arm = "stand";
        if (A) { if (A.mode === "climb") { pose = "climb"; arm = "climb"; } else if (A.mode === "top") { pose = "climb"; arm = "cheer"; mood = "cheer"; } else if (A.mode === "slip") { pose = "climb"; arm = "fall"; mood = "wow"; } else { mood = "worry"; arm = "stand"; } }
        var shake = A && A.mode === "refuse" ? Math.sin(A.t * 22) * 3 : 0;
        if (!A) { kx = fx - 36; ky = FL; }
        o += kid(kx + shake, ky, { s: 0.55, shirt: "#F87171", pose: pose, arm: arm, ph: A ? A.ph : 0, rot: A && A.mode !== "refuse" ? 90 - th : 0, mood: A && A.mode === "slip" ? "wow" : mood, bob: !A });
        o += txt(170, 20, "พื้นมี μ = " + num(x.mu, 2) + "   ที่ยอดต้องมี μ ≥ " + num(R.req1, 2), 13, R.req1 <= x.mu + 1e-9 ? CN : CR, "middle", 500);
        o += txt(170, 38, "มุม " + num(th, 0) + "°  เท้าบันไดห่างผนัง " + num(lv.L * c, 2) + " m" + (lv.dmin != null ? " (ต้อง ≥ " + lv.dmin + ")" : ""), 12, MUT, "middle");
        if (A && A.mode === "refuse") o += txtH(170, 150, "ชันเกินไป เสี่ยงล้มหงาย!", 15, CR, "middle", 500);
        return o;
      },
      fail: function (lv, v, R, tries, A) {
        var x = vv(lv, v);
        if (R.unsafe) return "ชันเกินกฎความปลอดภัย เท้าบันไดห่างผนังแค่ " + num(R.foot, 2) + " m (ต้องอย่างน้อย " + lv.dmin + " m) ลองลดมุมลงนิดหน่อย แต่ต้องไม่ลดจนไถล";
        var pct = Math.round(cl(R.smax, 0, 1) * 100);
        return "บันไดไถลตอนเด็กปีนไปได้ราว " + pct + "% ของความยาว ตรงนั้น μ ที่ต้องมีเกิน " + num(x.mu, 2) + " ของพื้น " + (lv.fix && lv.fix.th != null ? "ลองเลือกพื้นที่ฝืดขึ้น" : "ลองทำให้บันไดชันขึ้น (มุมมากขึ้น) ผนังจะดันออกน้อยลง");
      },
      praise: function (lv, R) { return "ขึ้นถึงยอดแล้ว! ตลอดทางแรงเสียดทานของพื้นมากพอ (ที่ยอดต้อง μ ≥ " + num(R.req1, 2) + ")"; }
    };
  })();

  /* ---- 6. crate on a slowly rising ramp ---- */
  D[6] = (function () {
    var O = [46, 262], SC = 1.7, A0 = 150;
    function th0(lv, v) { return v.th != null ? v.th : lv.th; }
    return {
      h: 300, go: "▶ ยกทางลาด",
      judge: J.g6,
      begin: function (lv, v, R) { return { t: 0, ramp: 0, state: "up", phi: 0, w: 0.3, sl: 0, sv: 0, th: R.th, R: R, ts: 0 }; },
      step: function (A, dt, lv) {
        A.t += dt; var R = A.R;
        if (A.state === "up") {
          A.ramp = Math.min(A.th, A.ramp + 11 * dt);
          if (A.ramp > R.crit) A.state = R.tipFirst ? "tip" : "slide";
          else if (A.ramp >= A.th) { A.state = "hold"; }
        } else if (A.state === "hold") { A.ts += dt; return A.ts > 1.3; }
        else if (A.state === "tip") { A.w += 9 * dt; A.phi += A.w * dt; if (A.phi >= Math.PI / 2) { A.phi = Math.PI / 2; A.state = "fallen"; A.ts = 0; } }
        else if (A.state === "slide") {
          var t = A.ramp * D2R; A.sv += Math.max(40, 650 * (Math.sin(t) - lv.mu * Math.cos(t))) * dt; A.sl += A.sv * dt; if (A.sl >= 88) { A.sl = 88; A.state = "fallen"; A.ts = 0; }
        } else { A.ts += dt; return A.ts > 1; }
        if (A.state === "tip" || A.state === "slide") A.ramp = Math.min(A.th, A.ramp + 11 * dt);
        return false;
      },
      draw: function (lv, v, A) {
        var R = A ? A.R : J.g6(lv, v), th = A ? A.ramp : 0, c = Math.cos(th * D2R), s = Math.sin(th * D2R), o = bg(300, "#FFFBEB");
        var wp = lv.w * SC, hp = lv.H * SC, hc = R.hc * SC, a = A0 - (A ? A.sl : 0), phi = A ? A.phi : 0;
        var T = function (u, w) { return [O[0] + u * c - w * s, O[1] - u * s - w * c]; };
        var P1 = T(280, 0);
        o += '<path d="M' + O[0] + " " + O[1] + "L" + f1(P1[0]) + " " + f1(P1[1]) + "L" + f1(P1[0]) + " 296L" + O[0] + ' 296Z" fill="#E7D3B5" stroke="none"/>' + ln(O[0], O[1], P1[0], P1[1], INK, 2.6);
        function Q(du, dv) { var rx = du * Math.cos(phi) - dv * Math.sin(phi), rv = du * Math.sin(phi) + dv * Math.cos(phi); return T(a + rx, rv); }
        var pts = [Q(0, 0), Q(wp, 0), Q(wp, hp), Q(0, hp)], cg = Q(wp / 2, hc);
        o += '<path d="M' + pts.map(function (p) { return f1(p[0]) + " " + f1(p[1]); }).join("L") + 'Z" fill="#FDE68A" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
        if (phi === 0) {
          var us = (cg[0] - O[0]) / c, foot = [cg[0], O[1] - us * s], out = us < a - 0.5 || us > a + wp + .5;
          o += ln(pts[0][0], pts[0][1], pts[1][0], pts[1][1], CN, 5) + ln(cg[0], cg[1], foot[0], foot[1], out ? CR : CN, 2.4, "6 5") + dot(foot[0], foot[1], 6, out ? CR : CN);
          o += arrow(cg[0], cg[1], cg[0], cg[1] + 34, CW, 3.2) + txtH(cg[0] + 8, cg[1] + 34, "W", 12.5, CW, "start", 500);
        }
        o += ln(cg[0] - 7, cg[1] - 7, cg[0] + 7, cg[1] + 7, CR, 3.2) + ln(cg[0] - 7, cg[1] + 7, cg[0] + 7, cg[1] - 7, CR, 3.2) + txtH(cg[0] - 10, cg[1] - 10, "CG", 12, CR, "end", 500);
        var near = A && (A.state === "hold" || A.state === "up") && A.ramp > R.crit - 4, mood = !A ? "happy" : (A.state === "tip" || A.state === "slide" || A.state === "fallen") ? "wow" : near ? "worry" : (A.state === "hold" && R.ok ? "cheer" : "happy");
        o += kid(318, 296, { s: 0.55, shirt: "#34D399", flip: true, pose: "stand", arm: mood === "wow" ? "fall" : mood === "cheer" ? "cheer" : "stand", mood: mood, bob: !A });
        o += txt(170, 20, "มุมทางลาด θ = " + num(A ? A.ramp : th0(lv, v), 1) + "°", 14, CW, "middle", 500);
        return o;
      },
      fail: function (lv, v, R, tries) {
        var cr = tries >= 4 ? " (มุมวิกฤตอยู่ราว " + num(Math.floor(R.crit), 0) + "° ถึง " + num(Math.ceil(R.crit), 0) + "°)" : "";
        if (!R.holds) return (R.tipFirst ? "ลังล้ม! เส้นดิ่งจาก CG ตกพ้นฐาน (มุมเกิน tan⁻¹((w/2)/h))" : "ลังไถลลงก่อน! แรงเสียดทานไม่พอ (มุมเกิน tan⁻¹μ)") + " ลองลด" + (lv.kind === "load" ? "ความสูง CG" : "มุมลงอีกหน่อย") + cr;
        if (lv.kind === "load") return "ลังนิ่งสบาย แต่ CG ต่ำไป (" + num(R.hc, 0) + " cm) ยังไม่ถึง " + lv.hcMin + " cm ลองยก CG ให้สูงขึ้นอีก แต่อย่าให้ล้ม";
        return "ลังยังนิ่งสบาย ๆ แต่ยังไม่เกือบ" + (R.tipFirst ? "ล้ม" : "ไถล") + " ลองเพิ่มมุมอีกหน่อย (ต้องอยู่ในช่วง " + lv.band + "° ก่อนถึงมุมวิกฤต)" + cr;
      },
      praise: function (lv, R) { return lv.kind === "load" ? "เยี่ยม! CG สูง " + num(R.hc, 0) + " cm แต่ยังไม่ล้ม (มุมล้มของลังนี้ " + num(R.thc, 1) + "° มากกว่า 25°)" : (R.tipFirst ? "เกือบล้มแต่ไม่ล้ม! เด็กลุ้นสุด ๆ มุมที่ลังเริ่มล้มคือ " : "เกือบไถลแต่ไม่ไถล! ลังนี้ไถลก่อนล้ม มุมที่เริ่มไถล (tanθ = μ) คือ ") + num(R.crit, 1) + "°"; }
    };
  })();

  /* ---- 7. couple: steering wheel ---- */
  D[7] = (function () {
    var WC = [170, 150], PXM = 220;
    function vv(lv, v) { var o = {}, k; for (k in lv.fix) o[k] = lv.fix[k]; for (k in v) o[k] = v[k]; return o; }
    return {
      h: 290, go: "▶ ปล่อยหมุน",
      judge: function (lv, v) { return J.g7(lv, vv(lv, v)); },
      begin: function (lv, v, R) { return { t: 0, rot: 0, w: 0, off: 0, vx: 0, R: R }; },
      step: function (A, dt) {
        var i, n = 4;
        for (i = 0; i < n; i++) { A.w += (A.R.M - 0.8 * A.w) / 0.5 * dt / n; A.rot += A.w * dt / n; A.vx += (-A.R.netS * 28 - 0.9 * A.vx) * dt / n; A.off += A.vx * dt / n; }
        if (Math.abs(A.off) > 40) { A.off = A.off > 0 ? 40 : -40; A.vx = 0; }
        A.t += dt; return A.t > 2.6;
      },
      draw: function (lv, v, A) {
        var x = vv(lv, v), R = A ? A.R : J.g7(lv, x), k = x.k / 100, rr = cl(24 + x.d * 88, 26, 112), off = A ? A.off : 0, rot = A ? A.rot : 0, o = bg(290, "#FAF5FF"), i;
        var cx = WC[0], cy = WC[1] + off, e = [1, 0];
        o += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(rr) + '" fill="#FEF9C3" fill-opacity=".6" stroke="#B45309" stroke-width="8"/>';
        for (i = 0; i < 3; i++) { var sa = rot + i * Math.PI / 3; o += ln(cx - rr * Math.cos(sa), cy + rr * Math.sin(sa), cx + rr * Math.cos(sa), cy - rr * Math.sin(sa), "#B45309", 4); }
        var hub = Math.min(15, rr * 0.5 + 4), moodW = A ? (R.couple ? (R.ok ? "cheer" : "happy") : "dizzy") : "happy";
        o += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(hub) + '" fill="#FDE68A" stroke="' + INK + '" stroke-width="2.2"/>';
        o += '<circle cx="' + f1(cx - hub * .35) + '" cy="' + f1(cy - hub * .15) + '" r="1.8" fill="' + INK + '"/><circle cx="' + f1(cx + hub * .35) + '" cy="' + f1(cy - hub * .15) + '" r="1.8" fill="' + INK + '"/>';
        o += '<path d="M' + f1(cx - hub * .4) + " " + f1(cy + hub * .3) + "q" + f1(hub * .4) + " " + (moodW === "dizzy" ? -3 : 5) + " " + f1(hub * .8) + ' 0" fill="none" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round"/>';
        var ends = [[cx + rr * e[0], cy + rr * e[1], 1, CF, "F₁"], [cx - rr * e[0], cy - rr * e[1], -k, CT, "F₂"]];
        var kmood = !A ? "happy" : R.couple ? (R.ok ? "cheer" : "happy") : "wow";
        ends.forEach(function (q, j) {
          o += kid(q[0] + (j ? -18 : 18), q[1] + 24, { s: 0.62, shirt: j ? "#60A5FA" : "#F87171", flip: j === 0, pose: "stand", arm: A && R.ok ? "cheer" : "push", mood: kmood, girl: j === 1, bob: !A });
        });
        ends.forEach(function (q, j) {
          var F = x.F * (j ? k : 1), len = F > 0 ? 8 + F * 1.4 : 0, sg = j ? 1 : -1; // F1 pulls up at the right hand, F2 pulls down at the left hand
          if (len > 3) o += arrow(q[0], q[1], q[0], q[1] + sg * len, q[3], 4.4) + txtH(cl(q[0], 28, 312), cl(q[1] + sg * (len + 10) + (sg > 0 ? 8 : 0), 40, 282), q[4] + " " + num(F, 1) + " N", 12, q[3], "middle", 500);
          o += '<circle cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="8" fill="' + SKIN + '" stroke="' + INK + '" stroke-width="2"/>' + ln(q[0] + (j ? -6 : 6), q[1] + (j ? 14 : -14), q[0], q[1], j ? "#60A5FA" : "#F87171", 6);
        });
        if (R.M !== 0 && R.couple !== undefined && Math.abs(R.M) > 0.05) o += curveArrow(cx, cy, Math.max(hub + 8, rr * 0.55), 30, 330, CW, 3);
        o += txt(170, 20, "M = F·d = " + num(R.M, 2) + " N·m   ΣF = " + num(R.net, 1) + " N", 13.5, R.couple ? CW : CR, "middle", 500);
        o += txt(170, 38, "เป้าหมาย M = " + num(lv.M0, 1) + " N·m" + (lv.needK ? " และ ΣF = 0" : ""), 12, "#059669", "middle", 500);
        return o;
      },
      fail: function (lv, v, R) {
        if (!R.couple) return "แรงสองข้างไม่เท่ากัน ΣF = " + num(R.net, 1) + " N พวงมาลัยจึงเลื่อนไปด้วย (ไม่ใช่คู่ควบจริง) ลองทำให้แรงสองมือเท่ากัน (100%)";
        return (R.M < lv.M0 ? "โมเมนต์ M = " + num(R.M, 2) + " N·m น้อยไป ลองเพิ่มแรง F หรือเพิ่มระยะห่าง d" : "โมเมนต์ M = " + num(R.M, 2) + " N·m มากไป ลองลดแรง F หรือลดระยะห่าง d") + " (M = F × d)";
      },
      praise: function (lv, R) { return "ได้ M = " + num(R.M, 2) + " N·m พอดี และ ΣF = 0 จึงหมุนอยู่กับที่ ไม่เลื่อนไปไหน นั่นคือคู่ควบ"; }
    };
  })();

  /* ---- 8. kinds of equilibrium ---- */
  D[8] = (function () {
    var KAP = { bowl: 0.8, hill: -0.8, flat: 0 }, GU = 19.6, GAM = 1.1;
    function hf(sh, x) { return KAP[sh] * x * x; }
    function hp(sh, x) { return 2 * KAP[sh] * x; }
    return {
      h: 272, go: "▶ ปล่อย",
      pick: function (lv) { return lv.mode === "ball" ? [["back", "กลับมาที่เดิม"], ["away", "ไกลออกไปเรื่อย ๆ"], ["stay", "อยู่นิ่งตรงที่เขี่ย"]] : null; }, pickLabel: "ทายผล",
      pre: function (lv, v) { return lv.mode === "ball" && !v.pick ? "เลือกคำทำนายก่อน แล้วค่อยกดปล่อย" : null; },
      judge: J.g8,
      begin: function (lv, v, R) {
        var rod = lv.mode === "rod";
        return { t: 0, x: rod ? lv.phi0 * D2R : lv.x0, v: 0, R: R, tend: 0, kind: R.kind, dv: v.d };
      },
      step: function (A, dt, lv, v) {
        A.t += dt;
        if (A.t < 0.6) return false;
        var i, n = 6, rod = lv.mode === "rod";
        for (i = 0; i < n; i++) {
          var h = dt / n, a;
          if (!rod) { var s = hp(lv.shape, A.x); a = -GU * s / (1 + s * s) - GAM * A.v; }
          else a = -(G * v.d * Math.sin(A.x)) / (1 / 12 + v.d * v.d) - 1.4 * A.v;
          A.v += a * h; A.x += A.v * h;
          if (!rod && Math.abs(A.x) > 1.1) { A.x = A.x > 0 ? 1.1 : -1.1; A.v = 0; A.tend = A.tend || A.t; }
        }
        if (A.tend && A.t > A.tend + 0.7) return true;
        if (rod && Math.abs(v.d) <= 0.004 && A.t > 2.2) return true; // neutral: nothing moves, no need to wait
        var stab = rod ? v.d > 0.004 : lv.shape === "bowl";
        return A.t > 7 || (stab && A.t > 2 && Math.abs(A.x) < 0.02 && Math.abs(A.v) < 0.03);
      },
      draw: function (lv, v, A) {
        var o = bg(272, "#F0FDF4"), rod = lv.mode === "rod", R = A ? A.R : null, x = A ? A.x : (rod ? lv.phi0 * D2R : lv.x0), i, done = A && A.t > 1;
        var cheer = A && R.ok && done, wow = A && !R.ok && done;
        if (!rod) {
          var X = function (q) { return 170 + 120 * q; }, Y = function (q) { return 140 - 70 * hf(lv.shape, q); }, pts = [];
          for (i = -55; i <= 55; i++) pts.push((i === -55 ? "M" : "L") + f1(X(i / 50)) + " " + f1(Y(i / 50)));
          o += '<path d="' + pts.join("") + "L" + f1(X(1.1)) + " 262L" + f1(X(-1.1)) + ' 262Z" fill="#E7D3B5" stroke="none"/><path d="' + pts.join("") + '" fill="none" stroke="' + INK + '" stroke-width="3"/>';
          var sp = [X(x), Y(x)], tx = 120, ty = -70 * hp(lv.shape, x), L = Math.hypot(tx, ty), nx = ty / L, ny = -tx / L, bx = sp[0] + 13 * nx, by = sp[1] + 13 * ny;
          o += '<circle cx="' + f1(bx) + '" cy="' + f1(by) + '" r="13" fill="#F87171" stroke="' + INK + '" stroke-width="2.4"/>' + dot(bx - 4, by - 4, 3, "#fff", "none");
          if (!A) o += arrow(bx + 40, by - 16, bx + 18, by - 6, CF, 3) + txtH(bx + 42, by - 22, "เขี่ยเบา ๆ", 11.5, CF, "start", 500);
          if (A && A.t < 0.6) o += arrow(bx + 40, by - 16, bx + 16 + A.t * 6, by - 6, CF, 3);
          o += txt(170, 22, A && done ? "ชนิดสมดุล: " + (lv.ans === "back" ? "เสถียร" : lv.ans === "away" ? "ไม่เสถียร" : "เป็นกลาง") : "ทายแล้วกดปล่อย", 15, A && done ? (R.ok ? CN : CR) : MUT, "middle", 500);
        } else {
          var PXc = 170, PYc = 105, dpx = v.d * 200, ax = Math.sin(x), ay = Math.cos(x), cx = PXc + dpx * ax, cy = PYc + dpx * ay, e1 = [cx - 100 * ax, cy - 100 * ay], e2 = [cx + 100 * ax, cy + 100 * ay];
          o += ln(PXc, PYc - 70, PXc, PYc + 140, "#94A3B8", 1.4, "4 5") + rbox(120, 40, 100, 9, "#CBD5E1", 0) + ln(PXc, 49, PXc, PYc, "#475569", 2);
          o += ln(e1[0], e1[1], e2[0], e2[1], INK, 13) + ln(e1[0], e1[1], e2[0], e2[1], "#FCD34D", 9) + dot(PXc, PYc, 6, "#475569", "#fff") + txt(PXc + 12, PYc - 8, "จุดหมุน", 12, "#475569", "start", 500);
          o += dot(cx, cy, 6, CR, "#fff") + txt(cx - 12, cy + 18, "CG", 12.5, CR, "end", 500) + arrow(cx, cy + 6, cx, cy + 40, CW, 3.4);
          var kd = J.g8kind(v.d);
          o += txt(170, 22, A && done ? (kd === "stable" ? "แท่งแกว่งกลับ (เสถียร)" : kd === "unstable" ? "แท่งพลิกคว่ำ (ไม่เสถียร)" : "แท่งอยู่นิ่ง (เป็นกลาง)") : "d = " + num(v.d, 2) + " ของความยาว", 15, A && done ? (R.ok ? CN : CR) : MUT, "middle", 500);
        }
        o += kid(318, 262, { s: 0.58, shirt: "#60A5FA", flip: true, pose: "push", arm: A && A.t < 0.6 ? "push" : (cheer ? "cheer" : "stand"), mood: cheer ? "cheer" : wow ? "wow" : "happy", bob: !A });
        return o;
      },
      fail: function (lv, v, R) {
        if (lv.mode === "ball") return "ผลที่เห็น: " + (lv.ans === "back" ? "ลูกบอลกลิ้งกลับมาที่เดิม" : "ลูกบอลกลิ้งไกลออกไป") + " ลองคิดว่าเมื่อเขี่ยลูกบอลออกจากจุดเดิม จุดศูนย์กลางมวลสูงขึ้นหรือต่ำลง แล้วทายใหม่";
        var k = R.kind;
        return k === "stable" ? "แท่งแกว่งกลับ เพราะจุดหมุนอยู่เหนือ CG (เสถียร) ลองลดค่า d ให้เข้าใกล้ศูนย์" : "แท่งพลิกคว่ำ เพราะจุดหมุนอยู่ใต้ CG (ไม่เสถียร) ลองเพิ่มค่า d ให้เข้าใกล้ศูนย์";
      },
      praise: function (lv) { return lv.mode === "ball" ? (lv.ans === "back" ? "ทายถูก! ก้นชามเป็นสมดุลเสถียร ถูกเขี่ยแล้ว CG สูงขึ้น แรงดึงกลับมาที่เดิม" : "ทายถูก! ยอดเนินเป็นสมดุลไม่เสถียร ถูกเขี่ยแล้ว CG ต่ำลง ลูกบอลจึงกลิ้งลงไปเรื่อย ๆ") : "d = 0 จุดหมุนอยู่ที่ CG พอดี แท่งอยู่นิ่งทุกมุม นั่นคือสมดุลเป็นกลาง"; }
    };
  })();

  /* ============ generic game driver ============ */
  var games = [];
  function mk(n) {
    var def = D[n], lvs = MS["g" + n], svg = $("g" + n + "Svg");
    if (!def || !lvs || !svg) return;
    var S = { li: 0, tries: 0, v: {}, A: null, raf: 0, last: 0, running: false, stars: [0, 0, 0], hints: 0, keys: [] };
    var el = function (s) { return $("g" + n + s); }, pairs = [];
    var fb = el("Fb"), go = el("Go"), nx = el("Next"), pk = el("Pick");
    function msg(t, cls) { fb.className = "fb" + (cls ? " " + cls : ""); fb.textContent = t; }
    function lv() { return lvs[S.li]; }
    function draw() { svg.setAttribute("viewBox", "0 0 340 " + def.h); svg.innerHTML = def.draw(lv(), S.v, S.A); }
    function stop() { if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; S.running = false; S.last = 0; go.disabled = false; }
    function stars(k) { var s = S.stars[k]; return "★★★".slice(0, s) + "☆☆☆".slice(0, 3 - s); }
    function lvBar() {
      el("Lv").innerHTML = lvs.map(function (q, i) { return '<button type="button" data-v="' + i + '" aria-pressed="' + (i === S.li) + '" aria-label="ด่าน ' + (i + 1) + " " + q.t + '">ด่าน ' + (i + 1) + '<span class="st" aria-hidden="true">' + stars(i) + "</span></button>"; }).join("");
    }
    function setCtl(j, spec) {
      var row = el("r" + (j + 1)), r = el("c" + (j + 1)), nb = el("c" + (j + 1) + "n");
      if (!spec) { row.hidden = true; S.keys[j] = null; return; }
      row.hidden = false; S.keys[j] = spec.k; row.querySelector("label").textContent = spec.label;
      [r, nb].forEach(function (q) { q.min = spec.min; q.max = spec.max; q.step = spec.step; });
      pairs[j].set(spec.val); S.v[spec.k] = spec.val;
    }
    function load(i, keepTries) {
      stop(); S.li = i; S.A = null; S.v = {}; if (!keepTries) { S.tries = 0; S.hints = 0; }
      var L = lv(), j;
      for (j = 0; j < 3; j++) setCtl(j, L.ctl && L.ctl[j]);
      var pl = def.pick ? def.pick(L) : null;
      if (pl) {
        pk.hidden = false; S.v.pick = L.pick ? 0 : null;
        pk.innerHTML = '<span class="pklab">' + def.pickLabel + "</span>" + pl.map(function (q) { return '<button type="button" data-v="' + q[0] + '" aria-pressed="' + (L.pick ? q[0] === 0 : false) + '">' + q[1] + "</button>"; }).join("");
      } else pk.hidden = true;
      el("Mis").innerHTML = "<b>" + L.t + "</b> " + L.txt;
      nx.hidden = true; go.textContent = def.go; msg("ปรับค่า แล้วกดปล่อยเพื่อดูผล ลองกี่ครั้งก็ได้", "");
      lvBar(); draw();
    }
    function edited() { if (S.A || S.running) { stop(); S.A = null; msg("ปรับแล้ว กดปล่อยเพื่อลองใหม่", ""); } draw(); }
    for (var j = 0; j < 3; j++) (function (j) { pairs[j] = C1.pair("g" + n + "c" + (j + 1), function (val) { if (S.keys[j]) S.v[S.keys[j]] = val; edited(); }); })(j);
    pk.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; var v = b.getAttribute("data-v");
      S.v.pick = lv().pick ? +v : v; Array.prototype.forEach.call(pk.querySelectorAll("button"), function (q) { q.setAttribute("aria-pressed", q === b ? "true" : "false"); }); edited();
    });
    el("Lv").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) load(+b.getAttribute("data-v")); });
    function finish() {
      stop(); var L = lv(), R = S.A.R;
      if (R.ok) {
        var s = J.stars(S.tries); S.stars[S.li] = Math.max(S.stars[S.li], s); lvBar();
        msg(def.praise(L, R) + "  " + "★★★".slice(0, s) + "☆☆☆".slice(0, 3 - s) + (S.li < lvs.length - 1 ? " ไปด่านต่อไปได้เลย" : " ครบทุกด่านแล้ว เก่งมาก!"), "good");
        nx.hidden = S.li >= lvs.length - 1;
      } else msg(def.fail(L, S.v, R, S.tries, S.A), "try");
    }
    function loop(now) {
      S.raf = 0; if (document.hidden) { S.last = 0; return; }
      if (!S.last) S.last = now;
      var dt = Math.min(0.04, (now - S.last) / 1000); S.last = now;
      var done = def.step(S.A, dt, lv(), S.v); draw();
      if (done) finish(); else S.raf = requestAnimationFrame(loop);
    }
    go.addEventListener("click", function () {
      if (S.running) return;
      var L = lv(), pre = def.pre ? def.pre(L, S.v) : null; if (pre) { msg(pre, "try"); return; }
      S.tries++; nx.hidden = true; var R = def.judge(L, S.v); S.A = def.begin(L, S.v, R); msg("กำลังปล่อย… ดูว่าเกิดอะไรขึ้น", "");
      if (C1.reduce) { var q = 0; while (!def.step(S.A, 1 / 30, L, S.v) && q++ < 4000) { } draw(); finish(); return; }
      S.running = true; go.disabled = true; S.last = 0; S.raf = requestAnimationFrame(loop);
    });
    el("Re").addEventListener("click", function () { load(S.li, true); });
    nx.addEventListener("click", function () { if (S.li < lvs.length - 1) load(S.li + 1); });
    el("Hint").addEventListener("click", function () { var t = lv().tips; msg("คำใบ้: " + t[Math.min(S.hints, t.length - 1)], "try"); S.hints++; });
    games.push({ S: S, resume: function () { if (S.running && !S.raf) { S.last = 0; S.raf = requestAnimationFrame(loop); } }, pause: function () { if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; } } });
    load(0);
  }
  [1, 2, 3, 4, 5, 6, 7, 8].forEach(mk);
  document.addEventListener("visibilitychange", function () { games.forEach(function (g) { if (document.hidden) g.pause(); else g.resume(); }); });
  root.C4P = { D: D, kid: kid, games: games };
})(typeof window !== "undefined" ? window : globalThis);
