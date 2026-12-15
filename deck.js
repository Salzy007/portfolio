/* Презентация: счётчик, полоса, точки, стрелки, цвет панели и общий телефон,
   который переезжает под текущий слайд (позиция и экран задаются в data-pos и data-shot). */
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.sl'));
  var count = document.getElementById('hudCount');
  var bar = document.getElementById('hudBar');
  var dots = document.getElementById('dots');
  var phone = document.getElementById('phone');
  var shots = {};
  Array.prototype.forEach.call(phone.querySelectorAll('img'), function (im) { shots[im.getAttribute('data-shot')] = im; });
  var cur = 0;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  slides.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', (i + 1) + '. ' + (s.getAttribute('data-name') || 'Слайд'));
    b.addEventListener('click', function () { go(i); });
    dots.appendChild(b);
  });

  function show(i) {
    cur = i;
    var s = slides[i];
    document.documentElement.style.setProperty('--hud', s.getAttribute('data-ink') || '#1c1b1a');
    count.textContent = (i + 1) + ' / ' + slides.length;
    bar.style.width = ((i + 1) / slides.length * 100) + '%';
    Array.prototype.forEach.call(dots.children, function (b, k) {
      if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    var pos = s.getAttribute('data-pos') || 'none';
    phone.setAttribute('data-pos', pos);
    var id = s.getAttribute('data-shot');
    if (id && shots[id]) {                       // экран меняется только там, где задан
      Object.keys(shots).forEach(function (k) { shots[k].classList.toggle('on', k === id); });
    }
  }

  var pending = null, pendingTimer = 0;
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    pending = i;                       // быстрые нажатия считаем от цели, а не от текущего слайда
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(function () { pending = null; }, 900);
    slides[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) show(slides.indexOf(e.target));
    });
  }, { threshold: 0.55 });
  slides.forEach(function (s) { io.observe(s); });
  show(0);

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    var base = pending === null ? cur : pending;
    if (k === 'ArrowDown' || k === 'PageDown' || k === 'ArrowRight' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); go(base + 1); }
    else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowLeft' || (k === ' ' && e.shiftKey)) { e.preventDefault(); go(base - 1); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(slides.length - 1); }
  });
})();
