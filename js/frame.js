// Google Sites blanks the embed if the embedded page itself navigates,
// so lessons open in an inner frame on top of the level page instead.
(function () {
  var inner = window.frameElement && window.frameElement.id === 'lesson';
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    if (inner && a.matches('.back')) { e.preventDefault(); window.parent.closeLesson(); return; }
    if (a.matches('a.ch')) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.id = 'lesson';
      f.title = 'บทเรียน';
      f.src = a.getAttribute('href');
      f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff;z-index:10';
      document.body.style.overflow = 'hidden';
      document.body.appendChild(f);
    }
  });
  window.closeLesson = function () {
    var f = document.getElementById('lesson');
    if (f) f.remove();
    document.body.style.overflow = '';
  };
})();
