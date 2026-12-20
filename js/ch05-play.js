/* M.4 chapter 5 mini-games (sims 1, 3, 5, 6, 8). Needs ch01-lib.js, ch05-sim.js (C5) and window.C5M (levels).
   J.gN(level, values) are pure judges, compared with python by ch05_check.py. No sound, no timer, unlimited retries. */
(function (root) {
  "use strict";
  var G = 10;
  var COS = { 37: 0.8, 53: 0.6, 60: 0.5, 90: 0 }, SIN = { 30: 0.5, 37: 0.6, 53: 0.8 };
  function cosd(a) { return COS[a] != null ? COS[a] : Math.cos(a * Math.PI / 180); }
  function sind(a) { return SIN[a] != null ? SIN[a] : Math.sin(a * Math.PI / 180); }

  /* ============ judges ============ */
  var J = {};
  J.g1 = function (lv, v) {
    var Fx = v.F * cosd(v.th), N = Math.max(0, v.m * G - v.F * sind(v.th)), f = v.mu * N, move = Fx > f + 1e-9, ok;
    var W = move ? Fx * v.s : 0;
    if (lv.goal === "work") ok = move && Math.abs(W - lv.W0) <= lv.tol + 1e-9;
    else if (lv.goal === "const") ok = Fx > 0 && Math.abs(Fx - f) <= lv.tol + 1e-9;
    else ok = move && v.F <= lv.Fmax + 1e-9;
    return { Fx: Fx, f: f, move: move, W: W, ok: ok };
  };
  J.g3 = function (lv, v) {
    var P, ok;
    if (lv.goal === "B") { P = v.mB * G * v.h / v.tB; ok = v.mB > v.mA && Math.abs(P - v.mA * G * v.h / v.tA) <= lv.tol + 1e-9; }
    else if (lv.goal === "time") { P = v.m * G * v.h / v.t; ok = Math.abs(P - lv.P0) <= lv.tol + 1e-9; }
    else { P = v.m * G * v.v; ok = Math.abs(P - lv.P0) <= lv.tol + 1e-9; }
    return { P: P, ok: ok };
  };
  J.g5 = function (lv, v) {
    if (lv.goal === "hill") return { ok: v.h > lv.H + 1e-9 && v.h <= lv.hmax + 1e-9, low: v.h <= lv.H + 1e-9 };
    if (lv.goal === "speed") { var s = Math.sqrt(2 * G * v.h); return { v: s, ok: Math.abs(s - lv.v0) <= lv.tol + 1e-9 }; }
    var d = v.h / lv.mu, r = d % 8, at = r <= 4 ? r : 8 - r, pass = Math.ceil(d / 4 - 1e-9);
    return { d: d, at: at, pass: pass, ok: pass === 3 && Math.abs(at - 2) <= lv.tol + 1e-9 };
  };
  J.g6 = function (lv, v) {
    var E = 0.5 * v.k * v.x * v.x, d;
    if (lv.goal === "v") d = E / (v.m * G);
    else if (lv.goal === "ramp") d = E / (v.m * G * 0.5);
    else d = E / (v.mu * v.m * G);
    var ok = lv.goal === "rough" ? d >= lv.lo - 1e-9 && d <= lv.hi + 1e-9 : Math.abs(d - lv.target) <= lv.tol + 1e-9;
    var mid = lv.goal === "rough" ? (lv.lo + lv.hi) / 2 : lv.target;
    return { d: d, ok: ok, short: d < mid };
  };
  J.g8 = function (lv, v) {
    var W = v.m * G, MA = v.type === "lever" ? (v.L - v.a) / v.a : v.type === "pfix" ? 1 : v.type === "pmov" ? 2 : v.type === "p4" ? 4 : v.s / v.h;
    var F = W / (MA * v.eff / 100), strong = F <= lv.Fmax + 1e-9, ok = strong;
    if (lv.goal === "lever") ok = strong && v.a >= lv.amin - 1e-9;
    else if (lv.goal === "pulley") ok = strong && MA <= 2 + 1e-9;
    else ok = strong && v.type === "incline";
    return { MA: MA, F: F, strong: strong, ok: ok };
  };
  J.stars = function (tries) { return tries <= 2 ? 3 : tries <= 4 ? 2 : 1; };
  J.values = function (lv, v) { var o = {}, k; for (k in lv.fix) o[k] = lv.fix[k]; for (k in v) o[k] = v[k]; return o; };
  root.C5J = J;
  if (typeof document === "undefined") { if (typeof module !== "undefined") module.exports = J; return; }

  var C1 = root.C1, C5 = root.C5, M = root.C5M;
  if (!C1 || !C5 || !M) return;
  var $ = C1.$, num = C5.h.num;

  /* params for the scene of each game */
  var SCENE = {
    1: ["drag", function (lv, v) { return lv.goal === "const" ? Object.assign({ v0: 2 }, v) : v; }],
    3: ["race", function (lv, v) {
      if (lv.goal === "B") return { list: [{ name: "น้อง A", m: v.mA, h: v.h, t: v.tA }, { name: "น้อง B", m: v.mB, h: v.h, t: v.tB }] };
      if (lv.goal === "time") return { list: [{ name: "มอเตอร์ 2 kW", m: v.m, h: v.h, t: v.t }], target: 2000 };
      return { list: [{ name: "ปั้นจั่น", m: v.m, h: v.h, t: v.h / v.v }], target: 8000 };
    }],
    5: ["coaster", function (lv, v) { return { track: lv.track, h: v.h, H: lv.H || 0, m: v.m || 200, mu: v.mu || 0 }; }],
    6: ["spring", function (lv, v) { return Object.assign({ mode: lv.mode, target: lv.target, lo: lv.lo, hi: lv.hi }, v); }],
    8: ["machine", function (lv, v) { return Object.assign({ Fmax: lv.Fmax }, v); }]
  };
  /* message after a release: must describe what actually happened */
  var SAY = {
    1: function (lv, v, R) {
      if (R.ok) return lv.goal === "work" ? "เยี่ยม! แรงดึงทำงาน " + num(R.W, 1) + " J ตรงเป้า" : lv.goal === "const" ? "นิ่งมาก! แรงดึงแนวราบกับแรงเสียดทานเท่ากันพอดี กล่องไปด้วยความเร็วเกือบคงที่" : "กล่องขยับแล้ว! เอียงเชือกช่วยยกกล่อง แรงเสียดทานจึงลดลง";
      if (lv.goal === "const") return R.Fx < R.f ? "แรงดึงแนวราบ " + num(R.Fx, 1) + " N น้อยกว่าแรงเสียดทาน " + num(R.f, 1) + " N กล่องช้าลง" : "แรงดึงแนวราบ " + num(R.Fx, 1) + " N มากกว่าแรงเสียดทาน " + num(R.f, 1) + " N กล่องเร็วขึ้นเรื่อย ๆ";
      if (!R.move) return "กล่องไม่ขยับ เพราะแรงแนวราบ " + num(R.Fx, 1) + " N ไม่เกินแรงเสียดทาน " + num(R.f, 1) + " N งานจึงเป็น 0";
      return "แรงดึงทำงาน " + num(R.W, 1) + " J " + (R.W < lv.W0 ? "ยังน้อยกว่า" : "มากกว่า") + " 200 J";
    },
    3: function (lv, v, R) {
      if (R.ok) return lv.goal === "B" ? "กำลังเท่ากันแล้ว! ของหนักกว่าก็ใช้เวลานานกว่าในสัดส่วนเดียวกัน" : "ตรงเป้า! กำลัง " + num(R.P, 0) + " W";
      if (lv.goal === "B" && !(v.mB > v.mA)) return "กล่องของ B ต้องหนักกว่าของ A (มากกว่า " + num(v.mA) + " kg)";
      if (lv.goal === "B") { var PA = v.mA * G * v.h / v.tA; return "กำลังของ B = " + num(R.P, 1) + " W แต่ของ A = " + num(PA, 1) + " W  กำลังของ B " + (R.P > PA ? "มากไป" : "น้อยไป"); }
      if (lv.goal === "time") return "ใช้ " + num(v.t) + " s ได้กำลัง " + num(R.P, 1) + " W " + (R.P > lv.P0 ? "มากกว่า 2000 W แปลว่าเร็วเกินกำลังมอเตอร์" : "น้อยกว่า 2000 W มอเตอร์ทำได้เร็วกว่านี้");
      return "ตอนนี้ใช้กำลัง " + num(R.P, 0) + " W " + (R.P > lv.P0 ? "มากกว่า" : "น้อยกว่า") + " 8000 W";
    },
    5: function (lv, v, R) {
      if (lv.goal === "hill") return R.ok ? "ข้ามเนินแล้ว! ปล่อยสูงกว่าเนินจึงยังเหลือพลังงานจลน์ตรงยอด" : R.low ? (v.h >= lv.H - 1e-9 ? "สูงเท่าเนินพอดี รถหมดความเร็วตรงยอดจึงข้ามไม่ได้" : "รถไหลกลับ ขึ้นได้สูงสุดแค่ " + num(v.h) + " m แต่เนินสูง 8 m") : "ข้ามได้ แต่จุดปล่อยสูงเกิน 8.5 m ที่สร้างได้";
      if (lv.goal === "speed") return R.ok ? "ใช่เลย! v = " + num(R.v, 2) + " m/s และมวลเท่าไรก็ได้คำตอบเดิม" : "ความเร็วที่จุดต่ำสุด " + num(R.v, 2) + " m/s " + (R.v < 10 ? "ช้าไป จุดปล่อยยังต่ำไป" : "เร็วไป จุดปล่อยสูงไป");
      return R.ok ? "เป๊ะ! รถไถลบน BC รวม " + num(R.d, 1) + " m แล้วหยุดตรงกลางในเที่ยวที่ 3" : "รถไถลบน BC รวม " + num(R.d, 1) + " m หยุดห่างจาก B " + num(R.at, 1) + " m ในเที่ยวที่ " + R.pass;
    },
    6: function (lv, v, R) {
      var what = (lv.goal === "v" ? "ลูกบอลขึ้นสูง " : "ลูกบอลไปได้ ") + num(R.d, 2) + " m";
      return R.ok ? "ยิงเข้าเป้า! " + what : R.short ? "ยังไม่ถึงเป้า " + what + " เพราะพลังงานสปริง ½kx² น้อยไป" : "เลยเป้า " + what + " เพราะพลังงานสปริง ½kx² มากไป";
    },
    8: function (lv, v, R) {
      if (R.ok) return "ยกได้แล้ว! ใช้แรง " + num(R.F, 1) + " N (M.A. ทฤษฎี = " + num(R.MA, 2) + ") แต่มือต้องขยับไกลกว่าของ " + num(R.MA, 2) + " เท่า";
      if (!R.strong) return "ต้องใช้แรง " + num(R.F, 1) + " N เกินที่น้องไหว ของจึงไม่ขยับ";
      if (lv.goal === "lever") return "แรงพอ แต่หินหนุนอยู่ใกล้หีบเกินไป วางใต้หีบไม่ได้ (ต้องห่างอย่างน้อย " + num(lv.amin, 2) + " m)";
      if (lv.goal === "pulley") return "ยกได้ แต่ยังมีรอกแบบที่ง่ายกว่านี้ก็พอ";
      return "ยกได้ แต่โจทย์ให้เลือกไม้กระดานหรือรอก 1 ตัว";
    }
  };

  Object.keys(M).forEach(function (key) {
    var game = M[key], svg = $("g" + key + "Svg"); if (!svg) return;
    var S = C5.S[SCENE[key][0]], pl = C5.player(svg), cur = 0, tries = 0, hints = 0, vals = {}, best = {};
    var bar = $("g" + key + "Lv"), mis = $("g" + key + "Mis"), pick = $("g" + key + "Pick"), ctl = $("g" + key + "Ctl"), fb = $("g" + key + "Fb"), next = $("g" + key + "Next"), go = $("g" + key + "Go");
    function lv() { return game.levels[cur]; }
    function scene() { return SCENE[key][1](lv(), J.values(lv(), vals)); }
    function still() { pl.still(S, scene()); }
    function say(t, cls) { fb.textContent = t; fb.className = "fb" + (cls ? " " + cls : ""); }
    function levels() {
      bar.innerHTML = game.levels.map(function (l, i) {
        var s = best[i] || 0;
        return '<button type="button" data-v="' + i + '" aria-pressed="' + (i === cur) + '">ด่าน ' + (i + 1) + '<span class="st">' + "★★★".slice(0, s) + "☆☆☆".slice(0, 3 - s) + "</span></button>";
      }).join("");
    }
    function controls() {
      var L = lv();
      pick.hidden = !L.pick; pick.innerHTML = "";
      if (L.pick) pick.innerHTML = '<span class="pklab">' + L.pick.label + "</span>" + L.pick.opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (vals[L.pick.key] === o[0]) + '">' + o[1] + "</button>"; }).join("");
      ctl.innerHTML = L.ctl.map(function (c) {
        var id = "g" + key + "c_" + c[0];
        return '<div class="ctrl crow" data-k="' + c[0] + '"><label for="' + id + '">' + c[1] + '</label><div class="rn"><input id="' + id + '" type="range" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + vals[c[0]] + '"><input id="' + id + 'n" type="number" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + vals[c[0]] + '" inputmode="decimal" aria-label="' + c[1] + ' พิมพ์ค่า"></div></div>';
      }).join("");
      L.ctl.forEach(function (c) { C1.pair("g" + key + "c_" + c[0], function (x) { vals[c[0]] = x; next.hidden = true; say(""); still(); }); });
      extra();
    }
    function extra() { /* sim 8 level 3: the plank slider only matters for the incline */
      if (key === "8" && lv().goal === "incline") ctl.hidden = vals.type !== "incline"; else ctl.hidden = false;
    }
    function load(i) {
      cur = i; tries = 0; hints = 0; vals = {};
      var L = lv();
      L.ctl.forEach(function (c) { vals[c[0]] = c[5]; });
      if (L.pick) vals[L.pick.key] = L.pick.init;
      mis.textContent = L.text; next.hidden = true; say("ปรับค่าแล้วกด " + game.go.replace("▶ ", "“") + "”");
      levels(); controls(); still();
    }
    bar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) load(+b.getAttribute("data-v")); });
    pick.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      vals[lv().pick.key] = b.getAttribute("data-v");
      Array.prototype.forEach.call(pick.querySelectorAll("button"), function (q) { q.setAttribute("aria-pressed", q === b); });
      next.hidden = true; say(""); extra(); still();
    });
    go.addEventListener("click", function () {
      var L = lv(), v = J.values(L, vals), R = J["g" + key](L, v), at = cur;
      tries++; say("ดูผล…");
      pl.play(S, scene(), function () {
        if (at !== cur) return;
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
})(typeof window !== "undefined" ? window : globalThis);
