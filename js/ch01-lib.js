/* Chapter 1 (M.4) shared helpers: exact decimal arithmetic, significant figures, formatting,
   slider/number binding. Pure functions work in node too (used by the check script). */
(function (root) {
  "use strict";
  var C1 = {};
  var SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUBD = "₀₁₂₃₄₅₆₇₈₉";
  C1.sup = function (n) {
    return String(n).replace(/[-\d]/g, function (c) { return c === "-" ? "⁻" : SUPD[+c]; });
  };
  C1.sub = function (n) { return String(n).replace(/\d/g, function (d) { return SUBD[+d]; }); };
  function unsup(s) {
    return s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g, function (c) {
      if (c === "⁻") return "-"; if (c === "⁺") return "+";
      return String(SUPD.indexOf(c));
    });
  }

  /* ---------- parse a typed number ----------
     accepts 1500  0.0052  -3.2  1.50e3  1.5x10^3  1.5×10³  1,500   */
  C1.parse = function (str) {
    if (str == null) return null;
    var s = String(str).trim().replace(/[−–—]/g, "-").replace(/,/g, "").replace(/\s+/g, "");
    s = unsup(s);
    var m = /^([+-]?)(\d*\.?\d*)(?:(?:[×xX*]10\^?([+-]?\d+))|(?:[eE]([+-]?\d+)))?$/.exec(s);
    if (!m) return null;
    var mant = m[2];
    if (!/\d/.test(mant)) return null;
    if (mant.replace(".", "").length > 60) return null;
    var X = m[3] != null ? parseInt(m[3], 10) : (m[4] != null ? parseInt(m[4], 10) : 0);
    if (!isFinite(X) || Math.abs(X) > 400) return null;
    var hasPoint = mant.indexOf(".") >= 0;
    var ip = hasPoint ? mant.split(".")[0] : mant, fp = hasPoint ? mant.split(".")[1] : "";
    return { neg: m[1] === "-", mant: mant, X: X, hasPoint: hasPoint, ip: ip, fp: fp, sci: m[3] != null || m[4] != null };
  };

  /* ---------- sig-fig analysis of a parsed number ----------
     returns {cls:[{ch,k}], min,max,exact,lsd}
     k: 'lead' (not counted) 'sig' (counted) 'amb' (ambiguous trailing zero) 'pt' */
  C1.analyze = function (p) {
    var ds = p.ip + p.fp, cls = [], i;
    var first = -1, last = -1;
    for (i = 0; i < ds.length; i++) if (ds[i] !== "0") { if (first < 0) first = i; last = i; }
    var all = p.ip.split("").concat(["."]).concat(p.fp.split(""));
    if (!p.hasPoint) all = p.ip.split("");
    var idx = 0;
    all.forEach(function (ch) {
      if (ch === ".") { cls.push({ ch: ".", k: "pt" }); return; }
      var k;
      if (first < 0) k = "lead";
      else if (idx < first) k = "lead";
      else if (idx > last) k = p.hasPoint ? "sig" : "amb";
      else k = "sig";
      cls.push({ ch: ch, k: k }); idx++;
    });
    var nSig = cls.filter(function (c) { return c.k === "sig"; }).length;
    var nAmb = cls.filter(function (c) { return c.k === "amb"; }).length;
    var fracLen = p.fp.length;
    return {
      cls: cls, min: nSig, max: nSig + nAmb, nAmb: nAmb, zero: first < 0,
      // exponent of the last digit written (place value of the last typed digit)
      lsd: p.X - fracLen
    };
  };

  /* ---------- exact decimal {d:BigInt>=0, e:int, neg} ---------- */
  C1.toDec = function (p) {
    var ds = (p.ip + p.fp) || "0";
    return { d: BigInt(ds), e: p.X - p.fp.length, neg: p.neg && /[1-9]/.test(ds) };
  };
  C1.fromNumber = function (x) {
    if (!isFinite(x)) return null;
    if (x === 0) return { d: 0n, e: 0, neg: false };
    var p = C1.parse(Math.abs(x).toExponential(14));
    var d = C1.toDec(p); d.neg = x < 0; return d;
  };
  C1.digits = function (D) { return D.d === 0n ? 0 : D.d.toString().length; };
  var P10 = function (n) { return 10n ** BigInt(n); };
  C1.add = function (a, b) {
    var e = Math.min(a.e, b.e);
    var x = (a.neg ? -1n : 1n) * a.d * P10(a.e - e), y = (b.neg ? -1n : 1n) * b.d * P10(b.e - e), s = x + y;
    return { d: s < 0n ? -s : s, e: e, neg: s < 0n };
  };
  C1.neg = function (a) { return { d: a.d, e: a.e, neg: a.d === 0n ? false : !a.neg }; };
  C1.sub = function (a, b) { return C1.add(a, C1.neg(b)); };
  C1.mul = function (a, b) { return { d: a.d * b.d, e: a.e + b.e, neg: a.d * b.d !== 0n && a.neg !== b.neg }; };
  C1.div = function (a, b, extra) { // returns quotient with 40 significant digits
    if (b.d === 0n) return null;
    extra = extra || 40;
    var q = (a.d * P10(extra)) / b.d;
    return { d: q, e: a.e - b.e - extra, neg: q !== 0n && a.neg !== b.neg };
  };
  // round half up (by magnitude) so that the last kept digit sits at place 10^pos
  C1.roundPos = function (a, pos) {
    if (a.d === 0n) return { d: 0n, e: pos, neg: false };
    var drop = pos - a.e;
    if (drop <= 0) return { d: a.d * P10(-drop), e: pos, neg: a.neg };
    var f = P10(drop), q = a.d / f, r = a.d % f;
    if (r * 2n >= f) q += 1n;
    return { d: q, e: pos, neg: a.neg && q !== 0n };
  };
  C1.roundSig = function (a, n) {
    if (a.d === 0n) return { d: 0n, e: 0, neg: false };
    var nd = a.d.toString().length;
    var r = C1.roundPos(a, a.e + nd - n);
    if (r.d.toString().length > n && r.d !== 0n) r = { d: r.d / 10n, e: r.e + 1, neg: r.neg };
    return r;
  };
  C1.norm = function (a) { var d = a.d, e = a.e; if (d === 0n) return { d: 0n, e: 0, neg: false }; while (d % 10n === 0n) { d /= 10n; e++; } return { d: d, e: e, neg: a.neg }; };
  C1.leadExp = function (a) { // exponent of the leading digit
    return a.d === 0n ? 0 : a.e + a.d.toString().length - 1;
  };
  C1.plain = function (a) {
    var s = a.d.toString(), out;
    if (a.e >= 0) out = s + "0".repeat(a.e);
    else {
      var k = -a.e;
      if (s.length <= k) s = "0".repeat(k - s.length + 1) + s;
      out = s.slice(0, s.length - k) + "." + s.slice(s.length - k);
    }
    return (a.neg ? "−" : "") + out;
  };
  // scientific notation with exactly the digits stored (a.d), e.g. 1.40×10⁴
  C1.sci = function (a, html) {
    if (a.d === 0n) return "0";
    var s = a.d.toString(), ex = a.e + s.length - 1;
    var m = s[0] + (s.length > 1 ? "." + s.slice(1) : "");
    return (a.neg ? "−" : "") + m + "×10" + (html ? "<sup>" + ex + "</sup>" : C1.sup(ex));
  };
  // scientific notation of a Dec rounded to n sig figs (keeps trailing zeros)
  C1.sciN = function (a, n, html) {
    if (a.d === 0n) return "0";
    var r = C1.roundSig(a, n), s = r.d.toString();
    if (s.length < n) { r = { d: r.d * P10(n - s.length), e: r.e - (n - s.length), neg: r.neg }; }
    return C1.sci(r, html);
  };
  C1.toFloat = function (a) { return (a.neg ? -1 : 1) * Number(a.d.toString() + "e" + a.e); };

  /* ---------- float formatting ---------- */
  C1.fmt = function (v, p) { // human friendly number (p significant digits)
    if (v === 0) return "0";
    if (!isFinite(v)) return "—";
    p = p || 6;
    var a = Math.abs(v), s;
    if (a >= 1e-3 && a < 1e6) {
      s = (+v.toPrecision(p)).toString();
      if (/e/.test(s)) s = v.toFixed(8);
    } else {
      var ex = Math.floor(Math.log10(a)), m = +(v / Math.pow(10, ex)).toPrecision(p);
      if (Math.abs(m) >= 10) { m /= 10; ex++; }
      s = m + "×10" + C1.sup(ex);
    }
    return s.replace("-", "−");
  };
  C1.pow10 = function (n) { return n === 0 ? "1" : "10" + C1.sup(n); };

  /* ---------- seeded random ---------- */
  C1.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  C1.gauss = function (rnd) {
    var u = 0, v = 0;
    while (u === 0) u = rnd();
    v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  C1.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------- DOM helpers (browser only) ---------- */
  if (typeof document !== "undefined") {
    C1.$ = function (id) { return document.getElementById(id); };
    C1.wrapLi = function (h) { return h.replace(/<li( class="[^"]*")?>/g, '<li$1><span>').replace(/<\/li>/g, '</span></li>'); };
    C1.scrollTo = function (el, target) {
      target = Math.max(0, target);
      if (C1.reduce) { el.scrollLeft = target; return; }
      var from = el.scrollLeft, t0 = null; if (el._sa) cancelAnimationFrame(el._sa);
      function step(t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / 520), e = 1 - Math.pow(1 - k, 3); el.scrollLeft = from + (target - from) * e; if (k < 1) el._sa = requestAnimationFrame(step); }
      el._sa = requestAnimationFrame(step);
    };
    C1.reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    // slider (id) + number box (id+"n"). cb(value) is called with a clamped number.
    C1.pair = function (id, cb) {
      var r = C1.$(id), n = C1.$(id + "n");
      if (!r || !n) return null;
      function lim(v) { return C1.clamp(v, parseFloat(r.min), parseFloat(r.max)); }
      r.addEventListener("input", function () { n.value = r.value; cb(parseFloat(r.value)); });
      n.addEventListener("input", function () {
        var v = parseFloat(String(n.value).replace(",", "."));
        if (!isFinite(v)) return;
        v = lim(v); r.value = v; cb(v);
      });
      n.addEventListener("change", function () {
        var v = parseFloat(String(n.value).replace(",", "."));
        if (!isFinite(v)) v = parseFloat(r.value);
        v = lim(v); n.value = v; r.value = v; cb(v);
      });
      return {
        set: function (v) { v = lim(v); r.value = v; n.value = v; },
        get: function () { return parseFloat(r.value); }
      };
    };
    C1.seg = function (id, cb) { // buttons with data-v inside element id
      var box = C1.$(id); if (!box) return null;
      function mark(v) {
        Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-v") === String(v) ? "true" : "false");
        });
      }
      box.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b || !box.contains(b)) return;
        var v = b.getAttribute("data-v"); mark(v); cb(v);
      });
      return { set: mark };
    };
    // pointer drag on an element: fn(x,y,type) with coordinates in element's viewBox space
    C1.drag = function (svg, hit, fn) {
      var down = false;
      function pt(e) {
        var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
        return { x: (e.clientX - r.left) / r.width * vb.width + vb.x, y: (e.clientY - r.top) / r.height * vb.height + vb.y };
      }
      svg.addEventListener("pointerdown", function (e) {
        var t = hit(pt(e), e); if (!t) return;
        down = t; svg.setPointerCapture(e.pointerId); e.preventDefault();
        fn(pt(e), "down", t);
      });
      svg.addEventListener("pointermove", function (e) { if (down) { fn(pt(e), "move", down); e.preventDefault(); } });
      function up(e) { if (down) { var t = down; down = false; fn(pt(e), "up", t); } }
      svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = C1;
  else root.C1 = C1;
})(typeof window !== "undefined" ? window : globalThis);
