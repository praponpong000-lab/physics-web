/* Chapter 17 simulations: buoyancy, stretching a wire, leaking tank and venturi pipe (Bernoulli),
   a ball falling in a viscous liquid, pressure under a liquid surface and a hydraulic press. g = 10 m/s^2. */
(function () {
  "use strict";
  // a missing element (e.g. an old cached page) gets a detached stand-in so one sim cannot break the others
  var $ = function (id) { return document.getElementById(id) || document.createElement("output"); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", RED = "#c0336f", BLUE = "#2563EB", GOLD = "#B45309",
    GREEN = "#0d8458", FONT = "Prompt, sans-serif", G = 10;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var draws = [];
  function redrawAll() { draws.forEach(function (f) { f(); }); }
  var rz = 0;
  window.addEventListener("resize", function () {
    if (!rz) rz = requestAnimationFrame(function () { rz = 0; redrawAll(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawAll);

  // ---------- helpers (same as the chapter 16 file) ----------
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function stage(cv, ratio) {
    var st = { w: 0, h: 0, d: 0 };
    st.begin = function () {
      var w = cv.clientWidth || 300, d = Math.min(window.devicePixelRatio || 1, 2);
      var h = Math.round(w * (typeof ratio === "function" ? ratio(w) : ratio));
      if (w !== st.w || h !== st.h || d !== st.d) {
        cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + "px";
        st.w = w; st.h = h; st.d = d;
      }
      var g = cv.getContext("2d");
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash([]); g.globalAlpha = 1;
      return g;
    };
    return st;
  }
  function font(g, px, bold) { g.font = (bold ? "600 " : "") + px + "px " + FONT; }
  function txt(g, s, x, y, col, align, px, bold) {
    font(g, px || 12, bold); g.fillStyle = col || INK; g.textAlign = align || "left"; g.fillText(s, x, y);
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function line(g, pts, col, w, dash) {
    g.strokeStyle = col || INK; g.lineWidth = w || 2; g.setLineDash(dash || []); g.beginPath();
    pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.stroke(); g.setLineDash([]);
  }
  function arrow(g, x1, y1, x2, y2, col, w) {
    var len = Math.hypot(x2 - x1, y2 - y1); if (len < 1.5) return;
    var a = Math.atan2(y2 - y1, x2 - x1), hs = Math.min(9, len);
    line(g, [[x1, y1], [x2 - hs * 0.7 * Math.cos(a), y2 - hs * 0.7 * Math.sin(a)]], col, w || 3);
    g.fillStyle = col; g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - hs * Math.cos(a - 0.5), y2 - hs * Math.sin(a - 0.5));
    g.lineTo(x2 - hs * Math.cos(a + 0.5), y2 - hs * Math.sin(a + 0.5)); g.closePath(); g.fill();
  }
  function dot(g, x, y, r, fill, stroke) {
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
  }
  function slider(id, cb, fmt) {
    var el = $(id), out = $(id + "o");
    function show(v) { out.textContent = fmt ? fmt(v) : String(v); }
    el.addEventListener("input", function () { show(+el.value); cb(+el.value, true); });
    show(+el.value); cb(+el.value, false);
    return { el: el, set: function (v) { el.value = v; show(v); }, show: show };
  }
  function seg(id, cb) {
    var all = document.querySelectorAll("#" + id + " button");
    Array.prototype.forEach.call(all, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(all, function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        cb(b.getAttribute("data-v"));
      });
    });
  }
  function looper(cv, step) {
    var c = { on: false, vis: true, last: 0, raf: 0 };
    function frame(t) {
      c.raf = 0;
      if (!c.on || !c.vis) { c.last = 0; return; }
      var dt = c.last ? Math.min(0.05, (t - c.last) / 1000) : 0; c.last = t;
      step(dt); kick();
    }
    function kick() { if (c.on && c.vis && !c.raf) c.raf = requestAnimationFrame(frame); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        c.vis = es[es.length - 1].isIntersecting; if (!c.vis) c.last = 0; kick();
      }).observe(cv);
    }
    c.set = function (on) { c.on = on; if (!on) c.last = 0; kick(); };
    return c;
  }
  // compact number: scientific notation outside 0.001 .. 10000
  var SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  function num(v, n) {
    n = n || 3;
    if (!isFinite(v)) return "-";
    if (Math.abs(v) < 1e-12) return "0";
    var a = Math.abs(v);
    if (a >= 0.001 && a < 10000) {
      var d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
      return v.toFixed(Math.min(d, 4));
    }
    var parts = v.toExponential(n - 2 > 0 ? n - 2 : 1).split("e");
    return parts[0] + "×10" + String(+parts[1]).split("").map(function (c) { return SUP[c]; }).join("");
  }

  // ---------- 1) buoyancy ----------
  (function () {
    var cv = document.getElementById("byStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.95 : 0.7; });
    var s = { rl: 1000, ro: 600, V: 2, hang: false }, y = null, loop;
    var NAMES = { 1000: "น้ำ", 1030: "น้ำทะเล", 800: "น้ำมัน", 13600: "ปรอท" };
    var COL = { 1000: "#BFDBFE", 1030: "#A5D8E6", 800: "#FDE68A", 13600: "#CBD5E1" };
    function calc() {
      var V = s.V / 1000, mg = s.ro * V * G, full = s.rl * V * G, r = { mg: mg, T: 0, N: 0, mode: "float" };
      if (s.ro < s.rl) { r.frac = s.ro / s.rl; r.FB = mg; }
      else if (s.hang) { r.frac = 1; r.FB = full; r.T = mg - full; r.mode = "hung"; }
      else if (s.ro === s.rl) { r.frac = 1; r.FB = full; r.mode = "neutral"; }
      else { r.frac = 1; r.FB = full; r.N = mg - full; r.mode = "sink"; }
      return r;
    }
    function geom() {
      var W = st.w, H = st.h, tx = W * 0.2, tw = W * 0.6, bot = H - 12, base = H * 0.52, top = H * 0.2;
      var side = Math.cbrt(s.V / 5) * Math.min(H * 0.22, tw * 0.34);
      var rise = (s.V / 5) * H * 0.09;
      return { W: W, H: H, tx: tx, tw: tw, bot: bot, base: base, top: top, side: side, rise: rise };
    }
    function target(m, r) {
      var level = m.base - m.rise * r.frac;
      if (r.mode === "float") return level - m.side * (1 - r.frac);
      if (r.mode === "sink") return m.bot - m.side - 2;
      return level + (m.bot - level - m.side) * 0.4;
    }
    function draw() {
      st.w || st.begin();
      var g = st.begin(), r = calc(), m = geom();
      if (y === null || !loop.on) y = target(m, r);
      var cx = m.tx + m.tw / 2, level = m.base - m.rise * r.frac;
      g.fillStyle = COL[s.rl]; g.fillRect(m.tx, level, m.tw, m.bot - level);
      line(g, [[m.tx, m.top], [m.tx, m.bot], [m.tx + m.tw, m.bot], [m.tx + m.tw, m.top]], INK, 3);
      line(g, [[m.tx, m.base], [m.tx + m.tw, m.base]], MUTED, 1.5, [5, 4]);
      txt(g, NAMES[s.rl], m.tx + 8, m.bot - 8, INK, "left", 13, true);
      // spring scale and string
      if (s.hang) {
        var slack = r.T < 1e-9;
        g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2; rrect(g, cx - 34, 4, 68, 24, 6); g.fill(); g.stroke();
        txt(g, num(r.T) + " N", cx, 21, GREEN, "center", 13, true);
        if (slack) { g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, 28); g.quadraticCurveTo(cx + 22, (28 + y) / 2, cx, y); g.stroke(); }
        else line(g, [[cx, 28], [cx, y]], INK, 1.5);
      }
      // object
      g.fillStyle = "#FDBA74"; g.strokeStyle = INK; g.lineWidth = 2; rrect(g, cx - m.side / 2, y, m.side, m.side, 3); g.fill(); g.stroke();
      var mid = y + m.side / 2;
      // arrows: length relative to the largest force
      var big = Math.max(r.mg, r.FB), L = m.H * 0.24;
      var len = function (f) { return Math.max(10, f / big * L); };
      var off = Math.max(m.side / 2 + 7, 14);
      arrow(g, cx + 5, mid, cx + 5, Math.min(m.H - 3, mid + len(r.mg)), INK, 3);
      arrow(g, cx - 5, mid, cx - 5, mid - len(r.FB), RED, 3);
      if (r.T > 1e-9) arrow(g, cx + off, y, cx + off, y - len(r.T), GREEN, 3);
      if (r.N > 1e-9) arrow(g, cx + off, y + m.side, cx + off, y + m.side - len(r.N), GOLD, 3);
      // legend on the side margins, so labels never sit on top of arrows
      var items = [["mg", INK, r.mg], ["F_B", RED, r.FB]];
      if (r.mode === "hung") items.push(["T", GREEN, r.T]);
      if (r.mode === "sink") items.push(["N", GOLD, r.N]);
      items.forEach(function (it, i) {
        var ly = m.H * 0.3 + i * 40, x = m.tx + m.tw + 8;
        txt(g, it[0] === "F_B" ? "FB" : it[0], x, ly, it[1], "left", 13, true);
        txt(g, num(it[2], 3) + " N", x, ly + 16, it[1], "left", 11);
      });
      txt(g, "มวล", 4, m.H * 0.3, MUTED, "left", 11); txt(g, num(s.ro * s.V / 1000) + " kg", 4, m.H * 0.3 + 15, INK, "left", 11, true);
      $("byF").textContent = num(r.FB) + " N";
      $("byP").textContent = (r.frac * 100).toFixed(r.frac < 0.1 ? 1 : 0) + "%";
      $("byTL").textContent = s.hang ? "ตาชั่งอ่าน" : "แรงจากก้นถัง";
      $("byT").textContent = num(s.hang ? r.T : r.N) + " N";
      var why;
      if (r.mode === "float") why = (s.hang ? "วัตถุเบากว่าของเหลว เชือกหย่อน ตาชั่งอ่านศูนย์ วัตถุลอยเอง" : "วัตถุลอย แรงลอยตัวเท่ากับน้ำหนัก จมตามสัดส่วนความหนาแน่น");
      else if (r.mode === "neutral") why = "ความหนาแน่นเท่ากับของเหลว จมทั้งก้อนและลอยนิ่งได้ทุกระดับ";
      else if (r.mode === "sink") why = "วัตถุจมถึงก้น แรงลอยตัวน้อยกว่าน้ำหนัก ก้นถังช่วยดันส่วนที่เหลือ N = mg − FB";
      else why = r.T > 1e-9 ? "แขวนจมทั้งก้อน ตาชั่งอ่าน T = mg − FB" : "ความหนาแน่นเท่ากับของเหลว ตาชั่งอ่านศูนย์";
      $("byWhy").textContent = why;
    }
    loop = looper(cv, function (dt) {
      var t = target(geom(), calc());
      y += (t - y) * Math.min(1, dt * 4);
      if (Math.abs(t - y) < 0.5) loop.set(false);
      draw();
    });
    function change() {
      if (reduce || y === null) { loop && loop.set(false); draw(); }
      else { loop.set(true); draw(); }
    }
    seg("byLiq", function (v) { s.rl = +v; change(); });
    seg("byHang", function (v) { s.hang = v === "1"; change(); });
    slider("byRho", function (v) { s.ro = v; change(); });
    slider("byVol", function (v) { s.V = v; change(); });
    draws.push(function () { loop.set(false); draw(); });
    draw();
  })();

  // ---------- 2) stretching a wire (qualitative beyond the proportional limit) ----------
  (function () {
    var cv = document.getElementById("wrStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.9 : 0.6; });
    // Y from the course table; stress limits are illustrative model values (Pa)
    var MAT = {
      steel: { Y: 20e10, p: 2.5e8, b: 2.9e8, c: 3.2e8, u: 5.0e8 },
      copper: { Y: 11e10, p: 0.7e8, b: 0.85e8, c: 1.0e8, u: 2.2e8 },
      brass: { Y: 9.1e10, p: 1.2e8, b: 1.45e8, c: 1.7e8, u: 3.4e8 },
      alu: { Y: 7.0e10, p: 0.6e8, b: 0.75e8, c: 0.9e8, u: 1.6e8 }
    };
    var s = { mat: "steel", m: 10, d: 1, L: 2, max: 0, broken: false, released: false };
    function pts(mt) { // [stress, strain, schematic x]
      return [[0, 0, 0], [mt.p, mt.p / mt.Y, 0.3], [mt.b, 1.15 * mt.b / mt.Y, 0.38], [mt.c, 3 * mt.c / mt.Y, 0.55], [mt.u, 0.12, 1]];
    }
    function interp(sig, k) {
      var p = pts(MAT[s.mat]), i = 1;
      while (i < p.length - 1 && sig > p[i][0]) i++;
      var a = p[i - 1], b = p[i], f = clamp((sig - a[0]) / (b[0] - a[0]), 0, 1);
      return a[k] + (b[k] - a[k]) * f;
    }
    function state() {
      var mt = MAT[s.mat], A = Math.PI * Math.pow(s.d / 2000, 2), applied = s.released ? 0 : s.m * G / A;
      if (!s.broken) {
        if (applied > mt.u) s.broken = true;
        else s.max = Math.max(s.max, applied);
      }
      var perm = s.max > mt.b ? interp(s.max, 1) - s.max / mt.Y : 0;
      var permX = s.max > mt.b ? Math.max(0, interp(s.max, 2) - 0.3 * s.max / mt.p) : 0;
      var eps, x;
      if (applied >= s.max) { eps = interp(applied, 1); x = interp(applied, 2); }
      else if (s.max > mt.b) { // unload or reload along a line parallel to the first part
        eps = perm + applied / mt.Y; x = permX + (interp(s.max, 2) - permX) * (s.max ? applied / s.max : 0);
      } else { eps = interp(applied, 1); x = interp(applied, 2); }
      return { mt: mt, applied: applied, eps: eps, x: x, perm: perm, permX: permX };
    }
    function draw() {
      var r = state(), g = st.begin(), W = st.w, H = st.h, mt = r.mt;
      var wx = Math.max(34, W * 0.13), gx0 = W * 0.34, gx1 = W - 10, gy0 = H - 28, gy1 = 24;
      // wire and mass
      g.fillStyle = "#94A3B8"; g.fillRect(wx - 28, 8, 56, 10);
      var base = H * 0.42, ext = (s.broken ? 1 : r.x) * H * 0.26, end = 18 + base + ext;
      line(g, [[wx - 28, 18 + base], [wx + 28, 18 + base]], MUTED, 1.5, [4, 3]);
      var th = 1.2 + s.d * 2.2;
      if (s.broken) {
        line(g, [[wx, 18], [wx, 18 + base * 0.45]], "#475569", th);
        line(g, [[wx, 18 + base * 0.7], [wx, H - 48]], "#475569", th);
        txt(g, "ขาด", wx + 10, 18 + base * 0.6, RED, "left", 14, true);
        g.fillStyle = "#475569"; rrect(g, wx - 20, H - 48, 40, 24, 4); g.fill();
        txt(g, s.m + " kg", wx, H - 8, INK, "center", 12, true);
      } else {
        line(g, [[wx, 18], [wx, end]], "#475569", th);
        if (!s.released && s.m > 0) { g.fillStyle = "#475569"; rrect(g, wx - 20, end, 40, 24, 4); g.fill(); txt(g, s.m + " kg", wx, end + 17, "#fff", "center", 11, true); }
        else dot(g, wx, end, 4, INK);
      }
      // stress-strain graph (schematic strain axis)
      var X = function (v) { return gx0 + v * (gx1 - gx0) * 0.96; }, Y = function (sg) { return gy0 - sg / mt.u * (gy0 - gy1 - 8); };
      line(g, [[gx0, gy1 - 6], [gx0, gy0], [gx1, gy0]], INK, 1.5);
      txt(g, "ความเค้น σ", gx0 + 4, 12, MUTED, "left", 11);
      txt(g, "ความเครียด ε (ไม่ตามสเกล)", gx1, H - 8, MUTED, "right", 11);
      var p = pts(mt), curve = p.map(function (q) { return [X(q[2]), Y(q[0])]; });
      line(g, curve, "#A5B4FC", 3);
      var names = ["a", "b", "c", "d"], dx = [-9, -4, 7, -4], dy = [-3, -9, 13, -8];
      for (var i = 1; i <= 4; i++) {
        dot(g, curve[i][0], curve[i][1], 3.5, "#fff", INK);
        txt(g, names[i - 1], curve[i][0] + dx[i - 1], curve[i][1] + dy[i - 1], INK, "center", 12, true);
      }
      if (!s.broken && s.max > mt.b) line(g, [[X(r.permX), gy0], [X(interp(s.max, 2)), Y(s.max)]], RED, 2, [5, 4]);
      if (s.broken) txt(g, "✕", curve[4][0], curve[4][1] + 6, RED, "center", 20, true);
      else dot(g, X(r.x), Y(r.applied), 6, RED, "#fff");
      var A = Math.PI * Math.pow(s.d / 2000, 2), shown = s.released ? 0 : s.m * G / A;
      $("wrS").textContent = s.broken ? "ลวดขาด" : num(shown) + " Pa";
      $("wrE").textContent = s.broken ? "-" : num(r.eps);
      $("wrD").textContent = s.broken ? "-" : num(r.eps * s.L * 1000) + " mm";
      var why;
      if (s.broken) why = "ความเค้น " + num(shown) + " Pa เกินที่ลวดทนได้ (จุด d) กดเปลี่ยนลวดเส้นใหม่";
      else if (s.released) why = r.perm > 0 ? "ปล่อยแรงแล้ว ลวดยืดค้างถาวร " + num(r.perm * s.L * 1000) + " mm เพราะเคยดึงเลยจุด b" : "ปล่อยแรงแล้ว ลวดกลับยาวเท่าเดิม";
      else if (r.applied < s.max && s.max > mt.b) why = "เคยดึงเลยจุด b มาแล้ว ลวดจึงมีความยาวค้าง เส้นประคือเส้นทางตอนลดหรือเพิ่มแรง";
      else if (r.applied <= mt.p) why = "ช่วง O–a ความเค้นแปรผันตรงกับความเครียด ΔL = FL/(AY)";
      else if (r.applied <= mt.b) why = "เลยจุด a แล้ว กราฟเริ่มโค้ง แต่ปล่อยแรงยังกลับเท่าเดิม";
      else why = "เลยจุด b แล้ว เปลี่ยนรูปแบบพลาสติก ปล่อยแรงจะยืดค้าง (ค่าช่วงนี้เป็นเชิงคุณภาพ)";
      $("wrWhy").textContent = why;
      var rel = $("wrRel");
      rel.textContent = s.released ? "แขวนมวลกลับ" : "ปล่อยแรง";
      rel.disabled = s.broken;
    }
    function fresh() { s.max = 0; s.broken = false; s.released = false; }
    var ready = false;
    seg("wrMat", function (v) { s.mat = v; fresh(); draw(); });
    slider("wrM", function (v) { s.m = v; s.released = false; if (ready) draw(); });
    slider("wrDia", function (v) { s.d = v; fresh(); if (ready) draw(); }, function (v) { return v.toFixed(1); });
    slider("wrLen", function (v) { s.L = v; fresh(); if (ready) draw(); }, function (v) { return v.toFixed(1); });
    $("wrRel").addEventListener("click", function () { s.released = !s.released; draw(); });
    $("wrNew").addEventListener("click", function () { fresh(); s.released = false; s.m = 10; $("wrM").value = 10; $("wrMo").textContent = "10"; draw(); });
    ready = true; draws.push(draw); draw();
  })();

  // ---------- 3) Bernoulli: leaking tank / venturi pipe ----------
  (function () {
    var cv = document.getElementById("bnStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.72 : 0.52; });
    var s = { tab: "tank", H: 1.6, pct: 50, P: 0, n: 1, Q: 1, R: 40 }, t = 0, on = false, loop, ready = false;
    var parts = [], i;
    for (i = 0; i < 36; i++) parts.push({ x: (i % 12) / 12 + (i % 3) * 0.02, k: Math.floor(i / 12) - 1 });
    function hole(frac) {
      var h = frac * s.H, y = Math.max(0, s.H - h), v = Math.sqrt(2 * G * h + 2 * s.P * 1000 / 1000);
      var tf = Math.sqrt(2 * y / G);
      return { h: h, y: y, v: v, tf: tf, R: v * tf };
    }
    function holes() { return (s.n === 3 ? [0.25, 0.5, 0.75] : [s.pct / 100]).map(hole); }
    function drawTank(g, W, H) {
      var gy = H - 24, tx = 6, tw = W * 0.17, x0 = tx + tw;
      var k = Math.min((gy - 28) / 2.05, (W - x0 - 12) / 5);
      var Y = function (m) { return gy - m * k; };
      g.fillStyle = "#BFDBFE"; g.fillRect(tx, Y(s.H), tw, gy - Y(s.H));
      line(g, [[tx, Y(2.05)], [tx, gy], [x0, gy], [x0, Y(2.05)]], INK, 2.5);
      line(g, [[tx, Y(s.H)], [x0, Y(s.H)]], BLUE, 2);
      if (s.P > 0) { line(g, [[tx, Y(2.05)], [x0, Y(2.05)]], INK, 5); txt(g, "+" + s.P + " kPa", tx, Y(2.05) - 7, RED, "left", 11, true); }
      else txt(g, "ถังเปิด", tx, Y(2.05) - 7, MUTED, "left", 11);
      line(g, [[0, gy], [W, gy]], INK, 2);
      for (var m = 1; m <= 5; m++) {
        var xm = x0 + m * k; if (xm > W - 4) break;
        line(g, [[xm, gy], [xm, gy + 4]], INK, 1.5); txt(g, m + " m", xm, gy + 17, MUTED, "center", 11);
      }
      var cols = ["#2563EB", "#0891B2", "#4F46E5"];
      holes().forEach(function (q, j) {
        var col = s.n === 3 ? cols[j] : BLUE, path = [], N = 30;
        for (var a = 0; a <= N; a++) { var tt = q.tf * a / N; path.push([x0 + q.v * tt * k, Y(q.y - 0.5 * G * tt * tt)]); }
        dot(g, x0, Y(q.y), 3.5, INK);
        if (q.tf > 0) {
          line(g, path, col, 3);
          if (on) for (var d = 0; d < 5; d++) { var u = ((t * 0.9 + d / 5) % 1) * q.tf; dot(g, x0 + q.v * u * k, Y(q.y - 0.5 * G * u * u), 3, "#fff", col); }
          dot(g, x0 + q.R * k, gy, 4, col);
        } else arrow(g, x0, Y(q.y) - 3, x0 + 30, Y(q.y) - 3, col, 3);
        if (s.n === 3) txt(g, (j + 1) + "", x0 - 9, Y(q.y) + 4, INK, "center", 11, true);
      });
    }
    function drawPipe(g, W, H) {
      var cy = H * 0.76, h1 = H * 0.2, h2 = h1 * Math.max(0.2, s.R / 100);
      var a = W * 0.3, b = W * 0.4, c = W * 0.64, d = W * 0.74;
      var half = function (x) { var f = x < a ? 0 : x < b ? (x - a) / (b - a) : x < c ? 1 : x < d ? (d - x) / (d - c) : 0; return (h1 + (h2 - h1) * f) / 2; };
      var v1 = s.Q * 1e-3 / 10e-4, v2 = v1 / (s.R / 100), P1 = 60, P2 = P1 - 0.5 * 1000 * (v2 * v2 - v1 * v1) / 1000;
      var xs = [2, a, b, c, d, W - 2];
      g.fillStyle = "#BFDBFE"; g.beginPath();
      xs.forEach(function (x, j) { if (j) g.lineTo(x, cy - half(x)); else g.moveTo(x, cy - half(x)); });
      xs.slice().reverse().forEach(function (x) { g.lineTo(x, cy + half(x)); }); g.closePath(); g.fill();
      line(g, xs.map(function (x) { return [x, cy - half(x)]; }), INK, 2.5);
      line(g, xs.map(function (x) { return [x, cy + half(x)]; }), INK, 2.5);
      // manometer tubes (height proportional to gauge pressure)
      var maxH = cy - h1 / 2 - 38;
      [[W * 0.16, P1, "P1"], [W * 0.52, P2, "P2"]].forEach(function (q) {
        var x = q[0], bot = cy - half(x), hh = clamp(q[1] / 60, 0, 1) * maxH;
        g.fillStyle = "#fff"; g.fillRect(x - 7, bot - maxH - 6, 14, maxH + 6);
        g.fillStyle = "#60A5FA"; g.fillRect(x - 7, bot - hh, 14, hh);
        line(g, [[x - 7, bot - maxH - 6], [x - 7, bot]], INK, 1.5); line(g, [[x + 7, bot - maxH - 6], [x + 7, bot]], INK, 1.5);
        txt(g, (q[2] === "P1" ? "P₁ " : "P₂ ") + q[1].toFixed(1) + " kPa", x, 14, RED, "center", 12, true);
      });
      parts.forEach(function (p) {
        var x = 4 + p.x * (W - 8);
        dot(g, x, cy + p.k * half(x) * 0.55, 2.6, BLUE);
      });
      var ly = cy + h1 / 2 + 18;
      txt(g, "v₁ = " + v1.toFixed(1) + " m/s", W * 0.16, ly, INK, "center", 12, true);
      txt(g, "v₂ = " + v2.toFixed(1) + " m/s", W * 0.53, ly, INK, "center", 12, true);
      return { v1: v1, v2: v2, dP: P1 - P2 };
    }
    function pipeStep(dt) {
      var v1 = s.Q, a = 0.3, b = 0.4, c = 0.64, d = 0.74, r = s.R / 100;
      parts.forEach(function (p) {
        var x = p.x, f = x < a ? 0 : x < b ? (x - a) / (b - a) : x < c ? 1 : x < d ? (d - x) / (d - c) : 0;
        // continuity: speed is inversely proportional to the local area
        p.x = (x + dt * 0.12 * v1 / (1 + (r - 1) * f)) % 1;
      });
    }
    function draw() {
      var g = st.begin(), W = st.w, H = st.h;
      if (s.tab === "tank") {
        drawTank(g, W, H);
        var hs = holes();
        if (s.n === 3) {
          $("bnAL").textContent = "รู 1 ตกไกล"; $("bnBL").textContent = "รู 2 ตกไกล"; $("bnCL").textContent = "รู 3 ตกไกล";
          $("bnA").textContent = hs[0].R.toFixed(2) + " m"; $("bnB").textContent = hs[1].R.toFixed(2) + " m"; $("bnC").textContent = hs[2].R.toFixed(2) + " m";
          $("bnWhy").textContent = "รูล่างพุ่งเร็วกว่า แต่มีเวลาตกสั้นกว่า (เลข 1 คือรูบนสุด)";
        } else {
          var q = hs[0];
          $("bnAL").textContent = "อัตราเร็ว v"; $("bnBL").textContent = "รูลึก h"; $("bnCL").textContent = "ตกไกล";
          $("bnA").textContent = q.v.toFixed(2) + " m/s"; $("bnB").textContent = q.h.toFixed(2) + " m"; $("bnC").textContent = q.R.toFixed(2) + " m";
          $("bnWhy").textContent = q.tf === 0 ? "รูอยู่ระดับพื้น น้ำพุ่งออกแนวระดับแต่ไม่มีระยะให้ตก" : s.P > 0 ? "v = √(2gh + 2ΔP/ρ) ความดันเหนือผิวช่วยดันน้ำออก" : "ถังเปิด v = √(2gh) รูสูงจากพื้น " + q.y.toFixed(2) + " m";
        }
      } else {
        var r = drawPipe(g, W, H);
        $("bnAL").textContent = "v ส่วนกว้าง"; $("bnBL").textContent = "v ส่วนคอด"; $("bnCL").textContent = "P₁ − P₂";
        $("bnA").textContent = r.v1.toFixed(2) + " m/s"; $("bnB").textContent = r.v2.toFixed(2) + " m/s"; $("bnC").textContent = (r.dP).toFixed(1) + " kPa";
        $("bnWhy").textContent = s.R >= 100 ? "ไม่มีส่วนคอด อัตราเร็วและความดันเท่ากันตลอดท่อ" : "ส่วนคอดแคบกว่า น้ำไหลเร็วกว่า (A₁v₁ = A₂v₂) ความดันจึงต่ำกว่า";
      }
    }
    function setPlay(v) { on = v; var b = $("bnPlay"); b.textContent = v ? "หยุด" : "เล่น"; b.setAttribute("aria-pressed", v ? "true" : "false"); loop.set(v); draw(); }
    loop = looper(cv, function (dt) { t += dt; if (s.tab === "pipe") pipeStep(dt); draw(); });
    function upd() { if (ready) draw(); }
    seg("bnTab", function (v) { s.tab = v; $("bnG1").style.display = v === "tank" ? "grid" : "none"; $("bnG2").style.display = v === "pipe" ? "grid" : "none"; draw(); });
    seg("bnN", function (v) { s.n = +v; $("bnPct").disabled = s.n === 3; draw(); });
    slider("bnH", function (v) { s.H = v; upd(); }, function (v) { return v.toFixed(1); });
    slider("bnPct", function (v) { s.pct = v; upd(); });
    slider("bnP", function (v) { s.P = v; upd(); });
    slider("bnQ", function (v) { s.Q = v; upd(); }, function (v) { return v.toFixed(1); });
    slider("bnR", function (v) { s.R = v; upd(); });
    $("bnPlay").addEventListener("click", function () { setPlay(!on); });
    $("bnPlay").setAttribute("aria-pressed", "false");
    ready = true; draws.push(draw); draw();
  })();

  // ---------- 4) terminal velocity (Stokes drag) ----------
  (function () {
    var cv = document.getElementById("stStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.95 : 0.62; });
    var LIQ = { veg: { eta: 0.06, rho: 920, col: "#FEF08A" }, motor: { eta: 0.3, rho: 880, col: "#FCD34D" }, gly: { eta: 1.5, rho: 1260, col: "#E0F2FE" }, honey: { eta: 10, rho: 1400, col: "#FBBF24" } };
    var s = { liq: "gly", r: 1, rho: 7800, u: 15 }, loop, tSl, ready = false, on = false;
    var NTAU = 6;
    function calc() {
      var q = LIQ[s.liq], r = s.r / 1000, V = 4 / 3 * Math.PI * r * r * r, m = s.rho * V;
      var mg = m * G, FB = q.rho * V * G, k = 6 * Math.PI * q.eta * r, vt = (mg - FB) / k, tau = m / k;
      var t = s.u / 100 * NTAU * tau, e = Math.exp(-t / tau), v = vt * (1 - e);
      return { q: q, mg: mg, FB: FB, vt: vt, tau: tau, t: t, v: v, f: k * v, a: vt / tau * e, a0: vt / tau, Re: q.rho * vt * 2 * r / q.eta };
    }
    function time(v) { return v >= 1 ? num(v, 3) + " s" : v >= 1e-3 ? num(v * 1000, 3) + " ms" : num(v * 1e6, 3) + " µs"; }
    function speed(v) { return v >= 1 ? num(v) + " m/s" : v >= 0.01 ? num(v * 100) + " cm/s" : num(v * 1000) + " mm/s"; }
    function draw() {
      var g = st.begin(), W = st.w, H = st.h, r = calc();
      var tw = W * 0.34, cx = 6 + tw / 2;
      g.fillStyle = r.q.col; g.fillRect(8, 12, tw - 4, H - 20);
      line(g, [[8, 4], [8, H - 8], [4 + tw, H - 8], [4 + tw, 4]], INK, 2.5);
      // ball depth follows the integral of v(t)
      var x = r.t / r.tau, depth = (x - (1 - Math.exp(-x))) / (NTAU - (1 - Math.exp(-NTAU)));
      var br = 5 + s.r * 4, by = H * 0.3 + depth * H * 0.36;
      dot(g, cx, by, br, "#64748B", INK);
      var L = H * 0.24, len = function (f) { return f / r.mg * L; };
      arrow(g, cx, by + br, cx, by + br + len(r.mg), INK, 3);
      arrow(g, cx - 7, by - br, cx - 7, by - br - len(r.FB), BLUE, 3);
      arrow(g, cx + 7, by - br, cx + 7, by - br - len(r.f), RED, 3);
      txt(g, "mg", cx + 8, by + br + len(r.mg), INK, "left", 12, true);
      txt(g, "FB", 13, by - br - 4, BLUE, "left", 12, true);
      txt(g, "f", cx + 15, by - br - 4, RED, "left", 13, true);
      // graphs
      var gx0 = tw + 22, gx1 = W - 6, T = NTAU * r.tau;
      function graph(top, bot, label, col, fn, level) {
        line(g, [[gx0, top - 4], [gx0, bot], [gx1, bot]], INK, 1.5);
        var X = function (f) { return gx0 + f * (gx1 - gx0); }, Y = function (v) { return bot - v * (bot - top - 8); };
        if (level) line(g, [[gx0, Y(0.9)], [gx1, Y(0.9)]], MUTED, 1.2, [5, 4]);
        var p = [], i; for (i = 0; i <= 50; i++) p.push([X(i / 50), Y(fn(i / 50 * NTAU) * 0.9)]);
        line(g, p, "#CBD5E1", 2);
        var n = Math.round(s.u / 2); if (n > 0) line(g, p.slice(0, n + 1), col, 3);
        dot(g, X(s.u / 100), Y(fn(x) * 0.9), 4.5, col, "#fff");
        txt(g, label, gx0 + 5, top - 6, col, "left", 12, true);
      }
      var mid = H / 2;
      graph(20, mid - 18, "v (อัตราเร็ว)", GREEN, function (z) { return 1 - Math.exp(-z); }, true);
      graph(mid + 18, H - 22, "a (ความเร่ง)", RED, function (z) { return Math.exp(-z); }, false);
      txt(g, "0", gx0, H - 7, MUTED, "center", 11);
      txt(g, "t = " + time(T), gx1, H - 7, MUTED, "right", 11);
      $("stVt").textContent = speed(r.vt);
      $("stV").textContent = r.v === 0 ? "0" : speed(r.v);
      $("stF").textContent = num(r.f) + " N";
      var why = "t = " + time(r.t) + " · " + (s.u === 0 ? "เพิ่งปล่อย แรงหนืดเป็นศูนย์ ความเร่งมากที่สุด" : x < 4 ? "กำลังเร่ง แรงหนืดโตตามอัตราเร็ว ความเร่งลดลง" : "เกือบถึงความเร็วปลาย mg ≈ FB + f ความเร่งเกือบศูนย์");
      if (r.Re > 1) why += " · หมายเหตุ: ค่าชุดนี้เร็วเกินช่วงที่กฎของสโตกส์ใช้ได้ดี ของจริงจะช้ากว่า";
      $("stWhy").textContent = why;
    }
    function setPlay(v) { on = v; $("stPlay").textContent = v ? "หยุด" : "ปล่อยลูกกลม"; loop.set(v); }
    loop = looper(cv, function (dt) {
      s.u = Math.min(100, s.u + dt * 20); tSl.set(Math.round(s.u)); draw();
      if (s.u >= 100) setPlay(false);
    });
    function upd() { if (ready) draw(); }
    seg("stLiq", function (v) { s.liq = v; draw(); });
    slider("stR", function (v) { s.r = v; upd(); }, function (v) { return v.toFixed(1); });
    slider("stRho", function (v) { s.rho = v; upd(); });
    tSl = slider("stT", function (v, user) { s.u = v; if (user) setPlay(false); upd(); });
    $("stPlay").addEventListener("click", function () {
      if (on) { setPlay(false); return; }
      // reduced motion: jump straight between start and end
      if (reduce) { s.u = s.u >= 100 ? 0 : 100; tSl.set(s.u); draw(); return; }
      s.u = 0; tSl.set(0); setPlay(true);
    });
    ready = true; draws.push(draw); draw();
  })();

  // ---------- 5) pressure under the surface / hydraulic press ----------
  (function () {
    var cv = document.getElementById("prStage"); if (!cv) return;
    var st = stage(cv, function (w) { return w < 500 ? 0.86 : 0.56; });
    var s = { tab: "depth", rl: 1000, shape: "wide", d: 2, sm: 2, big: 20, F: 150, u: 1 }, dSl, loop, ready = false, tank = null;
    var COL = { 1000: "#BFDBFE", 1030: "#A5D8E6", 800: "#FDE68A", 13600: "#CBD5E1" };
    function drawDepth(g, W, H) {
      var top = 26, bot = H - 14, cx = W * 0.34, half = W * 0.24;
      var tw = s.shape === "wide" ? half : s.shape === "narrow" ? half * 0.45 : half * 0.72;
      var bw = s.shape === "wide" ? half * 0.45 : s.shape === "narrow" ? half : half * 0.72;
      g.fillStyle = COL[s.rl]; g.beginPath(); g.moveTo(cx - tw, top); g.lineTo(cx + tw, top); g.lineTo(cx + bw, bot); g.lineTo(cx - bw, bot); g.closePath(); g.fill();
      line(g, [[cx - tw, top - 8], [cx - tw, top], [cx - bw, bot], [cx + bw, bot], [cx + tw, top], [cx + tw, top - 8]], INK, 2.5);
      var Y = function (d) { return top + d / 5 * (bot - top - 10); }, py = Y(s.d);
      tank = { top: top, span: bot - top - 10 };
      for (var m = 1; m <= 5; m++) { line(g, [[4, Y(m)], [9, Y(m)]], MUTED, 1.5); txt(g, m + "", 12, Y(m) + 4, MUTED, "left", 11); }
      txt(g, "ลึก (m)", 2, 14, MUTED, "left", 11);
      line(g, [[cx, py], [W - 8, py]], MUTED, 1, [4, 4]);
      // manometer on the right: level difference proportional to gauge pressure
      var mx = W * 0.72, my = H - 24, range = H * 0.5, frac = s.d / 5, base = H * 0.55;
      var left = base + frac * range / 2, right = base - frac * range / 2;
      line(g, [[cx, py], [cx, 10], [mx, 10], [mx, left]], "#475569", 2);
      function tube(col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(mx, H * 0.2); g.lineTo(mx, my - 12); g.arc(mx + 14, my - 12, 14, Math.PI, 0, true); g.lineTo(mx + 28, H * 0.2); g.stroke(); }
      g.lineCap = "butt"; tube(INK, 12); tube("#fff", 9);
      g.strokeStyle = "#7C3AED"; g.lineWidth = 9; g.beginPath(); g.moveTo(mx, left); g.lineTo(mx, my - 12); g.arc(mx + 14, my - 12, 14, Math.PI, 0, true); g.lineTo(mx + 28, right); g.stroke(); g.lineCap = "round";
      line(g, [[mx - 10, left], [mx + 40, left]], MUTED, 1, [3, 3]);
      line(g, [[mx + 18, right], [mx + 40, right]], MUTED, 1, [3, 3]);
      txt(g, "Δ", mx + 43, (left + right) / 2 + 4, "#7C3AED", "left", 13, true);
      txt(g, "ปลายเปิด", mx + 28, H * 0.2 - 8, MUTED, "center", 11);
      dot(g, cx, py, 7, RED, "#fff");
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var L = 4 + frac * 18; arrow(g, cx + d[0] * (9 + L), py + d[1] * (9 + L), cx + d[0] * 9, py + d[1] * 9, RED, 2);
      });
    }
    function drawHyd(g, W, H) {
      var A = s.big * s.big, a = s.sm * s.sm, ratio = A / a, load = s.F * ratio;
      var c = (W * 0.46 - 6) / 40, wS = 6 + s.sm * c, wB = 6 + s.big * c; // both widths on one scale
      var xs = W * 0.17, xb = W * 0.66, base = H * 0.62, bot = H - 30;
      var down = s.u * H * 0.18, up = down / ratio;
      var ys = base + down, yb = base - up;
      g.fillStyle = "#FCD34D";
      g.fillRect(xs - wS / 2, ys, wS, bot - ys); g.fillRect(xb - wB / 2, yb, wB, bot - yb); g.fillRect(xs - wS / 2, bot - 18, xb - xs, 18);
      line(g, [[xs - wS / 2, H * 0.4], [xs - wS / 2, bot], [xb + wB / 2, bot], [xb + wB / 2, H * 0.4]], INK, 2.5);
      line(g, [[xs + wS / 2, H * 0.4], [xs + wS / 2, bot - 18], [xb - wB / 2, bot - 18], [xb - wB / 2, H * 0.4]], INK, 2.5);
      g.fillStyle = "#475569"; g.fillRect(xs - wS / 2 + 1, ys - 8, wS - 2, 9); g.fillRect(xb - wB / 2 + 1, yb - 8, wB - 2, 9);
      line(g, [[xs - wS / 2 - 10, base], [xs + wS / 2 + 10, base]], MUTED, 1.2, [4, 3]);
      line(g, [[xb - wB / 2 - 10, base], [xb + wB / 2 + 10, base]], MUTED, 1.2, [4, 3]);
      arrow(g, xs, ys - 56, xs, ys - 10, RED, 4);
      txt(g, "F = " + s.F + " N", 4, 16, RED, "left", 13, true);
      var bw = Math.max(44, Math.min(wB, 90));
      g.fillStyle = "#E2E8F0"; g.strokeStyle = INK; g.lineWidth = 2; rrect(g, xb - bw / 2, yb - 40, bw, 30, 6); g.fill(); g.stroke();
      txt(g, "ของ", xb, yb - 20, INK, "center", 12, true);
      txt(g, "W = " + num(load) + " N", W - 4, 16, INK, "right", 13, true);
      txt(g, "d = " + s.sm + " cm", xs, H - 9, INK, "center", 12);
      txt(g, "D = " + s.big + " cm", xb, H - 9, INK, "center", 12);
      return { ratio: ratio, load: load };
    }
    function draw() {
      var g = st.begin(), W = st.w, H = st.h;
      if (s.tab === "depth") {
        drawDepth(g, W, H);
        var Pg = s.rl * G * s.d, P = 101000 + Pg;
        $("prAL").textContent = "ความดันเกจ"; $("prBL").textContent = "ความดันสัมบูรณ์"; $("prCL").textContent = "เป็นบรรยากาศ";
        $("prA").textContent = num(Pg / 1000) + " kPa"; $("prB").textContent = num(P / 1000) + " kPa"; $("prC").textContent = (P / 101000).toFixed(2) + " atm";
        $("prWhy").textContent = "P = Pₐ + ρgh · ลูกศรสีแดง: ความดันดันหัววัดเท่ากันทุกทิศ · ระดับสองขาของแมนอมิเตอร์ต่างกัน (Δ) ตามความดันเกจ";
      } else {
        var r = drawHyd(g, W, H);
        $("prAL").textContent = "ยกของได้"; $("prBL").textContent = "MA = (D/d)²"; $("prCL").textContent = "ของขึ้น";
        $("prA").textContent = num(r.load / G) + " kg"; $("prB").textContent = num(r.ratio) + " เท่า"; $("prC").textContent = num(50 / r.ratio) + " cm";
        $("prWhy").textContent = "ความดัน F/a = " + num(s.F / (Math.PI * Math.pow(s.sm / 200, 2)) / 1000) + " kPa ส่งไปถึงลูกสูบใหญ่เท่ากัน ได้แรงมาก แต่ระยะขึ้นน้อยลงเท่ากัน";
      }
    }
    loop = looper(cv, function (dt) { s.u = Math.min(1, s.u + dt / 1.5); draw(); if (s.u >= 1) loop.set(false); });
    function upd() { if (ready) draw(); }
    seg("prTab", function (v) { s.tab = v; loop.set(false); s.u = 1; $("prG1").style.display = v === "depth" ? "grid" : "none"; $("prG2").style.display = v === "hyd" ? "grid" : "none"; draw(); });
    seg("prLiq", function (v) { s.rl = +v; draw(); });
    seg("prShape", function (v) { s.shape = v; draw(); });
    dSl = slider("prD", function (v) { s.d = v; upd(); }, function (v) { return v.toFixed(1); });
    function hyd() { loop.set(false); s.u = 1; upd(); }
    slider("prSm", function (v) { s.sm = v; hyd(); });
    slider("prBig", function (v) { s.big = v; hyd(); });
    slider("prF", function (v) { s.F = v; hyd(); });
    $("prPlay").addEventListener("click", function () {
      if (reduce) { s.u = 1; draw(); return; }
      s.u = 0; draw(); loop.set(true);
    });
    var drag = false;
    function probe(e) {
      if (s.tab !== "depth" || !tank) return;
      var y = e.clientY - cv.getBoundingClientRect().top;
      s.d = Math.round(clamp((y - tank.top) / tank.span * 5, 0, 5) * 10) / 10;
      dSl.set(s.d); draw();
    }
    cv.addEventListener("pointerdown", function (e) {
      var x = e.clientX - cv.getBoundingClientRect().left;
      if (x > cv.clientWidth * 0.6) return;
      drag = true; probe(e);
    });
    cv.addEventListener("pointermove", function (e) { if (drag) probe(e); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { cv.addEventListener(n, function () { drag = false; }); });
    ready = true; draws.push(draw); draw();
  })();
})();
