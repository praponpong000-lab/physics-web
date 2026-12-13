/* Chapter 1 (M.4) simulations, part 2: vernier caliper + micrometer (vm), significant figures (sf).
   Graph simulation lives in ch01-graph.js.  Needs ch01-lib.js. */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$, sup = C1.sup;
  var INK = "#0F172A", MUTED = "#64748B", PINK = "#FF5CB8", PINKD = "#C0267F", BLUE = "#2563EB", GREEN = "#0D8458", GOLD = "#F59E0B";
  var FONT = "Prompt, sans-serif";
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + (+x).toFixed(1) + '" y="' + y + '" text-anchor="' + (o.a || "middle") + '" font-size="' + (o.s || 13) + '" font-family="' + FONT + '" fill="' + (o.c || INK) + '"' + (o.w ? ' font-weight="' + o.w + '"' : "") + ">" + s + "</text>";
  }
  function L(x1, y1, x2, y2, c, w, d) {
    return '<line x1="' + (+x1).toFixed(1) + '" y1="' + (+y1).toFixed(1) + '" x2="' + (+x2).toFixed(1) + '" y2="' + (+y2).toFixed(1) + '" stroke="' + c + '" stroke-width="' + w + '"' + (d ? ' stroke-dasharray="' + d + '"' : "") + ' stroke-linecap="round"/>';
  }
  function R(x, y, w, h, f, s, sw, rx) {
    return '<rect x="' + (+x).toFixed(1) + '" y="' + (+y).toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + h + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (sw || 2) + '"' : "") + (rx ? ' rx="' + rx + '"' : "") + "/>";
  }
  function um(v, dp) { return (v / 1000).toFixed(dp).replace("-", "−"); } // micrometres (integer) -> mm text

  /* =====================================================================
     VERNIER CALIPER + MICROMETER
     ===================================================================== */
  var INST = {
    v01: { res: 100, N: 10, mic: false, name: "เวอร์เนียร์ 0.1 mm", max: 150, dp: 1 },
    v005: { res: 50, N: 20, mic: false, name: "เวอร์เนียร์ 0.05 mm", max: 150, dp: 2 },
    v002: { res: 20, N: 50, mic: false, name: "เวอร์เนียร์ 0.02 mm", max: 150, dp: 2 },
    m001: { res: 10, N: 50, mic: true, name: "ไมโครมิเตอร์ 0.01 mm", max: 25, dp: 2 }
  };
  var vm = { inst: "v01", s: 24.6, sd: 24.6, zs: 0, zm: 0.2, quiz: false, q: null, tally: [0, 0], shown: false, run: false };

  // zero error must be a whole number of instrument divisions, otherwise the closed reading and the correction disagree
  function vmE() { var r = INST[vm.inst].res; return vm.zs * Math.round(vm.zm * 1000 / r) * r; }
  var VPPM = 1.6; // px per mm in the vernier overview
  function vmReadX(x) { // x in micrometres (may be non integer); returns reading info
    var I = INST[vm.inst], main, fr, k;
    if (!I.mic) {
      main = Math.floor(x / 1000) * 1000; fr = x - main; k = Math.round(fr / I.res);
      if (k * I.res >= 1000) { main += 1000; k = 0; }
      return { x: x, main: main, k: k, R: main + k * I.res };
    }
    main = Math.floor(x / 500) * 500; fr = x - main; k = Math.round(fr / 10);
    if (k >= 50) { main += 500; k = 0; }
    return { x: x, main: main, k: k, R: main + k * 10 };
  }
  function vmRead(sMm) { return vmReadX(Math.round(sMm * 1000) + vmE()); }

  /* ---- vernier zoom ---- */
  function drawVernier(xum, hi) {
    var I = INST[vm.inst], N = I.N, resmm = I.res / 1000, xmm = xum / 1000, vlen = N * (1 - resmm);
    var px = 316 / (vlen + 4), X0 = 12 + 1.5 * px, base = 76;
    var rd = vmReadX(xum), kk = rd.k, mainmm = rd.main / 1000;
    var X = function (c) { return X0 + (c - xmm) * px; };
    var h = R(2, 2, 336, 172, "#F8FAFC", "#E2E8F0", 1, 12);
    h += R(6, 28, 328, base - 28, "#DBEAFE", INK, 2, 4);              // main scale body
    h += R(Math.max(6, X0 - 10), base, Math.min(328, vlen * px + 20), 46, "#FEF3C7", INK, 2, 4); // vernier body
    var lab = N === 10 ? 1 : N === 20 ? 2 : 5, c0 = Math.ceil(xmm - 1.5 - 1e-9), c1 = Math.floor(xmm + vlen + 2.6), c;
    h += T(14, 22, "สเกลหลัก (mm)", { a: "start", s: 12, c: MUTED });
    for (c = c0; c <= c1; c++) {
      if (c < 0 || c > 150) continue;
      var x = X(c); if (x < 8 || x > 332) continue;
      var big = c % 10 === 0, mid = c % 5 === 0, tl = big ? 26 : mid ? 20 : 14, isMain = (c * 1000 === rd.main);
      h += L(x, base, x, base - tl, isMain ? GREEN : INK, isMain ? 3.2 : (big ? 1.8 : 1.2));
      if (c % lab === 0) h += T(x, 43, String(c), { s: 12, c: isMain ? GREEN : INK, w: isMain ? 600 : 400 });
    }
    // vernier lines
    var j;
    for (j = 0; j <= N; j++) {
      var xv = X0 + j * (1 - resmm) * px, lb = (j % (N / 10) === 0), tl2 = lb ? 22 : 13, al = (j === kk && rd.main >= -1000);
      if (xv > 332) continue;
      h += L(xv, base, xv, base + tl2, al ? PINKD : INK, al ? 3.4 : (lb ? 1.8 : 1.1));
      if (lb) h += T(xv, base + 36, String(j / (N / 10)), { s: 12, c: al ? PINKD : INK, w: al ? 600 : 400 });
    }
    h += T(14, base + 58, "สเกลเวอร์เนียร์ (1 ช่อง = " + I.res / 1000 + " mm)", { a: "start", s: 12, c: MUTED });
    // coincident main tick joined to vernier line
    var cm = Math.round(xmm + kk * (1 - resmm) - 0.0) , ca = rd.main / 1000 + kk;
    if (hi) {
      var xa = X0 + kk * (1 - resmm) * px;
      h += L(xa, base - 30, xa, base + 24, PINKD, 2, "4 3");
      // zero line marker
      h += '<polygon points="' + X0 + "," + (base + 62) + " " + (X0 - 7) + "," + (base + 74) + " " + (X0 + 7) + "," + (base + 74) + '" fill="' + BLUE + '"/>';
      h += T(Math.max(X0 - 4, 40), base + 90, "ขีด 0", { s: 12, c: BLUE, w: 500, a: "middle" });
      if (kk > 0) {
        h += '<polygon points="' + xa + "," + (base + 62) + " " + (xa - 7) + "," + (base + 74) + " " + (xa + 7) + "," + (base + 74) + '" fill="' + PINKD + '"/>';
        h += T(Math.min(xa, 295), base + 90, "ขีดที่ " + kk + " ตรง", { s: 12, c: PINKD, w: 500 });
      }
    }
    return h;
  }
  function drawLens(xum) {
    var I = INST[vm.inst], N = I.N, resmm = I.res / 1000, xmm = xum / 1000;
    var rd = vmReadX(xum), kk = rd.k, pxl = 56;
    var xk = xmm + kk * (1 - resmm);
    var X = function (c) { return 170 + (c - xk) * pxl; };
    var h = R(2, 2, 336, 126, "#fff", "#E2E8F0", 1, 12), base = 52, c, j;
    h += R(6, 14, 328, base - 14, "#DBEAFE", INK, 1.5, 4) + R(6, base, 328, 56, "#FEF3C7", INK, 1.5, 4);
    for (c = Math.ceil(xk - 3); c <= Math.floor(xk + 3); c++) {
      if (c < 0) continue;
      var x = X(c), co = (c * 1000 === rd.main + 1000 * kk * 0) ? 0 : 0;
      var aligned = Math.abs(x - 170) < 0.8;
      h += L(x, base, x, base - 22, aligned ? PINKD : INK, aligned ? 3.4 : 1.8);
      h += T(x, 30, String(c), { s: 12 });
    }
    for (j = 0; j <= N; j++) {
      var xv = (xmm + j * (1 - resmm)); var sx = X(xv); if (sx < 8 || sx > 332) continue;
      var al = (j === kk);
      h += L(sx, base, sx, base + 26, al ? PINKD : INK, al ? 3.4 : 1.8);
      h += T(sx, base + 44, "ขีด " + j, { s: 11, c: al ? PINKD : MUTED, w: al ? 600 : 400 });
      h += T(sx, base + 58, "(" + (j * resmm).toFixed(I.dp) + ")", { s: 11, c: al ? PINKD : MUTED });
    }
    h += T(170, 122, "ขยายตรงขีดที่ตรงกัน: ขีดสเกลหลักกับขีดเวอร์เนียร์ต่อกันเป็นเส้นเดียว", { s: 11.5, c: MUTED });
    return h;
  }
  function drawVerOverview(s) {
    var h = R(2, 2, 336, 116, "#F8FAFC", "#E2E8F0", 1, 12);
    var ppm = VPPM, x0 = 24, xj = x0 + 8 + s * ppm; // fixed jaw face at x0+8 ; moving jaw face at xj
    // beam
    h += R(x0 - 6, 30, 310, 20, "#DBEAFE", INK, 2, 3);
    for (var m = 0; m <= 150; m += 10) h += L(x0 + 8 + m * ppm, 50, x0 + 8 + m * ppm, 44, INK, 1);
    // fixed jaw
    h += R(x0 - 6, 30, 14, 66, "#CBD5E1", INK, 2, 3);
    // object
    if (s > 0.4) h += R(x0 + 8, 62, s * ppm, 24, "#FDBA74", INK, 2, 4);
    // moving jaw + slider
    h += R(xj, 30, 12, 66, "#CBD5E1", INK, 2, 3);
    var sw = Math.min(76, 334 - xj);
    h += R(xj, 32, sw, 22, "#FEF3C7", INK, 2, 4);
    h += '<circle cx="' + (xj + sw * 0.72) + '" cy="43" r="5" fill="#94A3B8" stroke="' + INK + '" stroke-width="1.5"/>';
    h += T(170, 112, vm.quiz ? "ขากรรไกรหนีบวัตถุ" : "ลากขากรรไกรเลื่อนเพื่อเปลี่ยนขนาดวัตถุ", { s: 12, c: MUTED });
    h += T(C1.clamp(xj + 30, 60, 290), 22, "กำลังวัด " + (vm.quiz ? "" : s.toFixed(2) + " mm"), { s: 12, c: MUTED });
    return h;
  }
  /* ---- micrometer ---- */
  var MPX = 4.4, MAX0 = 30, MSZ = 140;
  function drawMicOverview(s) {
    var h = R(2, 2, 336, 116, "#F8FAFC", "#E2E8F0", 1, 12), face = MAX0 + MPX * s, edge = MSZ + MPX * s;
    // frame
    h += R(14, 24, MSZ + 12 - 14, 12, "#64748B", INK, 2, 3) + R(14, 24, 14, 62, "#64748B", INK, 2, 3);
    h += R(MSZ - 4, 24, 16, 34, "#64748B", INK, 2, 3);
    h += R(MAX0 - 4, 50, 8, 20, "#CBD5E1", INK, 2, 2);                       // anvil
    if (s > 0.2) h += R(MAX0 + 4, 51, face - MAX0 - 4, 18, "#FDBA74", INK, 2, 4);  // object
    h += R(face, 54, edge - face + 8, 12, "#CBD5E1", INK, 2, 2);             // spindle
    h += R(MSZ + 8, 44, 130, 32, "#E2E8F0", INK, 2, 3);                      // sleeve
    for (var m = 0; m <= 25; m++) h += L(MSZ + 8 + m * MPX, 60, MSZ + 8 + m * MPX, m % 5 === 0 ? 50 : 54, INK, 1);
    h += R(edge + 8, 38, 60, 44, "#94A3B8", INK, 2, 6);                       // thimble
    for (var t = 0; t < 8; t++) h += L(edge + 14 + t * 7, 38, edge + 14 + t * 7, 82, "#64748B", 1);
    h += T(170, 112, vm.quiz ? "ไมโครมิเตอร์หนีบวัตถุ" : "ลากปลอกหมุน (ส่วนสีเทาเข้ม) ไปมาเพื่อเปลี่ยนขนาด", { s: 12, c: MUTED });
    return h;
  }
  function drawMicZoom(xum, hi) {
    var xmm = xum / 1000, Wmm = 7.9, px = 316 / Wmm, xe = 12 + 0.62 * 316, w0 = xmm - 0.62 * Wmm; // thimble edge at xe
    var X = function (c) { return xe + (c - xmm) * px; }, ay = 78;
    var rd = vmReadX(xum), mainmm = rd.main / 1000;
    var h = R(2, 2, 336, 166, "#F8FAFC", "#E2E8F0", 1, 12);
    h += R(6, 26, xe - 6, 104, "#E2E8F0", INK, 2, 4); // sleeve
    h += L(6, ay, xe, ay, INK, 2);
    var c, half;
    for (c = Math.ceil(w0 * 2) / 2; c <= xmm + 0.001; c += 0.5) {
      if (c < -0.001 || c > 25.001) continue;
      var x = X(c), isInt = Math.abs(c - Math.round(c)) < 1e-6, isMain = Math.abs(c - mainmm) < 1e-6;
      if (x < 8 || x > xe) continue;
      if (isInt) {
        h += L(x, ay, x, ay - 26, isMain ? GREEN : INK, isMain ? 3.4 : 1.8);
        h += T(x, ay - 32, String(Math.round(c)), { s: 13, c: isMain ? GREEN : INK, w: isMain ? 600 : 400 });
      } else h += L(x, ay, x, ay + 20, isMain ? GREEN : INK, isMain ? 3.4 : 1.8);
    }
    h += T(14, 22, "ปลอก (mm)", { a: "start", s: 12, c: MUTED });
    h += T(14, 144, "ขีดล่าง = ครึ่งมิลลิเมตร (.5)", { a: "start", s: 12, c: MUTED });
    // thimble
    h += R(xe, 14, 340 - xe - 4, 128, "#CBD5E1", INK, 2, 6);
    var tpos = (xum - rd.main) / 10, pitch = 16, i;
    for (i = Math.floor(tpos) - 6; i <= Math.ceil(tpos) + 6; i++) {
      var y = ay + (i - tpos) * pitch; if (y < 20 || y > 138) continue;
      var n = ((i % 50) + 50) % 50, five = n % 5 === 0, onAx = (i === rd.k) || (rd.k === 0 && i === 50 && false);
      var hit = (((i - rd.k) % 50) + 50) % 50 === 0;
      h += L(xe, y, xe + (five ? 26 : 16), y, hit ? PINKD : INK, hit ? 3.4 : (five ? 1.8 : 1.1));
      if (five) h += T(xe + 44, y + 4, String(n), { s: 12, c: hit ? PINKD : INK, w: hit ? 600 : 400, a: "middle" });
    }
    h += T(xe + 28, 156, "ปลอกหมุน", { s: 12, c: MUTED });
    // axial line extension over thimble
    h += L(xe, ay, 334, ay, PINKD, 1.4, "5 3");
    if (hi) {
      h += T(Math.min(xe - 8, 255), 160, "เส้นแกน → ค่า " + rd.k + " ขีด", { s: 12, c: PINKD, w: 500, a: "end" });
    }
    return h;
  }
  /* ---- output ---- */
  function fmtMm(u, dp) { return (u / 1000).toFixed(dp).replace("-", "−"); }
  function vmSteps(info, E, sMm) {
    var I = INST[vm.inst], dp = I.dp, rd = info, s = "", Rv = rd.R, cor = Rv - E;
    var mainTxt = fmtMm(rd.main, 0 + (I.mic ? 1 : 0));
    if (!I.mic) {
      if (rd.main < 0) {
        s += "<li><b>ดูตำแหน่งขีด 0 ของเวอร์เนียร์</b><br>ขีด 0 อยู่ซ้ายของขีด 0 สเกลหลัก (ค่าติดลบ) จึงอ่านเป็น −1 mm แล้วบวกส่วนของเวอร์เนียร์</li>";
      } else {
        s += "<li><b>อ่านสเกลหลัก</b><br>ขีด 0 ของเวอร์เนียร์อยู่ถัดจากขีดสเกลหลักที่ <b>" + mainTxt + " mm</b> → อ่านได้ " + mainTxt + " mm</li>";
      }
      s += "<li><b>อ่านสเกลเวอร์เนียร์</b><br>ขีดของเวอร์เนียร์ที่ตรงกับขีดสเกลหลักคือ <b>ขีดที่ " + rd.k + "</b> → " + rd.k + " × " + (I.res / 1000) + " mm = <b>" + fmtMm(rd.k * I.res, dp) + " mm</b></li>";
      s += "<li><b>รวมกัน</b><br>" + mainTxt + " + " + fmtMm(rd.k * I.res, dp) + " = <b>" + fmtMm(Rv, dp) + " mm</b> = " + fmtMm(Rv / 10, dp + 1) + " cm</li>";
    } else {
      if (rd.main < 0) s += "<li><b>อ่านปลอก</b><br>ปลอกยังไม่ถึงขีด 0 (ปลอกหมุนเลยศูนย์ไปทางลบ) จึงอ่านเป็น −0.5 mm แล้วบวกส่วนของปลอกหมุน</li>";
      else s += "<li><b>อ่านสเกลบนปลอก</b><br>ขีดสุดท้ายที่มองเห็นก่อนถึงขอบปลอกหมุนคือ <b>" + fmtMm(rd.main, 1) + " mm</b> (ขีดบน = mm เต็ม ขีดล่าง = .5 mm)</li>";
      s += "<li><b>อ่านปลอกหมุน</b><br>ขีดบนปลอกหมุนที่ตรงกับเส้นแกนคือ <b>ขีดที่ " + rd.k + "</b> → " + rd.k + " × 0.01 mm = <b>" + fmtMm(rd.k * 10, 2) + " mm</b></li>";
      s += "<li><b>รวมกัน</b><br>" + fmtMm(rd.main, 1) + " + " + fmtMm(rd.k * 10, 2) + " = <b>" + fmtMm(Rv, dp) + " mm</b></li>";
    }
    if (E !== 0) {
      var closed = vmReadX(E);
      s += "<li><b>แก้ค่าคลาดเคลื่อนที่ศูนย์</b><br>ปิดขากรรไกร/ปากวัดแล้วอ่านได้ <b>" + (E > 0 ? "+" : "−") + fmtMm(Math.abs(closed.R), dp) + " mm</b> (" + (E > 0 ? "ศูนย์คลาดเป็นบวก อ่านเกินจริง" : "ศูนย์คลาดเป็นลบ อ่านขาดจากจริง") + ")<br>ค่าจริง = ค่าที่อ่านได้ − ค่าที่อ่านตอนปิด = " + fmtMm(Rv, dp) + " − (" + (closed.R >= 0 ? "+" : "−") + fmtMm(Math.abs(closed.R), dp) + ") = <b>" + fmtMm(cor, dp) + " mm</b></li>";
    }
    return s;
  }
  function vmRender() {
    var I = INST[vm.inst], E = vmE(), sMm = vm.s, xum = Math.round(sMm * 1000) + E;
    var info = vmReadX(xum), cor = info.R - E, dp = I.dp;
    var hi = true;
    $("vmOver").innerHTML = I.mic ? drawMicOverview(vm.sd) : drawVerOverview(vm.sd);
    var xd = vm.sd * 1000 + E;
    $("vmZoom").innerHTML = I.mic ? drawMicZoom(xd, hi) : drawVernier(xd, hi);
    $("vmLensBox").hidden = I.mic;
    if (!I.mic) $("vmLens").innerHTML = drawLens(xd);
    var hide = vm.quiz && !vm.shown;
    $("vmOut").innerHTML = hide ? '<div class="rbox wide"><small>โหมดทดสอบ</small><b>อ่านค่าจากภาพแล้วกรอกคำตอบด้านขวา</b></div>' :
      '<div class="rbox"><small>ค่าที่อ่านได้</small><b class="big">' + fmtMm(info.R, dp) + ' mm</b></div>' +
      '<div class="rbox"><small>' + (E !== 0 ? "ค่าจริง (หักศูนย์แล้ว)" : "เท่ากับ") + '</small><b>' + (E !== 0 ? fmtMm(cor, dp) + " mm" : fmtMm(info.R / 10, dp + 1) + " cm") + '</b></div>' +
      '<div class="rbox"><small>' + (vm.quiz ? "ขนาดจริงของวัตถุ" : "ขนาดจริงที่ตั้งไว้") + '</small><b>' + (+sMm).toFixed(2) + ' mm</b></div>';
    $("vmSteps").innerHTML = C1.wrapLi(hide ? '<li>กดตรวจคำตอบหรือ “ดูเฉลย” แล้วจะเห็นขั้นตอนการอ่าน</li>' : vmSteps(info, E, sMm));
    $("vmEInfo").textContent = E === 0 ? "ไม่มีค่าคลาดเคลื่อนที่ศูนย์ (ปิดปากวัดแล้วอ่านได้ 0)" :
      "ปิดปากวัดแล้วอ่านได้ " + (E > 0 ? "+" : "−") + fmtMm(Math.abs(vmReadX(E).R), dp) + " mm";
  }
  function vmLoop() {
    var d = vm.s - vm.sd;
    if (Math.abs(d) > 0.004) { vm.sd += C1.reduce ? d : d * 0.2; vmRender(); requestAnimationFrame(vmLoop); }
    else { vm.sd = vm.s; vmRender(); vm.run = false; }
  }
  function vmKick() { if (!vm.run) { vm.run = true; requestAnimationFrame(vmLoop); } }
  function vmSetInst(k) {
    vm.inst = k; var I = INST[k];
    var r = $("vmS"), n = $("vmSn"), z = $("vmZm"), zn = $("vmZmn");
    r.max = I.max; n.max = I.max;
    var zmax = I.mic ? 0.1 : 0.5, zst = I.res / 1000; z.max = zmax; zn.max = zmax; z.step = zst; zn.step = zst; z.min = zst; zn.min = zst;
    vm.zm = Math.max(zst, Math.round(vm.zm / zst) * zst); vm.zm = +vm.zm.toFixed(3);
    r.step = I.mic ? 0.01 : 0.01;
    if (vm.s > I.max) vm.s = I.max;
    if (I.mic && vm.s < 0.01) vm.s = 0.01;
    if (vm.zm > zmax) vm.zm = zmax;
    vm.sp.set(vm.s); vm.zp.set(vm.zm);
    vm.sd = vm.s;
    var marks = $("vmSeg").querySelectorAll("button"); Array.prototype.forEach.call(marks, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === k ? "true" : "false"); });
    if (vm.quiz) vmNewQ();
    vmRender();
  }
  function vmSnap(v) { return v; }
  /* ---- quiz ---- */
  function vmNewQ() {
    var I = INST[vm.inst], r = Math.random, s, e = 0;
    if (I.mic) s = (Math.floor(r() * 2400) + 50) * 10 / 1000; // 0.5 .. 24.5 mm
    else s = (Math.floor(r() * (1200 / (I.res / 100) )) + 6) * I.res / 1000;  // multiples of res
    if (r() < 0.45) {
      var mult = Math.floor(r() * (I.mic ? 5 : 4)) + 1, sg = r() < 0.5 ? -1 : 1;
      e = sg * mult * (I.mic ? 10 : I.res) / 1000; // mm
    }
    s = Math.round(s * 1000) / 1000;
    vm.zs = e === 0 ? 0 : (e > 0 ? 1 : -1); vm.zm = Math.abs(e);
    vm.s = s; vm.sd = s; vm.shown = false;
    vm.zp.set(vm.zm); vm.sp.set(vm.s); setZseg(vm.zs);
    $("vmAns1").value = ""; $("vmAns2").value = ""; $("vmFb").textContent = ""; $("vmFb").className = "feedback";
    $("vmA2").hidden = (e === 0);
    vmRender();
  }
  function setZseg(v) { Array.prototype.forEach.call($("vmZs").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === String(v) ? "true" : "false"); }); }
  function vmCheck() {
    var I = INST[vm.inst], E = vmE(), info = vmRead(vm.s), cor = info.R - E;
    var a1 = parseFloat(String($("vmAns1").value).replace(",", ".").replace("−", "-")), a2 = parseFloat(String($("vmAns2").value).replace(",", ".").replace("−", "-"));
    var fb = $("vmFb"), ok1 = isFinite(a1) && Math.abs(a1 * 1000 - info.R) < 0.6, ok2 = E === 0 ? true : (isFinite(a2) && Math.abs(a2 * 1000 - cor) < 0.6);
    if (!isFinite(a1) || (E !== 0 && !isFinite(a2))) { fb.className = "feedback bad"; fb.textContent = "ยังกรอกคำตอบไม่ครบ (ตัวเลขหน่วย mm)"; return; }
    vm.tally[1]++; var ok = ok1 && ok2; if (ok) vm.tally[0]++;
    vm.shown = true;
    fb.className = "feedback " + (ok ? "good" : "bad");
    fb.textContent = ok ? "ถูกต้อง ค่าที่อ่านได้ " + fmtMm(info.R, I.dp) + " mm" + (E !== 0 ? " ค่าจริง " + fmtMm(cor, I.dp) + " mm" : "") :
      "ยังไม่ถูก ค่าที่อ่านได้ " + fmtMm(info.R, I.dp) + " mm" + (E !== 0 ? " และค่าจริงหลังหักศูนย์ " + fmtMm(cor, I.dp) + " mm" : "") + (ok1 ? "" : " (ลองดูขั้นตอนด้านล่าง)");
    $("vmScore").textContent = "ถูก " + vm.tally[0] + " จาก " + vm.tally[1] + " ข้อ";
    vmRender();
  }
  function vmInit() {
    if (!$("vmOver")) return;
    vm.sp = C1.pair("vmS", function (v) { vm.s = v; vmKick(); vmRender(); });
    vm.zp = C1.pair("vmZm", function (v) {
      var st = INST[vm.inst].res / 1000, sn = +(Math.max(st, Math.round(v / st) * st)).toFixed(3);
      vm.zm = sn; if (Math.abs(sn - v) > 1e-9) vm.zp.set(sn); vmRender();
    });
    C1.seg("vmPre", function (v) { var I = INST[vm.inst], x = C1.clamp(parseFloat(v), I.mic ? 0.01 : 0, I.max); vm.s = x; vm.sp.set(x); vmKick(); vmRender(); });
    $("vmSeg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) vmSetInst(b.getAttribute("data-v")); });
    C1.seg("vmZs", function (v) { vm.zs = +v; vmRender(); });
    $("vmClose").addEventListener("click", function () { vm.s = INST[vm.inst].mic ? 0.01 : 0; vm.sp.set(vm.s); vm.s = vm.sp.get(); vmKick(); });
    $("vmReset").addEventListener("click", function () {
      vm.quiz = false; $("vmQuizPane").hidden = true; $("vmFree").hidden = false; setMode(false);
      vm.zs = 0; setZseg(0); vm.zm = 0.2; vm.zp.set(0.2); vmSetInst("v01"); vm.s = 24.6; vm.sp.set(24.6); vm.sd = 24.6; vmRender();
    });
    function setMode(q) {
      vm.quiz = q; vm.shown = false;
      Array.prototype.forEach.call($("vmMode").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-v") === "q") === q)); });
      $("vmQuizPane").hidden = !q; $("vmFree").hidden = q;
    }
    $("vmMode").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var q = b.getAttribute("data-v") === "q"; setMode(q);
      if (q) vmNewQ(); else { vm.zs = 0; setZseg(0); vmRender(); }
    });
    $("vmNext").addEventListener("click", vmNewQ);
    $("vmCheck").addEventListener("click", vmCheck);
    $("vmShow").addEventListener("click", function () { vm.shown = true; vmRender(); });
    ["vmAns1", "vmAns2"].forEach(function (id) { $(id).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); vmCheck(); } }); });
    // drag in overview
    C1.drag($("vmOver"), function (p) { return !vm.quiz && p.y > 20 && p.y < 110; }, function (p) {
      var I = INST[vm.inst], v;
      if (I.mic) { var edge = p.x - 30; v = (edge - MSZ) / MPX; }
      else v = (p.x - 24 - 8 - 6) / VPPM;
      v = C1.clamp(Math.round(v * 100) / 100, I.mic ? 0.01 : 0, I.max);
      vm.s = v; vm.sp.set(v); vm.sd = v; vmRender();
    });
    vmSetInst("v01"); vm.sp.set(24.6); vm.s = 24.6; vm.sd = 24.6; vmRender();
  }

  /* =====================================================================
     SIGNIFICANT FIGURES
     ===================================================================== */
  function sfHtml(n) { return n; }
  function sfCount() {
    var str = $("sfIn").value, host = $("sfDigits"), info = $("sfInfo");
    var p = C1.parse(str);
    if (!p) {
      host.innerHTML = ""; $("sfRules").innerHTML = ""; $("sfAmbBox").hidden = true; $("sfConv").innerHTML = ""; $("sfRound").innerHTML = ""; $("sfRoundNote").textContent = "";
      info.innerHTML = '<span class="bad">พิมพ์เป็นตัวเลข เช่น 0.00520 , 14000 , 1.50e3 หรือ 6.0×10^-8</span>'; return;
    }
    var a = C1.analyze(p), dec = C1.toDec(p);
    host.innerHTML = a.cls.map(function (c) { return c.k === "pt" ? '<span class="dg pt">.</span>' : '<span class="dg ' + c.k + '">' + c.ch + "</span>"; }).join("") + (p.sci ? '<span class="dg x">×10<sup>' + p.X + "</sup></span>" : "");
    var rules = [], cl = a.cls;
    var hasNZ = cl.some(function (c) { return c.k === "sig" && c.ch !== "0"; });
    if (hasNZ) rules.push("ตัวเลข 1–9 นับทุกตัว");
    if (cl.some(function (c) { return c.k === "lead" && c.ch === "0"; })) rules.push("เลข 0 ที่อยู่หน้าตัวเลขอื่น <b>ไม่นับ</b> (ช่องสีเทา)");
    var seenNZ = false, between = false, tail = false;
    cl.forEach(function (c, i) { if (c.k === "pt") return; if (c.ch !== "0") seenNZ = true; else if (seenNZ && c.k === "sig") { var later = cl.slice(i + 1).some(function (d) { return d.k === "sig" && d.ch !== "0"; }); if (later) between = true; else tail = true; } });
    if (between) rules.push("เลข 0 ที่อยู่ระหว่างตัวเลขอื่น นับทุกตัว");
    if (tail) rules.push("เลข 0 ที่อยู่หลังตัวเลขอื่นและเป็นเลขทศนิยม นับทุกตัว");
    if (a.nAmb) rules.push("เลข 0 ท้ายจำนวนเต็ม (ช่องสีเหลือง) <b>อาจนับหรือไม่นับ</b> ขึ้นกับความละเอียดของเครื่องวัด จึงควรเขียนด้วยสัญกรณ์วิทยาศาสตร์");
    rules.push("ค่าคงตัว เช่น π, e และเลข 2 ใน 2πR ไม่นับเป็นเลขนัยสำคัญ");
    $("sfRules").innerHTML = rules.map(function (r) { return "<li>" + r + "</li>"; }).join("");
    var amb = $("sfAmbBox"), cnt;
    if (a.zero) {
      info.innerHTML = "<b>0 ตัว</b> — จำนวนที่เป็นศูนย์ล้วน (0, 0.0, 0.00) ไม่มีเลขนัยสำคัญ";
      amb.hidden = true; $("sfConv").innerHTML = ""; $("sfRound").innerHTML = ""; $("sfRoundNote").textContent = ""; return;
    }
    if (a.nAmb) {
      amb.hidden = false;
      var ar = $("sfAmb"), an = $("sfAmbn"); ar.max = a.nAmb; an.max = a.nAmb;
      if (parseFloat(ar.value) > a.nAmb) { ar.value = a.nAmb; an.value = a.nAmb; }
      var pick = Math.round(parseFloat(ar.value) || 0);
      cnt = a.min + pick;
      info.innerHTML = "ไม่สามารถระบุได้แน่นอน: อาจมี <b>" + a.min + " ถึง " + a.max + " ตัว</b><br>ที่เลือกดูตอนนี้: นับศูนย์ท้าย " + pick + " ตัว → <b>" + cnt + " ตัว</b>";
    } else {
      amb.hidden = true; cnt = a.min;
      info.innerHTML = "มีเลขนัยสำคัญ <b>" + a.min + " ตัว</b>";
    }
    var sciHtml = C1.sciN(dec, cnt, true);
    $("sfConv").innerHTML = '<div class="rbox"><small>สัญกรณ์วิทยาศาสตร์ (' + cnt + ' ตัว)</small><b>' + sciHtml + "</b></div>";
    sfRound(dec, cnt);
  }
  function sfRound(dec, cnt) {
    var n = Math.round(parseFloat($("sfTo").value)), r = C1.roundSig(dec, n);
    var sciN = C1.sciN(dec, n, true), pl = C1.plain(r);
    var pad = n > cnt;
    // plain text: if r has fewer digits than needed zeros, pad using sci
    $("sfRound").innerHTML = '<div class="rbox"><small>ปัดเหลือ ' + n + ' เลขนัยสำคัญ</small><b>' + sciN + '</b></div>' +
      '<div class="rbox"><small>เขียนแบบปกติ</small><b>' + (Math.abs(C1.leadExp(r)) > 25 ? "(ยาวเกินไป ใช้สัญกรณ์วิทยาศาสตร์)" : pl) + '</b></div>';
    $("sfRoundNote").textContent = pad ? "ระวัง: จำนวนนี้มีเลขนัยสำคัญแค่ " + cnt + " ตัว การเติมศูนย์ให้ครบ " + n + " ตัวทำให้ดูเหมือนวัดได้ละเอียดกว่าที่เป็นจริง" : "ปัดแบบ 5 ขึ้นไปปัดขึ้น (เช่น 2.45 ปัดเป็น 2 ตัวได้ 2.5)";
  }
  /* arithmetic */
  var sfB = { fam: "pm", vals: ["12.4", "0.356", "3.2"], ops: ["+", "+"] };
  function sfBuild() {
    var host = $("sfRows"), h = "", pm = sfB.fam === "pm", opts = pm ? [["+", "+"], ["−", "−"]] : [["×", "×"], ["÷", "÷"]];
    sfB.vals.forEach(function (v, i) {
      if (i > 0) {
        h += '<select class="opsel" data-i="' + (i - 1) + '" aria-label="เครื่องหมายคั่นจำนวนที่ ' + i + " และ " + (i + 1) + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (sfB.ops[i - 1] === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>";
      }
      h += '<input type="text" inputmode="decimal" class="nin" data-i="' + i + '" value="' + esc(v) + '" aria-label="จำนวนที่ ' + (i + 1) + '" autocomplete="off">';
    });
    host.innerHTML = h;
  }
  function sfCalc() {
    var out = $("sfOutB"), st = $("sfStepsB"), pm = sfB.fam === "pm";
    var ps = sfB.vals.map(function (v) { return C1.parse(v); });
    if (ps.some(function (p) { return !p; })) { out.innerHTML = '<p class="bad">มีช่องที่ไม่ใช่ตัวเลข ลองแก้ให้เป็นตัวเลข</p>'; st.innerHTML = ""; return; }
    var an = ps.map(C1.analyze), dec = ps.map(C1.toDec), i, acc = dec[0], rows = "";
    for (i = 1; i < dec.length; i++) {
      var op = sfB.ops[i - 1];
      if (op === "+") acc = C1.add(acc, dec[i]); else if (op === "−") acc = C1.sub(acc, dec[i]); else if (op === "×") acc = C1.mul(acc, dec[i]);
      else { acc = C1.div(acc, dec[i]); if (!acc) { out.innerHTML = '<p class="bad">หารด้วยศูนย์ไม่ได้</p>'; st.innerHTML = ""; return; } }
    }
    var ambAny = an.some(function (a) { return a.nAmb > 0; });
    var res, why = "", s = "";
    if (pm) {
      var pos = Math.max.apply(null, an.map(function (a) { return a.lsd; }));
      res = C1.roundPos(acc, pos);
      s += "<li><b>ดูตำแหน่งของเลขตัวสุดท้ายของแต่ละจำนวน</b><br>" + an.map(function (a, i) { return esc(sfB.vals[i]) + " → หลัก " + (a.lsd >= 0 ? "10" + sup(a.lsd) : (-a.lsd) + " ตำแหน่งหลังจุดทศนิยม"); }).join("<br>") + "</li>";
      s += "<li><b>คำนวณตามปกติ (ยังไม่ปัด)</b><br>ได้ " + C1.plain(C1.norm(acc)) + "</li>";
      s += "<li><b>ปัดให้ละเอียดเท่าจำนวนที่ ‘หยาบที่สุด’</b><br>จำนวนที่มีทศนิยมน้อยที่สุดอยู่ที่ " + (pos >= 0 ? "หลัก 10" + sup(pos) : (-pos) + " ตำแหน่งหลังจุดทศนิยม") + " ปัดคำตอบให้ถึงหลักนั้น → <b>" + C1.plain(res) + "</b></li>";
      why = "บวก/ลบ ดูที่ตำแหน่งทศนิยม";
    } else {
      if (an.some(function (a) { return a.min === 0; })) { out.innerHTML = '<p class="bad">มีจำนวนที่ไม่มีเลขนัยสำคัญ (เป็นศูนย์ล้วน) ลองเปลี่ยนค่า</p>'; st.innerHTML = ""; return; }
      var n = Math.min.apply(null, an.map(function (a) { return a.max; }));
      res = C1.roundSig(acc, n);
      s += "<li><b>นับเลขนัยสำคัญของแต่ละจำนวน</b><br>" + an.map(function (a, i) { return esc(sfB.vals[i]) + " → " + a.max + " ตัว"; }).join("<br>") + "</li>";
      s += "<li><b>คำนวณตามปกติ (ยังไม่ปัด)</b><br>ได้ " + C1.plain(C1.roundSig(acc, 12)) + "</li>";
      s += "<li><b>ปัดให้มีเลขนัยสำคัญเท่าจำนวนที่ ‘น้อยที่สุด’</b><br>น้อยที่สุดคือ " + n + " ตัว → <b>" + C1.sciN(acc, n, false) + "</b>" + (C1.plain(res) !== C1.sciN(acc, n, false) ? " = " + C1.plain(res) : "") + "</li>";
      why = "คูณ/หาร ดูที่จำนวนเลขนัยสำคัญ";
    }
    var big = pm ? C1.plain(res) : C1.sciN(acc, Math.min.apply(null, an.map(function (a) { return a.max; })), true);
    var plainTxt = pm ? "" : C1.plain(res);
    out.innerHTML = '<div class="rbox wide"><small>คำตอบที่เหมาะสม (' + why + ")</small><b class=\"big\">" + big + "</b></div>" +
      (pm ? '<div class="rbox"><small>ใช้สัญกรณ์วิทยาศาสตร์</small><b>' + C1.sci(res, true) + "</b></div>" : '<div class="rbox"><small>เขียนแบบปกติ</small><b>' + plainTxt + "</b></div>") +
      '<div class="rbox"><small>ค่าที่ยังไม่ปัด</small><b>' + C1.plain(C1.roundSig(acc, 10)) + "</b></div>";
    if (ambAny) s += '<li class="warn">มีจำนวนที่ลงท้ายด้วยเลข 0 แบบไม่มีทศนิยม โปรแกรมนับเลข 0 ท้ายเป็นเลขนัยสำคัญทั้งหมด ถ้าไม่ต้องการ ให้เขียนด้วยสัญกรณ์วิทยาศาสตร์ เช่น 3.0×10<sup>4</sup></li>';
    st.innerHTML = C1.wrapLi(s);
  }
  function sfInitB() {
    if (!$("sfRows")) return;
    sfBuild(); sfCalc();
    $("sfRows").addEventListener("input", function (e) {
      if (e.target.matches("input")) { sfB.vals[+e.target.getAttribute("data-i")] = e.target.value; sfCalc(); }
    });
    $("sfRows").addEventListener("change", function (e) {
      if (e.target.matches("select")) { sfB.ops[+e.target.getAttribute("data-i")] = e.target.value; sfCalc(); }
    });
    C1.seg("sfFam", function (v) {
      sfB.fam = v;
      sfB.vals = v === "pm" ? ["12.4", "0.356", "3.2"] : ["8.4", "2.15", "1.2"];
      sfB.ops = v === "pm" ? ["+", "+"] : ["×", "×"];
      sfBuild(); sfCalc();
    });
    $("sfAddRow").addEventListener("click", function () { if (sfB.vals.length < 5) { sfB.vals.push("1.0"); sfB.ops.push(sfB.fam === "pm" ? "+" : "×"); sfBuild(); sfCalc(); } });
    $("sfDelRow").addEventListener("click", function () { if (sfB.vals.length > 2) { sfB.vals.pop(); sfB.ops.pop(); sfBuild(); sfCalc(); } });
    $("sfResetB").addEventListener("click", function () {
      sfB.fam = "pm"; sfB.vals = ["12.4", "0.356", "3.2"]; sfB.ops = ["+", "+"]; sfBuild(); sfCalc();
      Array.prototype.forEach.call($("sfFam").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === "pm" ? "true" : "false"); });
    });
  }
  /* keep or round in the middle */
  function sfCalcC() {
    var out = $("sfOutC"), ids = ["sfCl", "sfCw", "sfCh", "sfCm"], ps = ids.map(function (id) { return C1.parse($(id).value); });
    if (ps.some(function (p) { return !p; })) { out.innerHTML = '<p class="bad">มีช่องที่ไม่ใช่ตัวเลข</p>'; return; }
    var an = ps.map(C1.analyze), d = ps.map(C1.toDec);
    if (an.some(function (a) { return a.min === 0; }) || d[0].d === 0n || d[1].d === 0n || d[2].d === 0n || d[3].d === 0n) { out.innerHTML = '<p class="bad">ใส่ค่าที่ไม่เป็นศูนย์</p>'; return; }
    var V = C1.mul(C1.mul(d[0], d[1]), d[2]), nV = Math.min(an[0].max, an[1].max, an[2].max);
    var Vr = C1.roundSig(V, nV), nR = Math.min(nV, an[3].max);
    var r1 = C1.div(d[3], Vr), r2 = C1.div(d[3], V);
    var s1 = C1.sciN(r1, nR, true), s2 = C1.sciN(r2, nR, true);
    out.innerHTML = '<table class="data fit"><tbody>' +
      "<tr><th>ปริมาตร V = l×w×h</th><td>ไม่ปัด: " + C1.plain(C1.roundSig(V, 10)) + " cm³<br>ปัดเป็น " + nV + " ตัว: " + C1.sciN(V, nV, true) + " cm³</td></tr>" +
      "<tr><th>ความหนาแน่น ρ = m ÷ V</th><td>แบบ ก: ใช้ V ที่ปัดแล้ว → " + s1 + " g/cm³<br>แบบ ข: ใช้ V ที่ไม่ปัด แล้วปัดตอนท้าย → <b>" + s2 + "</b> g/cm³</td></tr></tbody></table>" +
      '<p class="hint" style="margin-top:8px">' + (s1 === s2 ? "ชุดตัวเลขนี้ได้คำตอบเท่ากันทั้งสองแบบ ลองเปลี่ยนค่าดู" : "สองแบบได้คำตอบไม่เท่ากัน ควรใช้แบบ ข (ไม่ปัดระหว่างทาง เก็บเลขไว้เผื่อ 1–2 ตัว แล้วปัดตอนท้ายสุด)") + "</p>";
  }
  function sfInit() {
    if (!$("sfIn")) return;
    $("sfIn").addEventListener("input", sfCount);
    C1.pair("sfAmb", function () { sfCount(); });
    C1.pair("sfTo", function () { sfCount(); });
    C1.seg("sfEx", function (v) { $("sfIn").value = v.replace(/_/g, " ").replace("x", "×"); sfCount(); });
    $("sfResetA").addEventListener("click", function () { $("sfIn").value = "0.00520"; $("sfAmb").value = 0; $("sfAmbn").value = 0; sfCount(); });
    $("sfIn").value = "0.00520"; sfCount();
    sfInitB();
    ["sfCl", "sfCw", "sfCh", "sfCm"].forEach(function (id) { $(id).addEventListener("input", sfCalcC); });
    $("sfResetC").addEventListener("click", function () { $("sfCl").value = "2.5"; $("sfCw").value = "3.31"; $("sfCh").value = "1.25"; $("sfCm").value = "26.19"; sfCalcC(); });
    $("sfResetC").click();
  }

  function init() { vmInit(); sfInit(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
