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

  // ===== экраны в телефонах: у каждого телефона две картинки, подменяем и плавно показываем =====
  var VER = '?v=3';
  var mobileMQ = window.matchMedia('(max-width: 899px)');
  var shotState = [1, 2, 3].map(function (n) {
    var im = document.getElementById('p' + n).querySelectorAll('img');
    return { a: im[0], b: im[1], front: im[0], cur: null, token: 0 };
  });
  var pendingShots = [];
  function setShot(n, id) {
    var st = shotState[n];
    if (st.cur === id) return;
    st.cur = id;
    var back = st.front === st.a ? st.b : st.a;
    var my = ++st.token;
    back.src = (mobileMQ.matches ? 'img/m/' : 'img/') + id + '.webp' + VER;
    var done = function () {
      if (my !== st.token) return;
      back.classList.add('on');
      st.front.classList.remove('on');
      st.front = back;
    };
    var p = back.decode ? back.decode().then(done, done) : new Promise(function (r) { back.onload = function () { done(); r(); }; });
    pendingShots.push(p);
  }
  function warmShots() {
    ['krok-menu', 'krok-sheet', 'krok-number', 'cyber-map', 'cyber-vip', 'cyber-time', 'myata-catalog', 'myata-sheet', 'myata-cart'].forEach(function (id) {
      var i = new Image(); i.src = (mobileMQ.matches ? 'img/m/' : 'img/') + id + '.webp' + VER;
    });
  }

  // на телефоне три телефона должны целиком помещаться по ширине: считаем коэффициенты под размер экрана
  function fitPhones() {
    var W = window.innerWidth, H = window.innerHeight, k = 0.2584 * H;
    function fit(sum, gaps) { return Math.max(0.35, Math.min(1, (W - 28) / (k * sum + gaps))).toFixed(3); }
    root.style.setProperty('--fit', fit(2.05, 16));
    root.style.setProperty('--fitc', fit(1.8, 16));
    root.style.setProperty('--fit2', fit(1.7, 8));
    root.style.setProperty('--fit2c', fit(1.45, 8));
  }
  fitPhones();
  window.addEventListener('resize', fitPhones);
  window.addEventListener('orientationchange', fitPhones);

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

  function hudInk() { var sl = slides[Math.max(cur, 0)]; root.style.setProperty('--hud', sl.getAttribute('data-ink') || '#1c1b1a'); root.style.setProperty('--hudinv', sl.getAttribute('data-bg') || '#f6f3ee'); }

  // переход между проектами: шторки закрывают экран, под ними слайд меняется, потом шторки уходят
  var flipTimer = 0;
  function flipNav(t, dir, jump) {
    var cs = getComputedStyle(t);
    flipEl.style.setProperty('--fc', cs.getPropertyValue('--c-btn').trim() || '#1c1b1a');
    flipEl.style.setProperty('--ft', cs.getPropertyValue('--c-btn-ink').trim() || '#f6f3ee');
    flipT.textContent = t.getAttribute('data-gname') || '';
    flipEl.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    flipT.getAnimations().forEach(function (a) { a.cancel(); });
    flipEl.classList.add('on');
    flipping = true;
    t.classList.add('late');
    var n = flipS.length, sgn = dir > 0 ? 1 : -1, ease = 'cubic-bezier(.7, 0, .2, 1)', lastIn = null;
    flipS.forEach(function (el, k) {
      var d = Math.abs(k - (n - 1) / 2) * 55;
      lastIn = el.animate([{ transform: 'translateY(' + (101 * sgn) + '%)' }, { transform: 'translateY(0)' }],
        { duration: 520, delay: d, easing: ease, fill: 'forwards' });
    });
    flipT.animate([{ transform: 'translateY(' + (115 * sgn) + '%)' }, { transform: 'translateY(0)' }],
      { duration: 520, delay: 160, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'forwards' });
    clearTimeout(flipTimer);
    flipTimer = setTimeout(function () { flipping = false; flipEl.classList.remove('on'); t.classList.remove('late'); pending = null; }, 3600);
    lastIn.onfinish = function () {
      jump();                                            // экран закрыт: меняем слайд мгновенно
      setTimeout(function () {
        var last = null;
        flipS.forEach(function (el, k) {
          var d = Math.abs(k - (n - 1) / 2) * 45;
          last = el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + (-101 * sgn) + '%)' }],
            { duration: 560, delay: d, easing: ease, fill: 'forwards' });
        });
        flipT.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(' + (-115 * sgn) + '%)', opacity: 0 }],
          { duration: 420, easing: 'cubic-bezier(.7, 0, .2, 1)', fill: 'forwards' });
        last.onfinish = function () {
          clearTimeout(flipTimer);
          flipEl.classList.remove('on');
          flipEl.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
          flipT.getAnimations().forEach(function (a) { a.cancel(); });
          flipping = false; pending = null;
          setTimeout(function () { t.classList.remove('late'); }, 300);
        };
      }, 240);
    };
  }

  function show(i) {
    if (i === cur) return;
    var prev = cur;
    cur = i;
    var s = slides[i];
    var grp = s.getAttribute('data-grp');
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
    if (flipping || openCaseEl || !introDone) return;
    var base = pending === null ? Math.max(cur, 0) : pending;
    if (i === base && pending === null && i === cur) return;
    var t = slides[i];
    if (!reduce && !instant && t.getAttribute('data-grp') !== slides[base].getAttribute('data-grp')) {
      pending = i;
      flipNav(t, i > base ? 1 : -1, function () { t.scrollIntoView({ behavior: 'auto', block: 'start' }); });
      return;
    }
    pending = i;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(function () { pending = null; }, 900);
    t.scrollIntoView({ behavior: (reduce || instant) ? 'auto' : 'smooth', block: 'start' });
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
  var tabsT = document.getElementById('tabsT');
  function moveThumb() {
    var a = tabs.querySelector('a[aria-current="true"]');
    if (!a || !tabsT) return;
    tabsT.style.width = a.offsetWidth + 'px';
    tabsT.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  window.addEventListener('resize', moveThumb);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveThumb);
  function setTab(name) {
    Array.prototype.forEach.call(tabs.querySelectorAll('a'), function (a) {
      if (a.getAttribute('data-tab') === name) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    moveThumb();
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
    root.style.setProperty('--hudinv', getComputedStyle(el).getPropertyValue('--cbg').trim());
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

  // листание целиком под нашим контролем: колесо, тачпад, свайп
  var wheelLocked = false, wheelTimer = 0, stepAt = 0;
  window.addEventListener('wheel', function (e) {
    if (openCaseEl || (e.target.closest && e.target.closest('.tabs'))) return;
    e.preventDefault();
    if (!introDone) return;
    var now = Date.now();
    if (wheelLocked) { clearTimeout(wheelTimer); wheelTimer = setTimeout(function () { wheelLocked = false; }, Math.max(stepAt + 650 - now, 170)); return; }
    if (Math.abs(e.deltaY) < 6) return;
    wheelLocked = true; stepAt = now;
    wheelTimer = setTimeout(function () { wheelLocked = false; }, 700);
    go((pending === null ? cur : pending) + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });
  var tx = 0, ty = 0, tTrack = false;
  document.addEventListener('touchstart', function (e) {
    tTrack = !openCaseEl && !(e.target.closest && e.target.closest('.tabs, .hud__menu, .btn'));
    if (tTrack) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!tTrack || !introDone) return;
    tTrack = false;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.2) go((pending === null ? cur : pending) + (dy < 0 ? 1 : -1));
  }, { passive: true });

  // эффект нажатия: круг расходится от точки касания
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest ? e.target.closest('.btn, .tabs a, .hud__menu') : null;
    if (!el) return;
    var r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2;
    var sp = document.createElement('span');
    sp.className = 'ripple';
    sp.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px';
    el.appendChild(sp);
    setTimeout(function () { sp.remove(); }, 700);
  }, { passive: true });

  // ===== сайт не двигается и не масштабируется, текст и картинки не копируются =====
  ['gesturestart', 'gesturechange', 'gestureend', 'selectstart', 'copy', 'cut', 'dragstart'].forEach(function (n) {
    document.addEventListener(n, function (e) { e.preventDefault(); });
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0' || e.key === 'c' || e.key === 'x' || e.key === 'a' || e.key === 's' || e.key === 'u')) e.preventDefault();
  });
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1 || !openCaseEl) e.preventDefault(); }, { passive: false });
  window.addEventListener('scroll', function () { if (window.scrollX) window.scrollTo(0, window.scrollY); }, { passive: true });
  Array.prototype.forEach.call(document.images, function (im) { im.setAttribute('draggable', 'false'); });

  // курсор-кольцо с подсказкой над телефонами; магнитные кнопки; заголовок вкладки
  if (window.matchMedia('(pointer: fine)').matches) {
    var cur2 = document.getElementById('cur');
    var cx = -100, cy = -100, tx2 = -100, ty2 = -100, curRun = false, curKnown = false;
    function curTick() {
      cx += (tx2 - cx) * 0.22; cy += (ty2 - cy) * 0.22;
      cur2.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
      if (Math.abs(tx2 - cx) > 0.3 || Math.abs(ty2 - cy) > 0.3) requestAnimationFrame(curTick); else curRun = false;
    }
    function curMove(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      tx2 = e.clientX; ty2 = e.clientY;
      if (!curKnown) { curKnown = true; cx = tx2; cy = ty2; }   // первое появление: сразу под курсором
      cur2.classList.add('on');
      if (!curRun) { curRun = true; requestAnimationFrame(curTick); }
      var t = e.target.closest ? e.target : null;
      var ph = t && t.closest('.phone');
      var mode = phones.getAttribute('data-mode');
      var swappable = ph && ph.getAttribute('data-slot') !== 'c' && (mode === 'peek' || mode === 'hero' || mode === 'foot');
      var hot = t && t.closest('a, button, .btn, .tabs');
      cur2.classList.toggle('big', !!hot);
      var b = t && t.closest('.btn');
      if (b) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px');
        b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.2).toFixed(1) + 'px');
      }
    }
    ['pointermove', 'pointerover', 'pointerdown'].forEach(function (n) { document.addEventListener(n, curMove, { passive: true }); });
    document.addEventListener('pointerout', function (e) {
      var b = e.target.closest ? e.target.closest('.btn') : null;
      if (b && !b.contains(e.relatedTarget)) { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); }
      if (!e.relatedTarget) cur2.classList.remove('on');
    });
  }
  var baseTitle = document.title;
  document.addEventListener('visibilitychange', function () { document.title = document.hidden ? 'Вернитесь, мы ещё не договорили' : baseTitle; });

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
    setTimeout(warmShots, 700);
  }
  function runIntro() {
    if (!intro) { introDone = true; return; }
    if (reduce) { endIntro(); return; }
    root.classList.add('lock');
    var ready = false, t0 = performance.now(), MIN = 1600, finished = false;
    Promise.all(pendingShots.slice()).then(function () { ready = true; }, function () { ready = true; });
    setTimeout(function () { ready = true; }, 4000);
    function tick(t) {
      var p = Math.min(1, (t - t0) / MIN);
      var v = Math.round((1 - Math.pow(1 - p, 3)) * 100);
      introN.textContent = v;
      introBar.style.width = v + '%';
      if (p >= 1 && ready && !finished) {
        finished = true;
        // после интро: тот же переход шторками с названием «Начало»
        flipNav(slides[0], 1, function () { if (intro) { intro.remove(); intro = null; } endIntro(); });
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
