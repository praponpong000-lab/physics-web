/* Ray optics simulation for chapter 11: spherical mirrors and thin lenses (one shared model).
   Equation (slides 58, 77): 1/f = 1/s + 1/s'
   Signs: s > 0 real object in front · s' > 0 real image (behind a lens / in front of a mirror),
          s' < 0 virtual image (object side of a lens / behind a mirror)
          f > 0 concave mirror, convex lens · f < 0 convex mirror, concave lens
   Magnification m = -s'/s (standard form; m < 0 inverted real, m > 0 upright virtual).
   Rays are drawn in the paraxial thin-element model: every ray bends at the plane x = 0. */
(function () {
  "use strict";

  /* ---------- physics (pure, also used by the node test) ---------- */
  var EPS = 1e-9;
  var DEV = {
    concM: { name: "กระจกเว้า", sign: 1, mirror: true },
    convM: { name: "กระจกนูน", sign: -1, mirror: true },
    convL: { name: "เลนส์นูน", sign: 1, mirror: false },
    concL: { name: "เลนส์เว้า", sign: -1, mirror: false }
  };

  function solve(f, s) {
    if (Math.abs(s - f) < EPS) return { inf: true, f: f, s: s };
    var sp = s * f / (s - f), m = -sp / s, am = Math.abs(m);
    return {
      inf: false, f: f, s: s, sp: sp, m: m,
      real: sp > 0, upright: m > 0,
      size: am > 1 + 1e-6 ? "big" : am < 1 - 1e-6 ? "small" : "same"
    };
  }
  // which summary-table row the object is in
  function rowKey(f, s) {
    if (f < 0) return "div";
    if (Math.abs(s - 2 * f) < EPS) return "eq2f";
    if (Math.abs(s - f) < EPS) return "eqf";
    if (s > 2 * f) return "gt2f";
    if (s > f) return "f2f";
    return "ltf";
  }
  var api = { solve: solve, rowKey: rowKey, DEV: DEV };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  if (typeof document === "undefined") return;

  /* ---------- helpers ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function num(x, d) {
    if (!isFinite(x)) return "∞";
    var r = Number(x.toFixed(d == null ? 2 : d));
    if (Object.is(r, -0)) r = 0;
    return (r < 0 ? "−" : "") + String(Math.abs(r));
  }
  function pressed(groupId, v) {
    Array.prototype.forEach.call(document.querySelectorAll("#" + groupId + " button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-v") === v ? "true" : "false");
    });
  }
  function seg(groupId, cb) {
    Array.prototype.forEach.call(document.querySelectorAll("#" + groupId + " button"), function (b) {
      b.addEventListener("click", function () { pressed(groupId, b.getAttribute("data-v")); cb(b.getAttribute("data-v")); });
    });
  }
  function typeText(r) {
    if (r.inf) return "ไม่เกิดภาพ (รังสีออกไปขนานกัน ภาพอยู่ที่ระยะอนันต์)";
    return (r.real ? "ภาพจริง" : "ภาพเสมือน") + " · " + (r.upright ? "หัวตั้ง" : "หัวกลับ") + " · " +
      (r.size === "big" ? "ขยาย (ใหญ่กว่าวัตถุ)" : r.size === "small" ? "ย่อ (เล็กกว่าวัตถุ)" : "ขนาดเท่าวัตถุ");
  }
  function whereText(dev, r) {
    if (r.inf) return "";
    var d = DEV[dev], at = " ห่าง " + num(Math.abs(r.sp)) + " cm";
    if (d.mirror) return (r.real ? "อยู่หน้ากระจก (ด้านเดียวกับวัตถุ)" : "อยู่หลังกระจก") + at;
    return (r.real ? "อยู่หลังเลนส์ (คนละด้านกับวัตถุ)" : "อยู่หน้าเลนส์ (ด้านเดียวกับวัตถุ)") + at;
  }

  var root = $("rsStage");
  if (!root) return;

  /* ---------- state ---------- */
  var st = { dev: "convL", F: 10, s: 25, hide: false, shown: false, pin: null, guess: {} };
  function fSigned() { return DEV[st.dev].sign * st.F; }
  function XW() { return 3.4 * st.F; }        // half width of the view in cm
  function sMax() { return Math.floor(3.2 * st.F * 2) / 2; }
  var H0 = 1, YW = 2.6;                        // object height (arbitrary unit) and half height of the view

  /* ---------- drawing ---------- */
  var cv = root, g, W, H, view;
  var COL = { r1: "#E11D48", r2: "#2563EB", r3: "#0D8458", obj: "#F59E0B", img: "#7C3AED", ink: "#0F172A", muted: "#64748B" };
  function fit() {
    var w = cv.clientWidth || 320, d = window.devicePixelRatio || 1, ratio = w < 520 ? 0.78 : 0.52;
    cv.width = Math.round(w * d); cv.height = Math.round(w * ratio * d); cv.style.height = (w * ratio) + "px";
    g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); W = w; H = w * ratio;
    view = { xw: XW(), pad: 14 };
  }
  function X(x) { return (x + view.xw) / (2 * view.xw) * W; }
  function Y(y) { return H / 2 - y / YW * (H / 2 - view.pad); }
  function invX(px) { return px / W * 2 * view.xw - view.xw; }
  function invY(py) { return (H / 2 - py) / (H / 2 - view.pad) * YW; }
  function line(x1, y1, x2, y2, col, w, dash) {
    g.strokeStyle = col; g.lineWidth = w || 2; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); g.setLineDash([]);
  }
  // point far along direction (dx, dy) from (x, y), in world units
  function far(x, y, dx, dy) {
    var L = Math.hypot(dx / view.xw, dy / YW) || 1, t = 4 / L;
    return [x + dx * t, y + dy * t];
  }
  function ray(x, y, dx, dy, col, w, dash) { var p = far(x, y, dx, dy); line(x, y, p[0], p[1], col, w, dash); return p; }
  function headAt(x1, y1, x2, y2, col) { // small arrow head in the middle of a segment, pointing 1 -> 2
    var a = X(x1), b = Y(y1), c = X(x2), d = Y(y2), len = Math.hypot(c - a, d - b);
    if (len < 30) return;
    var mx = (a + c) / 2, my = (b + d) / 2, ang = Math.atan2(d - b, c - a);
    g.fillStyle = col; g.beginPath();
    g.moveTo(mx + 6 * Math.cos(ang), my + 6 * Math.sin(ang));
    g.lineTo(mx - 5 * Math.cos(ang) + 4.5 * Math.sin(ang), my - 5 * Math.sin(ang) - 4.5 * Math.cos(ang));
    g.lineTo(mx - 5 * Math.cos(ang) - 4.5 * Math.sin(ang), my - 5 * Math.sin(ang) + 4.5 * Math.cos(ang));
    g.closePath(); g.fill();
  }
  function arrow(x, h, col, dashed, wide) {
    var px = X(x), y0 = Y(0), y1 = Y(h), dir = h >= 0 ? 1 : -1, hw = wide ? 9 : 8;
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 4; g.lineCap = "round";
    g.setLineDash(dashed ? [6, 5] : []);
    g.beginPath(); g.moveTo(px, y0); g.lineTo(px, y1 + dir * 10); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(px, y1); g.lineTo(px - hw, y1 + dir * 14); g.lineTo(px + hw, y1 + dir * 14); g.closePath();
    if (dashed) { g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2.5; g.stroke(); } else g.fill();
    g.lineCap = "butt";
  }
  function label(t, px, py, col, align, bold) {
    g.font = (bold ? "500 " : "") + (W < 520 ? 12 : 14) + "px Mitr, Prompt, sans-serif";
    g.textAlign = align || "center"; g.fillStyle = col || COL.ink; g.fillText(t, px, py);
  }
  function drawElement(dev) {
    var x0 = X(0), top = Y(YW * 0.92), bot = Y(-YW * 0.92), mid = Y(0), k = Math.max(6, W * 0.011);
    var d = DEV[dev];
    g.lineWidth = 3; g.strokeStyle = COL.ink; g.setLineDash([]);
    if (d.mirror) {
      var e = dev === "concM" ? -k : k; // concave: edges curl toward the object (left)
      // hatch behind the mirror
      g.save(); g.strokeStyle = "#94A3B8"; g.lineWidth = 1.5;
      for (var yy = top + 6; yy < bot; yy += 10) {
        var t = (yy - mid) / (top - mid), xm = x0 + e * t * t;
        g.beginPath(); g.moveTo(xm + 2, yy); g.lineTo(xm + 10, yy - 7); g.stroke();
      }
      g.restore();
      g.strokeStyle = COL.ink; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x0 + e, top); g.quadraticCurveTo(x0 - e, mid, x0 + e, bot); g.stroke();
    } else {
      g.fillStyle = "rgba(147,197,253,.45)";
      g.beginPath();
      if (dev === "convL") {
        g.moveTo(x0, top); g.quadraticCurveTo(x0 + 2.4 * k, mid, x0, bot); g.quadraticCurveTo(x0 - 2.4 * k, mid, x0, top);
      } else {
        var c = 0.55 * k, ww = 1.25 * k;
        g.moveTo(x0 - ww, top); g.lineTo(x0 + ww, top);
        g.quadraticCurveTo(x0 + c - 0.6 * k, mid, x0 + ww, bot);
        g.lineTo(x0 - ww, bot);
        g.quadraticCurveTo(x0 - c + 0.6 * k, mid, x0 - ww, top);
      }
      g.closePath(); g.fill(); g.lineWidth = 2.5; g.stroke();
      g.save(); g.setLineDash([3, 4]); g.strokeStyle = "rgba(15,23,42,.35)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0, top); g.lineTo(x0, bot); g.stroke(); g.restore();
    }
  }
  function drawAxisMarks(dev, f) {
    var d = DEV[dev], small = W < 520;
    line(-view.xw, 0, view.xw, 0, "#94A3B8", 1.5);
    var pts = d.mirror ? [[-f, "F"], [-2 * f, "C"]] : [[-f, "F"], [f, "F"], [-2 * f, "2F"], [2 * f, "2F"]];
    pts.forEach(function (p) {
      g.fillStyle = COL.ink; g.beginPath(); g.arc(X(p[0]), Y(0), 3.5, 0, 7); g.fill();
      label(p[1], X(p[0]), Y(0) + (small ? 16 : 19), COL.ink, "center", true);
    });
    label(d.mirror ? "P" : "O", X(0) + 10, Y(0) + (small ? 16 : 19), COL.muted, "left");
    var yT = small ? 14 : 18;
    label(d.mirror ? "หน้ากระจก" : "หน้าเลนส์ (ด้านวัตถุ)", 6, yT, COL.muted, "left");
    label(d.mirror ? "หลังกระจก" : "หลังเลนส์", W - 6, yT, COL.muted, "right");
  }

  function draw() {
    fit();
    var f = fSigned(), s = st.s, h = H0, r = solve(f, s), d = DEV[st.dev];
    var hidden = st.hide && !st.shown;
    g.clearRect(0, 0, W, H);
    drawAxisMarks(st.dev, f);
    drawElement(st.dev);

    // image x position on screen (world): lens x = s', mirror x = -s'
    var xi = 0, hi = 0;
    if (!r.inf) { xi = d.mirror ? -r.sp : r.sp; hi = r.m * h; }
    var dir = d.mirror ? -1 : 1;  // outgoing rays travel right (lens) or left (mirror)
    var y2 = -h * f / (s - f);    // height where the focal ray meets the element (= image height)

    // ray 1: parallel to the axis
    line(-s, h, 0, h, COL.r1, 2.5); headAt(-s, h, 0, h, COL.r1);
    // ray 3: through the centre O (lens) or to the vertex P (mirror)
    line(-s, h, 0, 0, COL.r3, 2.5); headAt(-s, h, 0, 0, COL.r3);
    // ray 2: through / toward F on the object side (lens: x=-f, mirror: x=-f too)
    var r2ok = Math.abs(s - f) > EPS;
    if (r2ok) {
      line(-s, h, 0, y2, COL.r2, 2.5); headAt(-s, h, 0, y2, COL.r2);
      // guide: ray only aims at F (F behind the object or behind the element)
      var Fx = -f;
      if (Fx > 0) line(0, y2, Fx, 0, COL.r2, 1.3, [2, 4]);          // aimed at F behind the element
      else if (Fx < -s) line(Fx, 0, -s, h, COL.r2, 1.3, [2, 4]);   // comes as if from F behind the object
    }
    if (!hidden) {
      // ray 1 out: through F' (converging) or as if from F' (diverging)
      var sg = f > 0 ? 1 : -1;
      var o1 = d.mirror ? [sg * -f, sg * -h] : [sg * f, sg * -h];
      var p1 = ray(0, h, o1[0], o1[1], COL.r1, 2.5); headAt(0, h, p1[0], p1[1], COL.r1);
      // ray 3 out: straight on (lens) or mirrored about the axis (mirror)
      var o3 = d.mirror ? [-s, -h] : [s, -h];
      var p3 = ray(0, 0, o3[0], o3[1], COL.r3, 2.5); headAt(0, 0, p3[0], p3[1], COL.r3);
      // ray 2 out: parallel to the axis
      if (r2ok) { var p2 = ray(0, y2, dir, 0, COL.r2, 2.5); headAt(0, y2, p2[0], p2[1], COL.r2); }
      // virtual image: extend the outgoing rays backwards (dashed)
      if (!r.inf && !r.real) {
        var dash = [6, 5];
        // ray 1 back-extension reaches F when F is farther than the image
        var F1x = d.mirror ? -f : f;   // the focal point that ray 1 passes through / comes from
        var ex = Math.abs(F1x) > Math.abs(xi) && F1x * xi > 0 ? F1x : xi;
        line(0, h, ex, h + (ex / xi) * (hi - h), COL.r1, 1.6, dash);
        line(0, 0, xi, hi, COL.r3, 1.6, dash);
        if (r2ok) line(0, y2, xi, y2, COL.r2, 1.6, dash);
      }
      if (!r.inf) arrow(xi, hi, COL.img, !r.real, true);
    }
    // object
    arrow(-s, h, COL.obj, false);
    label("วัตถุ", X(-s), Y(h) - 10, COL.ink, "center", true);
    if (!hidden && !r.inf) {
      var lx = X(xi), ly = Y(hi) + (hi >= 0 ? -10 : 22);
      if (lx > 0 && lx < W && ly > 10 && ly < H) label(r.real ? "ภาพจริง" : "ภาพเสมือน", lx, ly, COL.img, "center", true);
    }
    // messages
    var msg = "";
    if (!hidden) {
      if (r.inf) msg = "วัตถุอยู่ที่ F พอดี: รังสีออกไปขนานกัน ภาพอยู่ที่ระยะอนันต์";
      else if (Math.abs(xi) > view.xw || Math.abs(hi) > YW) msg = "ภาพอยู่นอกกรอบ (ดูค่า s' ด้านล่าง)";
    } else msg = "ทายก่อน: แตะบนภาพเพื่อปักหมุดตำแหน่งภาพที่คิดไว้";
    if (msg) {
      g.font = (W < 520 ? 12 : 14) + "px Prompt, sans-serif";
      var tw = g.measureText(msg).width + 16, bx = (W - tw) / 2, by = H - (W < 520 ? 26 : 30);
      g.fillStyle = "rgba(255,255,255,.92)"; g.strokeStyle = COL.ink; g.lineWidth = 1.5;
      g.beginPath(); if (g.roundRect) g.roundRect(bx, by, tw, W < 520 ? 22 : 24, 8); else g.rect(bx, by, tw, 24); g.fill(); g.stroke();
      g.fillStyle = COL.ink; g.textAlign = "center"; g.fillText(msg, W / 2, by + (W < 520 ? 15.5 : 17));
    }
    // prediction pin
    if (st.hide && st.pin) {
      var px = X(st.pin[0]), py = Y(st.pin[1]);
      g.fillStyle = "#EC4899"; g.strokeStyle = COL.ink; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py - 14, 8, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(px, py - 6); g.lineTo(px, py); g.stroke();
      label("ที่ทาย", px, py - 26, "#BE185D", "center", true);
    }
    readout(r);
  }

  /* ---------- readouts, table ---------- */
  function readout(r) {
    var hidden = st.hide && !st.shown, f = fSigned();
    $("rsS").textContent = num(st.s, 1) + " cm";
    $("rsF").textContent = num(f, 0) + " cm";
    $("rsSlFo").textContent = num(f, 0) + " cm";
    $("rsSp").textContent = hidden ? "?" : (r.inf ? "∞" : num(r.sp) + " cm");
    $("rsM").textContent = hidden ? "?" : (r.inf ? "—" : num(r.m));
    $("rsType").textContent = hidden ? "ทายก่อนว่าภาพเกิดที่ใด เป็นภาพชนิดใด แล้วกด “แสดงคำตอบ”" :
      typeText(r) + (r.inf ? "" : " · " + whereText(st.dev, r));
    var key = rowKey(f, st.s);
    Array.prototype.forEach.call(document.querySelectorAll("#rsTable tbody tr"), function (tr) {
      var on = !hidden && tr.getAttribute("data-k") === key;
      tr.classList.toggle("rs-on", on);
      if (on) tr.setAttribute("aria-current", "true"); else tr.removeAttribute("aria-current");
    });
    $("rsSlS").value = st.s; $("rsSlSo").textContent = num(st.s, 1) + " cm";
    if (st.hide && st.shown) feedback(r); else if ($("rsPredFb")) $("rsPredFb").textContent = "";
  }
  var ROWS = {
    conv: [
      ["gt2f", "ไกลกว่า 2F (s > 2f)", "ไกลกว่า C (s > 2f)", "หลังเลนส์ ระหว่าง F กับ 2F", "หน้ากระจก ระหว่าง F กับ C", "จริง · หัวกลับ · ย่อ"],
      ["eq2f", "ที่ 2F (s = 2f)", "ที่ C (s = 2f)", "หลังเลนส์ ที่ 2F", "หน้ากระจก ที่ C", "จริง · หัวกลับ · เท่าวัตถุ"],
      ["f2f", "ระหว่าง F กับ 2F (f < s < 2f)", "ระหว่าง F กับ C (f < s < 2f)", "หลังเลนส์ ไกลกว่า 2F", "หน้ากระจก ไกลกว่า C", "จริง · หัวกลับ · ขยาย"],
      ["eqf", "ที่ F (s = f)", "ที่ F (s = f)", "ไม่เกิดภาพ (ภาพที่ระยะอนันต์)", "ไม่เกิดภาพ (ภาพที่ระยะอนันต์)", "รังสีออกไปขนานกัน"],
      ["ltf", "ระหว่าง F กับเลนส์ (s < f)", "ระหว่าง F กับกระจก (s < f)", "หน้าเลนส์ ด้านเดียวกับวัตถุ", "หลังกระจก", "เสมือน · หัวตั้ง · ขยาย"]
    ],
    div: [["div", "ทุกตำแหน่ง", "ทุกตำแหน่ง", "หน้าเลนส์ ระหว่างเลนส์กับ F", "หลังกระจก ระหว่างกระจกกับ F", "เสมือน · หัวตั้ง · ย่อ"]]
  };
  function buildTable() {
    var d = DEV[st.dev], rows = d.sign > 0 ? ROWS.conv : ROWS.div;
    var html = "<caption>" + d.name + " (f " + (d.sign > 0 ? "เป็นบวก" : "เป็นลบ") + ")</caption><thead><tr><th scope=\"col\">ตำแหน่งวัตถุ</th><th scope=\"col\">ตำแหน่งภาพ</th><th scope=\"col\">ชนิดภาพ</th></tr></thead><tbody>";
    rows.forEach(function (rw) {
      html += "<tr data-k=\"" + rw[0] + "\"><th scope=\"row\">" + (d.mirror ? rw[2] : rw[1]) + "</th><td>" + (d.mirror ? rw[4] : rw[3]) + "</td><td>" + rw[5] + "</td></tr>";
    });
    $("rsTable").innerHTML = html + "</tbody>";
  }

  /* ---------- prediction ---------- */
  function feedback(r) {
    var el = $("rsPredFb"); if (!el) return;
    var out = [], gss = st.guess;
    function mark(ok) { return ok ? "✔ ถูก" : "✘ ยังไม่ถูก"; }
    if (r.inf) {
      out.push("กรณีนี้ไม่เกิดภาพ เพราะวัตถุอยู่ที่ F พอดี รังสีออกไปขนานกัน");
    } else {
      if (gss.kind) out.push("จริง/เสมือน: " + mark((gss.kind === "real") === r.real));
      if (gss.ori) out.push("หัวตั้ง/หัวกลับ: " + mark((gss.ori === "up") === r.upright));
      if (gss.size) out.push("ขนาด: " + mark(gss.size === r.size));
      if (st.pin) {
        var xi = DEV[st.dev].mirror ? -r.sp : r.sp, dx = Math.abs(st.pin[0] - xi);
        out.push("หมุดห่างจากตำแหน่งภาพจริงตามแนวแกน ≈ " + num(dx, 1) + " cm" + (dx <= 0.15 * st.F ? " (ใกล้มาก เยี่ยม!)" : ""));
      }
      if (!out.length) out.push("ยังไม่ได้ทาย ลองปักหมุดและเลือกชนิดภาพก่อนกดแสดงคำตอบนะ");
    }
    el.textContent = out.join(" · ");
  }
  function resetPrediction() {
    st.shown = false; st.pin = null; st.guess = {};
    ["rsGKind", "rsGOri", "rsGSize"].forEach(function (id) { pressed(id, ""); });
    var b = $("rsReveal"); if (b) { b.textContent = "แสดงคำตอบ"; b.setAttribute("aria-expanded", "false"); }
  }
  function changed() { if (st.hide) resetPrediction(); draw(); }

  /* ---------- controls ---------- */
  function setDev(v) {
    st.dev = v; pressed("rsDev", v);
    $("rsElemName").textContent = DEV[v].name;
    $("rsRay3").textContent = DEV[v].mirror ? "③ ตกกระทบจุดกึ่งกลางกระจก P สะท้อนทำมุมเท่ากัน" : "③ ผ่านจุดกึ่งกลางเลนส์ O ไม่เบน";
    $("rsRay1").textContent = DEV[v].sign > 0 ?
      (DEV[v].mirror ? "① ขนานแกน สะท้อนผ่าน F" : "① ขนานแกน หักเหผ่าน F หลังเลนส์") :
      (DEV[v].mirror ? "① ขนานแกน สะท้อนออกเหมือนมาจาก F หลังกระจก" : "① ขนานแกน หักเหออกเหมือนมาจาก F หน้าเลนส์");
    $("rsRay2").textContent = DEV[v].sign > 0 ?
      (DEV[v].mirror ? "② ผ่าน F สะท้อนขนานแกน" : "② ผ่าน F หน้าเลนส์ หักเหขนานแกน") :
      (DEV[v].mirror ? "② มุ่งไปหา F หลังกระจก สะท้อนขนานแกน" : "② มุ่งไปหา F หลังเลนส์ หักเหขนานแกน");
    buildTable(); changed();
  }
  function setF(v) {
    st.F = v; $("rsSlFo").textContent = num(fSigned(), 0) + " cm";
    var el = $("rsSlS"); el.max = sMax();
    if (st.s > sMax()) st.s = sMax();
    changed();
  }
  function setS(v) {
    v = Math.round(v * 2) / 2;
    v = Math.min(sMax(), Math.max(0.5, v));
    if (v === st.s) return;
    st.s = v; changed();
  }
  seg("rsDev", setDev);
  $("rsSlF").addEventListener("input", function () { setF(parseFloat(this.value)); });
  $("rsSlS").addEventListener("input", function () { setS(parseFloat(this.value)); });

  // drag / tap on the canvas
  var drag = false;
  function pos(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  cv.addEventListener("pointerdown", function (e) {
    var p = pos(e), ox = X(-st.s);
    var nearObj = Math.abs(p[0] - ox) < 26 && p[1] > Y(H0) - 30 && p[1] < Y(0) + 12;
    if (st.hide && !st.shown && !nearObj) {
      st.pin = [invX(p[0]), invY(p[1])]; draw(); return;
    }
    if (!nearObj && p[0] >= X(0)) return;
    drag = true;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    setS(-invX(p[0]));
  });
  cv.addEventListener("pointermove", function (e) {
    var p = pos(e), ox = X(-st.s);
    cv.style.cursor = drag || (Math.abs(p[0] - ox) < 26 && p[1] > Y(H0) - 30 && p[1] < Y(0) + 12) ? "ew-resize" : (st.hide && !st.shown ? "crosshair" : "default");
    if (drag) setS(-invX(p[0]));
  });
  function endDrag() { drag = false; }
  cv.addEventListener("pointerup", endDrag);
  cv.addEventListener("pointercancel", endDrag);
  cv.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { setS(st.s + 0.5); e.preventDefault(); }
    else if (e.key === "ArrowRight") { setS(st.s - 0.5); e.preventDefault(); }
  });

  // predict mode
  $("rsHide").addEventListener("click", function () {
    st.hide = !st.hide; this.setAttribute("aria-pressed", st.hide ? "true" : "false");
    $("rsPred").hidden = !st.hide; resetPrediction(); draw();
  });
  seg("rsGKind", function (v) { st.guess.kind = v; draw(); });
  seg("rsGOri", function (v) { st.guess.ori = v; draw(); });
  seg("rsGSize", function (v) { st.guess.size = v; draw(); });
  $("rsReveal").addEventListener("click", function () {
    st.shown = !st.shown;
    this.textContent = st.shown ? "ซ่อนคำตอบ" : "แสดงคำตอบ";
    this.setAttribute("aria-expanded", st.shown ? "true" : "false");
    draw();
  });

  /* ---------- random problem ---------- */
  var Q = null;
  function newQuestion() {
    var keys = Object.keys(DEV), Fs = [5, 6, 8, 10, 12, 15, 20], tries = 0;
    while (tries++ < 500) {
      var dev = keys[Math.floor(Math.random() * keys.length)], F = Fs[Math.floor(Math.random() * Fs.length)];
      var f = DEV[dev].sign * F, s = 1 + Math.floor(Math.random() * Math.floor(3.2 * F));
      if (s === F) continue;
      var r = solve(f, s);
      if (Math.abs(r.sp * 10 - Math.round(r.sp * 10)) > 1e-7) continue;   // s' must be a round number (1 decimal)
      if (Math.abs(r.sp) > 3.3 * F || Math.abs(r.sp) < 1) continue;          // must fit in the view
      Q = { dev: dev, F: F, f: f, s: s, r: r }; break;
    }
    $("rsQText").textContent = DEV[Q.dev].name + " มีความยาวโฟกัส " + Q.F + " cm วางวัตถุหน้า" +
      (DEV[Q.dev].mirror ? "กระจก" : "เลนส์") + " ห่าง " + Q.s + " cm จงหาระยะภาพ s′ (ใส่เครื่องหมาย + หรือ − ด้วย) และชนิดของภาพ";
    $("rsQIn").value = ""; pressed("rsQKind", ""); pressed("rsQSize", ""); Q.kind = Q.size = null;
    $("rsQFb").textContent = ""; $("rsQFb").className = "rs-fb"; $("rsQSol").hidden = true;
  }
  seg("rsQKind", function (v) { if (Q) Q.kind = v; });
  seg("rsQSize", function (v) { if (Q) Q.size = v; });
  function parseNum(t) {
    t = String(t).trim().replace(/−|–/g, "-").replace(",", ".").replace(/\s|cm/gi, "");
    if (t === "" || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
    return parseFloat(t);
  }
  $("rsQCheck").addEventListener("click", function () {
    if (!Q) return;
    var v = parseNum($("rsQIn").value), r = Q.r, fb = $("rsQFb"), msgs = [];
    if (isNaN(v)) { fb.textContent = "กรอก s′ เป็นตัวเลข เช่น 15 หรือ −6.5"; fb.className = "rs-fb bad"; return; }
    var tol = Math.max(0.051, Math.abs(r.sp) * 0.01);
    var okS = Math.abs(v - r.sp) <= tol, okK = Q.kind === (r.real ? "real" : "virt"), okZ = Q.size === r.size;
    if (okS) msgs.push("s′ ถูกต้อง ✔");
    else if (Math.abs(-v - r.sp) <= tol) msgs.push("ขนาดของ s′ ถูก แต่เครื่องหมายผิด ✘ (ตรวจเครื่องหมายของ f อีกครั้ง)");
    else msgs.push("s′ ยังไม่ถูก ✘");
    msgs.push(Q.kind ? (okK ? "ชนิดภาพถูก ✔" : "ชนิดภาพยังไม่ถูก ✘") : "ยังไม่ได้เลือกจริง/เสมือน");
    msgs.push(Q.size ? (okZ ? "ขนาดภาพถูก ✔" : "ขนาดภาพยังไม่ถูก ✘") : "ยังไม่ได้เลือกขนาดภาพ");
    fb.textContent = msgs.join(" · ");
    fb.className = "rs-fb " + (okS && okK && okZ ? "good" : "bad");
  });
  $("rsQShow").addEventListener("click", function () {
    if (!Q) return;
    var r = Q.r, f = Q.f, s = Q.s, sol = $("rsQSol");
    sol.innerHTML = "";
    var lines = [
      "f = " + num(f, 0) + " cm (" + DEV[Q.dev].name + " f เป็น" + (f > 0 ? "บวก" : "ลบ") + "), s = " + s + " cm",
      "1/s′ = 1/f − 1/s = 1/(" + num(f, 0) + ") − 1/" + s,
      "s′ = s·f / (s − f) = (" + s + ")(" + num(f, 0) + ") / (" + s + " − (" + num(f, 0) + ")) = " + num(r.sp) + " cm",
      "m = −s′/s = −(" + num(r.sp) + ")/" + s + " = " + num(r.m),
      "สรุป: " + typeText(r) + " " + whereText(Q.dev, r)
    ];
    lines.forEach(function (t) { var p = document.createElement("p"); p.textContent = t; sol.appendChild(p); });
    sol.hidden = false;
    // load the problem into the simulation
    if (st.hide) { st.hide = false; $("rsHide").setAttribute("aria-pressed", "false"); $("rsPred").hidden = true; resetPrediction(); }
    $("rsSlF").value = Q.F; st.F = Q.F;
    st.s = Q.s; setDev(Q.dev); setF(Q.F);
    var stage = $("rsStage"); if (stage.scrollIntoView) stage.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("rsQNew").addEventListener("click", newQuestion);

  /* ---------- start ---------- */
  setF(parseFloat($("rsSlF").value));
  setDev("convL");
  newQuestion();
  window.addEventListener("resize", draw);
  var lastW = 0;
  if (window.ResizeObserver) new ResizeObserver(function () {
    var w = cv.clientWidth; if (w && w !== lastW) { lastW = w; requestAnimationFrame(draw); }
  }).observe(cv);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
