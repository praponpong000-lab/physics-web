/* Chapter 1 (M.4) numeric-answer quiz. Reads <script type="application/json" data-numq="ID">.
   Item: {id, q, unit, answer, tol, sf (optional required sig figs), explain, source}. Needs ch01-lib.js. */
(function () {
  "use strict";
  var C1 = window.C1;
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function build(host, data) {
    var form = el("form", { "class": "quiz", novalidate: "" });
    form.appendChild(el("p", { "class": "hint" }, "ข้อกรอกตัวเลข พิมพ์เฉพาะตัวเลข เช่น 25 หรือ 8.9 หรือ 1.2e3 หรือ 1.2×10^3 (หน่วยดูที่ท้ายช่อง) ข้อที่ระบุเลขนัยสำคัญต้องปัดให้ตรงด้วย"));
    data.items.forEach(function (it, i) {
      var fs = el("fieldset", { "data-i": String(i) });
      fs.appendChild(el("legend", null, (i + 1) + ". " + it.q));
      var row = el("div", { "class": "numrow" });
      var inp = el("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": "คำตอบข้อ " + (i + 1) });
      row.appendChild(inp);
      row.appendChild(el("span", null, it.unit || ""));
      fs.appendChild(row);
      var fb = el("p", { "class": "feedback", "aria-live": "polite" }); fb.hidden = true;
      fs.appendChild(fb);
      form.appendChild(fs);
    });
    var actions = el("div", { "class": "q-actions" });
    var check = el("button", { type: "submit", "class": "btn btn-primary" }, "ตรวจคำตอบ");
    var reset = el("button", { type: "button", "class": "btn btn-outline" }, "ทำใหม่");
    var score = el("p", { "class": "score", role: "status", "aria-live": "polite" });
    actions.appendChild(check); actions.appendChild(reset); actions.appendChild(score);
    form.appendChild(actions); host.appendChild(form);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var right = 0, blank = 0;
      data.items.forEach(function (it, i) {
        var fs = form.querySelector('fieldset[data-i="' + i + '"]'), inp = fs.querySelector("input"), fb = fs.querySelector(".feedback");
        var raw = inp.value.trim(), msg, ok = false;
        fs.classList.remove("is-right", "is-bad");
        if (!raw) { blank++; msg = "ยังไม่ได้ตอบ"; }
        else {
          var p = C1.parse(raw);
          if (!p) msg = "อ่านเป็นตัวเลขไม่ได้ ลองพิมพ์ เช่น 25 หรือ 1.2e3";
          else {
            var v = Number((p.neg ? "-" : "") + p.mant + "e" + p.X);
            var numOk = Math.abs(v - it.answer) <= it.tol;
            var sfOk = true;
            if (it.sf) { var a = C1.analyze(p); sfOk = it.sf >= a.min && it.sf <= a.max; }
            ok = numOk && sfOk;
            if (ok) msg = "ถูกต้อง";
            else if (numOk && !sfOk) msg = "ค่าถูก แต่จำนวนเลขนัยสำคัญยังไม่ตรง (ต้องการ " + it.sf + " ตัว)";
            else msg = "ยังไม่ถูก";
          }
        }
        if (ok) right++;
        fs.classList.add(ok ? "is-right" : "is-bad");
        fb.textContent = msg + " — เฉลย " + it.show + (it.unit ? " " + it.unit : "") + (it.explain ? " (" + it.explain + ")" : "") + (it.source ? " (ที่มา: " + it.source + ")" : "");
        fb.hidden = false;
      });
      score.textContent = "ได้ " + right + " จาก " + data.items.length + " คะแนน" + (blank ? " (ไม่ได้ตอบ " + blank + " ข้อ)" : "");
    });
    reset.addEventListener("click", function () {
      form.reset();
      Array.prototype.forEach.call(form.querySelectorAll("fieldset"), function (f) { f.classList.remove("is-right", "is-bad"); });
      Array.prototype.forEach.call(form.querySelectorAll(".feedback"), function (f) { f.hidden = true; f.textContent = ""; });
      score.textContent = "";
    });
  }
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('script[type="application/json"][data-numq]'), function (s) {
      var host = document.getElementById(s.getAttribute("data-numq")); if (!host) return;
      try { build(host, JSON.parse(s.textContent)); } catch (e) { host.appendChild(el("p", null, "โหลดแบบทดสอบไม่สำเร็จ: " + e.message)); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
