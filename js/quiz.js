/* Quiz engine.
   Reads <script type="application/json" data-quiz="TARGET_ID"> blocks and builds a
   scored multiple-choice quiz inside the element with id TARGET_ID.

   Answer status rules (see .claude/skills/physics-learning-site/SKILL.md):
   - VERIFIED        : the answer is stated in the source document (page cited). Scored.
   - AI DRAFT        : worked out by AI, not checked by the teacher. NEVER scored here.
   - REVIEW REQUIRED : source unclear or conflicting. NEVER scored here.
   Only VERIFIED items are rendered; others are skipped and reported in the console. */
(function () {
  "use strict";

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  function build(host, data) {
    var items = (data.items || []).filter(function (it) {
      var ok = it.status === "VERIFIED" && Array.isArray(it.options) && typeof it.answer === "number";
      if (!ok && window.console) console.warn("quiz: skipped non-VERIFIED item", it.id || it.q);
      return ok;
    });
    if (!items.length) {
      host.appendChild(el("p", null, "ยังไม่มีข้อคำถามที่ตรวจแล้ว"));
      return;
    }

    var form = el("form", { "class": "quiz", novalidate: "" });
    form.appendChild(el("p", { "class": "hint" },
      "มี " + items.length + " ข้อ เลือกคำตอบทุกข้อแล้วกด “ตรวจคำตอบ” ทุกข้อมีเฉลย" + (items.every(function (it) { return it.source; }) ? "พร้อมบอกที่มา" : "")));

    items.forEach(function (it, i) {
      var fs = el("fieldset", { "data-i": String(i) });
      fs.appendChild(el("legend", null, (i + 1) + ". " + it.q));
      var opts = el("div", { "class": "opts" });
      it.options.forEach(function (o, j) {
        var lab = el("label");
        var inp = el("input", { type: "radio", name: data.id + "-q" + i, value: String(j) });
        lab.appendChild(inp);
        lab.appendChild(el("span", null, o));
        opts.appendChild(lab);
      });
      fs.appendChild(opts);
      var fb = el("p", { "class": "feedback", "aria-live": "polite" });
      fb.hidden = true;
      fs.appendChild(fb);
      form.appendChild(fs);
    });

    var actions = el("div", { "class": "q-actions" });
    var check = el("button", { type: "submit", "class": "btn btn-primary" }, "ตรวจคำตอบ");
    var reset = el("button", { type: "button", "class": "btn btn-outline" }, "ทำใหม่");
    var score = el("p", { "class": "score", role: "status", "aria-live": "polite" });
    actions.appendChild(check);
    actions.appendChild(reset);
    actions.appendChild(score);
    form.appendChild(actions);
    host.appendChild(form);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var right = 0, blank = 0;
      items.forEach(function (it, i) {
        var fs = form.querySelector('fieldset[data-i="' + i + '"]');
        var picked = fs.querySelector("input:checked");
        var labels = fs.querySelectorAll("label");
        Array.prototype.forEach.call(labels, function (l) { l.classList.remove("is-correct", "is-wrong"); });
        labels[it.answer].classList.add("is-correct");
        var fb = fs.querySelector(".feedback");
        var msg;
        if (!picked) { blank++; msg = "ยังไม่ได้ตอบ คำตอบที่ถูกคือข้อที่มีกรอบสีเขียว"; }
        else if (Number(picked.value) === it.answer) { right++; msg = "ถูกต้อง"; }
        else { picked.parentNode.classList.add("is-wrong"); msg = "ยังไม่ถูก คำตอบที่ถูกคือข้อที่มีกรอบสีเขียว"; }
        fb.textContent = msg + (it.explain ? " — " + it.explain : "") + (it.source ? " (ที่มา: " + it.source + ")" : "");
        fb.hidden = false;
        if (typeof window.renderMathInElement === "function") {
          window.renderMathInElement(fb, { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
        }
      });
      score.textContent = "ได้ " + right + " จาก " + items.length + " คะแนน" + (blank ? " (ไม่ได้ตอบ " + blank + " ข้อ)" : "");
    });

    reset.addEventListener("click", function () {
      form.reset();
      Array.prototype.forEach.call(form.querySelectorAll("label"), function (l) { l.classList.remove("is-correct", "is-wrong"); });
      Array.prototype.forEach.call(form.querySelectorAll(".feedback"), function (f) { f.hidden = true; f.textContent = ""; });
      score.textContent = "";
      var first = form.querySelector("input");
      if (first) first.focus();
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('script[type="application/json"][data-quiz]'), function (s) {
    var host = document.getElementById(s.getAttribute("data-quiz"));
    if (!host) return;
    try { build(host, JSON.parse(s.textContent)); }
    catch (e) { host.appendChild(el("p", null, "โหลดแบบทดสอบไม่สำเร็จ: " + e.message)); }
  });
})();
