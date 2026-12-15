/* Презентация: интро, счётчик, листание, телефоны меняют позу, фон расходится кругом,
   цифры считаются, вкладки проектов (#krok, #cyber, #myata). */
(function () {
  var root = document.documentElement;
  var slides = Array.prototype.slice.call(document.querySelectorAll('.sl'));
  var count = document.getElementById('hudCount');
  var bar = document.getElementById('hudBar');
  var phones = document.getElementById('phones');
  var wash = document.getElementById('wash');
  var tabs = document.getElementById('tabs');
  var menuBtn = document.getElementById('menuBtn');
  var cur = -1, curGrp = null, flipping = false;
  var flipEl = document.getElementById('flip'), flipT = document.getElementById('flipT');
  var flipS = Array.prototype.slice.call(flipEl.querySelectorAll('.flip__s'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var introDone = false;
  var openCaseEl = null;
  var caseNames = ['krok', 'cyber', 'myata'];

  // после F5 всегда начинаем сверху (если не открыта страница проекта)
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (caseNames.indexOf(location.hash.slice(1)) < 0) {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }
  window.addEventListener('pageshow', function () { if (!openCaseEl && !introDone) window.scrollTo(0, 0); });

  // ===== экраны в телефонах =====
  var shotsOf = [1, 2, 3].map(function (n) {
    var map = {};
    Array.prototype.forEach.call(document.getElementById('p' + n).querySelectorAll('img'), function (im) { map[im.getAttribute('data-shot')] = im; });
    return map;
  });
  function setShot(n, id) {
    var map = shotsOf[n];
    Object.keys(map).forEach(function (k) { map[k].classList.toggle('on', k === id); });
  }

  // ===== фон: расходящийся круг =====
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
      if (my === washId) wash.style.background = color;
      layer.remove();
    };
  }

  // ===== цифры =====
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

  function hudInk() { root.style.setProperty('--hud', slides[Math.max(cur, 0)].getAttribute('data-ink') || '#1c1b1a'); }

  // переход между проектами: семь шторок цвета нового проекта и его название
  function flip(s, dir) {
    if (reduce || !flipEl.animate) return;
    var cs = getComputedStyle(s);
    flipEl.style.setProperty('--fc', cs.getPropertyValue('--c-btn').trim() || '#1c1b1a');
    flipEl.style.setProperty('--ft', cs.getPropertyValue('--c-btn-ink').trim() || '#f6f3ee');
    flipT.textContent = s.getAttribute('data-gname') || '';
    flipEl.classList.add('on');
    flipping = true;
    var n = flipS.length, D = 1500, ease = 'cubic-bezier(.7, 0, .2, 1)', last = null;
    flipS.forEach(function (el, k) {
      var d = Math.abs(k - (n - 1) / 2) * 55;
      last = el.animate([
        { transform: 'translateY(' + (dir > 0 ? 101 : -101) + '%)' },
        { transform: 'translateY(0)', offset: .4 },
        { transform: 'translateY(0)', offset: .62 },
        { transform: 'translateY(' + (dir > 0 ? -101 : 101) + '%)' }
      ], { duration: D, delay: d, easing: ease });
    });
    var t = flipT.animate([
      { transform: 'translateY(' + (dir > 0 ? 115 : -115) + '%)' },
      { transform: 'translateY(115%)', offset: .3 },
      { transform: 'translateY(0)', offset: .5 },
      { transform: 'translateY(0)', offset: .64 },
      { transform: 'translateY(' + (dir > 0 ? -115 : 115) + '%)' }
    ], { duration: D, delay: 120, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    t.onfinish = function () {};
    last.onfinish = function () { flipEl.classList.remove('on'); flipping = false; };
    setTimeout(function () { flipEl.classList.remove('on'); flipping = false; }, D + 400);
  }

  function show(i) {
    if (i === cur) return;
    var prev = cur;
    cur = i;
    var s = slides[i];
    var grp = s.getAttribute('data-grp');
    if (introDone && !openCaseEl && curGrp !== null && grp !== curGrp && !flipping) {
      flip(s, i > prev ? 1 : -1);
      s.classList.add('late');
      setTimeout(function () { s.classList.remove('late'); }, 2400);
    }
    curGrp = grp;
    if (!openCaseEl) hudInk();
    count.textContent = (i + 1) + ' / ' + slides.length;
    bar.style.width = ((i + 1) / slides.length * 100) + '%';
    slides.forEach(function (x) { x.classList.toggle('is-on', x === s); });
    if (introDone) phones.setAttribute('data-mode', s.getAttribute('data-mode') || 'none');
    for (var n = 0; n < 3; n++) { var id = s.getAttribute('data-p' + (n + 1)); if (id) setShot(n, id); }
    setBg(s.getAttribute('data-bg'));
    if (introDone) runStats(s);
  }

  var pending = null, pendingTimer = 0;
  function go(i, instant) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    pending = i;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(function () { pending = null; }, 900);
    slides[i].scrollIntoView({ behavior: (reduce || instant) ? 'auto' : 'smooth', block: 'start' });
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) show(slides.indexOf(e.target)); });
  }, { threshold: 0.5 });
  slides.forEach(function (s) { io.observe(s); });
  show(0);

  // нажатие на телефон: он становится по центру
  var phoneEls = ['p1', 'p2', 'p3'].map(function (id) { return document.getElementById(id); });
  phoneEls.forEach(function (p) {
    p.addEventListener('click', function () {
      var mode = phones.getAttribute('data-mode');
      if (mode !== 'peek' && mode !== 'hero' && mode !== 'foot') return;
      var slot = p.getAttribute('data-slot');
      if (slot === 'c') return;
      var center = phoneEls.filter(function (x) { return x.getAttribute('data-slot') === 'c'; })[0];
      center.setAttribute('data-slot', slot);
      p.setAttribute('data-slot', 'c');
    });
  });

  // ===== страницы проектов =====
  var caseIO = null;
  function setTab(name) {
    Array.prototype.forEach.call(tabs.querySelectorAll('a'), function (a) {
      if (a.getAttribute('data-tab') === name) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function closeCase() {
    if (!openCaseEl) return;
    var el = openCaseEl;
    openCaseEl = null;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('case-open');
    if (introDone) root.classList.remove('lock');
    hudInk();
    setTimeout(function () { if (!el.classList.contains('open')) Array.prototype.forEach.call(el.querySelectorAll('.cr.in'), function (x) { x.classList.remove('in'); }); }, 900);
  }
  function openCase(name) {
    var el = document.getElementById('case-' + name);
    if (!el) return;
    if (openCaseEl && openCaseEl !== el) closeCase();
    if (openCaseEl === el) return;
    openCaseEl = el;
    el.scrollTop = 0;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('case-open');
    root.classList.add('lock');
    root.style.setProperty('--hud', getComputedStyle(el).getPropertyValue('--c-ink').trim());
    root.style.setProperty('--hudbg', getComputedStyle(el).getPropertyValue('--cbg').trim());
    if (caseIO) caseIO.disconnect();
    caseIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); caseIO.unobserve(e.target); } });
    }, { root: el, threshold: 0.15 });
    Array.prototype.forEach.call(el.querySelectorAll('.cr'), function (x) { x.classList.remove('in'); caseIO.observe(x); });
  }
  function route() {
    var h = location.hash.slice(1);
    if (caseNames.indexOf(h) >= 0) { openCase(h); setTab(h); }
    else { closeCase(); setTab('deck'); }
    menuBtn.setAttribute('aria-expanded', 'false');
    tabs.classList.remove('open');
  }
  function navigate(name) {
    if (caseNames.indexOf(name) >= 0) history.pushState(null, '', '#' + name);
    else history.pushState(null, '', location.pathname + location.search);
    route();
  }
  window.addEventListener('popstate', route);
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[data-nav]') : null;
    if (!a) return;
    e.preventDefault();
    var name = a.getAttribute('data-nav');
    var wasCase = !!openCaseEl;
    navigate(name);
    if (name === 'deck' && !wasCase) go(0);
  });
  menuBtn.addEventListener('click', function () {
    var on = !tabs.classList.contains('open');
    tabs.classList.toggle('open', on);
    menuBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  });

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (openCaseEl) { if (k === 'Escape') navigate('deck'); return; }
    if (!introDone) return;
    var base = pending === null ? cur : pending;
    if (k === 'ArrowDown' || k === 'PageDown' || k === 'ArrowRight' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); go(base + 1); }
    else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowLeft' || (k === ' ' && e.shiftKey)) { e.preventDefault(); go(base - 1); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(slides.length - 1); }
  });
  document.addEventListener('touchstart', function () {}, { passive: true });   // :active на iPhone

  // ===== интро =====
  var intro = document.getElementById('intro');
  var introN = document.getElementById('introN');
  var introBar = document.getElementById('introBar');
  function endIntro() {
    introDone = true;
    if (!openCaseEl) root.classList.remove('lock');
    document.body.classList.remove('intro');
    if (!openCaseEl) {
      phones.setAttribute('data-mode', slides[Math.max(cur, 0)].getAttribute('data-mode') || 'none');
      runStats(slides[Math.max(cur, 0)]);
    }
    setTimeout(function () { if (intro) intro.remove(); }, 1100);
  }
  function runIntro() {
    if (!intro) { introDone = true; return; }
    if (reduce) { endIntro(); return; }
    root.classList.add('lock');
    var imgs = Array.prototype.slice.call(document.images).filter(function (im) { return im.closest('.phones'); });
    var ready = false, t0 = performance.now(), MIN = 1600, finished = false;
    Promise.all(imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); })).then(function () { ready = true; });
    setTimeout(function () { ready = true; }, 4000);
    function tick(t) {
      var p = Math.min(1, (t - t0) / MIN);
      var v = Math.round((1 - Math.pow(1 - p, 3)) * 100);
      introN.textContent = v;
      introBar.style.width = v + '%';
      if (p >= 1 && ready && !finished) {
        finished = true;
        intro.classList.add('out');
        setTimeout(endIntro, 450);
        return;
      }
      if (!finished) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  route();
  if (openCaseEl) { if (intro) { intro.remove(); intro = null; } introDone = true; document.body.classList.remove('intro'); }
  else runIntro();
})();
