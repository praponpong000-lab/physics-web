/* Chapter 12 simulations, in the order of the handout:
   wv wave & speed, bh behaviour, db intensity/level, tn pitch/quality, tb pipe resonance, bt beats, dp Doppler/shock. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", RED = "#c0336f", BLUE = "#2563EB", GOLD = "#F59E0B", GREEN = "#0F9D6A";
  var TAU = Math.PI * 2;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sims = [];

  function fit(cv, ratio) {
    var w = cv.clientWidth, d = window.devicePixelRatio || 1, W = Math.round(w * d), H = Math.round(w * ratio * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.height = (w * ratio) + "px"; }
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, w * ratio);
    g.font = "12px Prompt, sans-serif"; g.textAlign = "left"; g.setLineDash([]);
    return { g: g, w: w, h: w * ratio };
  }
  function slider(id, cb) {
    var el = $(id);
    function upd() { $(id + "o").textContent = el.value; cb(parseFloat(el.value)); }
    el.addEventListener("input", upd); upd();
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
  function line(g, x1, y1, x2, y2, col, w) { g.strokeStyle = col; g.lineWidth = w || 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function dot(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function ring(g, x, y, r, col, w) { g.strokeStyle = col; g.lineWidth = w || 1.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  function text(g, s, x, y, col, align) { g.fillStyle = col || INK; g.textAlign = align || "left"; g.fillText(s, x, y); }
  function curve(g, x0, x1, fn, col, w) {
    g.strokeStyle = col; g.lineWidth = w || 2; g.beginPath();
    for (var x = x0; x <= x1; x++) { if (x === x0) g.moveTo(x, fn(x)); else g.lineTo(x, fn(x)); }
    g.stroke();
  }
  function sim(canvasId, draw) {
    if (!$(canvasId)) return null;
    var s = { cv: $(canvasId), draw: draw, t: 0, seen: true };
    sims.push(s);
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { s.seen = e[0].isIntersecting; }).observe(s.cv);
    return s;
  }

  // ---- audio: the tone is built as a WAV file and played by an <audio> element, because
  // phones mute Web Audio when the silent switch is on but still play media ----
  var player = null;
  function wav(list, secs) {
    var rate = 22050, n = Math.round(rate * secs), buf = new Uint8Array(44 + n * 2), v = new DataView(buf.buffer);
    var total = list.reduce(function (a, p) { return a + p[1]; }, 0) || 1;
    function str(at, t) { for (var i = 0; i < t.length; i++) buf[at + i] = t.charCodeAt(i); }
    str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var t = i / rate, y = 0, fade = Math.min(1, t / 0.03, (secs - t) / 0.08);
      for (var k = 0; k < list.length; k++) y += list[k][1] / total * Math.sin(TAU * list[k][0] * t);
      v.setInt16(44 + i * 2, Math.round(y * fade * 0.8 * 32767), true);
    }
    var bin = "";
    for (var j = 0; j < buf.length; j += 8192) bin += String.fromCharCode.apply(null, buf.subarray(j, j + 8192));
    return "data:audio/wav;base64," + btoa(bin);
  }
  function play(list, secs, btn) {
    function fail() {
      if (!btn.nextElementSibling || !btn.nextElementSibling.classList.contains("audio-msg")) {
        btn.insertAdjacentHTML("afterend", '<p class="hint audio-msg" role="status" style="margin:0">เล่นเสียงไม่ได้ ลองเปิดหน้านี้ใน Chrome หรือ Safari</p>');
      }
    }
    try {
      player = player || new Audio();
      player.pause(); player.src = wav(list, secs);
      var r = player.play(); if (r && r.catch) r.catch(fail);
    } catch (e) { fail(); }
  }
  function button(id, fn) { var b = $(id); if (b) b.addEventListener("click", fn); }

  // 1) longitudinal wave and speed in air
  (function () {
    var p = { f: 400, T: 25 };
    var s = sim("wvStage", function (t) {
      var c = fit(this.cv, 0.8), g = c.g, W = c.w, H = c.h;
      var v = 331 + 0.6 * p.T, lam = v / p.f, ppm = W / 3, k = TAU / (lam * ppm), w = k * 60;
      var amp = Math.min(9, lam * ppm / 9), y0 = 8, bh = H * 0.34, i, j;
      for (i = 0; i < 46; i++) for (j = 0; j < 7; j++) {
        var x = (i + 0.5) * W / 46 + ((j * 7) % 5 - 2), dx = amp * Math.sin(k * x - w * t);
        dot(g, x + dx, y0 + (j + 0.5) * bh / 7, i === 12 && j === 3 ? 4.5 : 2, i === 12 && j === 3 ? RED : BLUE);
      }
      var mid1 = H * 0.55, mid2 = H * 0.82, a = H * 0.085;
      line(g, 0, mid1, W, mid1, GRID, 1); line(g, 0, mid2, W, mid2, GRID, 1);
      curve(g, 0, Math.floor(W), function (x) { return mid1 - a * Math.sin(k * x - w * t); }, GREEN);
      curve(g, 0, Math.floor(W), function (x) { return mid2 + a * Math.cos(k * x - w * t); }, RED);
      text(g, "การกระจัดของอนุภาค", 4, mid1 - a - 6, GREEN);
      text(g, "ความดันที่เปลี่ยนไป (ยอด = ส่วนอัด)", 4, mid2 - a - 6, RED);
      text(g, "จุดสีแดงสั่นอยู่กับที่ ไม่ได้ไปกับคลื่น", 4, H - 4, MUTED);
      $("wvV").textContent = v.toFixed(1) + " m/s";
      $("wvL").textContent = lam.toFixed(2) + " m";
      $("wvT").textContent = (1000 / p.f).toFixed(2) + " ms";
    });
    if (!s) return;
    slider("wvF", function (v) { p.f = v; s.draw(s.t); });
    slider("wvC", function (v) { p.T = v; s.draw(s.t); });
  })();

  // 2) behaviour: echo, refraction, diffraction, interference
  (function () {
    var p = { mode: "echo", d: 25, night: "n", gap: 1, y: 40 };
    var s = sim("bhStage", function (t) {
      var c = fit(this.cv, 0.72), g = c.g, W = c.w, H = c.h, i;
      var r1 = "", r2 = "", r3 = "", note = "";
      if (p.mode === "echo") {
        var sx = 24, wall = sx + (W - 50) * p.d / 40, y = H / 2, total = 2 * p.d / 346;
        g.fillStyle = "#B45309"; g.fillRect(wall, 20, 10, H - 40);
        dot(g, sx, y, 8, INK); text(g, "คนตะโกน", 4, y + 50);
        var u = (t * 0.6) % 1, dist = u * 2 * (wall - sx);
        var x = dist < wall - sx ? sx + dist : wall - (dist - (wall - sx));
        var col = dist < wall - sx ? BLUE : RED;
        for (i = 0; i < 3; i++) { g.strokeStyle = col; g.lineWidth = 3 - i * 0.8; g.beginPath(); var dir = col === BLUE ? 1 : -1; g.arc(x - dir * (30 + i * 9), y, 30, dir > 0 ? -0.8 : Math.PI - 0.8, dir > 0 ? 0.8 : Math.PI + 0.8); g.stroke(); }
        text(g, "ระยะถึงผนัง " + p.d + " m", W / 2, 14, INK, "center");
        r1 = (total * 1000).toFixed(0) + " ms"; r2 = total >= 0.1 ? "แยกได้" : "แยกไม่ได้"; r3 = total >= 0.1 ? "เสียงสะท้อนกลับ" : "เสียงก้อง";
        note = "หูแยกเสียงได้เมื่อมาห่างกันตั้งแต่ราว 0.1 s ใช้อัตราเร็ว 346 m/s";
      } else if (p.mode === "ref") {
        var night = p.night === "n", gy = H - 24;
        var grd = g.createLinearGradient(0, 0, 0, gy);
        grd.addColorStop(0, night ? "#FECACA" : "#DBEAFE"); grd.addColorStop(1, night ? "#DBEAFE" : "#FECACA");
        g.fillStyle = grd; g.fillRect(0, 0, W, gy); g.fillStyle = "#86EFAC"; g.fillRect(0, gy, W, 24);
        [-0.55, -0.3, -0.05].forEach(function (a0) {
          var pts = [], x = 14, y = gy - 40, a = a0;
          while (x < W && y < gy && y > 4) { pts.push([x, y]); x += 6 * Math.cos(a); y += 6 * Math.sin(a); a += night ? 6 * 1.9 / W * 0.62 : -6 * 1.9 / W * 0.62; }
          g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); pts.forEach(function (q, k) { if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke();
          if (pts.length) { var q = pts[Math.floor((t * 30) % pts.length)]; dot(g, q[0], q[1], 4, RED); }
        });
        dot(g, 14, gy - 40, 7, INK);
        text(g, night ? "อากาศบน: อุ่น (เสียงเร็ว)" : "อากาศบน: เย็น (เสียงช้า)", W - 6, 16, INK, "right");
        text(g, night ? "ใกล้พื้น: เย็น" : "ใกล้พื้น: ร้อน", 6, gy - 6);
        r1 = night ? "กลางคืน" : "กลางวัน"; r2 = night ? "โค้งลงหาพื้น" : "โค้งขึ้นฟ้า"; r3 = night ? "ได้ยินไกล" : "ได้ยินใกล้";
        note = "รังสีเสียงเบนเข้าหาบริเวณที่อัตราเร็วเสียงต่ำกว่า";
      } else if (p.mode === "dif") {
        var bx = W * 0.42, gapPx = 14 + p.gap * 26, cy = H / 2, lamPx = 30, shift = (t * 30) % lamPx;
        for (var x2 = shift; x2 < bx; x2 += lamPx) line(g, x2, 8, x2, H - 8, BLUE, 2);
        var spread = Math.min(Math.PI / 2, Math.asin(Math.min(1, lamPx / gapPx)));
        for (var r = shift; r < W - bx; r += lamPx) {
          g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath();
          g.moveTo(bx + r * Math.cos(spread), cy - gapPx / 2 - r * Math.sin(spread));
          g.arc(bx, cy - gapPx / 2, r, -spread, 0); g.lineTo(bx + r, cy + gapPx / 2); g.arc(bx, cy + gapPx / 2, r, 0, spread); g.stroke();
        }
        g.fillStyle = INK; g.fillRect(bx - 4, 0, 8, cy - gapPx / 2); g.fillRect(bx - 4, cy + gapPx / 2, 8, H);
        r1 = p.gap.toFixed(1) + " ม."; r2 = spread > 1.2 ? "เบนมาก" : spread > 0.5 ? "เบนปานกลาง" : "เบนน้อย"; r3 = "ผ่านช่องประตู";
        note = "ช่องแคบเมื่อเทียบกับความยาวคลื่น เสียงเลี้ยวเบนมาก (ภาพเชิงคุณภาพ)";
      } else {
        var f = 680, lam = 340 / f, sep = 1.5, D = 4, scale = (H - 20) / 4.2, s1 = H / 2 - sep / 2 * scale, s2 = H / 2 + sep / 2 * scale;
        var lx = W - 56, X = 18, off = (t * 28) % (lam * scale);
        for (var rr = off; rr < W; rr += lam * scale) { g.globalAlpha = 0.35; ring(g, X, s1, rr, BLUE); ring(g, X, s2, rr, GREEN); g.globalAlpha = 1; }
        var posY = (p.y - 50) / 50 * 1.8;
        var d1 = Math.hypot(D, posY + sep / 2), d2 = Math.hypot(D, posY - sep / 2), dr = Math.abs(d1 - d2), n = dr / lam;
        var amp = Math.abs(Math.cos(Math.PI * n));
        g.fillStyle = INK; g.fillRect(X - 10, s1 - 8, 14, 16); g.fillRect(X - 10, s2 - 8, 14, 16);
        line(g, lx, 8, lx, H - 8, GRID, 2);
        for (var yy = 8; yy < H - 8; yy += 3) {
          var py = (yy - H / 2) / (H / 2 - 8) * 1.8, a1 = Math.hypot(D, py + sep / 2), a2 = Math.hypot(D, py - sep / 2);
          g.fillStyle = RED; g.globalAlpha = Math.pow(Math.cos(Math.PI * (a1 - a2) / lam), 2); g.fillRect(lx + 28, yy, 22, 3); g.globalAlpha = 1;
        }
        dot(g, lx, H / 2 + posY / 1.8 * (H / 2 - 8), 9, GOLD);
        r1 = dr.toFixed(2) + " m"; r2 = n.toFixed(2) + " λ"; r3 = amp > 0.8 ? "ดัง" : amp < 0.3 ? "ค่อย" : "ปานกลาง";
        note = "ลำโพง 2 ตัว 680 Hz ห่างกัน 1.5 m เลื่อนผู้ฟังหาจุดดังและค่อย (แถบแดงเข้ม = ดัง)";
      }
      var labels = { echo: ["เวลาไปกลับ", "หูแยกเสียง", "ผลที่ได้ยิน"], ref: ["ช่วงเวลา", "แนวเสียง", "คนที่อยู่ไกล"], dif: ["ความกว้างช่อง", "การเลี้ยวเบน", "สถานการณ์"], itf: ["ผลต่างระยะ", "คิดเป็น", "ได้ยิน"] }[p.mode];
      ["bhA", "bhB", "bhC"].forEach(function (id, k) { $(id).previousElementSibling.textContent = labels[k]; });
      $("bhA").textContent = r1; $("bhB").textContent = r2; $("bhC").textContent = r3; $("bhNote").textContent = note;
    });
    if (!s) return;
    function show() { ["echo", "ref", "dif", "itf"].forEach(function (m) { $("bh_" + m).hidden = m !== p.mode; }); s.draw(s.t); }
    seg("bhMode", function (v) { p.mode = v; show(); });
    seg("bhTime", function (v) { p.night = v; s.draw(s.t); });
    slider("bhD", function (v) { p.d = v; s.draw(s.t); });
    slider("bhGap", function (v) { p.gap = v; s.draw(s.t); });
    slider("bhY", function (v) { p.y = v; s.draw(s.t); });
    show();
  })();

  // 3) intensity and sound level
  (function () {
    var p = { e: -2, r: 5 };
    var s = sim("dbStage", function (t) {
      var c = fit(this.cv, 0.7), g = c.g, W = c.w, H = c.h;
      var P = Math.pow(10, p.e), I = P / (4 * Math.PI * p.r * p.r), beta = 10 * Math.log10(I / 1e-12);
      var sx = 20, y = H * 0.36, lx = sx + (W - 90) * Math.sqrt(p.r / 100), off = (t * 40) % 36;
      for (var r = off; r < lx - sx; r += 36) { g.globalAlpha = Math.max(0.12, 1 - r / (W - 60)); g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath(); g.arc(sx, y, r, -0.7, 0.7); g.stroke(); g.globalAlpha = 1; }
      dot(g, sx, y, 8, INK); dot(g, lx, y, 9, GOLD); text(g, p.r + " m", lx, y + 26, INK, "center");
      var by = H - 40, bw = W - 20, bx = 10;
      var grd = g.createLinearGradient(bx, 0, bx + bw, 0); grd.addColorStop(0, "#86EFAC"); grd.addColorStop(0.55, "#FDE047"); grd.addColorStop(1, "#F87171");
      g.fillStyle = grd; g.fillRect(bx, by, bw, 16);
      [0, 30, 60, 90, 120, 140].forEach(function (v) { var x = bx + v / 140 * bw; line(g, x, by + 16, x, by + 21, MUTED, 1); text(g, v, x, by + 34, MUTED, v === 0 ? "left" : v === 140 ? "right" : "center"); });
      var mx = bx + Math.max(0, Math.min(140, beta)) / 140 * bw;
      line(g, mx, by - 8, mx, by + 20, INK, 3);
      var lvl = beta < 0 ? "ต่ำกว่าที่หูได้ยิน (ที่ 1 kHz)" : beta < 40 ? "เงียบ" : beta < 70 ? "ปานกลาง" : beta < 85 ? "ดัง" : beta < 120 ? "ดังมาก ฟังนานเป็นอันตราย" : "ปวดหู";
      text(g, lvl, W / 2, by - 14, INK, "center");
      $("dbP").textContent = P >= 1 ? P.toFixed(0) + " W" : P.toPrecision(1) + " W";
      $("dbI").textContent = I.toExponential(1) + " W/m²";
      $("dbB").textContent = beta.toFixed(1) + " dB";
    });
    if (!s) return;
    slider("dbE", function (v) { p.e = v; s.draw(s.t); });
    slider("dbR", function (v) { p.r = v; s.draw(s.t); });
  })();

  // 4) pitch and quality: harmonics
  (function () {
    var p = { f: 262, a: [100, 40, 20] };
    var s = sim("tnStage", function () {
      var c = fit(this.cv, 0.9), g = c.g, W = c.w, H = c.h;
      var sum = p.a[0] + p.a[1] + p.a[2] || 1, cols = [BLUE, GREEN, GOLD];
      function yv(x, k) { return Math.sin(TAU * (k + 1) * p.f * (x / W) * 0.01); }
      for (var k = 0; k < 3; k++) {
        var mid = H * (0.1 + k * 0.17);
        line(g, 0, mid, W, mid, GRID, 1);
        curve(g, 0, Math.floor(W), function (x) { return mid - H * 0.06 * p.a[k] / 100 * yv(x, k); }, cols[k]);
        text(g, "ฮาร์มอนิกที่ " + (k + 1) + " = " + (k + 1) * p.f + " Hz", 4, mid - H * 0.062, cols[k]);
      }
      var m = H * 0.78;
      line(g, 0, m, W, m, GRID, 1);
      curve(g, 0, Math.floor(W), function (x) { return m - H * 0.15 * (p.a[0] * yv(x, 0) + p.a[1] * yv(x, 1) + p.a[2] * yv(x, 2)) / sum; }, RED, 2.5);
      text(g, "คลื่นรวม (เสียงที่ได้ยิน)", 4, H * 0.58, RED);
      text(g, "ความกว้างภาพ = 10 ms", W - 4, H - 4, MUTED, "right");
      $("tnF").textContent = p.f + " Hz";
      $("tnT").textContent = (1000 / p.f).toFixed(2) + " ms";
      $("tnQ").textContent = p.a[1] + p.a[2] === 0 ? "บริสุทธิ์" : "มีฮาร์มอนิกผสม";
    });
    if (!s) return;
    slider("tnFr", function (v) { p.f = v; s.draw(0); });
    [0, 1, 2].forEach(function (k) { slider("tnA" + (k + 1), function (v) { p.a[k] = v; s.draw(0); }); });
    button("tnPlay", function () { play([[p.f, p.a[0]], [2 * p.f, p.a[1]], [3 * p.f, p.a[2]]], 1.5, this); });
  })();

  // 5) standing wave and resonance in a pipe
  (function () {
    var p = { type: "c", n: 1, L: 0.5 };
    function freq() { var m = p.type === "c" ? 2 * p.n - 1 : p.n; return { m: m, f: m * 346 / ((p.type === "c" ? 4 : 2) * p.L) }; }
    var s = sim("tbStage", function (t) {
      var c = fit(this.cv, 0.75), g = c.g, W = c.w, H = c.h, r = freq();
      var x0 = 14, len = (W - 28) * (0.35 + 0.65 * p.L / 1.5), top = H * 0.1, bh = H * 0.34, mid = top + bh / 2, closed = p.type === "c";
      var k = r.m * Math.PI / ((closed ? 2 : 1) * len), ph = Math.cos(t * 5);
      function shape(x) { return closed ? Math.sin(k * (x - x0)) : Math.cos(k * (x - x0)); }
      line(g, x0, top, x0 + len, top, INK, 3); line(g, x0, top + bh, x0 + len, top + bh, INK, 3);
      if (closed) line(g, x0, top, x0, top + bh, INK, 6);
      curve(g, x0, Math.floor(x0 + len), function (x) { return mid - bh * 0.4 * shape(x); }, BLUE);
      curve(g, x0, Math.floor(x0 + len), function (x) { return mid + bh * 0.4 * shape(x); }, BLUE);
      for (var i = 0; i <= 18; i++) {
        var x = x0 + i * len / 18;
        for (var j = 0; j < 3; j++) dot(g, x + len / 46 * shape(x) * ph, top + H * 0.5 + j * 11, 2.2, "#475569");
      }
      var nodes = 0;
      for (var q = 0; q <= 40; q++) {
        var xn = closed ? q * Math.PI / k + x0 : (q + 0.5) * Math.PI / k + x0;
        if (xn > x0 + len + 0.5) break;
        nodes++; dot(g, xn, mid, 4, RED); text(g, "N", xn, top - 5, RED, "center");
      }
      text(g, "เส้นฟ้า = ขนาดการกระจัด · N = บัพ", 4, H - 22, MUTED);
      text(g, closed ? "ซ้าย = ปลายปิด ขวา = ปลายเปิด" : "เปิดทั้งสองปลาย", 4, H - 6, MUTED);
      $("tbH").textContent = "ที่ " + r.m;
      $("tbF").textContent = r.f.toFixed(0) + " Hz";
      $("tbL").textContent = (346 / r.f).toFixed(2) + " m";
    });
    if (!s) return;
    seg("tbType", function (v) { p.type = v; s.draw(s.t); });
    slider("tbN", function (v) { p.n = v; s.draw(s.t); });
    slider("tbLen", function (v) { p.L = v; s.draw(s.t); });
    button("tbPlay", function () { play([[freq().f, 100]], 1.5, this); });
  })();

  // 6) beats
  (function () {
    var p = { f1: 440, f2: 444 };
    var s = sim("btStage", function () {
      var c = fit(this.cv, 0.7), g = c.g, W = c.w, H = c.h, fb = Math.abs(p.f1 - p.f2), span = 1;
      var m = H * 0.5, a = H * 0.34, x;
      line(g, 0, m, W, m, GRID, 1);
      for (x = 0; x < W; x += 1) {
        var env = Math.abs(Math.cos(Math.PI * fb * x / W * span));
        line(g, x, m - a * env, x, m + a * env, "rgba(37,99,235,.35)", 1);
      }
      curve(g, 0, Math.floor(W), function (x) { return m - a * Math.abs(Math.cos(Math.PI * fb * x / W)); }, RED);
      curve(g, 0, Math.floor(W), function (x) { return m + a * Math.abs(Math.cos(Math.PI * fb * x / W)); }, RED);
      text(g, "เส้นแดง = ความดังที่ขึ้นลง", 4, 14, RED);
      text(g, "ความกว้างภาพ = 1 วินาที", W - 4, H - 6, MUTED, "right");
      $("btB").textContent = fb + " Hz";
      $("btA").textContent = ((p.f1 + p.f2) / 2).toFixed(1) + " Hz";
      $("btC").textContent = fb === 0 ? "เสียงเรียบ" : fb <= 7 ? "ได้ยินบีต" : "ถี่จนนับยาก";
    });
    if (!s) return;
    slider("btF1", function (v) { p.f1 = v; s.draw(0); });
    slider("btF2", function (v) { p.f2 = v; s.draw(0); });
    button("btPlay", function () { play([[p.f1, 50], [p.f2, 50]], 3, this); });
  })();

  // 7) Doppler and shock wave
  (function () {
    var p = { vs: 100, f: 500 };
    var s = sim("dpStage", function (t) {
      var c = fit(this.cv, 0.72), g = c.g, W = c.w, H = c.h, v = 346;
      var cw = W / 7, M = p.vs / v, y = H / 2, T = 0.5, now = (t % 4);
      var start = M <= 0.05 ? W / 2 : W * 0.12, travel = M * cw * 4;
      if (travel > W * 0.74) cw = W * 0.74 / (M * 4);
      var sx = start + M * cw * now;
      for (var k = 0; k * T <= now; k++) {
        var age = now - k * T;
        if (age > 0) ring(g, start + M * cw * k * T, y, cw * age, BLUE, 1.5);
      }
      if (M > 1) {
        var ang = Math.asin(1 / M), L = W;
        line(g, sx, y, sx - L * Math.cos(ang), y - L * Math.sin(ang), RED, 2.5);
        line(g, sx, y, sx - L * Math.cos(ang), y + L * Math.sin(ang), RED, 2.5);
      }
      dot(g, sx, y, 7, RED);
      dot(g, W - 10, y, 7, INK); text(g, "ผู้ฟัง", W - 4, y + 22, INK, "right");
      text(g, M > 1 ? "เร็วกว่าเสียง: เกิดคลื่นกระแทก" : M > 0 ? "หน้าคลื่นด้านหน้าอัดชิดกัน" : "อยู่นิ่ง: วงซ้อนศูนย์กลางเดียวกัน", W / 2, 14, M > 1 ? RED : INK, "center");
      $("dpA").textContent = p.vs < v ? (p.f * v / (v - p.vs)).toFixed(0) + " Hz" : "คลื่นกระแทก";
      $("dpB").textContent = (p.f * v / (v + p.vs)).toFixed(0) + " Hz";
      $("dpM").textContent = M > 1 ? M.toFixed(2) + " มัค · θ " + (Math.asin(1 / M) * 180 / Math.PI).toFixed(0) + "°" : M.toFixed(2) + " มัค";
    });
    if (!s) return;
    s.t = 3;
    slider("dpV", function (v) { p.vs = v; s.draw(s.t); });
    slider("dpF", function (v) { p.f = v; s.draw(s.t); });
  })();

  // animation loop: only sims on screen; reduced motion draws a still frame
  var moving = ["wvStage", "bhStage", "dbStage", "tbStage", "dpStage"], last = 0;
  function all() { sims.forEach(function (s) { s.draw(s.t); }); }
  window.addEventListener("resize", all);
  if (reduce) sims.forEach(function (s) { if (!s.t) s.t = 0.4; });
  all();
  if (!reduce) requestAnimationFrame(function loop(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    sims.forEach(function (s) {
      if (moving.indexOf(s.cv.id) < 0 || !s.seen) return;
      s.t += dt; s.draw(s.t);
    });
    requestAnimationFrame(loop);
  });
})();
