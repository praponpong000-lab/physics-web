/* Chapter 15 simulations: charge in B field (r = mv/qB), AC sine wave, ideal/lossy transformer. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0", RED = "#c0336f", BLUE = "#2563EB", GOLD = "#F59E0B";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fit(cv, ratio) {
    var w = cv.clientWidth, d = window.devicePixelRatio || 1;
    cv.width = Math.round(w * d); cv.height = Math.round(w * ratio * d); cv.style.height = (w * ratio) + "px";
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: w * ratio };
  }
  function slider(id, cb) {
    var el = $(id);
    function upd() { $(id + "o").textContent = el.value; cb(parseFloat(el.value)); }
    el.addEventListener("input", upd); upd();
  }
  function arrow(g, x1, y1, x2, y2, col) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    g.strokeStyle = g.fillStyle = col; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - 9 * Math.cos(a - 0.45), y2 - 9 * Math.sin(a - 0.45));
    g.lineTo(x2 - 9 * Math.cos(a + 0.45), y2 - 9 * Math.sin(a + 0.45)); g.fill();
  }
  var draws = [];
  window.addEventListener("resize", function () { draws.forEach(function (f) { f(); }); });

  // 1) charge circling in B (into page): positive turns counter-clockwise
  (function () {
    var cv = $("cqStage"); if (!cv) return;
    var m = 1.67e-27, q = 1.6e-19, s = { v: 2, B: 0.5, sign: 1, ang: 0 }, last = 0;
    function draw() {
      var f = fit(cv, 0.7), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H);
      g.fillStyle = "#94A3B8"; g.font = "14px sans-serif"; g.textAlign = "center";
      for (var x = 20; x < W; x += 36) for (var y = 20; y < H; y += 36) g.fillText("×", x, y);
      var r = s.v * 1e6 * m / (q * s.B);               // metres
      var rMax = 5e6 * m / (q * 0.2);
      var R = 18 + (Math.min(H, W) / 2 - 34 - 18) * Math.sqrt(r / rMax);
      var cx = W / 2, cy = H / 2;
      g.strokeStyle = GOLD; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.setLineDash([]);
      var a = -s.sign * s.ang, px = cx + R * Math.cos(a), py = cy + R * Math.sin(a);
      var tx = s.sign * Math.sin(a), ty = -s.sign * Math.cos(a);
      arrow(g, px, py, px + 42 * tx, py + 42 * ty, BLUE);
      arrow(g, px, py, px - 30 * Math.cos(a), py - 30 * Math.sin(a), RED);
      g.fillStyle = s.sign > 0 ? RED : BLUE; g.beginPath(); g.arc(px, py, 10, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.font = "bold 15px sans-serif"; g.fillText(s.sign > 0 ? "+" : "−", px, py + 5);
      g.font = "13px Prompt, sans-serif"; g.fillStyle = INK; g.textAlign = "left";
      g.fillText("น้ำเงิน = v   ชมพู = F", 8, H - 8);
      var T = 2 * Math.PI * m / (q * s.B);
      $("cqR").textContent = (r * 100).toFixed(1) + " cm";
      $("cqT").textContent = (T * 1e9).toFixed(0) + " ns";
      $("cqF").textContent = (q * s.v * 1e6 * s.B * 1e13).toFixed(2) + " ×10⁻¹³ N";
    }
    Array.prototype.forEach.call(document.querySelectorAll("#cqS button"), function (b, i, all) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#cqS button"), function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        s.sign = Number(b.getAttribute("data-v")); draw();
      });
    });
    slider("cqV", function (v) { s.v = v; draw(); });
    slider("cqB", function (v) { s.B = v; draw(); });
    draws.push(draw);
    if (!reduce) requestAnimationFrame(function loop(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      s.ang += dt * 3.2 * s.B; draw(); requestAnimationFrame(loop);
    });
  })();

  // 2) AC voltage
  (function () {
    var cv = $("acStage"); if (!cv) return;
    var s = { Vm: 310, f: 50 };
    function draw() {
      var f = fit(cv, 0.55), g = f.g, W = f.w, H = f.h, mid = H / 2, x0 = 40, tmax = 0.04;
      var Y = function (v) { return mid - v / 420 * (H / 2 - 14); };
      g.clearRect(0, 0, W, H);
      g.strokeStyle = GRID; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0, mid); g.lineTo(W, mid); g.moveTo(x0, 6); g.lineTo(x0, H - 6); g.stroke();
      g.font = "12px Prompt, sans-serif";
      [[s.Vm, "Vm", RED], [s.Vm / Math.SQRT2, "rms", BLUE], [-s.Vm, "−Vm", RED]].forEach(function (l) {
        g.strokeStyle = l[2]; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x0, Y(l[0])); g.lineTo(W, Y(l[0])); g.stroke(); g.setLineDash([]);
        g.fillStyle = l[2]; g.textAlign = "right"; g.fillText(l[1], x0 - 4, Y(l[0]) + 4);
      });
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
      for (var p = 0; p <= W - x0; p++) {
        var t = p / (W - x0) * tmax, y = Y(s.Vm * Math.sin(2 * Math.PI * s.f * t));
        if (p === 0) g.moveTo(x0, y); else g.lineTo(x0 + p, y);
      }
      g.stroke();
      g.fillStyle = MUTED; g.textAlign = "right"; g.fillText("เวลา 0–40 ms", W - 4, H - 4);
      $("acR").textContent = (s.Vm / Math.SQRT2).toFixed(1) + " V";
      $("acT").textContent = (1000 / s.f).toFixed(1) + " ms";
      $("acW").textContent = (2 * s.f) + "π rad/s";
    }
    slider("acV", function (v) { s.Vm = v; draw(); });
    slider("acF", function (v) { s.f = v; draw(); });
    draws.push(draw);
  })();

  // 3) transformer
  (function () {
    var cv = $("tfStage"); if (!cv) return;
    var s = { n1: 1000, n2: 500, eta: 100 };
    function draw() {
      var f = fit(cv, 0.6), g = f.g, W = f.w, H = f.h;
      g.clearRect(0, 0, W, H);
      var x = W * 0.22, y = 24, w = W * 0.56, h = H - 48, t = Math.max(22, W * 0.06);
      g.fillStyle = "#CBD5E1"; g.fillRect(x, y, w, h);
      g.fillStyle = "#fff"; g.fillRect(x + t, y + t, w - 2 * t, h - 2 * t);
      function coil(cx, n, col) {
        var k = Math.max(2, Math.round(n / 100)), top = y + t + 4, len = h - 2 * t - 8;
        g.strokeStyle = col; g.lineWidth = 3;
        for (var i = 0; i < k; i++) {
          var yy = top + (i + 0.5) * len / k;
          g.beginPath(); g.moveTo(cx - 8, yy - 3); g.lineTo(cx + t + 8, yy + 3); g.stroke();
        }
      }
      coil(x, s.n1, RED); coil(x + w - t, s.n2, BLUE);
      var E1 = 220, E2 = E1 * s.n2 / s.n1, I2 = E2 / 100, I1 = E2 * I2 / (s.eta / 100) / E1;
      g.font = "14px Prompt, sans-serif"; g.textAlign = "center";
      g.fillStyle = RED; g.fillText("220 V", x / 2, H / 2 - 6); g.fillText("N₁ = " + s.n1, x / 2, H / 2 + 14);
      g.fillStyle = BLUE; g.fillText(E2.toFixed(0) + " V", x + w + x / 2, H / 2 - 6); g.fillText("N₂ = " + s.n2, x + w + x / 2, H / 2 + 14);
      g.fillStyle = INK; g.fillText(s.n2 > s.n1 ? "หม้อแปลงขึ้น" : s.n2 < s.n1 ? "หม้อแปลงลง" : "แรงดันเท่าเดิม", W / 2, H / 2 + 4);
      $("tfE").textContent = E2.toFixed(1) + " V";
      $("tfI2").textContent = I2.toFixed(2) + " A";
      $("tfI1").textContent = I1.toFixed(2) + " A";
    }
    slider("tfN1", function (v) { s.n1 = v; draw(); });
    slider("tfN2", function (v) { s.n2 = v; draw(); });
    slider("tfEta", function (v) { s.eta = v; draw(); });
    draws.push(draw);
  })();
})();
