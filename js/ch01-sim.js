/* Chapter 1 (M.4) simulations, part 1: unit converter + prefix ladder (uc), ruler reading (rl),
   accuracy vs precision dartboard (dt), mean and error (mn).  Needs ch01-lib.js. */
(function () {
  "use strict";
  var C1 = window.C1, $ = C1.$, sup = C1.sup;
  var INK = "#0F172A", MUTED = "#64748B", PINK = "#FF5CB8", PINKD = "#C0267F", BLUE = "#2563EB", GREEN = "#0D8458", GOLD = "#F59E0B", GRID = "#E2E8F0";
  var FONT = "Prompt, sans-serif";
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || "middle") + '" font-size="' + (o.s || 13) + '" font-family="' + FONT + '" fill="' + (o.c || INK) + '"' + (o.w ? ' font-weight="' + o.w + '"' : "") + ">" + s + "</text>";
  }
  function fixedStr(v, dp) { return v.toFixed(Math.max(0, dp)).replace("-", "−"); }

  /* =====================================================================
     1. UNIT CONVERTER
     ===================================================================== */
  var PREF = [
    { s: "Y", n: "ยอตตะ", e: 24 }, { s: "Z", n: "เซตตะ", e: 21 }, { s: "E", n: "เอกซะ", e: 18 }, { s: "P", n: "เพตะ", e: 15 },
    { s: "T", n: "เทระ", e: 12 }, { s: "G", n: "จิกะ", e: 9 }, { s: "M", n: "เมกะ", e: 6 }, { s: "k", n: "กิโล", e: 3 },
    { s: "h", n: "เฮกโต", e: 2 }, { s: "da", n: "เดคา", e: 1 }, { s: "", n: "ไม่ใช้", e: 0 }, { s: "d", n: "เดซิ", e: -1 },
    { s: "c", n: "เซนติ", e: -2 }, { s: "m", n: "มิลลิ", e: -3 }, { s: "μ", n: "ไมโคร", e: -6 }, { s: "n", n: "นาโน", e: -9 },
    { s: "p", n: "พิโก", e: -12 }, { s: "f", n: "เฟมโต", e: -15 }, { s: "a", n: "อัตโต", e: -18 }, { s: "z", n: "เซปโต", e: -21 },
    { s: "y", n: "ยอกโต", e: -24 }
  ];
  function pIdx(sym) { for (var i = 0; i < PREF.length; i++) if (PREF[i].s === sym) return i; return 10; }
  // base: s symbol, n name, f [mantissa, exp10] size of 1 base in SI of the term, p power (default term power), pref prefixable
  var LEN = [
    { s: "m", n: "เมตร", f: [1, 0], pref: 1 }, { s: "วา", n: "วา", f: [2, 0] }, { s: "ศอก", n: "ศอก", f: [5, -1] }, { s: "คืบ", n: "คืบ", f: [2.5, -1] },
    { s: "in", n: "นิ้ว", f: [2.54, -2] }, { s: "ft", n: "ฟุต", f: [3.048, -1] }, { s: "mi", n: "ไมล์", f: [1.609344, 3] }, { s: "ly", n: "ปีแสง", f: [9.4607304725808, 15] }
  ];
  var MASS = [
    { s: "g", n: "กรัม", f: [1, -3], pref: 1 }, { s: "ขีด", n: "ขีด", f: [1, -1] }, { s: "lb", n: "ปอนด์", f: [4.5359237, -1] }, { s: "ตัน", n: "ตัน (t)", f: [1, 3] }
  ];
  var TIME = [
    { s: "s", n: "วินาที", f: [1, 0], pref: 1 }, { s: "min", n: "นาที", f: [6, 1] }, { s: "h", n: "ชั่วโมง", f: [3.6, 3] },
    { s: "d", n: "วัน", f: [8.64, 4] }, { s: "ปี", n: "ปี (365.25 วัน)", f: [3.15576, 7] }
  ];
  function simple(name, si, bases) { return { name: name, si: si, terms: [{ sg: 1, pw: 1, si: si, bases: bases }] }; }
  var QS = {
    length: { name: "ความยาว", si: "m", terms: [{ sg: 1, pw: 1, si: "m", bases: LEN }], from: [["k", "m"]], to: [["", "m"]] },
    mass: { name: "มวล", si: "kg", terms: [{ sg: 1, pw: 1, si: "kg", bases: MASS }], from: [["", "g"]], to: [["k", "g"]] },
    time: { name: "เวลา", si: "s", terms: [{ sg: 1, pw: 1, si: "s", bases: TIME }], from: [["", "min"]], to: [["", "s"]] },
    speed: {
      name: "อัตราเร็ว", si: "m/s", terms: [{ sg: 1, pw: 1, si: "m", bases: LEN.slice(0, 1).concat(LEN.slice(4, 7)) }, { sg: -1, pw: 1, si: "s", bases: TIME.slice(0, 3) }],
      from: [["k", "m"], ["", "h"]], to: [["", "m"], ["", "s"]]
    },
    area: {
      name: "พื้นที่", si: "m²", terms: [{ sg: 1, pw: 2, si: "m²", bases: [{ s: "m", n: "ตารางเมตร (m²)", f: [1, 0], pref: 1 }, { s: "ตร.วา", n: "ตารางวา", f: [4, 0], p: 1 }, { s: "งาน", n: "งาน (400 ตร.ว.)", f: [4, 2], p: 1 }, { s: "ไร่", n: "ไร่ (1600 m²)", f: [1.6, 3], p: 1 }, { s: "ha", n: "เฮกตาร์", f: [1, 4], p: 1 }] }],
      from: [["c", "m"]], to: [["", "m"]]
    },
    volume: {
      name: "ปริมาตร", si: "m³", terms: [{ sg: 1, pw: 3, si: "m³", bases: [{ s: "m", n: "ลูกบาศก์เมตร (m³)", f: [1, 0], pref: 1 }, { s: "L", n: "ลิตร (L)", f: [1, -3], p: 1, pref: 1 }] }],
      from: [["", "L"]], to: [["c", "m"]]
    },
    density: {
      name: "ความหนาแน่น", si: "kg/m³", terms: [{ sg: 1, pw: 1, si: "kg", bases: MASS.slice(0, 1).concat(MASS.slice(2, 3)) }, { sg: -1, pw: 3, si: "m³", bases: [{ s: "m", n: "ลูกบาศก์เมตร (m³)", f: [1, 0], pref: 1 }, { s: "L", n: "ลิตร (L)", f: [1, -3], p: 1, pref: 1 }] }],
      from: [["", "g"], ["c", "m"]], to: [["k", "g"], ["", "m"]]
    },
    force: Object.assign(simple("แรง", "N", [{ s: "N", n: "นิวตัน", f: [1, 0], pref: 1 }, { s: "kgf", n: "กิโลกรัมแรง", f: [9.80665, 0] }, { s: "lbf", n: "ปอนด์แรง", f: [4.4482216152605, 0] }]), { from: [["k", "N"]], to: [["", "N"]] }),
    energy: Object.assign(simple("พลังงาน", "J", [{ s: "J", n: "จูล", f: [1, 0], pref: 1 }, { s: "cal", n: "แคลอรี", f: [4.184, 0], pref: 1 }, { s: "Wh", n: "วัตต์-ชั่วโมง", f: [3.6, 3], pref: 1 }, { s: "eV", n: "อิเล็กตรอนโวลต์", f: [1.602176634, -19], pref: 1 }]), { from: [["k", "cal"]], to: [["", "J"]] }),
    power: Object.assign(simple("กำลัง", "W", [{ s: "W", n: "วัตต์", f: [1, 0], pref: 1 }, { s: "hp", n: "แรงม้า", f: [7.4569987158227, 2] }]), { from: [["M", "W"]], to: [["k", "W"]] }),
    pressure: Object.assign(simple("ความดัน", "Pa", [{ s: "Pa", n: "ปาสคาล", f: [1, 0], pref: 1 }, { s: "atm", n: "บรรยากาศ", f: [1.01325, 5] }, { s: "bar", n: "บาร์", f: [1, 5], pref: 1 }, { s: "mmHg", n: "มิลลิเมตรปรอท", f: [1.33322387415, 2] }]), { from: [["", "atm"]], to: [["k", "Pa"]] }),
    current: Object.assign(simple("กระแสไฟฟ้า", "A", [{ s: "A", n: "แอมแปร์", f: [1, 0], pref: 1 }]), { from: [["m", "A"]], to: [["μ", "A"]] })
  };
  var QORDER = ["length", "mass", "time", "speed", "area", "volume", "density", "force", "energy", "power", "pressure", "current"];

  function normFactor(m, e) {
    if (m === 0 || !isFinite(m)) return { m: m, e: e };
    var k = Math.floor(Math.log10(Math.abs(m)));
    m = +(m / Math.pow(10, k)).toPrecision(14); e += k;
    if (Math.abs(m) >= 10) { m /= 10; e++; }
    return { m: m, e: e };
  }
  function fmtF(f) { // {m,e} -> text
    if (f.m === 1) return C1.pow10(f.e);
    var ms = String(+f.m.toPrecision(10));
    return f.e === 0 ? ms : ms + "×10" + sup(f.e);
  }
  function fmtFhtml(f) { return fmtF(f); }

  var uc = { q: "length", from: [], to: [], m: 5.4, ex: 0, sf: 3 };
  function selFor(q, spec) { // spec [[prefSym, baseSym]...]
    return QS[q].terms.map(function (t, i) {
      var bs = spec[i] || ["", t.bases[0].s], bi = 0;
      t.bases.forEach(function (b, j) { if (b.s === bs[1]) bi = j; });
      return { pi: t.bases[bi].pref ? pIdx(bs[0]) : 10, bi: bi };
    });
  }
  function termInfo(t, sel) {
    var b = t.bases[sel.bi], pw = b.p || t.pw, pe = b.pref ? PREF[sel.pi].e : 0, ps = b.pref ? PREF[sel.pi].s : "";
    var m = Math.pow(b.f[0], pw), e = (b.f[1] + pe) * pw;
    var sym = ps + b.s + (pw > 1 ? sup(pw) : "");
    return { m: m, e: e, sym: sym, pe: pe, pw: pw, pref: b.pref, base: b };
  }
  function sideInfo(q, sels) {
    var Q = QS[q], M = 1, E = 0, up = [], dn = [], terms = [];
    Q.terms.forEach(function (t, i) {
      var ti = termInfo(t, sels[i]);
      ti.term = t; terms.push(ti);
      if (t.sg > 0) { M *= ti.m; E += ti.e; up.push(ti.sym); } else { M /= ti.m; E -= ti.e; dn.push(ti.sym); }
    });
    var f = normFactor(M, E);
    return { f: f, sym: up.join("·") + (dn.length ? "/" + dn.join("·") : ""), terms: terms };
  }
  function ucBuild(side) { // build selects
    var host = $(side === "from" ? "ucFrom" : "ucTo"), Q = QS[uc.q], sels = uc[side], html = "";
    Q.terms.forEach(function (t, i) {
      if (i) html += '<span class="usep" aria-hidden="true">' + (t.sg < 0 ? "÷" : "×") + "</span>";
      var s = sels[i], b = t.bases[s.bi];
      html += '<span class="ut">';
      html += '<select data-t="' + i + '" data-k="p" aria-label="คำนำหน้าหน่วย ตัวที่ ' + (i + 1) + '"' + (b.pref ? "" : " disabled") + ">";
      PREF.forEach(function (p, j) { html += '<option value="' + j + '"' + (j === s.pi ? " selected" : "") + ">" + (p.s ? p.s + " (10" + sup(p.e) + ") " + p.n : "(ไม่มีคำนำหน้า)") + "</option>"; });
      html += "</select><select data-t=\"" + i + "\" data-k=\"b\" aria-label=\"หน่วย ตัวที่ " + (i + 1) + "\">";
      t.bases.forEach(function (bb, j) { html += '<option value="' + j + '"' + (j === s.bi ? " selected" : "") + ">" + esc(bb.n + (bb.n.indexOf("(") < 0 && bb.s !== bb.n ? " (" + bb.s + ")" : "")) + "</option>"; });
      html += "</select></span>";
    });
    host.innerHTML = html;
  }
  function ucValue() {
    var p = C1.parse($("ucV").value);
    if (!p) return null;
    var n = Number((p.neg ? "-" : "") + p.mant + "e" + p.X);
    return { p: p, n: n, dec: C1.toDec(p) };
  }
  function ucLadder(fi, ti) {
    var terms = QS[uc.q].terms, k = -1;
    for (var i = 0; i < terms.length; i++) if (fi.terms[i].pref && ti.terms[i].pref) { k = i; break; }
    var cells = $("ucLad").querySelectorAll(".lc");
    Array.prototype.forEach.call(cells, function (c) { c.className = "lc"; });
    var msg = $("ucLadMsg");
    if (k < 0) { msg.textContent = "หน่วยที่เลือกไม่ได้ใช้คำนำหน้า (ใช้ตัวคูณของหน่วยโดยตรง)"; $("ucTok").style.opacity = 0; return; }
    var a = uc.from[k].pi, b = uc.to[k].pi, lo = Math.min(a, b), hi = Math.max(a, b);
    for (var j = lo; j <= hi; j++) cells[j].classList.add("mid");
    cells[a].classList.add("f"); cells[b].classList.add("t");
    var tok = $("ucTok"), w = 52;
    tok.style.opacity = 1; tok.style.transition = "none"; tok.style.transform = "translateX(" + (a * w) + "px)";
    tok.textContent = "ตัวเลข";
    void tok.offsetWidth;
    tok.style.transition = C1.reduce ? "none" : "transform 700ms cubic-bezier(.23,1,.32,1)";
    tok.style.transform = "translateX(" + (b * w) + "px)";
    var d = PREF[a].e - PREF[b].e, pw = terms[k].sg * terms[k].pw;
    var scroller = $("ucLadWrap"), target = ((a + b) / 2) * w + w / 2 - scroller.clientWidth / 2;
    C1.scrollTo(scroller, target);
    var from = PREF[a].s || "หน่วยหลัก", to = PREF[b].s || "หน่วยหลัก";
    if (d === 0) msg.textContent = "คำนำหน้าเหมือนกัน ตัวเลขไม่เปลี่ยน (ตัวคูณ 10⁰ = 1)";
    else {
      var steps = Math.abs(a - b);
      var eff = d * pw;
      msg.textContent = from + " → " + to + ": ไป " + (a < b ? "ลง" : "ขึ้น") + "บันได (ห่างกัน 10" + sup(Math.abs(d)) + "). หน่วยปลายทาง" + (d > 0 ? "เล็กลง" : "ใหญ่ขึ้น") + " ตัวเลขจึง" + (eff * (1) > 0 ? "มากขึ้น" : "น้อยลง") + " ×10" + sup(eff) + (Math.abs(pw) > 1 ? " (เพราะหน่วยยกกำลัง " + Math.abs(pw) + ")" : "");
    }
  }
  function ucUpdate() {
    var out = $("ucRes"), steps = $("ucSteps");
    var fi = sideInfo(uc.q, uc.from), ti = sideInfo(uc.q, uc.to);
    ucLadder(fi, ti);
    var v = ucValue();
    var Q = QS[uc.q];
    if (!v || !isFinite(v.n)) {
      out.innerHTML = '<p class="bad">พิมพ์เป็นตัวเลข เช่น 1500, 0.0042, 1.5e3 หรือ 1.5×10^3</p>';
      steps.innerHTML = ""; return;
    }
    var k = normFactor(fi.f.m / ti.f.m, fi.f.e - ti.f.e); // multiplying factor from -> to
    var res = v.n * (fi.f.m / ti.f.m) * Math.pow(10, fi.f.e - ti.f.e);
    if (!isFinite(res)) { out.innerHTML = '<p class="bad">ผลลัพธ์ใหญ่หรือเล็กเกินกว่าจะแสดง</p>'; steps.innerHTML = ""; return; }
    var rd = C1.fromNumber(res), sfDec = rd ? C1.sciN(rd, uc.sf, true) : "0", plain = rd ? C1.plain(C1.roundSig(rd, Math.max(uc.sf, 1))) : "0";
    var full = C1.fmt(res, 10);
    var pw10 = k.m === 1;
    out.innerHTML =
      '<div class="rbox"><small>ผลลัพธ์</small><b class="big">' + esc(fixedFull(res)) + " " + esc(ti.sym) + "</b></div>" +
      '<div class="rbox"><small>สัญกรณ์วิทยาศาสตร์ (' + uc.sf + " เลขนัยสำคัญ)</small><b>" + sfDec + " " + esc(ti.sym) + "</b></div>" +
      '<div class="rbox"><small>ตัวคูณเปลี่ยนหน่วย (จาก ' + esc(fi.sym) + " ไป " + esc(ti.sym) + ")</small><b>×" + esc(fmtF(k)) + (pw10 ? "" : "") + "</b></div>";
    // steps
    var s = "";
    function rel(side, info) {
      var lines = [];
      info.terms.forEach(function (tm) {
        var one = { m: tm.m, e: tm.e }, nf = normFactor(one.m, one.e);
        lines.push("1 " + tm.sym + " = " + fmtF(nf) + " " + tm.term.si);
      });
      return lines.join(" ; ");
    }
    var vtxt = esc(v.p.mant + (v.p.sci ? "×10" + sup(v.p.X) : ""));
    s += "<li><b>เขียนความสัมพันธ์ของหน่วยเดิมกับหน่วย SI</b><br>" + esc(rel("from", fi)) + "</li>";
    s += "<li><b>เขียนความสัมพันธ์ของหน่วยใหม่กับหน่วย SI</b><br>" + esc(rel("to", ti)) + "</li>";
    s += "<li><b>รวมเป็นตัวคูณของหน่วยประกอบ</b><br>1 " + esc(fi.sym) + " = " + esc(fmtF(fi.f)) + " " + esc(Q.si) + " &nbsp;และ&nbsp; 1 " + esc(ti.sym) + " = " + esc(fmtF(ti.f)) + " " + esc(Q.si) + "</li>";
    var chain = (v.p.neg ? "−" : "") + vtxt + " " + esc(fi.sym) + " = " + vtxt + " × " + esc(fmtF(fi.f)) + " " + esc(Q.si) + " ÷ " + esc(fmtF(ti.f)) + " " + esc(Q.si) + "/" + esc(ti.sym);
    s += "<li><b>คูณด้วยตัวคูณเดิม แล้วหารด้วยตัวคูณใหม่</b><br>" + chain + "</li>";
    var exp = pw10 ? "ตัวคูณทั้งสองเป็นเลขสิบยกกำลัง: " + esc(fmtF(fi.f)) + " ÷ " + esc(fmtF(ti.f)) + " = 10<sup>" + fi.f.e + " − (" + ti.f.e + ")</sup> = 10<sup>" + (fi.f.e - ti.f.e) + "</sup>" : "ตัวคูณรวม = " + esc(fmtF(fi.f)) + " ÷ " + esc(fmtF(ti.f)) + " = " + esc(fmtF(k));
    s += "<li><b>คิดเลขชี้กำลัง</b><br>" + exp + "</li>";
    s += "<li><b>ได้คำตอบ</b><br>" + (v.p.neg ? "−" : "") + vtxt + " " + esc(fi.sym) + " = <b>" + sfDec + " " + esc(ti.sym) + "</b> (ปัดเหลือ " + uc.sf + " เลขนัยสำคัญ)</li>";
    steps.innerHTML = C1.wrapLi(s);
  }
  function fixedFull(x) {
    if (x === 0) return "0";
    var a = Math.abs(x);
    if (a >= 1e-6 && a < 1e12) {
      var s = C1.plain(C1.roundSig(C1.fromNumber(x), 10));
      if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
      return s;
    }
    return C1.sciN(C1.fromNumber(x), 6);
  }
  function ucSetQ(q) {
    uc.q = q;
    uc.from = selFor(q, QS[q].from); uc.to = selFor(q, QS[q].to);
    ucBuild("from"); ucBuild("to"); ucUpdate();
  }
  function ucSyncSliders(p) { // from typed value to mantissa/exponent sliders
    if (!p) return;
    var D = C1.toDec(p);
    if (D.d === 0n) return;
    var lead = C1.leadExp(D), m = Number(D.d.toString().slice(0, 4)) / Math.pow(10, Math.min(3, D.d.toString().length - 1));
    uc.mp.set(C1.clamp(+m.toFixed(2), 1, 9.99)); uc.ep.set(C1.clamp(lead, -15, 15));
  }
  function ucInit() {
    if (!$("ucQ")) return;
    var sel = $("ucQ");
    sel.innerHTML = QORDER.map(function (k) { return '<option value="' + k + '">' + QS[k].name + " (" + QS[k].si + ")</option>"; }).join("");
    // ladder
    var lad = $("ucLad"), h = "";
    PREF.forEach(function (p, i) { h += '<div class="lc" data-i="' + i + '"><b>' + (p.s || "—") + "</b><small>10" + sup(p.e) + "</small><i>" + p.n + "</i></div>"; });
    lad.innerHTML = h + '<div class="tok" id="ucTok" aria-hidden="true">ตัวเลข</div>';
    sel.addEventListener("change", function () { ucSetQ(sel.value); });
    ["ucFrom", "ucTo"].forEach(function (id) {
      $(id).addEventListener("change", function (e) {
        var el = e.target; if (!el.matches("select")) return;
        var side = id === "ucFrom" ? "from" : "to", i = +el.getAttribute("data-t"), k = el.getAttribute("data-k");
        var s = uc[side][i], t = QS[uc.q].terms[i];
        if (k === "p") s.pi = +el.value;
        else { s.bi = +el.value; if (!t.bases[s.bi].pref) s.pi = 10; ucBuild(side); }
        ucUpdate();
      });
    });
    function valFromSliders() {
      var v = uc.m * Math.pow(10, uc.ex);
      $("ucV").value = (C1.sciN(C1.fromNumber(v), 3).replace(/×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/, function (_, e) { return "e" + e.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (c) { return c === "⁻" ? "-" : "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c); }); })).replace("−", "-");
      ucUpdate();
    }
    uc.mp = C1.pair("ucM", function (v) { uc.m = v; valFromSliders(); });
    uc.ep = C1.pair("ucE", function (v) { uc.ex = Math.round(v); valFromSliders(); });
    uc.sfp = C1.pair("ucSF", function (v) { uc.sf = Math.round(v); ucUpdate(); });
    $("ucV").addEventListener("input", function () { var p = C1.parse($("ucV").value); ucSyncSliders(p); ucUpdate(); });
    $("ucSwap").addEventListener("click", function () {
      var t = uc.from; uc.from = uc.to; uc.to = t; ucBuild("from"); ucBuild("to"); ucUpdate();
    });
    function ucLoad(q, val, from, to) {
      uc.q = q; sel.value = q;
      uc.from = selFor(q, from); uc.to = selFor(q, to);
      ucBuild("from"); ucBuild("to");
      $("ucV").value = val; ucSyncSliders(C1.parse(val)); ucUpdate();
    }
    var PRE = {
      spd: ["speed", "72", [["k", "m"], ["", "h"]], [["", "m"], ["", "s"]]],
      area: ["area", "2.5", [["", "m"]], [["c", "m"]]],
      vol: ["volume", "250", [["m", "L"]], [["", "m"]]],
      rho: ["density", "8.93", [["", "g"], ["c", "m"]], [["k", "g"], ["", "m"]]],
      nm: ["length", "850", [["n", "m"]], [["μ", "m"]]],
      wa: ["length", "3", [["", "วา"]], [["", "m"]]]
    };
    C1.seg("ucPre", function (v) { var P = PRE[v]; if (P) ucLoad(P[0], P[1], P[2], P[3]); });
    $("ucReset").addEventListener("click", function () {
      uc.sf = 3; uc.sfp.set(3); ucLoad("length", "5400", [["k", "m"]], [["", "m"]]);
    });
    sel.value = "length"; $("ucV").value = "5400";
    ucSetQ("length"); ucSyncSliders(C1.parse("5400")); ucUpdate();
  }

  /* =====================================================================
     2. RULER: reading with an estimated digit
     ===================================================================== */
  var rl = { L: 19.35, res: 0.1, Ls: 19.35, sub: true };
  function rlGeom() {
    var span = rl.res >= 1 ? 22 : 6, w0 = rl.res >= 1 ? -1 : C1.clamp(rl.Ls - 3, 0, 14);
    return { span: span, w0: w0, px: 316 / span, X: function (c) { return 12 + (c - w0) * (316 / span); } };
  }
  function rlDp(est) { return est >= 1 ? 0 : est >= 0.1 ? 1 : 2; }
  function rlDraw() {
    var g = rlGeom(), X = g.X, res = rl.res, html = "", i;
    var Lx = X(rl.Ls);
    html += '<rect x="2" y="2" width="336" height="136" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>';
    // pencil
    var x0 = Math.max(2, X(0) < 2 ? 2 : X(0)), tipW = rl.res >= 1 ? 14 : 30;
    var xe = Math.max(Lx, x0 + 4);
    html += '<rect x="' + x0 + '" y="26" width="' + Math.max(1, xe - tipW - x0) + '" height="26" fill="#FBBF24" stroke="' + INK + '" stroke-width="2"/>';
    html += '<polygon points="' + (xe - tipW) + ",26 " + xe + ",39 " + (xe - tipW) + ',52" fill="#F5D0A9" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    html += '<polygon points="' + (xe - tipW * 0.4) + ",34 " + xe + ",39 " + (xe - tipW * 0.4) + ',44" fill="#334155"/>';
    // ruler body
    html += '<rect x="2" y="66" width="336" height="48" fill="#FEF3C7" stroke="' + INK + '" stroke-width="2"/>';
    // ticks
    var a = Math.ceil((g.w0 - 1e-9) / res) * res;
    for (i = 0; ; i++) {
      var c = +(a + i * res).toFixed(6); if (c > g.w0 + g.span + 1e-9) break;
      if (c < 0 || c > 20 + 1e-9) continue;
      var x = X(c); if (x < 3 || x > 337) continue;
      var isCm = Math.abs(c - Math.round(c)) < 1e-6, h = isCm ? 22 : 13;
      if (res >= 1) h = 22;
      html += '<line x1="' + x.toFixed(1) + '" y1="66" x2="' + x.toFixed(1) + '" y2="' + (66 + h) + '" stroke="' + INK + '" stroke-width="' + (isCm ? 1.6 : 1) + '"/>';
      var lab = res >= 10 ? isCm : res >= 1 ? (isCm && Math.round(c) % 2 === 0) : isCm;
      if (lab) html += T(x.toFixed(1), 106, String(Math.round(c)), { s: 13 });
    }
    html += T(326, 78, "cm", { a: "end", s: 12, c: MUTED });
    // tip line
    html += '<line x1="' + Lx.toFixed(1) + '" y1="52" x2="' + Lx.toFixed(1) + '" y2="114" stroke="' + PINKD + '" stroke-width="2" stroke-dasharray="4 3"/>';
    html += '<circle cx="' + Lx.toFixed(1) + '" cy="39" r="7" fill="' + PINK + '" stroke="' + INK + '" stroke-width="2"/>';
    html += T(170, 132, "ลากปลายดินสอเพื่อเปลี่ยนความยาว", { s: 12, c: MUTED });
    $("rlSvg").innerHTML = html;
  }
  function rlLens() {
    var res = rl.res, L = rl.L, n = Math.round(20 / res);
    var est = res >= 1 ? res / 10 : 0.05, dp = rlDp(est);
    var idx = Math.min(Math.floor(L / res + 1e-9), n - 1), a = idx * res, b = a + res;
    var R = Math.round(L / est - 1e-9) * est; R = Math.round(R / est) * est;
    if (R > 20) R = 20;
    var fr = (L - a) / res, fe = (R - a) / res;
    var X = function (f) { return 24 + f * 292; }, h = "";
    h += '<rect x="2" y="2" width="336" height="116" rx="12" fill="#fff" stroke="#E2E8F0"/>';
    h += '<rect x="24" y="52" width="292" height="30" fill="#FEF3C7" stroke="' + INK + '" stroke-width="2"/>';
    h += '<line x1="24" y1="52" x2="24" y2="86" stroke="' + INK + '" stroke-width="2.5"/><line x1="316" y1="52" x2="316" y2="86" stroke="' + INK + '" stroke-width="2.5"/>';
    var dpA = res >= 1 ? 0 : 1;
    h += T(24, 104, fixedStr(a, dpA), { s: 13, w: 500 }) + T(316, 104, fixedStr(b, dpA), { s: 13, w: 500 });
    if (rl.sub) {
      for (var k = 1; k < 10; k++) {
        var half = (k === 5);
        if (res >= 1 || half) h += '<line x1="' + X(k / 10) + '" y1="52" x2="' + X(k / 10) + '" y2="' + (half ? 70 : 64) + '" stroke="' + (res >= 1 ? "#94A3B8" : INK) + '" stroke-width="1.2" stroke-dasharray="' + (half ? "" : "3 2") + '"/>';
        if (res >= 1) h += T(X(k / 10), 46, String(k), { s: 11, c: MUTED });
      }
    }
    if (res < 1) h += T(X(0.5), 46, "ครึ่งช่อง", { s: 11, c: MUTED });
    h += '<line x1="' + X(fr) + '" y1="22" x2="' + X(fr) + '" y2="86" stroke="' + PINKD + '" stroke-width="2.5"/>';
    h += '<circle cx="' + X(fr) + '" cy="22" r="5" fill="' + PINK + '" stroke="' + INK + '" stroke-width="1.5"/>';
    h += '<circle cx="' + X(fe) + '" cy="67" r="5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="1.5"/>';
    $("rlLens").innerHTML = h;
  }
  function rlOut() {
    var res = rl.res, est = res >= 1 ? res / 10 : 0.05, dp = rlDp(est);
    var idx = Math.min(Math.floor(rl.L / res + 1e-9), Math.round(20 / res) - 1), a = idx * res;
    var R = Math.round(rl.L / est) * est; if (R > 20) R = 20;
    var s = fixedStr(R, dp), nsig = s.replace("−", "").replace(".", "").replace(/^0+/, "").length;
    var part = fixedStr(R - a, dp);
    var main = s.slice(0, -1), last = s.slice(-1);
    $("rlOut").innerHTML = '<div class="rbox"><small>ค่าที่อ่านได้</small><b class="big">' + main + '<span class="est">' + last + "</span> cm</b></div>" +
      '<div class="rbox"><small>อ่านจากขีดสเกล + ส่วนที่ประมาณ</small><b>' + fixedStr(a, res >= 1 ? 0 : 1) + " + " + part + "</b></div>" +
      '<div class="rbox"><small>จำนวนเลขนัยสำคัญ</small><b>' + nsig + " ตัว</b></div>";
    $("rlNote").textContent = "ความละเอียดของสเกล " + (res >= 10 ? "10 cm" : res >= 1 ? "1 cm" : "0.1 cm (1 mm)") + " → ประมาณเพิ่ม 1 หลักโดยแบ่งช่องสเกลเป็น 10 ส่วน" + (res < 1 ? " (ช่องเล็กมากจึงประมาณได้แค่ครึ่งช่อง = 0.05 cm)" : "") + " หลักสุดท้ายสีทอง คือหลักที่ประมาณ";
  }
  function rlLoop() {
    var d = rl.L - rl.Ls;
    if (Math.abs(d) > 0.0005) { rl.Ls += C1.reduce ? d : d * 0.22; rlDraw(); requestAnimationFrame(rlLoop); }
    else { rl.Ls = rl.L; rlDraw(); rl.run = false; }
  }
  function rlRefresh() { rlLens(); rlOut(); if (!rl.run) { rl.run = true; requestAnimationFrame(rlLoop); } }
  function rlInit() {
    if (!$("rlSvg")) return;
    rl.lp = C1.pair("rlL", function (v) { rl.L = v; rlRefresh(); });
    C1.seg("rlRes", function (v) { rl.res = parseFloat(v); rlRefresh(); });
    $("rlSubChk").addEventListener("change", function () { rl.sub = $("rlSubChk").checked; rlLens(); });
    C1.seg("rlPre", function (v) { var c = parseFloat(v); rl.lp.set(c); rl.L = c; rlRefresh(); });
    $("rlReset").addEventListener("click", function () { rl.lp.set(19.35); rl.L = 19.35; rl.sub = true; $("rlSubChk").checked = true; rlRefresh(); });
    var svg = $("rlSvg");
    C1.drag(svg, function (p) { return p.y > 8 && p.y < 124; }, function (p) {
      var g = rlGeom(), c = g.w0 + (p.x - 12) / g.px;
      c = C1.clamp(Math.round(c * 100) / 100, 0, 20); rl.lp.set(c); rl.L = c; rl.Ls = c; rlDraw(); rlLens(); rlOut();
    });
    rlRefresh();
  }

  /* =====================================================================
     3. DARTBOARD: accuracy vs precision
     ===================================================================== */
  var dt = { b: 0, ang: 0, s: 0.12, n: 5, seed: 7, t0: 0, z: [] };
  var DPX = 260, DCX = 170, DCY = 150; // px per cm
  function dtGen() {
    var r = C1.rng(dt.seed); dt.z = [];
    for (var i = 0; i < 30; i++) dt.z.push([C1.gauss(r), C1.gauss(r)]);
  }
  function dtPos(i) {
    var a = dt.ang * Math.PI / 180, z = dt.z[i];
    return [dt.b * Math.cos(a) + dt.s * z[0], dt.b * Math.sin(a) + dt.s * z[1]]; // cm
  }
  function dtDraw(now) {
    var h = '<rect x="2" y="2" width="336" height="296" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>';
    var cols = ["#FFFFFF", "#FEF3C7", "#FDE68A", "#FCA5A5", "#F87171"], rr = [130, 104, 78, 52, 26];
    for (var i = 0; i < 5; i++) h += '<circle cx="' + DCX + '" cy="' + DCY + '" r="' + rr[i] + '" fill="' + cols[i] + '" stroke="' + INK + '" stroke-width="1.5"/>';
    h += '<circle cx="' + DCX + '" cy="' + DCY + '" r="4" fill="' + INK + '"/>';
    h += T(DCX, 296 - 6, "ค่าจริง = เป้ากลาง (วงละ 0.1 cm)", { s: 12, c: MUTED });
    var sx = 0, sy = 0, cnt = 0, i2;
    for (i2 = 0; i2 < dt.n; i2++) {
      var t = Math.min(1, Math.max(0, (now - dt.t0 - i2 * 160) / 320));
      if (t <= 0) continue;
      var e = 1 - Math.pow(1 - t, 3), p = dtPos(i2);
      var x = DCX + p[0] * DPX, y = DCY + p[1] * DPX;
      var cx = C1.clamp(x, 14, 326), cy = C1.clamp(y, 14, 270);
      var yo = (1 - e) * -70;
      h += '<g opacity="' + e.toFixed(2) + '"><line x1="' + cx + '" y1="' + (cy + yo - 22) + '" x2="' + cx + '" y2="' + (cy + yo) + '" stroke="' + INK + '" stroke-width="2.5"/>' +
        '<circle cx="' + cx + '" cy="' + (cy + yo) + '" r="6" fill="' + BLUE + '" stroke="#fff" stroke-width="2"/></g>';
      if (t >= 1) { sx += p[0]; sy += p[1]; cnt++; }
    }
    if (cnt > 0) {
      var mx = DCX + sx / cnt * DPX, my = DCY + sy / cnt * DPX;
      h += '<g><line x1="' + (mx - 9) + '" y1="' + my + '" x2="' + (mx + 9) + '" y2="' + my + '" stroke="' + GREEN + '" stroke-width="3"/><line x1="' + mx + '" y1="' + (my - 9) + '" x2="' + mx + '" y2="' + (my + 9) + '" stroke="' + GREEN + '" stroke-width="3"/></g>';
      h += T(C1.clamp(mx, 40, 300), C1.clamp(my - 14, 14, 270), "ค่าเฉลี่ย", { s: 12, c: GREEN, w: 500 });
    }
    $("dtSvg").innerHTML = h;
  }
  function dtStats() {
    // 2D: accuracy = distance of the mean point from the centre; precision = RMS distance of hits from their own mean
    var i, sx = 0, sy = 0, d = [];
    for (i = 0; i < dt.n; i++) { var p = dtPos(i); sx += p[0]; sy += p[1]; d.push(Math.sqrt(p[0] * p[0] + p[1] * p[1])); }
    var mx = sx / dt.n, my = sy / dt.n, off = Math.sqrt(mx * mx + my * my), spr = 0;
    for (i = 0; i < dt.n; i++) { var q = dtPos(i); spr += (q[0] - mx) * (q[0] - mx) + (q[1] - my) * (q[1] - my); }
    spr = dt.n > 1 ? Math.sqrt(spr / (dt.n - 1)) : NaN;
    var ACC = 0.1, PRE = 0.05, acc = off <= ACC, pre = spr <= PRE;
    $("dtOut").innerHTML = '<div class="rbox"><small>ค่าเฉลี่ยห่างจากค่าจริง</small><b class="big">' + off.toFixed(3) + ' cm</b></div>' +
      '<div class="rbox"><small>ความกระจายรอบค่าเฉลี่ย</small><b class="big">' + (isFinite(spr) ? spr.toFixed(3) + " cm" : "—") + "</b></div>";
    $("dtVerdict").innerHTML = '<span class="vb ' + (acc ? "ok" : "no") + '">' + (acc ? "แม่นสูง ✓" : "แม่นต่ำ ✗") + "</span>" +
      (isFinite(spr) ? '<span class="vb ' + (pre ? "ok" : "no") + '">' + (pre ? "เที่ยงสูง ✓" : "เที่ยงต่ำ ✗") + "</span>" : '<span class="vb na">วัดครั้งเดียว บอกความเที่ยงไม่ได้</span>');
    var show = Math.min(dt.n, 8);
    $("dtVals").innerHTML = "เกณฑ์: <b>แม่น</b> ถ้าค่าเฉลี่ย (+ สีเขียว) อยู่ในวงแดงกลาง คือห่างค่าจริงไม่เกิน " + ACC + " cm · <b>เที่ยง</b> ถ้าจุดกระจายรอบค่าเฉลี่ยไม่เกิน " + PRE + " cm<br>ระยะจากเป้ากลางของ " + show + " ครั้งแรก (cm): " + d.slice(0, show).map(function (x) { return x.toFixed(2); }).join("  ") + (dt.n > show ? " …" : "");
  }
  function dtLoop(now) {
    dtDraw(now);
    if (now - dt.t0 < dt.n * 160 + 400) requestAnimationFrame(dtLoop); else dt.run = false;
  }
  function dtKick(replay) {
    if (replay) dt.t0 = performance.now();
    if (C1.reduce) dt.t0 = -1e6;
    dtStats();
    if (!dt.run) { dt.run = true; requestAnimationFrame(dtLoop); }
    else if (replay) { /* loop already running */ }
  }
  function dtInit() {
    if (!$("dtSvg")) return;
    dtGen();
    var bp = C1.pair("dtB", function (v) { dt.b = v; dtKick(false); });
    var ap = C1.pair("dtA", function (v) { dt.ang = v; dtKick(false); });
    var sp = C1.pair("dtS", function (v) { dt.s = v; dtKick(false); });
    var np = C1.pair("dtN", function (v) { dt.n = Math.round(v); dtKick(true); });
    function setAll(b, s, n) { dt.b = b; dt.s = s; bp.set(b); sp.set(s); if (n) { dt.n = n; np.set(n); } dtKick(true); }
    C1.seg("dtPre", function (v) {
      if (v === "a") setAll(0, 0.09, 12); else if (v === "b") setAll(0.28, 0.015, 6); else if (v === "c") setAll(0, 0.015, 6); else setAll(0.28, 0.12, 6);
    });
    $("dtThrow").addEventListener("click", function () { dtKick(true); });
    $("dtNew").addEventListener("click", function () { dt.seed = (dt.seed * 31 + 17) % 100003; dtGen(); dtKick(true); });
    $("dtReset").addEventListener("click", function () { dt.seed = 7; dtGen(); dt.ang = 0; ap.set(0); setAll(0, 0.12, 5); });
    dt.b = 0; dt.s = 0.12; dt.ang = 0; dt.n = 5; bp.set(0); sp.set(0.12); ap.set(0); np.set(5);
    dtKick(true);
  }

  /* =====================================================================
     4. MEAN AND ERROR OF THE MEAN
     ===================================================================== */
  var mn = { vals: [], off: {}, seed: 11 };
  function mnParse() {
    var parts = $("mnIn").value.split(/[\s;]+|,(?=\s)/).filter(function (x) { return x !== ""; }), out = [];
    for (var i = 0; i < parts.length && out.length < 40; i++) {
      var p = C1.parse(parts[i]); if (!p) return { bad: parts[i] };
      out.push({ txt: parts[i], dec: C1.toDec(p), x: Number(p.mant + "e" + p.X) * (p.neg ? -1 : 1), dp: p.fp.length - p.X });
    }
    return { vals: out };
  }
  function mnCalc() {
    var res = mnParse(), msg = $("mnMsg");
    if (res.bad) { msg.textContent = "อ่านค่า “" + res.bad + "” ไม่ได้ ใส่ตัวเลขคั่นด้วยเว้นวรรค"; msg.className = "hint bad"; return; }
    msg.className = "hint"; msg.textContent = "";
    mn.vals = res.vals;
    var use = mn.vals.filter(function (v, i) { return !mn.off[i]; });
    var host = $("mnOut");
    if (use.length === 0) { host.innerHTML = '<p class="hint">ยังไม่มีค่าที่ใช้คำนวณ</p>'; mnDraw(null); return; }
    var sum = use.reduce(function (a, v) { return C1.add(a, v.dec); }, { d: 0n, e: 0, neg: false });
    var mean = C1.div(sum, { d: BigInt(use.length), e: 0, neg: false });
    var mx = use[0].dec, mi = use[0].dec;
    use.forEach(function (v) { if (C1.toFloat(C1.sub(v.dec, mx)) > 0) mx = v.dec; if (C1.toFloat(C1.sub(v.dec, mi)) < 0) mi = v.dec; });
    var half = C1.div(C1.sub(mx, mi), { d: 2n, e: 0, neg: false });
    var dxf = C1.toFloat(half), unit = $("mnUnit").value || "";
    var line1 = "x̄ = (ผลรวม " + C1.plain(C1.norm(sum)) + ") ÷ " + use.length + " = " + C1.plain(C1.roundSig(mean, 8));
    var line2 = "Δx̄ = (x<sub>max</sub> − x<sub>min</sub>) ÷ 2 = (" + C1.plain(mx) + " − " + C1.plain(mi) + ") ÷ 2 = " + C1.plain(C1.norm(half));
    var rep, pct = "";
    if (half.d === 0n) {
      rep = "ค่าทุกค่าเท่ากัน Δx̄ = 0 → ใช้ความละเอียดของเครื่องมือเป็นความไม่แน่นอนแทน";
    } else {
      var dr = C1.roundSig(half, 1), mr = C1.roundPos(mean, dr.e);
      rep = C1.plain(mr) + " ± " + C1.plain(dr) + (unit ? " " + esc(unit) : "");
      var mf = C1.toFloat(mean);
      if (mf !== 0) pct = "ความคลาดเคลื่อนสัมพัทธ์ = Δx̄ ÷ x̄ × 100 = " + C1.fmt(Math.abs(C1.toFloat(dr) / C1.toFloat(mr)) * 100, 2) + " %";
    }
    host.innerHTML = '<div class="rbox"><small>ค่าเฉลี่ย x̄</small><b>' + C1.plain(C1.roundSig(mean, 6)) + '</b></div><div class="rbox"><small>Δx̄</small><b>' + C1.plain(C1.roundSig(half, 3)) + '</b></div><div class="rbox wide"><small>รายงานผล x̄ ± Δx̄</small><b class="big">' + rep + "</b></div>";
    $("mnSteps").innerHTML = C1.wrapLi("<li>" + line1 + "</li><li>" + line2 + "</li><li>ปัด Δx̄ ให้เหลือ 1 เลขนัยสำคัญ แล้วปัดค่าเฉลี่ยให้มีตำแหน่งทศนิยมเท่ากัน</li><li><b>" + rep + "</b>" + (pct ? "<br>" + pct : "") + "</li>");
    mnDraw({ mean: C1.toFloat(mean), half: dxf });
  }
  function mnDraw(st) {
    var h = '<rect x="2" y="2" width="336" height="146" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>';
    var v = mn.vals;
    if (!v.length) { $("mnSvg").innerHTML = h; return; }
    var used = v.filter(function (a, i) { return !mn.off[i]; }); if (!used.length) used = v;
    var lo = Math.min.apply(null, used.map(function (a) { return a.x; })), hi = Math.max.apply(null, used.map(function (a) { return a.x; }));
    if (hi - lo < 1e-12) { var w1 = Math.abs(lo) * 0.01 || 1; lo -= w1; hi += w1; }
    var pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
    var X = function (x) { return 24 + (x - lo) / (hi - lo) * 292; }, base = 110;
    h += '<line x1="20" y1="' + base + '" x2="320" y2="' + base + '" stroke="' + INK + '" stroke-width="2"/>';
    for (var i = 0; i <= 4; i++) { var xv = lo + (hi - lo) * i / 4; h += '<line x1="' + X(xv) + '" y1="' + base + '" x2="' + X(xv) + '" y2="' + (base + 6) + '" stroke="' + INK + '"/>' + T(X(xv), base + 21, C1.fmt(xv, 4), { s: 11, c: MUTED }); }
    if (st) {
      h += '<rect x="' + X(st.mean - st.half) + '" y="26" width="' + Math.max(2, X(st.mean + st.half) - X(st.mean - st.half)) + '" height="' + (base - 26) + '" fill="#34D399" opacity=".25"/>';
      h += '<line x1="' + X(st.mean) + '" y1="22" x2="' + X(st.mean) + '" y2="' + base + '" stroke="' + PINKD + '" stroke-width="2.5"/>' + T(X(st.mean), 17, "x̄", { s: 14, c: PINKD, w: 500 });
    }
    var stack = {};
    v.forEach(function (a, idx) {
      var key = a.x.toFixed(9), k = stack[key] || 0; stack[key] = k + 1;
      var off = mn.off[idx], cx = X(a.x), outL = cx < 14, outR = cx > 326, cy = base - 11 - k * 16;
      cx = C1.clamp(cx, 14, 326);
      h += '<g data-i="' + idx + '" style="cursor:pointer"><circle cx="' + cx + '" cy="' + cy + '" r="12" fill="transparent"/><circle cx="' + cx + '" cy="' + cy + '" r="8" fill="' + (off ? "#fff" : BLUE) + '" stroke="' + (off ? "#94A3B8" : INK) + '" stroke-width="2" ' + (off ? 'stroke-dasharray="3 2"' : "") + "/>" +
        (outL || outR ? T(cx + (outR ? -12 : 12), cy - 12, (outR ? "→ " : "← ") + a.txt, { s: 11, c: MUTED, a: outR ? "end" : "start" }) : "") + "</g>";
    });
    h += T(170, 144, "แตะจุดเพื่อไม่ใช้ค่านั้นในการหาค่าเฉลี่ย", { s: 12, c: MUTED });
    $("mnSvg").innerHTML = h;
  }
  function mnGen() {
    var tv = parseFloat($("mnTrue").value), sg = parseFloat($("mnSig").value), n = Math.round(parseFloat($("mnN").value)), dp = +$("mnDp").getAttribute("data-dp") || 2;
    var r = C1.rng(mn.seed), out = [];
    for (var i = 0; i < n; i++) out.push((tv + sg * C1.gauss(r)).toFixed(dp));
    mn.off = {}; $("mnIn").value = out.join(" "); mnCalc();
  }
  function mnInit() {
    if (!$("mnSvg")) return;
    $("mnIn").addEventListener("input", function () { mn.off = {}; mnCalc(); });
    $("mnUnit").addEventListener("input", mnCalc);
    $("mnSvg").addEventListener("click", function (e) {
      var g = e.target.closest("g[data-i]"); if (!g) return;
      var i = g.getAttribute("data-i"); mn.off[i] = !mn.off[i]; mnCalc();
    });
    C1.pair("mnTrue", mnGen); C1.pair("mnSig", mnGen); C1.pair("mnN", mnGen);
    var dpSeg = C1.seg("mnDp", function (v) { $("mnDp").setAttribute("data-dp", v); mnGen(); });
    $("mnDp").setAttribute("data-dp", "1");
    $("mnRand").addEventListener("click", function () { mn.seed = (mn.seed * 37 + 11) % 100003; mnGen(); });
    var PRE = { bk: ["23.1 22.8 22.7 33.2 23.0 22.6", "mm", { 3: true }], pd: ["1.52 1.48 1.50 1.55 1.47 1.51", "s", {}], same: ["12.5 12.5 12.5 12.5", "cm", {}] };
    function mnLoad(k) { var P = PRE[k]; $("mnIn").value = P[0]; $("mnUnit").value = P[1]; mn.off = {}; for (var j in P[2]) mn.off[j] = true; mnCalc(); }
    C1.seg("mnPre", mnLoad);
    $("mnReset").addEventListener("click", function () {
      [["mnTrue", 23], ["mnSig", 0.3], ["mnN", 6]].forEach(function (a) { $(a[0]).value = a[1]; $(a[0] + "n").value = a[1]; });
      dpSeg.set("1"); $("mnDp").setAttribute("data-dp", "1"); mn.seed = 11; mnLoad("bk");
    });
    $("mnIn").value = "23.1 22.8 22.7 33.2 23.0 22.6"; $("mnUnit").value = "mm"; mn.off[3] = true; mnCalc();
  }

  function init() { ucInit(); rlInit(); dtInit(); mnInit(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
