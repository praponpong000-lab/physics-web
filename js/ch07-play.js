/* M.4 chapter 7 mini-games (sims 1, 2, 3, 5, 6, 7, 8) and the challenges of sim 4.
   Needs ch01-lib.js, ch07-sim.js (C7) and window.C7M (levels).
   J.gN(level, values) and J.c4(i, state) are pure judges, compared with python by ch07_check.py. No sound, no timer. */
(function (root) {
  "use strict";
  var G = 10, EPS = 1e-9, D2R = Math.PI / 180, GM = 4e14, RE = 6.4e6;
  function cosd(a) { return a === 37 ? 0.8 : a === 53 ? 0.6 : Math.cos(a * D2R); }
  function sind(a) { return a === 37 ? 0.6 : a === 53 ? 0.8 : Math.sin(a * D2R); }

  /* ============ judges ============ */
  var J = {};
  J.g1 = function (lv, v) {
    var ux = v.u * cosd(v.th), uy = v.u * sind(v.th), T = 2 * uy / G, x = ux * T, yw = null, blocked = false;
    if (lv.goal === "wall") {
      var tw = lv.fix.wallX / ux; yw = uy * tw - G * tw * tw / 2;
      blocked = tw < T && yw <= lv.fix.wallH + 0.2;
    }
    return { x: x, yw: yw, blocked: blocked, ok: !blocked && Math.abs(x - lv.fix.basket) <= 1.5 + EPS };
  };
  J.g2 = function (lv, v) {
    if (lv.goal === "twin") { var xb = 40 - v.u * 3; return { x: xb, ok: Math.abs(v.u - 10) <= lv.tol + EPS }; }
    var dx = v.u * Math.sqrt(2 * v.h / G), miss = dx - v.lead;
    return { x: dx, miss: miss, ok: Math.abs(v.lead - lv.target) <= lv.tol + EPS };
  };
  J.g3 = function (lv, v) { return { t: Math.sqrt(2 * v.h / G), ok: v.g === "same" }; };
  J.g5 = function (lv, v) {
    if (lv.goal === "cut") {
      var a = v.cut * D2R, px = Math.cos(a), py = Math.sin(a), vx = -Math.sin(a), vy = Math.cos(a), dx = -px, dy = 3 - py;
      var err = Math.acos(Math.max(-1, Math.min(1, (vx * dx + vy * dy) / Math.hypot(dx, dy)))) / D2R;
      return { err: err, ok: err <= lv.tol + EPS };
    }
    if (lv.goal === "rope") {
      var w = 2 * Math.PI * v.f, T = v.m * w * w * v.r;
      return { T: T, ok: T >= lv.lo - EPS && T <= lv.tmax + EPS };
    }
    var c = Math.min(1, G / (v.w * v.w * v.L)), r = v.L * Math.sqrt(1 - c * c);
    return { r: r, th: Math.acos(c) / D2R, ok: Math.abs(v.w - lv.w0) <= lv.tol + EPS };
  };
  J.g6 = function (lv, v) {
    var r = v.r;
    if (lv.goal === "water") return { ok: v.v >= lv.lo - EPS && v.v <= lv.hi + EPS };
    if (lv.goal === "string") {
      var Tb = v.m * v.v * v.v / r + v.m * G;
      return { Tb: Tb, ok: v.v >= lv.lo - EPS && Tb <= lv.tmax + EPS };
    }
    var x = v.at === "top" ? v.v * Math.sqrt(6 * r / G) : v.at === "bottom" ? -v.v * Math.sqrt(2 * r / G) : r;
    return { x: x, ok: Math.abs(x - lv.fix.basket) <= 0.2 };
  };
  J.g7 = function (lv, v) {
    if (lv.goal === "bank") return { ok: Math.abs(v.v - lv.v0) <= lv.tol + EPS };
    var vmax = Math.sqrt(v.mu * v.r * G);
    return { vmax: vmax, ok: v.v >= lv.lo - EPS && v.v <= lv.hi + EPS };
  };
  J.g8 = function (lv, v) {
    if (lv.goal === "orbit") return { vc: Math.sqrt(GM / (RE + v.h * 1000)) / 1000, ok: Math.abs(v.v - lv.v0) <= lv.tol + EPS };
    if (lv.goal === "geo") { var r = RE + v.h * 1000, T = 2 * Math.PI * Math.sqrt(r * r * r / GM) / 3600; return { T: T, ok: T >= lv.lo - EPS && T <= lv.hi + EPS }; }
    return { ratio: Math.pow(v.rb, 1.5), ok: Math.abs(v.rb - lv.r0) <= lv.tol + EPS };
  };
  /* graph challenges of sim 4: state = {u, th, h, t}; found = times already collected */
  var C4 = [
    { set: { u: 50, th: 53, h: 0 }, times: [2, 6] },
    { set: { u: 50, th: 53, h: 0 }, times: [4] },
    { set: { u: 40, th: 30, h: 0 }, times: [1, 3] }
  ];
  J.c4 = function (i, s) {
    var c = C4[i], setup = s.u === c.set.u && s.th === c.set.th && s.h === c.set.h, hit = -1;
    if (setup) c.times.forEach(function (tm, k) { if (Math.abs(s.t - tm) <= 0.1 + EPS) hit = k; });
    return { setup: setup, hit: hit, ok: hit >= 0 };
  };
  J.stars = function (tries) { return tries <= 2 ? 3 : tries <= 4 ? 2 : 1; };
  J.values = function (lv, v) { var o = {}, k; for (k in lv.fix) o[k] = lv.fix[k]; for (k in v) o[k] = v[k]; return o; };
  root.C7J = J; J.C4 = C4;
  if (typeof document === "undefined") { if (typeof module !== "undefined") module.exports = J; return; }

  var C1 = root.C1, C7 = root.C7, M = root.C7M;
  if (!C1 || !C7 || !M) return;
  var $ = C1.$, num = C7.h.num;
  function subs(t) { return String(t).replace(/([uvaF])_(max|[yc])/g, "$1<sub>$2</sub>"); }
  function obj(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }

  /* scene of each mission; go = after the button was pressed (R = judge result) */
  var SCENE = {
    1: function (lv, v, R) { var o = obj(v); o.hit = R ? R.ok : true; return ["prj", o]; },
    2: function (lv, v) {
      if (lv.goal === "twin") return ["twin", v];
      var o = obj(v); o.target = lv.target; return ["hor", o];
    },
    3: function (lv, v) { return ["drop", v]; },
    5: function (lv, v, R) {
      var o = obj(v);
      if (lv.goal === "cut") { o.hit = !!(R && R.ok); }
      if (lv.goal === "cone") o.mis = true;
      return ["whirl", o];
    },
    6: function (lv, v) { var o = obj(v); o.mis = true; return ["ver", o]; },
    7: function (lv, v) { return ["road", v]; },
    8: function (lv, v) {
      var o = obj(v);
      if (lv.goal === "kepler") { o.rr = v.rb * 1e7; o.v = null; }
      if (lv.goal === "geo") o.v = null;
      return ["sat", o];
    }
  };
  /* message after a release: must describe what actually happened and why */
  var SAY = {
    1: function (lv, v, R) {
      if (R.blocked) return "ลูกบอลชนกำแพง เพราะตอนถึงระยะ 20 m สูงแค่ " + num(Math.max(0, R.yw), 1) + " m ยังไม่พ้นกำแพง 10 m ทางโค้งเตี้ยไป";
      var d = R.x - lv.fix.basket;
      if (R.ok) return lv.goal === "wall" ? "ข้ามกำแพงลงตะกร้า! ที่ระยะกำแพงลอยสูง " + num(R.yw, 1) + " m" : "ลงตะกร้า! ตกที่ " + num(R.x, 1) + " m ด้วยมุม " + num(v.th, 1) + "°";
      return "ลูกบอลตกที่ " + num(R.x, 1) + " m " + (d < 0 ? "สั้นไป " : "เลยไป ") + num(Math.abs(d), 1) + " m เพราะระยะขึ้นกับทั้ง uₓ และเวลาลอย (u_y) " + (lv.goal === "wall" ? "" : (Math.abs(v.th - 45) < 0.5 ? "ลองลดหรือเพิ่มมุมจาก 45°" : v.th > 45 === d < 0 ? "มุมนี้ต้องลดลง" : "มุมนี้ต้องเพิ่มขึ้น"));
    },
    2: function (lv, v, R) {
      if (lv.goal === "twin") return R.ok ? "ตกจุดเดียวกัน! ตึก ข สูงกว่า ลอยนาน 3 s จึงต้องเดินทาง 30 m ด้วย 10 m/s" : "ลูกตึก ข ตกห่างตึก ก " + num(R.x, 1) + " m ส่วนลูกตึก ก ตกที่ 10 m เพราะตึก ข " + (R.x > 10 ? "ขว้างช้าไป ไปได้ไม่ถึง" : "ขว้างเร็วไป พุ่งเลย");
      return R.ok ? "กล่องลงแพพอดี! เวลาตกขึ้นกับความสูง ส่วนระยะมาจากความเร็วเครื่องบินคูณเวลานั้น" : "กล่องตกห่างแพ " + num(Math.abs(R.miss), 0) + " m " + (R.miss > 0 ? "เลยแพไป เพราะปล่อยช้าไป" : "ไม่ถึงแพ เพราะปล่อยเร็วไป") + " กล่องยังมีความเร็วแนวระดับเท่าเครื่องบินตลอดการตก";
    },
    3: function (lv, v, R) { return R.ok ? "ถูกต้อง ถึงพร้อมกันที่ " + num(R.t, 2) + " s เพราะเวลาตกขึ้นกับความสูงอย่างเดียว ความเร็วแนวระดับและมวลไม่เกี่ยว" : "ที่จริงถึงพื้นพร้อมกันที่ " + num(R.t, 2) + " s เพราะแกนดิ่งของทั้งคู่เริ่มด้วย u_y = 0 และมี a_y = −g เท่ากัน"; },
    5: function (lv, v, R) {
      if (lv.goal === "cut") return R.ok ? "ลงตะกร้า! หลังตัด บอลวิ่งเป็นเส้นตรงตามความเร็วตรงจุดตัด (คลาด " + num(R.err, 1) + "°)" : "พลาด ทิศความเร็วตอนตัดห่างจากแนวตะกร้า " + num(R.err, 0) + "° เพราะเมื่อไม่มีแรงตึง บอลไปตามแนวสัมผัส ไม่ได้พุ่งออกตามรัศมีหรือโค้งต่อ";
      if (lv.goal === "rope") return R.ok ? "เร็วเกือบสุดแล้ว! แรงตึง " + num(R.T, 1) + " N จาก 20 N" : R.T > lv.tmax ? "เชือกขาด! ต้องการแรงสู่ศูนย์กลาง " + num(R.T, 1) + " N เกินที่เชือกให้ได้ บอลจึงพุ่งตามแนวสัมผัส" : "เชือกไม่ขาด แต่แรงตึงแค่ " + num(R.T, 1) + " N ยังหมุนเร็วได้อีก เพราะ T แปรตาม f²";
      return R.ok ? "รัศมี " + num(R.r, 3) + " m ใกล้ 0.30 m แล้ว! เชือกเอียง " + num(R.th, 1) + "° กับแนวดิ่ง (ที่ r = 0.30 m พอดีคือ 37°) และ tanθ = ω²r/g" : "รัศมีได้ " + num(R.r, 3) + " m " + (R.r < 0.3 ? "เล็กไป เพราะหมุนช้า บอลจึงกางออกน้อย" : "ใหญ่ไป เพราะหมุนเร็ว ต้องกางมุมมากจึงได้แรงสู่ศูนย์กลางพอ");
    },
    6: function (lv, v, R) {
      if (lv.goal === "water") return R.ok ? "น้ำไม่หก! ที่บนสุดน้ำหนักเกือบพอดีเป็นแรงสู่ศูนย์กลาง เชือกแทบไม่ต้องดึง" : v.v < lv.lo ? "น้ำหก เพราะ mv²/r น้อยกว่า mg น้ำหนักมีมากเกินจะพาเลี้ยวตามวง จึงตกออกจากเส้นทาง" : "น้ำไม่หก แต่ยังเร็วเกินความจำเป็น เชือกต้องช่วยดึงที่จุดบนสุด";
      if (lv.goal === "string") return R.ok ? "ผ่าน! เชือกตึงสุดที่จุดล่างสุด " + num(R.Tb, 1) + " N และน้ำไม่หกที่บนสุด" : R.Tb > lv.tmax ? "เชือกขาดที่จุดล่างสุด เพราะต้องรับทั้งน้ำหนักและแรงสู่ศูนย์กลาง = " + num(R.Tb, 1) + " N" : "น้ำหกที่จุดบนสุด เพราะช้าจน mv²/r น้อยกว่า mg";
      return R.ok ? "ลงตะกร้า 6 m! ที่จุดบนสุดความเร็วเป็นแนวระดับ จากนั้นเป็นโพรเจกไทล์เหมือนหัวข้อขว้างแนวระดับ" : v.at === "side" ? "บอลพุ่งลงตรง ๆ ตกห่างเสาแค่ " + num(R.x, 1) + " m เพราะที่ด้านข้างความเร็วอยู่แนวดิ่ง ไม่มีความเร็วแนวระดับ" : "บอลพุ่งไปคนละทาง ตกด้านซ้าย " + num(-R.x, 1) + " m เพราะที่จุดล่างสุดความเร็วชี้ไปทางซ้าย และอยู่ต่ำ เวลาตกจึงสั้น";
    },
    7: function (lv, v, R) {
      if (lv.goal === "bank") return R.ok ? "อยู่ในเลนพอดี! N sinθ เป็นแรงสู่ศูนย์กลางทั้งหมด ได้ v = √(rg tanθ)" : v.v > lv.v0 ? "รถไถลขึ้นออกนอกโค้ง เพราะต้องการ mv²/r มากกว่าที่ N sinθ ให้ได้" : "รถไถลลงด้านใน เพราะ N sinθ มากเกินกว่าที่ความเร็วนี้ต้องใช้";
      if (v.v > R.vmax) return "ไถลออกนอกโค้ง เพราะต้องการ v²/r = " + num(v.v * v.v / v.r, 2) + " m/s² แต่แรงเสียดทานให้ได้แค่ μg = " + num(v.mu * G, 2) + " m/s²";
      if (!R.ok) return "ไม่ไถล แต่ยังช้าไป แรงเสียดทานยังรับได้อีก";
      return v.mu < 0.3 ? "ผ่าน! μ ลดครึ่ง v_max เหลือ √½ ≈ 71% ของถนนแห้ง" : "ผ่าน! เร็วเกือบสุดแล้ว v_max ไม่ขึ้นกับมวลรถ";
    },
    8: function (lv, v, R) {
      if (lv.goal === "orbit") return R.ok ? "เป็นวงกลม! แรงโน้มถ่วงพอดีกับ mv²/r" : v.v < lv.v0 ? "ช้าไป แรงโน้มถ่วงมากกว่าที่วงกลมต้องใช้ ดาวเทียมจึงโค้งเข้าหาโลก" : "เร็วไป แรงโน้มถ่วงดึงโค้งไม่พอ ดาวเทียมจึงออกไกลเป็นวงรี";
      if (lv.goal === "geo") return R.ok ? "ค้างฟ้าแล้ว! คาบ " + num(R.T, 2) + " ชั่วโมง โคจรไปพร้อมกับโลกหมุน" : "คาบได้ " + num(R.T, 2) + " ชั่วโมง " + (R.T < 24 ? "สั้นไป เพราะวงโคจรเล็ก ดาวเทียมวิ่งเร็วและเส้นรอบวงสั้น" : "ยาวไป เพราะวงโคจรใหญ่ ดาวเทียมช้าลงและต้องวิ่งไกล");
      return R.ok ? "ใช่เลย! r เป็น 4 เท่า r³ เป็น 64 เท่า T² จึง 64 เท่า และ T = 8 เท่า" : "B มีคาบเป็น " + num(R.ratio, 1) + " เท่าของ A " + (R.ratio < 8 ? "ยังสั้นไป" : "ยาวเกินไป") + " เพราะ T แปรตาม r ยกกำลัง 3/2";
    }
  };

  Object.keys(M).forEach(function (key) {
    var game = M[key], svg = $("g" + key + "Svg"); if (!svg) return;
    var pl = C7.player(svg), cur = 0, tries = 0, hints = 0, vals = {}, best = {}, run = 0, hits = [], firsts = {};
    var bar = $("g" + key + "Lv"), mis = $("g" + key + "Mis"), pick = $("g" + key + "Pick"), ctl = $("g" + key + "Ctl"), fb = $("g" + key + "Fb"), next = $("g" + key + "Next"), go = $("g" + key + "Go"), pairs = {};
    function lv() { return game.levels[cur]; }
    function all() { return J.values(lv(), vals); }
    function still() { run++; var s = SCENE[key](lv(), all(), null); pl.still(C7.S[s[0]], s[1]); }
    function say(t, cls) { fb.innerHTML = subs(t); fb.className = "fb" + (cls ? " " + cls : ""); }
    function levels() {
      bar.innerHTML = game.levels.map(function (l, i) {
        var s = best[i] || 0, word = l.goal === "guess" ? "รอบ " : "ด่าน ";
        return '<button type="button" data-v="' + i + '" aria-pressed="' + (i === cur) + '">' + word + (i + 1) + '<span class="st">' + "★★★".slice(0, s) + "☆☆☆".slice(0, 3 - s) + "</span></button>";
      }).join("");
    }
    function controls() {
      var L = lv();
      pick.hidden = !L.pick; pick.innerHTML = "";
      if (L.pick) pick.innerHTML = '<span class="pklab">' + L.pick.label + "</span>" + L.pick.opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (vals[L.pick.key] === o[0]) + '">' + o[1] + "</button>"; }).join("");
      ctl.innerHTML = L.ctl.map(function (c) {
        var id = "g" + key + "c_" + c[0];
        return '<div class="ctrl crow"><label for="' + id + '">' + c[1] + '</label><div class="rn"><input id="' + id + '" type="range" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + vals[c[0]] + '"><input id="' + id + 'n" type="number" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + vals[c[0]] + '" inputmode="decimal" aria-label="' + c[1] + ' พิมพ์ค่า"></div></div>';
      }).join("");
      pairs = {};
      L.ctl.forEach(function (c) { pairs[c[0]] = C1.pair("g" + key + "c_" + c[0], function (x) { vals[c[0]] = x; next.hidden = true; say(""); still(); }); });
    }
    function load(i) {
      cur = i; tries = 0; hints = 0; hits = []; vals = {};
      var L = lv();
      L.ctl.forEach(function (c) { vals[c[0]] = c[5]; });
      if (L.pick) vals[L.pick.key] = L.pick.init;
      mis.innerHTML = subs(L.text); next.hidden = true; say(L.pick && !L.pick.init ? "เลือกคำทาย แล้วกดปุ่มปล่อย" : "ปรับค่าแล้วกดปุ่มเพื่อดูผล");
      levels(); controls(); still();
    }
    bar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) load(+b.getAttribute("data-v")); });
    pick.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      vals[lv().pick.key] = b.getAttribute("data-v");
      Array.prototype.forEach.call(pick.querySelectorAll("button"), function (q) { q.setAttribute("aria-pressed", q === b); });
      next.hidden = true; say(""); still();
    });
    /* sim 5 level 1: the cut point can also be dragged around the circle */
    if (key === "5") C1.drag(svg, function (p) { return lv().goal === "cut" && Math.hypot(p.x - 170, p.y - 250) < 85 ? "cut" : null; }, function (p) {
      var a = Math.round(Math.atan2(250 - p.y, p.x - 170) / D2R);
      vals.cut = (a + 360) % 360; pairs.cut.set(vals.cut); next.hidden = true; say(""); still();
    });
    go.addEventListener("click", function () {
      var L = lv(), v = all(), mine = ++run;
      if (L.goal === "guess" && !v.g) { say("เลือกคำทายก่อนนะ", "try"); return; }
      var R = J["g" + key](L, v), s = SCENE[key](L, v, R);
      tries++; say("ดูผล…");
      pl.play(C7.S[s[0]], s[1], function () {
        if (mine !== run) return;
        var msg = SAY[key](L, v, R), win = R.ok;
        if (L.goal === "pair" && R.ok) {
          if (!hits.some(function (h) { return Math.abs(h - v.th) >= 20; })) {
            win = false; hits.push(v.th);
            say("ลงครั้งที่ 1 ด้วยมุม " + num(v.th, 1) + "° ต่อไปหาอีกมุมที่ต่างกันอย่างน้อย 20° ที่ลงตะกร้าเดียวกัน", "good"); return;
          }
          msg = "ลงครบ 2 มุมแล้ว! เป็นมุมคู่ที่รวมกันได้ประมาณ 90° ได้ระยะเท่ากันเพราะ sin2θ เท่ากัน";
        }
        if (L.goal === "guess") {
          if (tries === 1) { firsts[cur] = !!R.ok; best[cur] = R.ok ? 3 : 0; levels(); }
          var n = Object.keys(firsts).filter(function (k) { return firsts[k]; }).length;
          say(msg + " (ทายถูกตั้งแต่ครั้งแรก " + n + "/3 รอบ)", R.ok ? "good" : "try"); next.hidden = cur >= game.levels.length - 1; return;
        }
        if (win) {
          var st = J.stars(L.goal === "pair" ? tries - 1 : tries); best[cur] = Math.max(best[cur] || 0, st); levels();
          say(msg + "  " + "★★★".slice(0, st), "good"); next.hidden = cur >= game.levels.length - 1;
        } else say(msg + (tries >= 3 ? "  (กด “คำใบ้” ช่วยได้นะ)" : "  ลองใหม่ได้เลย"), "try");
      });
    });
    $("g" + key + "Re").addEventListener("click", function () { var t = tries, h = hints; load(cur); tries = t; hints = h; });
    $("g" + key + "Hint").addEventListener("click", function () { var L = lv(); say("คำใบ้: " + L.hint[Math.min(hints, L.hint.length - 1)], "try"); hints++; });
    next.addEventListener("click", function () { load(cur + 1); });
    load(0);
  });

  /* sim 4 challenges */
  [0, 1, 2].forEach(function (i) {
    var setb = $("c4" + i + "Set"), go = $("c4" + i + "Go"), fb = $("c4" + i + "Fb"), found = {}, tries = 0;
    if (!go || !C7.xy) return;
    setb.addEventListener("click", function () {
      var o = obj(C4[i].set); o.t = 0; C7.xy.load(o); found = {};
      fb.className = "fb"; fb.textContent = "ตั้งค่าแล้ว เลื่อนเวลา t ด้านบน แล้วกลับมากดตรวจ";
      $("s4Svg").scrollIntoView({ block: "center", behavior: C1.reduce ? "auto" : "smooth" });
    });
    go.addEventListener("click", function () {
      var s = C7.xy.state(), R = J.c4(i, s), times = C4[i].times; tries++;
      function put(t) { fb.innerHTML = subs(t); }
      if (!R.setup) { fb.className = "fb try"; put("ค่า u, θ หรือความสูงไม่ตรงกับโจทย์ กด “ตั้งค่า” ก่อน"); return; }
      var p = C7.prjModel(s), y = p.uy * s.t - G * s.t * s.t / 2, vy = p.uy - G * s.t;
      if (R.ok) {
        found[R.hit] = true;
        var n = Object.keys(found).length;
        fb.className = "fb good";
        if (n === times.length) put(i === 1 ? "ถูกต้อง! ที่ t = 4 s v_y = 0 เหลือแต่ vₓ จึง v = 30 m/s ไม่ใช่ศูนย์" : "ครบทั้ง 2 เวลา: t = " + times[0] + " s (ขาขึ้น) และ " + times[1] + " s (ขาลง)");
        else fb.textContent = "ได้เวลาหนึ่งแล้ว (" + (vy > 0 ? "ตอนขาขึ้น" : "ตอนขาลง") + ") ยังมีอีกเวลาที่สูงเท่ากัน เลื่อนแล้วกดตรวจอีกครั้ง";
      } else {
        fb.className = "fb try";
        fb.innerHTML = subs(i === 1 ? "ตอนนี้ v_y = " + num(vy, 1) + " m/s ยังไม่เป็นศูนย์ " + (vy > 0 ? "วัตถุยังขึ้นอยู่" : "วัตถุกำลังลงแล้ว") : "ตอนนี้สูงกว่าจุดโยน " + num(y, 1) + " m ยังไม่ตรง " + (tries >= 2 ? "คำใบ้: ตั้ง Δy = u_y t − ½gt² แล้วแก้สมการกำลังสอง" : "ลองดูกราฟ y–t ประกอบ"));
      }
    });
  });
})(typeof window !== "undefined" ? window : globalThis);
