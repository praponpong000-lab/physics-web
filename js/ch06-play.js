/* M.4 chapter 6 mini-games (sims 1, 2, 3, 5, 6, 7, 8) and the graph challenges of sim 4.
   Needs ch01-lib.js, ch06-sim.js (C6) and window.C6M (levels).
   J.gN(level, values) and J.c4(i, state) are pure judges, compared with python by ch06_check.py. No sound, no timer. */
(function (root) {
  "use strict";
  var G = 10, EPS = 1e-9;
  var COS = { 37: 0.8, 53: 0.6, 60: 0.5 }, SIN = { 30: 0.5, 37: 0.6, 53: 0.8 };
  function cosd(a) { return COS[a] != null ? COS[a] : Math.cos(a * Math.PI / 180); }
  function sind(a) { return SIN[a] != null ? SIN[a] : Math.sin(a * Math.PI / 180); }

  /* ============ judges ============ */
  var J = {};
  J.g1 = function (lv, v) {
    var p = v.m * v.v, E = 0.5 * v.m * v.v * v.v, ok;
    if (lv.goal === "p") ok = Math.abs(p - lv.p0) <= lv.tol + EPS;
    else if (lv.goal === "both") ok = Math.abs(p - lv.p0) <= lv.ptol + EPS && Math.abs(E - lv.E0) <= lv.Etol + EPS;
    else ok = Math.abs(lv.pA + p) <= lv.tol + EPS;
    return { p: p, E: E, ok: ok };
  };
  J.g2 = function (lv, v) {
    var Jv;
    if (lv.goal === "floor") {
      Jv = v.m * (Math.sqrt(2 * G * v.h1) + Math.sqrt(2 * G * v.h2));
      return { J: Jv, ok: Math.abs(v.h2 - lv.target) <= lv.tol + EPS };
    }
    Jv = v.m * v.u * cosd(v.th) * (1 + v.e / 100);
    return { J: Jv, ok: Math.abs(Jv - lv.J0) <= lv.tol + EPS };
  };
  J.g3 = function (lv, v) {
    var sp = Math.sqrt(2 * G * v.h), dt = v.s === "hand" ? 2 * v.d / sp : { hard: 0.002, wood: 0.005, sponge: 0.03, pillow: 0.08 }[v.s];
    var F = 0.06 * sp / dt + 0.06 * G;
    return { F: F, dt: dt, ok: F <= 15 + EPS };
  };
  J.g5 = function (lv, v) {
    var m1 = v.m1, m2 = v.m2, u1 = v.u1, u2 = v.u2 || 0, e = lv.mode === "elastic" ? 1 : 0, P = m1 * u1 + m2 * u2;
    var v1 = u1, v2 = u2;
    if (u1 - u2 > EPS) { v1 = (P - m2 * e * (u1 - u2)) / (m1 + m2); v2 = (P + m1 * e * (u1 - u2)) / (m1 + m2); }
    var ok;
    if (lv.goal === "stop1") ok = Math.abs(v1) <= lv.tol + EPS;
    else if (lv.goal === "rest") ok = Math.abs(P) <= lv.tol + EPS;
    else ok = Math.abs(m2 - lv.m2) <= lv.tol + EPS;
    return { v1: v1, v2: v2, P: P, ok: ok };
  };
  J.g6 = function (lv, v) {
    var x;
    if (lv.goal === "astro") x = v.mo * v.vo / v.M;
    else if (lv.goal === "push") x = v.m1 * v.v1 / v.m2;
    else x = v.flag;
    var t = lv.goal === "rope" ? v.rL * v.r1 / (v.r1 + v.r2) : lv.target;
    return { x: x, target: t, ok: Math.abs(x - t) <= lv.tol + EPS };
  };
  J.g7 = function (lv, v) {
    var m = v.m / 1000, V = v.mode === "pass" ? m * (v.v - v.vo) / v.M : m * v.v / (v.M + m), h = V * V / (2 * G), ok;
    if (lv.goal === "h") ok = h >= lv.lo - EPS && h <= lv.hi + EPS;
    else if (lv.goal === "M") ok = Math.abs(v.M - lv.M0) <= lv.tol + EPS;
    else ok = Math.abs(v.vo - lv.vo0) <= lv.tol + EPS;
    return { V: V, h: h, ok: ok };
  };
  J.g8 = function (lv, v) {
    if (lv.goal === "perp") {
      var pb = v.m2 * v.u2, ang = Math.atan2(pb, v.m1 * v.u) * 180 / Math.PI;
      return { ang: ang, pb: pb, ok: Math.abs(pb - lv.pb) <= lv.tol + EPS };
    }
    var va = v.u * sind(v.phi), vb = v.u * cosd(v.phi);
    return { va: va, vb: vb, ok: Math.abs(v.phi - lv.phi0) <= lv.tol + EPS };
  };
  /* graph challenges: state = {pts, unit, m, u} */
  J.c4 = function (i, s) {
    var P = s.pts, A = 0, k;
    for (k = 1; k < P.length; k++) A += (P[k][1] + P[k - 1][1]) * (P[k][0] - P[k - 1][0]) / 2;
    var v = s.u + A * s.unit / s.m, n = P.length, goal = [27.5, 18, 20][i], setup;
    function near(a, b) { return Math.abs(a - b) < 1e-6; }
    if (i === 0) setup = n === 3 && s.unit === 0.001 && near(P[0][0], 0) && near(P[2][0], 30) && near(P[0][1], 0) && near(P[2][1], 0) && near(s.m, 0.4) && near(s.u, -10);
    else if (i === 1) setup = n === 3 && s.unit === 1 && near(P[0][0], 0) && near(P[0][1], 12) && near(P[1][1], 12) && near(P[2][1], 0) && near(P[2][0] - P[1][0], 4) && near(s.m, 8) && near(s.u, 0);
    else setup = n === 2 && s.unit === 1 && near(P[0][0], 0) && near(P[1][0], 4) && near(P[0][1], P[1][1]) && near(s.m, 4) && near(s.u, 10);
    return { v: v, goal: goal, setup: setup, J: A * s.unit, ok: setup && Math.abs(v - goal) <= goal * 0.02 + EPS };
  };
  J.stars = function (tries) { return tries <= 2 ? 3 : tries <= 4 ? 2 : 1; };
  J.values = function (lv, v) { var o = {}, k; for (k in lv.fix) o[k] = lv.fix[k]; for (k in v) o[k] = v[k]; return o; };
  root.C6J = J;
  if (typeof document === "undefined") { if (typeof module !== "undefined") module.exports = J; return; }

  var C1 = root.C1, C6 = root.C6, M = root.C6M;
  if (!C1 || !C6 || !M) return;
  var $ = C1.$, num = C6.h.num, sig = C6.h.sig, big = C6.h.big;

  function obj(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }
  var SCENE = {
    1: ["cmp", function (lv, v) {
      var mine = { kind: lv.kind, m: v.m, v: v.v };
      if (lv.goal === "both") return { a: mine, b: mine, single: true, goal: lv.goalText, names: ["", "ลูกบอลของหนู"] };
      return { a: lv.A, b: mine, names: lv.names, total: lv.goal === "zero" };
    }],
    2: ["bounce", function (lv, v) { var o = obj(v); o.mode = lv.goal === "floor" ? "floor" : "wall"; o.dt = 0.01; return o; }],
    3: ["egg", function (lv, v) { return v; }],
    5: ["col", function (lv, v) { var o = obj(v); o.mode = lv.mode; o.u2 = v.u2 || 0; return o; }],
    6: ["rec", function (lv, v) { if (lv.goal === "rope") return { mode: "rope", m1: v.r1, m2: v.r2, L: v.rL, flag: v.flag }; var o = obj(v); o.mode = lv.goal === "astro" ? "throw" : "push"; return o; }],
    7: ["pen", function (lv, v) { var o = obj(v); o.target = lv.line; return o; }],
    8: ["two", function (lv, v) { var o = obj(v); o.mode = lv.goal === "perp" ? "perp" : "bounce"; o.e = 1; o.pocket = lv.pocket; o.side = lv.side; o.paim = lv.phi0; return o; }]
  };
  /* message after a release: must describe what actually happened and why */
  var SAY = {
    1: function (lv, v, R) {
      if (lv.goal === "p") return R.ok ? "เท่ากันแล้ว! จักรยานเบากว่ามาก จึงต้องเร็วกว่าเพื่อให้ mv เท่ารถ" : "p ของจักรยาน = " + num(R.p, 0) + " kg·m/s " + (R.p < lv.p0 ? "น้อยกว่า" : "มากกว่า") + "รถ เพราะ p = mv " + (R.p < lv.p0 ? "ต้องเพิ่มมวลหรือความเร็ว" : "ต้องลดมวลหรือความเร็ว");
      if (lv.goal === "both") return R.ok ? "ตรงทั้งคู่! p = " + num(R.p, 1) + " และ Ek = " + num(R.E, 1) + " J" : "ตอนนี้ p = " + num(R.p, 1) + " kg·m/s, Ek = " + num(R.E, 1) + " J  สังเกตว่า Ek คิด v ยกกำลังสอง แต่ p คิด v ตัวเดียว";
      var tot = lv.pA + R.p;
      return R.ok ? "p รวม = " + sig(tot, 1) + " kg·m/s สองคันมีโมเมนตัมขนาดเท่ากัน ทิศตรงข้าม" : "p รวม = " + sig(tot, 1) + " kg·m/s ยังไม่เป็นศูนย์ เพราะ " + (tot > 0 ? "โมเมนตัมทางซ้าย (ลบ) ของ B ยังน้อยกว่าของ A" : "โมเมนตัมทางซ้าย (ลบ) ของ B มากกว่าของ A");
    },
    2: function (lv, v, R) {
      if (lv.goal === "floor") return R.ok ? "ใช่เลย! เด้งสูง " + num(v.h2, 2) + " m การดล = " + num(R.J, 2) + " N·s ทิศขึ้น" : "การดล = " + num(R.J, 2) + " N·s " + (R.J < 2.2 ? "น้อยไป เพราะเด้งกลับช้า จึงเปลี่ยนโมเมนตัมได้น้อย" : "มากไป เพราะเด้งกลับเร็ว จึงเปลี่ยนโมเมนตัมได้มาก");
      if (R.ok && lv.pick === "angle") return "ตรงเป้า! |Δp| = " + num(R.J, 1) + " kg·m/s เพราะเปลี่ยนเฉพาะองค์ประกอบตั้งฉากกำแพง = 2mu cos" + num(v.th, 0) + "°";
      if (R.ok) return "ตรงเป้า! การดล = " + num(R.J, 1) + " N·s เพราะต้องหยุดของเดิมแล้วส่งกลับ จึงบวกสองส่วน";
      return "การดล = " + num(R.J, 1) + " N·s " + (R.J < lv.J0 ? "น้อยกว่า" : "มากกว่า") + " " + num(lv.J0, 0) + " N·s เพราะการดลคือองค์ประกอบตั้งฉากกำแพงของโมเมนตัมที่เปลี่ยน " + (lv.pick === "angle" ? "มุมยิ่งเอียง องค์ประกอบนี้ยิ่งน้อย" : "ซึ่งขึ้นกับทั้งความเร็วก่อนชนและหลังเด้ง");
    },
    3: function (lv, v, R) {
      return R.ok ? "ไข่รอด! แรง " + num(R.F, 1) + " N เพราะ Δp เท่าเดิม แต่ Δt นานขึ้นเป็น " + num(R.dt, 3) + " s แรงจึงเล็กลง" : "ไข่แตก แรง " + num(R.F, 1) + " N เกิน 15 N เพราะหยุดเร็วเกินไป (Δt = " + num(R.dt, 3) + " s) Δp เท่าเดิมทุกวัสดุ ต้องยืดเวลาให้นานขึ้น";
    },
    5: function (lv, v, R) {
      if (lv.goal === "stop1") return R.ok ? "คัน 1 หยุดสนิท! มวลเท่ากันชนยืดหยุ่น จึงส่งความเร็วให้คัน 2 ทั้งหมด" : "คัน 1 ยังวิ่ง " + sig(R.v1, 2) + " m/s " + (R.v1 > 0 ? "เพราะหนักกว่าคัน 2 จึงพุ่งต่อ" : "เพราะเบากว่าคัน 2 จึงเด้งกลับ");
      if (lv.goal === "rest") return R.ok ? "หยุดสนิททั้งคู่! โมเมนตัมรวมก่อนชนเป็น 0 หลังชนติดกันจึงต้องเป็น 0 ด้วย" : "หลังชนก้อนรวมยังวิ่ง " + sig(R.v1, 2) + " m/s เพราะโมเมนตัมรวมก่อนชน = " + sig(R.P, 1) + " kg·m/s ไม่เป็น 0";
      var r = R.v1 / v.u1;
      return R.ok ? "จุดหลังชนห่าง 1/3 ของก่อนชนพอดี! มวลรวมเป็น 3 เท่า ความเร็วจึงเหลือ 1/3" : "ความเร็วหลังชนเหลือ " + num(r, 2) + " เท่าของเดิม (ต้องการ 0.33) เพราะ v = m₁u/(m₁+m₂) มวลคันที่ถูกชน" + (r > 1 / 3 ? "ยังน้อยไป" : "มากไป");
    },
    6: function (lv, v, R) {
      if (lv.goal === "astro") return R.ok ? "ถึงราวแล้ว! ถอย " + num(R.x, 2) + " m/s โมเมนตัมของนักบินกับเสื้อเท่ากัน ทิศตรงข้าม" : "นักบินถอย " + num(R.x, 2) + " m/s " + (R.x < 0.5 ? "ช้าไป เพราะเสื้อได้โมเมนตัมน้อย นักบินจึงได้น้อยด้วย" : "เร็วไป เพราะเสื้อได้โมเมนตัมมาก นักบินจึงได้มากตาม");
      if (lv.goal === "push") return R.ok ? "เข้าเส้นชัย! คนเบาครึ่งหนึ่งได้ความเร็วเป็นสองเท่า" : "คนเบาไหล " + num(R.x, 2) + " m/s " + (R.x < 0.4 ? "ช้าไป" : "เร็วไป") + " เพราะพี่ออกตัว" + (R.x < 0.4 ? "ช้า p ของพี่น้อย น้องจึงได้ p น้อยตาม" : "เร็ว p ของพี่มาก น้องจึงได้ p มากตาม");
      return R.ok ? "ธงตรงจุดพบพอดี! คนเบาเดินไกลกว่า เพราะได้ความเร็วมากกว่าตลอดเวลา" : "จุดที่พบจริงห่างคนขวา " + num(R.target, 1) + " m แต่ธงห่าง " + num(R.x, 1) + " m " + (R.x > R.target ? "คนหนักเคลื่อนได้น้อยกว่านี้" : "คนหนักเคลื่อนได้มากกว่านี้") + " เพราะแรงดึงเท่ากัน คนหนักเร่งน้อยกว่า";
    },
    7: function (lv, v, R) {
      var got = "เป้าขึ้นได้ " + num(R.h, 2) + " m";
      if (R.ok) return "ถึงเส้นพอดี! " + got + " (ช่วงชนใช้โมเมนตัม ช่วงแกว่งใช้พลังงาน)";
      if (lv.goal === "h") return got + (R.h < lv.line ? " ต่ำกว่าเส้น เพราะกระสุนมีโมเมนตัมน้อย เป้าจึงออกตัวช้า" : " สูงเกินเส้น เพราะกระสุนมีโมเมนตัมมาก เป้าจึงออกตัวเร็ว");
      if (lv.goal === "M") return got + (R.h < lv.line ? " ต่ำกว่าเส้น เพราะเป้าหนักไป โมเมนตัมเท่าเดิมจึงได้ความเร็วน้อย" : " สูงเกินเส้น เพราะเป้าเบาไป โมเมนตัมเท่าเดิมจึงได้ความเร็วมาก");
      return got + (R.h < lv.line ? " ต่ำกว่าเส้น เพราะกระสุนทะลุออกเร็วไป เอาโมเมนตัมติดตัวไปมาก เป้าจึงได้น้อย" : " สูงเกินเส้น เพราะกระสุนออกช้าไป ทิ้งโมเมนตัมไว้ให้เป้ามาก");
    },
    8: function (lv, v, R) {
      if (lv.goal === "perp") return R.ok ? "เข้าช่องแล้ว! มุม " + num(R.ang, 1) + "° เพราะ p ของ B เทียบกับ A เป็น 60 : 80 (ลองคู่ m, v อื่นได้อีก)" : "ก้อนรวมไปทางมุม " + num(R.ang, 1) + "° " + (R.ang > 37 ? "เอียงขึ้นมากไป เพราะโมเมนตัมแนว y (ของ B) มากเกินไป" : "เอียงขึ้นน้อยไป เพราะโมเมนตัมแนว y (ของ B) น้อยเกินไป");
      if (lv.side === "B") return R.ok ? "ลงหลุม! ลูก B ออกตามแนวเส้นต่อศูนย์กลางตอนชน" : "ลูก B ออกที่มุม " + num(v.phi, 0) + "° " + (v.phi < lv.phi0 ? "ตื้นไป เพราะชนเกือบตรงกลาง ต้องเยื้องมากขึ้น" : "ชันไป เพราะชนเฉียดเกินไป ต้องเยื้องน้อยลง");
      return R.ok ? "ลูก A ลงหลุม! A ได้ 8 m/s ส่วน B ได้ 6 m/s แยกกัน 90°" : "A ออกด้วย " + num(R.va, 1) + " m/s ที่มุม " + num(90 - v.phi, 0) + "° " + (R.va < 8 ? "ช้าไป เพราะชนตรงเกินไป A แบ่งโมเมนตัมให้ B มาก" : "เร็วไป เพราะชนเฉียดเกินไป A แบ่งให้ B น้อย");
    }
  };

  Object.keys(M).forEach(function (key) {
    var game = M[key], svg = $("g" + key + "Svg"); if (!svg) return;
    var S = C6.S[SCENE[key][0]], pl = C6.player(svg), cur = 0, tries = 0, hints = 0, vals = {}, best = {}, run = 0;
    var bar = $("g" + key + "Lv"), mis = $("g" + key + "Mis"), pick = $("g" + key + "Pick"), ctl = $("g" + key + "Ctl"), fb = $("g" + key + "Fb"), next = $("g" + key + "Next"), go = $("g" + key + "Go");
    function lv() { return game.levels[cur]; }
    function scene() { return SCENE[key][1](lv(), J.values(lv(), vals)); }
    function still() { run++; pl.still(S, scene()); }
    function say(t, cls) { fb.textContent = t; fb.className = "fb" + (cls ? " " + cls : ""); }
    function levels() {
      bar.innerHTML = game.levels.map(function (l, i) {
        var s = best[i] || 0;
        return '<button type="button" data-v="' + i + '" aria-pressed="' + (i === cur) + '">ด่าน ' + (i + 1) + '<span class="st">' + "★★★".slice(0, s) + "☆☆☆".slice(0, 3 - s) + "</span></button>";
      }).join("");
    }
    function controls() {
      var L = lv();
      pick.hidden = !L.pick || typeof L.pick !== "object"; pick.innerHTML = "";
      if (!pick.hidden) pick.innerHTML = '<span class="pklab">' + L.pick.label + "</span>" + L.pick.opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (vals[L.pick.key] === o[0]) + '">' + o[1] + "</button>"; }).join("");
      ctl.innerHTML = L.ctl.map(function (c) {
        var id = "g" + key + "c_" + c[0];
        return '<div class="ctrl crow"><label for="' + id + '">' + c[1] + '</label><div class="rn"><input id="' + id + '" type="range" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + vals[c[0]] + '"><input id="' + id + 'n" type="number" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + vals[c[0]] + '" inputmode="decimal" aria-label="' + c[1] + ' พิมพ์ค่า"></div></div>';
      }).join("");
      L.ctl.forEach(function (c) { C1.pair("g" + key + "c_" + c[0], function (x) { vals[c[0]] = x; next.hidden = true; say(""); still(); }); });
    }
    function load(i) {
      cur = i; tries = 0; hints = 0; vals = {};
      var L = lv();
      L.ctl.forEach(function (c) { vals[c[0]] = c[5]; });
      if (L.pick && typeof L.pick === "object") vals[L.pick.key] = L.pick.init;
      mis.textContent = L.text; next.hidden = true; say("ปรับค่าแล้วกด “" + game.go.replace("▶ ", "") + "”");
      levels(); controls(); still();
    }
    bar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) load(+b.getAttribute("data-v")); });
    pick.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      vals[lv().pick.key] = b.getAttribute("data-v");
      Array.prototype.forEach.call(pick.querySelectorAll("button"), function (q) { q.setAttribute("aria-pressed", q === b); });
      next.hidden = true; say(""); still();
    });
    go.addEventListener("click", function () {
      var L = lv(), v = J.values(L, vals), R = J["g" + key](L, v), mine = ++run;
      tries++; say("ดูผล…");
      pl.play(S, scene(), function () {
        if (mine !== run) return;
        var msg = SAY[key](L, v, R);
        if (R.ok) {
          var s = J.stars(tries); best[cur] = Math.max(best[cur] || 0, s); levels();
          say(msg + "  " + "★★★".slice(0, s), "good"); next.hidden = cur >= game.levels.length - 1;
        } else say(msg + (tries >= 3 ? "  (กด “คำใบ้” ช่วยได้นะ)" : "  ลองใหม่ได้เลย"), "try");
      });
    });
    $("g" + key + "Re").addEventListener("click", function () { var t = tries, h = hints; load(cur); tries = t; hints = h; });
    $("g" + key + "Hint").addEventListener("click", function () { var L = lv(); say("คำใบ้: " + L.hint[Math.min(hints, L.hint.length - 1)], "try"); hints++; });
    next.addEventListener("click", function () { load(cur + 1); });
    load(0);
  });

  /* sim 4 challenges */
  var START = [
    { pts: [[0, 0], [15, 400], [30, 0]], unit: 0.001, tmax: 36, fmax: 1200, fmin: -400, m: 0.4, u: -10 },
    { pts: [[0, 12], [4, 12], [8, 0]], unit: 1, tmax: 20, fmax: 20, fmin: -10, m: 8, u: 0, keep: true, lockF: true },
    { pts: [[0, 4], [4, 4]], unit: 1, tmax: 6, fmax: 20, fmin: -10, m: 4, u: 10 }
  ];
  C6.C4START = START;
  [0, 1, 2].forEach(function (i) {
    var setb = $("c4" + i + "Set"), go = $("c4" + i + "Go"), fb = $("c4" + i + "Fb"), tries = 0;
    if (!go) return;
    setb.addEventListener("click", function () {
      C6.ftLoad(START[i]); fb.className = "fb"; fb.textContent = "ตั้งกราฟเริ่มต้นแล้ว ปรับในกราฟด้านบน แล้วกลับมากดตรวจ";
      $("s4Svg").scrollIntoView({ block: "center", behavior: C1.reduce ? "auto" : "smooth" });
    });
    go.addEventListener("click", function () {
      var R = J.c4(i, C6.ftState()); tries++;
      fb.className = "fb " + (R.ok ? "good" : "try");
      if (R.ok) fb.textContent = "ถูกต้อง! J = " + num(R.J, 2) + " N·s ได้ v = " + sig(R.v, 2) + " m/s";
      else if (!R.setup) fb.textContent = "กราฟตอนนี้ไม่ตรงเงื่อนไขของโจทย์ กด “ตั้งกราฟ” ก่อน แล้วปรับเฉพาะค่าที่โจทย์ให้ปรับ";
      else fb.textContent = "ได้ v = " + sig(R.v, 2) + " m/s " + (R.v < R.goal ? "น้อยไป เพราะพื้นที่ใต้กราฟ (การดล) ยังน้อย" : "มากไป เพราะพื้นที่ใต้กราฟ (การดล) มากเกิน") + (tries >= 2 ? " คำใบ้: หา J = m(v − u) ก่อน แล้วเทียบกับสูตรพื้นที่" : "");
    });
  });
})(typeof window !== "undefined" ? window : globalThis);
