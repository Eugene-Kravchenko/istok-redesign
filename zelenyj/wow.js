/* ИСТОК — «вау»-блоки главной страницы.
   1) Веерное древо на первом экране: в центре «Вы», вокруг 7 поколений (254 предка).
      Кольца прорисовываются, найденные предки заливаются золотом,
      прямая линия загорается и уходит к 1615 году. Наведение показывает, кто это и где его ищут.
   2) «Было → стало»: ползунок между подлинником и расшифровкой.
   Всё уважает системную настройку «уменьшить движение». */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= 1. Веерное древо ================= */
  (function () {
    var svg = document.getElementById('heroFan');
    if (!svg) return;
    var wrap = svg.parentNode;
    var NS = 'http://www.w3.org/2000/svg';
    var GENS = 7, START = 195, SPAN = 330;           // веер на 330°, внизу просвет под шкалу лет
    var R = [40, 80, 117, 152, 185, 216, 245, 272];  // поколение g занимает кольцо R[g-1]..R[g]
    var YEARS = ['', '1950', '1920', '1890', '1860', '1830', '1800', '1770'];
    var ROLE = [null, ['Отец', 'Мать'], ['Дедушка', 'Бабушка'], ['Прадед', 'Прабабушка']];
    var TIP = [null, ['Отец', 'Мать'], ['Дедушка', 'Бабушка'], ['Прадед', 'Прабабушка'], ['Прапрадед', 'Прапрабабушка']];
    var SRC = ['', 'семейный архив', 'похозяйственная книга', 'метрическая книга', 'метрическая книга',
               'ревизская сказка 1858 г.', 'ревизская сказка 1834 г.', 'исповедная ведомость'];
    var FOUND = [0, 1, 1, 1, 0.94, 0.8, 0.62, 0.42];  // доля найденных по поколениям (пример)
    var LINE_END = 40;                                  // предок 7-го поколения, через которого идёт прямая линия

    function el(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    }
    function pt(r, a) {
      var t = a * Math.PI / 180;
      return [Math.round(r * Math.sin(t) * 100) / 100, Math.round(-r * Math.cos(t) * 100) / 100];
    }
    function P(p) { return p[0] + ' ' + p[1]; }
    function sector(r1, r2, a1, a2) {
      var L = (a2 - a1) > 180 ? 1 : 0;
      return 'M' + P(pt(r1, a1)) + 'L' + P(pt(r2, a1)) + 'A' + r2 + ' ' + r2 + ' 0 ' + L + ' 1 ' + P(pt(r2, a2)) +
             'L' + P(pt(r1, a2)) + 'A' + r1 + ' ' + r1 + ' 0 ' + L + ' 0 ' + P(pt(r1, a1)) + 'Z';
    }
    function arc(r, a1, a2, rev) {
      var L = (a2 - a1) > 180 ? 1 : 0;
      return rev ? 'M' + P(pt(r, a2)) + 'A' + r + ' ' + r + ' 0 ' + L + ' 0 ' + P(pt(r, a1))
                 : 'M' + P(pt(r, a1)) + 'A' + r + ' ' + r + ' 0 ' + L + ' 1 ' + P(pt(r, a2));
    }
    function onLine(g, i) { return i === (LINE_END >> (GENS - g)); }
    function isFound(g, i) { return onLine(g, i) || Math.floor((i + 1) * FOUND[g]) > Math.floor(i * FOUND[g]); }

    var defs = el('defs', {}, svg);
    var root = el('g', { 'class': 'fan__root' }, svg);
    var rings = el('g', {}, root), segs = el('g', { 'class': 'fan__segs' }, root), labels = el('g', {}, root);
    var found = 0;

    var inner = el('path', { d: arc(R[0], START, START + SPAN), 'class': 'ring', pathLength: '1' }, rings);
    inner.style.setProperty('--d', '0ms');

    for (var g = 1; g <= GENS; g++) {
      var n = Math.pow(2, g), step = SPAN / n, gap = Math.min(0.45, step * 0.08);
      for (var i = 0; i < n; i++) {
        var a1 = START + i * step, a2 = a1 + step, f = isFound(g, i), line = onLine(g, i);
        if (f) found++;
        var s = el('path', {
          d: sector(R[g - 1] + 0.7, R[g] - 0.7, a1 + gap, a2 - gap),
          'class': 'seg ' + (f ? 'is-found' : 'is-blank') + (line ? ' is-line' : ''),
          'data-g': g, 'data-i': i
        }, segs);
        s.style.setProperty('--d', (g * 130 + Math.round(i / n * 240)) + 'ms');
        s.style.setProperty('--f', (line ? 3300 + g * 110 : 1400 + g * 220 + Math.round(i / n * 300)) + 'ms');
        if (ROLE[g]) {
          var mid = (R[g - 1] + R[g]) / 2, am = ((a1 + a2) / 2) % 360, bottom = am > 90 && am < 270, id = 'fa' + g + '_' + i;
          el('path', { id: id, d: arc(mid, a1, a2, bottom) }, defs);
          var t = el('text', { 'class': 'fan__role fan__role--g' + g }, labels);
          t.style.setProperty('--d', (700 + g * 160) + 'ms');
          var tp = el('textPath', { href: '#' + id, startOffset: '50%', 'text-anchor': 'middle' }, t);
          tp.textContent = ROLE[g][i % 2];
        }
      }
      var ring = el('path', { d: arc(R[g], START, START + SPAN), 'class': 'ring', pathLength: '1' }, rings);
      ring.style.setProperty('--d', (g * 110) + 'ms');
      var y = el('text', { x: 0, y: (R[g - 1] + R[g]) / 2, 'class': 'fan__year' }, labels);
      y.textContent = YEARS[g];
    }

    /* золотая нить: прямая линия от «Вы» через семь поколений к 1615 году */
    var tpts = [pt(R[0], START + ((LINE_END >> (GENS - 1)) + 0.5) * SPAN / 2)];
    for (var gg = 1; gg <= GENS; gg++) {
      var ii = LINE_END >> (GENS - gg);
      tpts.push(pt((R[gg - 1] + R[gg]) / 2, START + (ii + 0.5) * SPAN / Math.pow(2, gg)));
    }
    tpts.push(pt(R[GENS], START + (LINE_END + 0.5) * SPAN / 128));
    var td = 'M' + P(tpts[0]);
    for (var k = 1; k < tpts.length - 1; k++) {           // сглаживаем ломаную в плавную кривую
      var m = [(tpts[k][0] + tpts[k + 1][0]) / 2, (tpts[k][1] + tpts[k + 1][1]) / 2];
      td += 'Q' + P(tpts[k]) + ' ' + P(m);
    }
    td += 'L' + P(tpts[tpts.length - 1]);
    el('path', { d: td, 'class': 'fan__thread', pathLength: '1' }, root);

    el('circle', { r: R[0] - 4, 'class': 'fan__center' }, root);
    var me = el('text', { 'class': 'fan__me', x: 0, y: 0 }, root);
    me.textContent = 'Вы';

    var ang = START + (LINE_END + 0.5) * SPAN / 128, outer = R[GENS];
    el('path', { d: 'M' + P(pt(outer + 2, ang)) + 'L' + P(pt(outer + 26, ang)), 'class': 'fan__ray', pathLength: '1' }, root);
    var lp = pt(outer + 33, ang);
    var anc = el('text', { 'class': 'fan__ancient', x: lp[0], y: lp[1] + 5 }, root);
    anc.textContent = '1615';

    /* --- подсказка при наведении --- */
    var tip = document.createElement('div');
    tip.className = 'fan-tip';
    tip.setAttribute('aria-hidden', 'true');
    wrap.appendChild(tip);
    function describe(s) {
      var g = +s.getAttribute('data-g'), i = +s.getAttribute('data-i'), n = Math.pow(2, g);
      var male = i % 2 === 0;
      var role = TIP[g] ? TIP[g][male ? 0 : 1] : (male ? 'Пращур' : 'Праматерь') + ' в ' + g + '-м колене';
      var side = g === 1 ? '' : (i < n / 2 ? 'по линии отца · ' : 'по линии матери · ');
      var year = 'род. около ' + (parseInt(YEARS[g], 10) - 2 + (i % 5)) + ' г.';
      var isF = s.classList.contains('is-found'), isL = s.classList.contains('is-line');
      return '<b>' + role + '</b><span>' + side + year + '</span>' +
        (isF ? '<em>Найден: ' + SRC[g] + (isL ? '. Прямая линия к 1615 году' : '') + '</em>'
             : '<em class="blank">Белое пятно — перспектива поиска есть</em>');
    }
    function show(e, s) {
      tip.innerHTML = describe(s);
      var r = wrap.getBoundingClientRect(), x = e.clientX - r.left, yy = e.clientY - r.top, w = tip.offsetWidth || 230;
      tip.style.left = Math.max(8, Math.min(r.width - w - 8, x + 16)) + 'px';
      tip.style.top = Math.max(8, yy + 18) + 'px';
      tip.classList.add('on');
    }
    segs.addEventListener('mousemove', function (e) { var s = e.target.closest('.seg'); if (s) show(e, s); });
    segs.addEventListener('mouseleave', function () { tip.classList.remove('on'); });
    segs.addEventListener('click', function (e) { var s = e.target.closest('.seg'); if (s) show(e, s); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.seg')) tip.classList.remove('on');
    });

    /* --- счётчик и запуск анимации --- */
    var cnt = document.getElementById('fanCount');
    function setCount(v) { if (cnt) cnt.textContent = v; }
    if (reduce) { svg.classList.add('no-anim', 'is-lit'); setCount(found); return; }
    requestAnimationFrame(function () { svg.classList.add('is-on'); });
    var t0 = performance.now() + 1400, dur = 2300;
    (function tick(now) {
      var p = Math.max(0, Math.min(1, (now - t0) / dur));
      setCount(Math.round(found * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    })(performance.now());
    setTimeout(function () { svg.classList.add('is-lit'); }, 3300 + GENS * 110 + 500);

    /* --- лёгкий поворот веера за курсором --- */
    var hero = svg.closest('.hero');
    if (hero && window.matchMedia('(pointer: fine)').matches) {
      hero.addEventListener('mousemove', function (e) {
        var r = hero.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5;
        root.style.transform = 'rotate(' + (dx * 3).toFixed(2) + 'deg)';
      });
      hero.addEventListener('mouseleave', function () { root.style.transform = ''; });
    }
  })();

  /* ================= 2. Было → стало: ползунки + вкладки документов ================= */
  (function () {
    var boxes = document.querySelectorAll('.rd__compare');
    if (!boxes.length) return;
    var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

    each(boxes, function (box) {
      var handle = box.querySelector('.rd__handle');
      var pos = 50, drag = false;
      function set(p) {
        pos = Math.max(0, Math.min(100, p));
        box.style.setProperty('--pos', pos + '%');
        handle.setAttribute('aria-valuenow', Math.round(pos));
      }
      function fromEvent(e) {
        var r = box.getBoundingClientRect();
        set((e.clientX - r.left) / r.width * 100);
      }
      box.addEventListener('pointerdown', function (e) {
        drag = true; box.classList.remove('is-hint');
        try { box.setPointerCapture(e.pointerId); } catch (err) {}
        fromEvent(e);
      });
      box.addEventListener('pointermove', function (e) { if (drag) fromEvent(e); });
      box.addEventListener('pointerup', function () { drag = false; });
      box.addEventListener('pointercancel', function () { drag = false; });
      handle.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { set(pos - 5); e.preventDefault(); }
        if (e.key === 'ArrowRight') { set(pos + 5); e.preventDefault(); }
        if (e.key === 'Home') { set(0); e.preventDefault(); }
        if (e.key === 'End') { set(100); e.preventDefault(); }
      });
    });

    // Подсказка «потяни меня»: один раз для каждого ползунка, когда он впервые виден
    // (у скрытой вкладки — после переключения на неё).
    if (!reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          var box = en.target;
          io.unobserve(box);
          box.classList.add('is-hint');
          setTimeout(function () { box.classList.remove('is-hint'); }, 2600);
        });
      }, { threshold: 0.55 });
      each(boxes, function (b) { io.observe(b); });
    }

    // Вкладки: клик и стрелки влево/вправо
    var tabs = document.querySelectorAll('.rd__tab');
    function select(tab, focus) {
      each(tabs, function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    each(tabs, function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
  })();
})();
