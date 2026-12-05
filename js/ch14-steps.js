/* Chapter 14 step-by-step circuit walkthroughs (.stepper blocks in summary.html).
   Each block holds JSON: { vb, figs:[svg inner], steps:[{f, ov, t, a}], end }.
   The student reads the question of a step, thinks, then reveals the answer and moves on. */
(function () {
  "use strict";
  Array.prototype.forEach.call(document.querySelectorAll(".stepper"), function (box) {
    var src = box.querySelector(".st-data"); if (!src) return;
    var d; try { d = JSON.parse(src.textContent); } catch (e) { return; }
    var fig = box.querySelector(".st-fig"), n = box.querySelector(".st-n"), t = box.querySelector(".st-t"), a = box.querySelector(".st-a");
    var show = box.querySelector(".st-show"), prev = box.querySelector(".st-prev"), next = box.querySelector(".st-next");
    var i = 0, open = false, N = d.steps.length;
    function draw() {
      var s = d.steps[i];
      fig.innerHTML = '<svg viewBox="' + d.vb + '" aria-hidden="true">' + d.figs[s.f] + s.ov + "</svg>";
      n.textContent = "ขั้นที่ " + (i + 1) + " จาก " + N;
      t.textContent = s.t;
      a.hidden = !open; a.className = "st-a";
      a.textContent = open ? "คำตอบ: " + s.a : "";
      if (open && i === N - 1 && d.end) {
        var e = document.createElement("p"); e.className = "st-a end"; e.style.marginTop = "6px"; e.textContent = d.end;
        a.appendChild(e);
      }
      show.hidden = open;
      prev.disabled = i === 0;
      next.disabled = !open || i === N - 1;
      next.textContent = open ? "ขั้นถัดไป ›" : "ขั้นถัดไป › (ดูคำตอบก่อน)";
      if (open && i === N - 1) { next.disabled = false; next.textContent = "เริ่มใหม่ ↺"; }
    }
    show.addEventListener("click", function () { open = true; draw(); next.focus(); });
    prev.addEventListener("click", function () { if (i > 0) { i--; open = true; draw(); } });
    next.addEventListener("click", function () {
      if (i === N - 1) { i = 0; open = false; draw(); show.focus(); return; }
      i++; open = false; draw();
    });
    draw();
  });
})();
