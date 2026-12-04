/* Light-as-wave simulations for chapter 10.
   1) double slit: bright d·x/L = nλ, dark (n − ½)λ (slides 12–13); intensity cos²(π d x / λL)
   2) single slit: dark a·x/L = nλ (slide 23); intensity sinc²(π a x / λL)
   3) grating: d sinθ = nλ (slide 31), d = 1 mm / lines per mm (slide 30) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var INK = "#0F172A", MUTED = "#64748B", GRID = "#E2E8F0";
  function fit(cv, ratio) {
    var w = cv.clientWidth, d = window.devicePixelRatio || 1;
    cv.width = Math.round(w * d); cv.height = Math.round(w * ratio * d); cv.style.height = (w * ratio) + "px";
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: w * ratio };
  }
  function fmt(x, n) { return x.toFixed(n == null ? 2 : n); }
  function seg(groupId, cb) {
    var btns = document.querySelectorAll("#" + groupId + " button");
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(btns, function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        cb(b.getAttribute("data-v"));
      });
    });
  }
  function slider(id, outId, unit, digits, cb) {
    var el = $(id), out = $(outId);
    function upd() { var v = parseFloat(el.value); out.textContent = fmt(v, digits) + (unit ? " " + unit : ""); cb(v); }
    el.addEventListener("input", upd); upd();
  }
  // wavelength (nm) to rgb 0..1
  function rgb(l) {
    var r, g, b;
    if (l < 440) { r = -(l - 440) / 60; g = 0; b = 1; }
    else if (l < 490) { r = 0; g = (l - 440) / 50; b = 1; }
    else if (l < 510) { r = 0; g = 1; b = -(l - 510) / 20; }
    else if (l < 580) { r = (l - 510) / 70; g = 1; b = 0; }
    else if (l < 645) { r = 1; g = -(l - 645) / 65; b = 0; }
    else { r = 1; g = 0; b = 0; }
    var f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : (l > 700 ? 0.3 + 0.7 * (780 - l) / 80 : 1);
    return [Math.pow(r * f, 0.8), Math.pow(g * f, 0.8), Math.pow(b * f, 0.8)];
  }
  function css(c, k) { k = k == null ? 1 : k; return "rgb(" + Math.round(255 * c[0] * k) + "," + Math.round(255 * c[1] * k) + "," + Math.round(255 * c[2] * k) + ")"; }
  function colorName(l) {
    return l < 425 ? "ม่วง" : l < 500 ? "น้ำเงิน" : l < 575 ? "เขียว" : l < 585 ? "เหลือง" : l < 620 ? "แสด" : "แดง";
  }

  var sims = [];
  function onResize() { sims.forEach(function (s) { s.draw(); }); }
  window.addEventListener("resize", onResize);

  // Screen strip + intensity graph, x from -XR..XR mm
  var XR = 30;
  function drawPattern(cv, lam, I, marks) {
    var f = fit(cv, 0.52), g = f.g, W = f.w, H = f.h;
    var top = 22, sh = H * 0.30, gy0 = top + sh + 18, gh = H - gy0 - 26;
    var c = rgb(lam);
    g.clearRect(0, 0, W, H);
    // strip
    g.fillStyle = "#000"; g.fillRect(0, top, W, sh);
    var step = 0.5;
    for (var px = 0; px < W; px += step) {
      var x = (px / W * 2 - 1) * XR, v = Math.pow(I(x), 0.6);
      g.fillStyle = css(c, v); g.fillRect(px, top, step + 0.6, sh);
    }
    // graph
    g.strokeStyle = GRID; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, gy0 + gh); g.lineTo(W, gy0 + gh); g.stroke();
    g.fillStyle = MUTED; g.font = "12px Prompt, sans-serif"; g.textAlign = "center";
    for (var t = -XR; t <= XR; t += 10) {
      var tx = (t + XR) / (2 * XR) * W;
      g.beginPath(); g.moveTo(tx, gy0 + gh); g.lineTo(tx, gy0 + gh + 5); g.stroke();
      g.fillText(t + (t === 0 ? "" : ""), Math.min(Math.max(tx, 12), W - 12), gy0 + gh + 18);
    }
    g.textAlign = "right"; g.fillText("x (mm)", W - 2, gy0 - 3);
    g.strokeStyle = css(c, 0.85); g.lineWidth = 2.2; g.beginPath();
    for (var p = 0; p <= W; p += 0.5) {
      var xx = (p / W * 2 - 1) * XR, y = gy0 + gh - I(xx) * gh;
      if (p === 0) g.moveTo(p, y); else g.lineTo(p, y);
    }
    g.stroke();
    // marks above strip
    g.font = "12px Prompt, sans-serif"; g.textAlign = "center";
    var lastX = -1e9;
    marks.sort(function (a, b) { return a.x - b.x; });
    marks.forEach(function (m) {
      var mx = (m.x + XR) / (2 * XR) * W;
      if (mx < 6 || mx > W - 6) return;
      g.strokeStyle = m.col; g.lineWidth = 1.5; g.setLineDash([3, 3]);
      g.beginPath(); g.moveTo(mx, top - 4); g.lineTo(mx, gy0 + gh); g.stroke(); g.setLineDash([]);
      if (m.t && mx - lastX > 24) { g.fillStyle = m.col; g.fillText(m.t, mx, top - 7); lastX = mx; }
    });
  }

  // 1) double slit
  (function () {
    var cv = $("dsStage"); if (!cv) return;
    var s = { lam: 600, d: 0.2, L: 1.5 };
    s.draw = function () {
      var lam = s.lam * 1e-9, d = s.d * 1e-3, L = s.L, dx = lam * L / d * 1e3; // mm
      var I = function (x) { var c = Math.cos(Math.PI * x / dx); return c * c; };
      var marks = [{ x: 0, t: "n=0", col: INK }];
      for (var n = 1; n <= 3; n++) { marks.push({ x: n * dx, t: "n=" + n, col: INK }); marks.push({ x: -n * dx, t: "n=" + n, col: INK }); }
      marks.push({ x: 0.5 * dx, t: "", col: "#94A3B8" }); marks.push({ x: -0.5 * dx, t: "", col: "#94A3B8" });
      drawPattern(cv, s.lam, I, marks);
      $("dsDx").textContent = fmt(dx, 2) + " mm";
      $("dsB1").textContent = fmt(dx, 2) + " mm";
      $("dsD1").textContent = fmt(dx / 2, 2) + " mm";
    };
    slider("dsL", "dsLo", "nm", 0, function (v) { s.lam = v; $("dsCol").textContent = "แสงสี" + colorName(v); s.draw(); });
    slider("dsD", "dsDo", "mm", 2, function (v) { s.d = v; s.draw(); });
    slider("dsS", "dsSo", "m", 1, function (v) { s.L = v; s.draw(); });
    sims.push(s); s.draw();
  })();

  // 2) single slit
  (function () {
    var cv = $("ssStage"); if (!cv) return;
    var s = { lam: 600, a: 0.10, L: 1.5 };
    s.draw = function () {
      var lam = s.lam * 1e-9, a = s.a * 1e-3, L = s.L, x1 = lam * L / a * 1e3; // mm
      var I = function (x) { var z = Math.PI * x / x1; if (Math.abs(z) < 1e-6) return 1; var q = Math.sin(z) / z; return q * q; };
      var marks = [];
      for (var n = 1; n <= 3; n++) { marks.push({ x: n * x1, t: "มืด " + n, col: "#64748B" }); marks.push({ x: -n * x1, t: "มืด " + n, col: "#64748B" }); }
      drawPattern(cv, s.lam, I, marks);
      $("ssX1").textContent = fmt(x1, 2) + " mm";
      $("ssW").textContent = fmt(2 * x1, 2) + " mm";
    };
    slider("ssL", "ssLo", "nm", 0, function (v) { s.lam = v; $("ssCol").textContent = "แสงสี" + colorName(v); s.draw(); });
    slider("ssA", "ssAo", "mm", 2, function (v) { s.a = v; s.draw(); });
    slider("ssS", "ssSo", "m", 1, function (v) { s.L = v; s.draw(); });
    sims.push(s); s.draw();
  })();

  // 3) grating: angle view
  (function () {
    var cv = $("grStage"); if (!cv) return;
    var s = { N: 300, light: "650" };
    s.draw = function () {
      var f = fit(cv, 0.62), g = f.g, W = f.w, H = f.h;
      var cx = W / 2, cy = H - 30, R = Math.min(W / 2 - 16, H - 50);
      var d = 1e-3 / s.N * 1e9; // nm
      g.clearRect(0, 0, W, H);
      g.fillStyle = "#0F172A"; g.fillRect(cx - R - 10, cy - R - 10, 2 * R + 20, R + 22);
      // grating at bottom
      g.fillStyle = "#94A3B8"; g.fillRect(cx - 40, cy + 8, 80, 8);
      g.fillStyle = MUTED; g.font = "12px Prompt, sans-serif"; g.textAlign = "center";
      g.fillText("เกรตติง (แสงเข้าจากด้านล่าง)", cx, cy + 28);
      // angle ticks
      g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, R, Math.PI, 2 * Math.PI); g.stroke();
      g.fillStyle = "rgba(255,255,255,.6)";
      [-60, -30, 0, 30, 60].forEach(function (a) {
        var t = a * Math.PI / 180, x = cx + R * Math.sin(t), y = cy - R * Math.cos(t);
        g.beginPath(); g.moveTo(cx + (R - 8) * Math.sin(t), cy - (R - 8) * Math.cos(t)); g.lineTo(x, y); g.stroke();
        g.fillText(Math.abs(a) + "°", cx + (R - 22) * Math.sin(t), cy - (R - 22) * Math.cos(t) + 4);
      });
      function ray(theta, col, w, alpha) {
        g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + R * Math.sin(theta), cy - R * Math.cos(theta)); g.stroke();
        g.globalAlpha = 1;
      }
      var rows = [];
      if (s.light === "w") {
        var nm = Math.floor(d / 400);
        for (var l = 400; l <= 700; l += 4) {
          for (var n = 1; n <= nm; n++) {
            var sn = n * l / d; if (sn >= 1) continue;
            var th = Math.asin(sn), c = css(rgb(l));
            ray(th, c, 2, 0.5); ray(-th, c, 2, 0.5);
          }
        }
        ray(0, "#fff", 4, 1);
        $("grT1").textContent = fmt(Math.asin(400 / d) * 180 / Math.PI, 1) + "°–" + (700 / d < 1 ? fmt(Math.asin(700 / d) * 180 / Math.PI, 1) + "°" : "–");
        $("grNmax").textContent = "ม่วง " + Math.floor(d / 400 - 1e-9) + ", แดง " + Math.floor(d / 700 - 1e-9);
        $("grCount").textContent = "แถบกลางสีขาว และสเปกตรัมทั้งสองข้าง";
      } else {
        var lam = Number(s.light), col = css(rgb(lam)), nmax = Math.floor(d / lam - 1e-9);
        for (var k = 0; k <= nmax; k++) {
          var t = Math.asin(k * lam / d);
          ray(t, col, 3.5, 1); if (k) ray(-t, col, 3.5, 1);
          g.fillStyle = "#fff"; g.font = "13px Prompt, sans-serif";
          [t, -t].forEach(function (tt, i) {
            if (k === 0 && i) return;
            var lx = cx + (R + 0) * Math.sin(tt), ly = cy - (R + 0) * Math.cos(tt);
            g.beginPath(); g.fillStyle = col; g.arc(lx, ly, 6, 0, 7); g.fill();
            if (nmax <= 6 || k % 2 === 0) {
              var tx = cx + R * 0.5 * Math.sin(tt), ty = cy - R * 0.5 * Math.cos(tt);
              g.fillStyle = "#0F172A"; g.fillRect(tx - 11, ty - 9, 22, 17);
              g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "12px Prompt, sans-serif"; g.fillText(String(k), tx, ty + 4);
            }
          });
        }
        $("grT1").textContent = nmax >= 1 ? fmt(Math.asin(lam / d) * 180 / Math.PI, 1) + "°" : "ไม่เกิด";
        $("grNmax").textContent = String(nmax);
        $("grCount").textContent = (2 * nmax + 1) + " จุด";
      }
      $("grD").textContent = fmt(d / 1000, 2) + " μm";
    };
    seg("grLight", function (v) { s.light = v; s.draw(); });
    slider("grN", "grNo", "เส้น/mm", 0, function (v) { s.N = v; s.draw(); });
    sims.push(s); s.draw();
  })();
})();
