// Chapter menu over dark sections (Dec 2026): marks each chapter link that sits over a dark band,
// so menu-fix.css can switch it to light text. Add any new dark band's class to DARK.
document.addEventListener('DOMContentLoaded', function () {
  var DARK = '.cs-concepts, .cs-quote, .cs-dark';
  var nav = document.querySelector('.cs-chapters');
  var bands = Array.prototype.slice.call(document.querySelectorAll(DARK));
  if (!nav || !bands.length) return;
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var ticking = false;
  function update() {
    ticking = false;
    var rects = bands.map(function (b) { return b.getBoundingClientRect(); });
    links.forEach(function (a) {
      var r = a.getBoundingClientRect(), y = r.top + r.height / 2, x = r.left + r.width / 2;
      var dark = rects.some(function (b) { return y >= b.top && y <= b.bottom && x >= b.left && x <= b.right; });
      a.classList.toggle('on-dark', dark);
    });
  }
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
});
