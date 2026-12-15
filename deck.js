/* Презентация: счётчик, полоса, точки, стрелки; телефоны меняют позу и экраны под слайд;
   при смене проекта цвет расходится кругом; цифры считаются. */
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.sl'));
  var count = document.getElementById('hudCount');
  var bar = document.getElementById('hudBar');
  var dots = document.getElementById('dots');
  var phones = document.getElementById('phones');
  var wash = document.getElementById('wash');
  var cur = -1;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // экраны: у каждого из трёх телефонов свой набор картинок, включается нужная
  var shotsOf = [1, 2, 3].map(function (n) {
    var map = {};
    Array.prototype.forEach.call(document.getElementById('p' + n).querySelectorAll('img'), function (im) { map[im.getAttribute('data-shot')] = im; });
    return map;
  });
  function setShot(n, id) {
    var map = shotsOf[n];
    Object.keys(map).forEach(function (k) { map[k].classList.toggle('on', k === id); });
  }

  slides.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', (i + 1) + '. ' + (s.getAttribute('data-name') || 'Слайд'));
    b.addEventListener('click', function () { go(i); });
    dots.appendChild(b);
  });

  // фон: расходящийся круг от низа экрана
  var baseBg = '#f6f3ee', washId = 0;
  function setBg(color) {
    if (!color || color === baseBg) return;
    baseBg = color;
    var my = ++washId;
    if (reduce || !wash.animate) { wash.style.background = color; return; }
    var layer = document.createElement('div');
    layer.className = 'wash__x';
    layer.style.background = color;
    wash.appendChild(layer);
    var at = (window.innerWidth >= 900 ? '72vw' : '50vw') + ' 78%';
    var a = layer.animate(
      [{ clipPath: 'circle(0px at ' + at + ')' }, { clipPath: 'circle(150vmax at ' + at + ')' }],
      { duration: 850, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
    a.onfinish = function () {
      if (my === washId) wash.style.background = color;   // только последний слой закрепляем
      layer.remove();
    };
  }

  // цифры: считаются от нуля при появлении слайда
  function runStats(s) {
    Array.prototype.forEach.call(s.querySelectorAll('.stat[data-to]'), function (el) {
      var to = parseFloat(el.getAttribute('data-to'));
      var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
      var pre = el.getAttribute('data-pre') || '', suf = el.getAttribute('data-suf') || '';
      function put(v) { el.textContent = pre + (dec ? v.toFixed(dec) : String(Math.round(v))) + suf; }
      if (reduce) { put(to); return; }
      var t0 = null, dur = 1100;
      put(0);
      function tick(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        put(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  function show(i) {
    if (i === cur) return;
    cur = i;
    var s = slides[i];
    document.documentElement.style.setProperty('--hud', s.getAttribute('data-ink') || '#1c1b1a');
    count.textContent = (i + 1) + ' / ' + slides.length;
    bar.style.width = ((i + 1) / slides.length * 100) + '%';
    Array.prototype.forEach.call(dots.children, function (b, k) {
      if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    slides.forEach(function (x) { x.classList.toggle('is-on', x === s); });
    phones.setAttribute('data-mode', s.getAttribute('data-mode') || 'none');
    for (var n = 0; n < 3; n++) { var id = s.getAttribute('data-p' + (n + 1)); if (id) setShot(n, id); }
    setBg(s.getAttribute('data-bg'));
    runStats(s);
  }

  var pending = null, pendingTimer = 0;
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    pending = i;                       // быстрые нажатия считаем от цели, а не от текущего слайда
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(function () { pending = null; }, 900);
    slides[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  // слайд считается текущим, когда занял половину экрана
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) show(slides.indexOf(e.target)); });
  }, { threshold: 0.5 });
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
