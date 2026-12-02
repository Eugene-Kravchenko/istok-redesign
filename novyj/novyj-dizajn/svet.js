/* =====================================================================
   «Исток» · мир «Свет над архивом» — общий скрипт главной и открытки.
   Без библиотек. Всё содержимое видно и без скрипта; скрипт добавляет
   лампу, лупу расшифровки, поиск фамилии, книгу, переключатель цен,
   заявку и заказ через Telegram.
   ===================================================================== */
(function () {
  'use strict';
  var d = document, h = d.documentElement, W = window;
  var RM = h.classList.contains('rm');
  var FINE = !!(W.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  var TG = 'https://t.me/+79220089761';

  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt || false); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* общий цикл прокрутки: все обработчики в одном кадре */
  var scrollFns = [], resizeFns = [], ticking = false;
  function onScrollFrame() { ticking = false; for (var i = 0; i < scrollFns.length; i++) scrollFns[i](); }
  on(W, 'scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScrollFrame); } }, { passive: true });
  var rzT = 0;
  on(W, 'resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { for (var i = 0; i < resizeFns.length; i++) resizeFns[i](); onScrollFrame(); }, 120); });

  /* ---------- копирование и тост ---------- */
  function copyText(s, cb) {
    var legacy = function () {
      var ok = false;
      try {
        var t = d.createElement('textarea');
        t.value = s; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.top = '0'; t.style.left = '0'; t.style.opacity = '0';
        d.body.appendChild(t); t.select(); t.setSelectionRange(0, s.length);
        ok = d.execCommand('copy');
        d.body.removeChild(t);
      } catch (e) { ok = false; }
      cb(!!ok);
    };
    try {
      if (navigator.clipboard && W.isSecureContext) navigator.clipboard.writeText(s).then(function () { cb(true); }, legacy);
      else legacy();
    } catch (e) { legacy(); }
  }
  var toastEl = $('#toast'), toastT = 0;
  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3600);
  }

  /* ---------- шапка ---------- */
  var topBar = $('.top');
  if (topBar) { scrollFns.push(function () { topBar.classList.toggle('is-solid', W.scrollY > 40); }); }

  /* ---------- меню на телефоне ---------- */
  (function () {
    var btn = $('#menuBtn'), sheet = $('#menuSheet'), scrim = $('#scrim');
    if (!btn || !sheet) return;
    function open() {
      sheet.hidden = false; scrim.hidden = false;
      requestAnimationFrame(function () { sheet.classList.add('is-open'); scrim.classList.add('is-on'); });
      btn.setAttribute('aria-expanded', 'true');
      var f = $('a', sheet); if (f) f.focus({ preventScroll: true });
    }
    function close(back) {
      sheet.classList.remove('is-open'); scrim.classList.remove('is-on');
      btn.setAttribute('aria-expanded', 'false');
      setTimeout(function () { sheet.hidden = true; scrim.hidden = true; }, 460);
      if (back) btn.focus({ preventScroll: true });
    }
    on(btn, 'click', function () { if (sheet.classList.contains('is-open')) close(true); else open(); });
    on(scrim, 'click', function () { close(true); });
    on($('[data-close]', sheet), 'click', function () { close(true); });
    $$('a', sheet).forEach(function (a) { on(a, 'click', function () { close(false); }); });
    on(d, 'keydown', function (e) { if (e.key === 'Escape' && sheet.classList.contains('is-open')) close(true); });
  })();

  /* =====================================================================
     ЛАМПА первого экрана
     ===================================================================== */
  function initLamp(sec) {
    var stage = $('.stage', sec), docEl = $('.stage-doc', sec), dark = $('.stage-dark', sec), glow = $('.stage-glow', sec);
    var lines = $$('.stage-lines li', sec), copy = $('.hero-copy', sec), hint = $('.hero-hint', sec), found = $('.found', sec);
    if (!stage || !dark) return;
    var AR = parseFloat(docEl && docEl.getAttribute('data-ar')) || (1000 / 1044);
    var home = (sec.getAttribute('data-home') || '').split(',').map(parseFloat);
    var homeM = (sec.getAttribute('data-home-m') || '').split(',').map(parseFloat);
    var scrollMode = sec.hasAttribute('data-scroll') && !RM;
    var rD = parseFloat(sec.getAttribute('data-r')) || .27, rM = parseFloat(sec.getAttribute('data-r-m')) || .36;
    var wan = parseFloat(sec.getAttribute('data-wander')) || 1;
    var Ws = 0, Hs = 0, cover = 1, R0 = 200, mobile = false, grow = 0;
    var L = { x: 0, y: 0, tx: 0, ty: 0, user: false, last: -1e9 };

    function homeXY() {
      var hm = mobile ? homeM : home;
      var hx = isFinite(hm[0]) ? hm[0] : (mobile ? .5 : .64), hy = isFinite(hm[1]) ? hm[1] : (mobile ? .3 : .42);
      return [Ws * hx, Hs * hy];
    }
    function size() {
      Ws = stage.clientWidth; Hs = stage.clientHeight; mobile = Ws < 760;
      if (docEl) {
        var dW, dH;
        if (mobile || !scrollMode) {
          if (Ws / Hs > AR) { dW = Ws; dH = Ws / AR; } else { dH = Hs; dW = Hs * AR; }
          cover = 1;
        } else {
          dH = Hs * .76; dW = dH * AR;
          if (dW > Ws * .9) { dW = Ws * .9; dH = dW / AR; }
          cover = Math.max(Ws / dW, Hs / dH) * 1.04;
        }
        docEl.style.width = Math.round(dW) + 'px'; docEl.style.height = Math.round(dH) + 'px';
        if (!scrollMode) docEl.style.transform = 'translate(-50%,-50%)';
      }
      R0 = Math.max(120, Math.min(Ws, Hs) * (mobile ? rM : rD));
      stage.style.setProperty('--dr', Math.round(R0) + 'px');
      stage.style.setProperty('--ds', Math.ceil(Math.hypot(Ws, Hs) * 2.3) + 'px');
      stage.style.setProperty('--gs', Math.round(R0 * 2.5) + 'px');
      if (!L.user) { var p = homeXY(); L.tx = p[0]; L.ty = p[1]; if (!L.x) { L.x = L.tx; L.y = L.ty; } }
      if (RM) paint(0);
    }
    function paint(t) {
      var fl = RM ? 1 : 1 + .02 * Math.sin(t * 8.3) + .012 * Math.sin(t * 21.7 + 1);
      var sc = fl * (1 + grow * 7);
      var tr = 'translate3d(' + L.x.toFixed(1) + 'px,' + L.y.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      dark.style.transform = tr; if (glow) glow.style.transform = tr;
      dark.style.opacity = (1 - grow).toFixed(3); if (glow) glow.style.opacity = (1 - grow * .9).toFixed(3);
      if (sec._onFrame) sec._onFrame(L.x, L.y, R0 * sc, grow, t);
    }
    size();
    resizeFns.push(size);

    var raf = 0, running = false;
    function frame(now) {
      var t = now / 1000;
      var idle = !L.user || (now - L.last > 3400);
      if (idle) {
        var p = homeXY();
        L.tx = p[0] + Ws * (mobile ? .2 : .16) * wan * Math.sin(t * .31);
        L.ty = p[1] + Hs * (mobile ? .09 : .14) * wan * Math.sin(t * .43 + 1.2);
      }
      L.x += (L.tx - L.x) * .085; L.y += (L.ty - L.y) * .085;
      paint(t);
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (!running && !RM) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function move(x, y) { var b = stage.getBoundingClientRect(); L.tx = x - b.left; L.ty = y - b.top; L.user = true; L.last = performance.now(); }
    if (!RM) {
      on(stage, 'pointermove', function (e) { if (e.pointerType === 'mouse') move(e.clientX, e.clientY); });
      on(stage, 'pointerleave', function (e) { if (e.pointerType === 'mouse') L.user = false; });
      on(stage, 'touchstart', function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
      on(stage, 'touchmove', function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
      if ('IntersectionObserver' in W) {
        new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); }); }).observe(stage);
      } else start();
    } else {
      var p0 = homeXY(); L.x = L.tx = p0[0]; L.y = L.ty = p0[1]; paint(0);
    }

    /* прокрутка: свет раскрывается, лист встаёт целиком, строки проявляются */
    if (scrollMode) {
      var apply = function () {
        var r = sec.getBoundingClientRect(), total = Math.max(1, sec.offsetHeight - Hs);
        var p = clamp(-r.top / total, 0, 1);
        var c = seg(p, 0, .18);
        if (copy) { copy.style.opacity = (1 - c).toFixed(3); copy.style.transform = 'translateY(' + (-46 * c).toFixed(1) + 'px)'; copy.style.visibility = c >= 1 ? 'hidden' : ''; }
        if (hint) hint.style.opacity = (1 - seg(p, 0, .08)).toFixed(3);
        var g = seg(p, .04, .4); grow = g * g;
        if (docEl) {
          var e = easeInOut(seg(p, .32, .58)), s = mobile ? 1 : cover + (1 - cover) * e;
          var up = mobile ? 0 : -.055 * Hs * e;
          docEl.style.transform = 'translate(-50%,-50%) translateY(' + up.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
          docEl.style.setProperty('--dim', (1 - .68 * seg(p, .44, .64)).toFixed(3));
        }
        for (var i = 0; i < lines.length; i++) {
          var a = .5 + i * .027, q = seg(p, a, a + .07), li = lines[i];
          li.style.opacity = q.toFixed(3);
          li.style.visibility = q > 0 ? 'visible' : 'hidden';
          li.style.clipPath = 'inset(0 ' + (100 - 100 * q).toFixed(1) + '% 0 0)';
        }
        if (found) {
          var f = seg(p, .87, .95);
          found.style.opacity = f.toFixed(3); found.style.visibility = f > 0 ? 'visible' : 'hidden';
          found.style.transform = 'translate(-50%,' + (18 * (1 - f)).toFixed(1) + 'px)';
        }
        if (!running) paint(performance.now() / 1000);
      };
      scrollFns.push(apply); apply();
    }
    return L;
  }
  var heroLamp = null;
  $$('[data-lamp]').forEach(function (s, i) { var L = initLamp(s); if (i === 0) heroLamp = s; });

  /* мягкий свет лампы над всей страницей — только мышь, только вне первого экрана */
  (function () {
    var lamp = $('.page-lamp');
    if (!lamp || !FINE || RM) return;
    var mx = -999, my = -999, pend = false, heroIn = true;
    on(W, 'pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; lamp.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)'; }); }
    }, { passive: true });
    if (heroLamp && 'IntersectionObserver' in W) {
      new IntersectionObserver(function (es) { heroIn = es[0].isIntersecting; lamp.classList.toggle('on', !heroIn); }, { threshold: .02 }).observe($('.stage', heroLamp));
    } else lamp.classList.add('on');
  })();

  /* =====================================================================
     Вкладки (документы, отчёты)
     ===================================================================== */
  function tabs(list, onChange) {
    var ts = $$('[role="tab"]', list);
    function sel(i, focus) {
      ts.forEach(function (t, k) {
        var on_ = k === i;
        t.setAttribute('aria-selected', on_ ? 'true' : 'false');
        t.tabIndex = on_ ? 0 : -1;
        var p = d.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = !on_;
      });
      if (focus) ts[i].focus();
      if (onChange) onChange(i);
    }
    ts.forEach(function (t, i) {
      on(t, 'click', function () { sel(i); });
      on(t, 'keydown', function (e) {
        var k = e.key, n = ts.length;
        if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); sel((i + 1) % n, true); }
        else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); sel((i - 1 + n) % n, true); }
        else if (k === 'Home') { e.preventDefault(); sel(0, true); }
        else if (k === 'End') { e.preventDefault(); sel(n - 1, true); }
      });
    });
    return sel;
  }
  $$('.doc-tabs').forEach(function (l) { tabs(l); });

  /* =====================================================================
     Лупа-лампа над документом: под светом — расшифровка
     ===================================================================== */
  $$('.lens-doc').forEach(function (doc) {
    var x = parseFloat(doc.style.getPropertyValue('--lx')) || 50, y = parseFloat(doc.style.getPropertyValue('--ly')) || 30;
    var pend = false, nx = x, ny = y;
    function put() { pend = false; x = nx; y = ny; doc.style.setProperty('--lx', x.toFixed(2) + '%'); doc.style.setProperty('--ly', y.toFixed(2) + '%'); }
    function setPos(cx, cy) {
      var r = doc.getBoundingClientRect();
      nx = clamp((cx - r.left) / r.width * 100, 0, 100); ny = clamp((cy - r.top) / r.height * 100, 0, 100);
      if (!pend) { pend = true; requestAnimationFrame(put); }
    }
    on(doc, 'pointermove', function (e) { if (e.pointerType === 'mouse') setPos(e.clientX, e.clientY); });
    on(doc, 'pointerdown', function (e) { if (e.pointerType !== 'mouse') setPos(e.clientX, e.clientY); });
    on(doc, 'touchmove', function (e) { var t = e.touches[0]; if (t) setPos(t.clientX, t.clientY); }, { passive: true });
    on(doc, 'keydown', function (e) {
      var st = 4, k = e.key;
      if (k === 'ArrowLeft') nx = x - st; else if (k === 'ArrowRight') nx = x + st;
      else if (k === 'ArrowUp') ny = y - st; else if (k === 'ArrowDown') ny = y + st; else return;
      e.preventDefault(); nx = clamp(nx, 0, 100); ny = clamp(ny, 0, 100); put();
    });
    var modes = doc.parentNode.querySelector('.lens-modes');
    if (modes) $$('input', modes).forEach(function (r) {
      on(r, 'change', function () { if (r.checked) doc.setAttribute('data-mode', r.value); });
    });
  });

  /* =====================================================================
     Дело Зудилова: поиск фамилии
     ===================================================================== */
  (function () {
    var input = $('#zsearch'), opis = $('#zopis'), hits = $('#zhits'), line = $('#zfound'), nohit = $('#znohit');
    if (!input || !opis) return;
    var initial = line.innerHTML;
    var items = [], village = '', leaf = '40';
    $$('#zopis > *').forEach(function (el) {
      if (el.classList.contains('leafmark')) { leaf = el.getAttribute('data-leaf'); return; }
      if (el.tagName === 'H4') { village = el.textContent; return; }
      if (el.tagName === 'P') items.push({ text: el.textContent, village: village, leaf: leaf });
    });
    function norm(s) { return s.toLowerCase().replace(/ё/g, 'е'); }
    function find(q) {
      q = q.trim();
      hits.innerHTML = ''; nohit.hidden = true;
      $$('.chips button').forEach(function (b) { b.setAttribute('aria-pressed', norm(b.textContent) === norm(q) ? 'true' : 'false'); });
      if (q.length < 2) { line.innerHTML = initial; return; }
      /* по основе слова: «Быков» найдёт и «Быкова», «Казанцев» — и «Казанцов» */
      var stem = norm(q).replace(/(ова|ева|ёва|ина|ова|ов|ев|ин|ын|ой|ий|ая|ых|их)$/, '');
      if (stem.length < 3) stem = norm(q);
      var alt = stem.replace(/ев$/, 'ов');
      var count = 0, out = [], leaves = {};
      items.forEach(function (it) {
        var low = norm(it.text), t = it.text, html = '', last = 0, found = false;
        var re = new RegExp('(^|[^а-яa-z])(' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'g');
        var m;
        while ((m = re.exec(low))) {
          var s = m.index + m[1].length, e = s + m[2].length;
          while (e < t.length && /[а-яёa-z]/i.test(t[e])) e++;
          html += esc(t.slice(last, s)) + '<mark>' + esc(t.slice(s, e)) + '</mark>';
          last = e; count++; found = true; re.lastIndex = e;
        }
        if (!found) return;
        html += esc(t.slice(last));
        leaves[it.leaf] = 1;
        out.push('<li><span class="where">' + esc(it.village || 'Начало описи') + ' · л. ' + it.leaf + '</span><p>' + html + '</p></li>');
      });
      if (!count) {
        line.innerHTML = 'По&nbsp;запросу «' + esc(q) + '» ничего не&nbsp;нашлось.';
        var a = $('a', nohit); if (a) a.setAttribute('data-prefill', 'Хочу проверить фамилию: ' + q + '. ');
        nohit.hidden = false; return;
      }
      var lv = Object.keys(leaves).map(function (k) { return 'л.&nbsp;' + k; }).join(', ');
      line.innerHTML = 'Нашлось: <b>' + count + '</b> ' + plural(count, 'упоминание', 'упоминания', 'упоминаний') + ' · ' + lv;
      hits.innerHTML = out.join('');
    }
    var t0 = 0;
    on(input, 'input', function () { clearTimeout(t0); t0 = setTimeout(function () { find(input.value); }, 220); });
    on(input, 'search', function () { find(input.value); });
    $$('.chips button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); on(b, 'click', function () { input.value = b.textContent; find(input.value); }); });
    if (location.hash === '#poisk') setTimeout(function () { input.focus({ preventScroll: true }); }, 200);
  })();
  function plural(n, one, few, many) { var a = n % 10, b = n % 100; if (a === 1 && b !== 11) return one; if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few; return many; }

  /* =====================================================================
     Мельница на Ашлыке: бегунок лет между планами 1848 и 1868
     ===================================================================== */
  (function () {
    var r = $('#millRange'), plans = $('#plans'), yearEl = $('#millYear');
    if (!r || !plans) return;
    var steps = $$('.mill-steps li');
    function upd() {
      var v = +r.value, t = (v - 1848) / 20;
      plans.style.setProperty('--t', t.toFixed(3));
      r.style.setProperty('--fill', (t * 100).toFixed(1) + '%');
      if (yearEl) yearEl.textContent = v;
      r.setAttribute('aria-valuetext', v + ' год');
      steps.forEach(function (s) { var at = +s.getAttribute('data-at'); s.classList.toggle('dim', at === 0 ? t > .5 : t <= .5); });
    }
    on(r, 'input', upd); upd();
  })();

  /* ---------- карточки Красного Креста: выбранная выходит на свет ---------- */
  (function () {
    var fan = $('#fan'); if (!fan) return;
    var bs = $$('button', fan);
    bs.forEach(function (b) {
      b.setAttribute('aria-pressed', b.classList.contains('is-up') ? 'true' : 'false');
      on(b, 'click', function () { bs.forEach(function (x) { x.classList.toggle('is-up', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); });
    });
  })();

  /* =====================================================================
     Ящик описи: листы проезжают под лампой
     ===================================================================== */
  $$('.drawer').forEach(function (dr) {
    var track = $('.track', dr), figs = $$('figure', track), nav = $$('.track-nav button', dr);
    if (!track) return;
    var pinned = false, dist = 0;
    function lit() {
      var cx = W.innerWidth / 2;
      figs.forEach(function (f) {
        var r = f.getBoundingClientRect(), dd = Math.abs(r.left + r.width / 2 - cx) / (W.innerWidth * .5);
        f.style.setProperty('--lit', clamp(1 - dd * dd * 1.1, .05, 1).toFixed(3));
      });
    }
    function layout() {
      var want = dr.hasAttribute('data-pin') && !RM && W.innerWidth >= 900;
      dr.classList.toggle('is-pinned', want); pinned = want;
      if (want) {
        track.style.transform = '';
        dist = Math.max(0, track.scrollWidth - W.innerWidth);
        dr.style.height = (dist + W.innerHeight) + 'px';
      } else { dr.style.height = ''; track.style.transform = ''; }
      move();
    }
    function move() {
      if (pinned) {
        var r = dr.getBoundingClientRect(), total = Math.max(1, dr.offsetHeight - W.innerHeight);
        var p = clamp(-r.top / total, 0, 1);
        track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      }
      lit();
    }
    on(track, 'scroll', lit, { passive: true });
    nav.forEach(function (b) {
      on(b, 'click', function () { track.scrollBy({ left: (+b.getAttribute('data-dir')) * Math.min(520, track.clientWidth * .8), behavior: RM ? 'auto' : 'smooth' }); });
    });
    scrollFns.push(move); resizeFns.push(layout);
    if (d.readyState === 'complete') layout(); else on(W, 'load', layout);
    layout();
  });

  /* =====================================================================
     Отчёт-книга: развороты двух отчётов
     ===================================================================== */
  (function () {
    var root = $('#bookRoot'); if (!root) return;
    var reports = $$('.book-report', root), ctrl = $('#bookCtrl'), pos = $('#bookPos'), tEl = $('#bookTitle'), xEl = $('#bookText');
    var cur = 0, idx = [];
    reports.forEach(function () { idx.push(0); });
    function show() {
      var rep = reports[cur], book = $('.book', rep), sp = $$('.book-spread', rep), i = idx[cur], s = sp[i];
      sp.forEach(function (x, k) { x.classList.toggle('is-on', k === i); });
      book.classList.toggle('is-cover', s.getAttribute('data-kind') === 'cover');
      book.classList.toggle('is-end', s.getAttribute('data-kind') === 'end');
      if (tEl) tEl.textContent = s.getAttribute('data-title');
      if (xEl) xEl.textContent = s.getAttribute('data-text');
      if (pos) pos.innerHTML = 'Разворот ' + (i + 1) + ' из ' + sp.length + '<span class="book-pages-n">' + s.getAttribute('data-pages') + '</span>';
      var bs = $$('button', ctrl); bs[0].disabled = i === 0; bs[1].disabled = i === sp.length - 1;
    }
    function go(dir) {
      var n = $$('.book-spread', reports[cur]).length;
      idx[cur] = clamp(idx[cur] + dir, 0, n - 1); show();
    }
    if (ctrl) { ctrl.hidden = false; $$('button', ctrl).forEach(function (b) { on(b, 'click', function () { go(+b.getAttribute('data-dir')); }); }); }
    var tl = $('.book-tabs', root); if (tl) tabs(tl, function (i) { cur = i; show(); });
    /* листать пальцем */
    reports.forEach(function (rep) {
      var bk = $('.book', rep), sx = 0, sy = 0;
      on(bk, 'touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
      on(bk, 'touchend', function (e) { var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1); }, { passive: true });
      /* страницу можно открыть крупно */
      $$('.book-page img', rep).forEach(function (img) {
        img.style.cursor = 'zoom-in';
        on(img, 'click', function () {
          var ss = (img.getAttribute('srcset') || '').split(',').pop().trim().split(' ')[0] || img.src;
          var al = img.getAttribute('alt') || '', dot = al.indexOf('. ');
          openViewer(ss, dot > 0 ? al.slice(0, dot) : al, dot > 0 ? al.slice(dot + 2) : '');
        });
      });
    });
    show();
  })();

  /* =====================================================================
     Этапы: свет идёт вниз
     ===================================================================== */
  (function () {
    var list = $('#steps'); if (!list || RM) return;
    var items = $$('li', list);
    function upd() {
      var line = W.innerHeight * .62, n = 0;
      items.forEach(function (li) { var lit_ = li.getBoundingClientRect().top < line; li.classList.toggle('is-lit', lit_); if (lit_) n++; });
      var r = list.getBoundingClientRect();
      list.style.setProperty('--beam', clamp((line - r.top) / r.height, 0, 1).toFixed(3));
    }
    scrollFns.push(upd); upd();
  })();

  /* =====================================================================
     Цены: Россия ₽ / Другая страна €
     ===================================================================== */
  (function () {
    var sec = $('#ceny'); if (!sec || !$('input[name="cur"]', sec)) return;
    function set(v, save) {
      sec.setAttribute('data-cur', v);
      $$('input[name="cur"]', sec).forEach(function (r) { r.checked = r.value === v; });
      $$('[data-rub]', sec).forEach(function (e) { e.hidden = v !== 'rub'; });
      $$('[data-eur]', sec).forEach(function (e) { e.hidden = v !== 'eur'; });
      $$('[data-cur-show]', sec).forEach(function (e) { e.hidden = e.getAttribute('data-cur-show') !== v; });
      if (save) store('istok_cur', v);
    }
    $$('input[name="cur"]', sec).forEach(function (r) { on(r, 'change', function () { if (r.checked) set(r.value, true); }); });
    $$('[data-set-cur]').forEach(function (a) { on(a, 'click', function () { set(a.getAttribute('data-set-cur'), true); }); });
    var saved = store('istok_cur'); if (saved === 'eur' || saved === 'rub') set(saved);
  })();

  /* ---------- предзаполнение заявки из ссылок ---------- */
  on(d, 'click', function (e) {
    var a = e.target.closest && e.target.closest('[data-prefill]'); if (!a) return;
    var ta = $('#f-family'); if (!ta) return;
    var pre = a.getAttribute('data-prefill');
    if (!ta.value.trim() || ta.getAttribute('data-pre') === ta.value) { ta.value = pre; ta.setAttribute('data-pre', pre); }
  });

  /* =====================================================================
     Заявка: сервера в предпросмотре нет — честно показываем текст для Telegram
     ===================================================================== */
  (function () {
    var form = $('#leadForm'); if (!form) return;
    var fb = $('#leadFallback'), ta = $('#leadText'), err = $('#f-err'), copyB = $('#leadCopy');
    function bad(id, on_) { var f = d.getElementById(id); if (f) f.closest('.field') && f.closest('.field').classList.toggle('is-bad', on_); if (f) f.setAttribute('aria-invalid', on_ ? 'true' : 'false'); }
    on(form, 'submit', function (e) {
      e.preventDefault();
      var name = form.name.value.trim(), contact = form.contact.value.trim(), fam = form.family.value.trim(), ok = form.consent.checked;
      var msgs = [];
      bad('f-name', !name); bad('f-contact', !contact);
      if (!name) msgs.push('впишите, как вас зовут');
      if (!contact) msgs.push('оставьте телефон или @telegram');
      if (!ok) msgs.push('отметьте согласие на обработку данных');
      if (msgs.length) {
        err.textContent = 'Чтобы отправить заявку, ' + msgs.join(', ') + '.'; err.hidden = false;
        var first = !name ? form.name : !contact ? form.contact : form.consent; first.focus();
        return;
      }
      err.hidden = true;
      var txt = 'Здравствуйте! Заявка на бесплатную оценку с сайта «Исток».\n' +
        'Имя: ' + name + '\n' + 'Как связаться: ' + contact + '\n' +
        (fam ? 'Что известно о семье: ' + fam + '\n' : '') +
        'Согласие на обработку персональных данных: да';
      ta.value = txt;
      form.hidden = true; fb.hidden = false; fb.focus({ preventScroll: true });
      fb.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' });
    });
    on(copyB, 'click', function () {
      copyText(ta.value, function (ok) {
        $('span', copyB).textContent = ok ? 'Скопировано' : 'Выделите текст и скопируйте';
        if (!ok) { ta.focus(); ta.setSelectionRange(0, ta.value.length); }
        else toast('Текст заявки скопирован — вставьте его в чат Telegram.');
      });
    });
    on($('#leadBack'), 'click', function () { fb.hidden = true; form.hidden = false; $('span', copyB).textContent = 'Скопировать'; form.name.focus(); });
  })();

  /* =====================================================================
     Просмотр документа крупно
     ===================================================================== */
  var viewer = $('#viewer');
  function openViewer(src, cap, ref) {
    if (!viewer || typeof viewer.showModal !== 'function') { W.open(src, '_blank', 'noopener'); return; }
    var img = $('img', viewer), fc = $('figcaption', viewer);
    if (!img) { img = d.createElement('img'); fc.parentNode.insertBefore(img, fc); }
    img.src = src; img.alt = cap || '';
    fc.innerHTML = '<b>' + esc(cap || '') + '</b>' + (ref ? esc(ref) : '');
    viewer.showModal();
  }
  if (viewer) {
    on($('[data-close]', viewer), 'click', function () { viewer.close(); });
    on(viewer, 'click', function (e) { if (e.target === viewer) viewer.close(); });
    on(viewer, 'close', function () { $('img', viewer).removeAttribute('src'); });
  }
  on(d, 'click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-view]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    openViewer(a.getAttribute('href'), a.getAttribute('data-cap'), a.getAttribute('data-ref'));
  });

  /* =====================================================================
     ОТКРЫТКА: бонус, живой сертификат, заказ через Telegram
     ===================================================================== */
  (function () {
    var page = $('body.svet-gift'); if (!page) return;
    try { if (!sessionStorage.getItem('istok_utm') && !/[?&]utm_/.test(location.search)) sessionStorage.setItem('istok_utm', JSON.stringify({ utm_campaign: 'srbija' })); } catch (e) {}

    /* дней до Нового года */
    var now = new Date(), ny = new Date(now.getFullYear() + 1, 0, 1), days = Math.ceil((ny - now) / 864e5);
    $$('[data-days]').forEach(function (el) {
      if (days <= 45) { el.innerHTML = 'До&nbsp;Нового года — <b>' + days + '</b>&nbsp;' + plural(days, 'день', 'дня', 'дней'); el.hidden = false; }
    });

    /* бонус для читателей канала: ?b=10 | card | meet; без b, но с utm_source=serbia — открытка */
    var BONUS = {
      '10': 'скидка 10&nbsp;% на&nbsp;любой пакет',
      'card': 'печатная открытка-сертификат с&nbsp;доставкой по&nbsp;Сербии в&nbsp;подарок',
      'meet': 'личная встреча: покажем настоящий отчёт-книгу'
    };
    var bonus = null;
    try {
      var qs = new URLSearchParams(location.search);
      bonus = BONUS[qs.get('b')] || (/serbia/i.test(qs.get('utm_source') || '') ? BONUS.card : null);
    } catch (e) {}
    if (bonus) {
      $$('[data-promo]').forEach(function (el) {
        var t = $('[data-promo-text]', el) || el;
        t.innerHTML = 'Для читателей «Сербия — LIVE»: по&nbsp;слову <b>СЕРБИЯ</b> — ' + bonus;
        el.hidden = false;
      });
    }
    var bonusPlain = bonus ? bonus.replace(/&nbsp;/g, ' ') : '';

    /* конструктор сертификата */
    var PKG = {
      first: ['Первый шаг', '390 €', 'Исследование «Первый шаг» · 2–3 поколения'],
      line: ['Линия', '790 €', 'Исследование «Линия» · 4–6 поколений'],
      rod: ['Род', '1 290 €', 'Исследование «Род» · 5–7 поколений и древо'],
      card: ['Подарочная карта', '', '']
    };
    var inFor = $('#inFor'), inFrom = $('#inFrom'), sums = $('#cardSums');
    var cFor = $$('[data-out="for"]'), cFrom = $$('[data-out="from"]'), cPkg = $$('[data-out="pkg"]');
    var pickName = $('#pickName'), pickPrice = $('#pickPrice'), note = $('#orderNote');
    var sum = 250, touched = false;
    function pkg() { var r = $('input[name="pkg"]:checked'); return r ? r.value : 'line'; }
    function forText() { return ((inFor && inFor.value) || '').trim() || 'мамы и папы'; }
    function render() {
      var f = forText(), cls = f.length > 28 ? 'xlong' : f.length > 17 ? 'long' : '';
      cFor.forEach(function (el) { el.textContent = f; el.className = cls; });
      var fr = ((inFrom && inFrom.value) || '').trim();
      cFrom.forEach(function (el) { el.textContent = fr ? 'от ' + fr : 'с любовью'; });
      var k = pkg();
      if (sums) sums.hidden = k !== 'card';
      var pk = k === 'card' ? 'Подарочная карта · ' + sum + ' € на любое исследование' : PKG[k][2];
      cPkg.forEach(function (el) { el.textContent = pk; });
      if (pickName) pickName.textContent = PKG[k][0];
      if (pickPrice) pickPrice.textContent = k === 'card' ? sum + ' €' : 'от ' + PKG[k][1];
    }
    function setPkg(k) { var r = $('input[name="pkg"][value="' + k + '"]'); if (r) { r.checked = true; touched = true; render(); } }
    function tailMsg() { return (bonusPlain ? '\nБонус для читателей «Сербия — LIVE»: ' + bonusPlain + '.' : '') + '\nКодовое слово: СЕРБИЯ'; }
    function orderMsg() {
      var tail = tailMsg();
      if (!touched) return 'Здравствуйте! Хочу подарить сертификат «История вашего рода». Подскажите, какой пакет подойдёт.' + tail;
      var k = pkg(), fr = ((inFrom && inFrom.value) || '').trim();
      var what = k === 'card' ? 'подарочная карта на ' + sum + ' €' : '«' + PKG[k][0] + '» (от ' + PKG[k][1] + ')';
      return 'Здравствуйте! Хочу подарочный сертификат «История вашего рода».\nКому: для ' + forText() + (fr ? '\nОт кого: ' + fr : '') + '\nПакет: ' + what + tail;
    }
    var sheet = $('#ordSheet'), sheetText = $('#ordText'), sheetCopy = $('#ordCopy');
    function showSheet(msg) {
      if (!sheet || typeof sheet.showModal !== 'function') { location.href = TG; return; }
      sheetText.value = msg; $('span', sheetCopy).textContent = 'Скопировать';
      sheet.showModal(); sheetText.focus(); sheetText.setSelectionRange(0, msg.length);
    }
    if (sheet) {
      on($('[data-close]', sheet), 'click', function () { sheet.close(); });
      on(sheet, 'click', function (e) { if (e.target === sheet) sheet.close(); });
      on(sheetCopy, 'click', function () {
        sheetText.focus(); sheetText.setSelectionRange(0, sheetText.value.length);
        copyText(sheetText.value, function (ok) { $('span', sheetCopy).textContent = ok ? 'Скопировано' : 'Выделите текст и скопируйте'; });
      });
    }
    function order(custom) {
      var msg = custom ? custom + tailMsg() : orderMsg();
      copyText(msg, function (ok) {
        if (!ok) { showSheet(msg); return; }
        if (note) { note.textContent = 'Текст заказа скопирован — вставьте его в чат Telegram.'; note.className = 'order-note ok'; }
        toast('Текст заказа скопирован. Открываем Telegram — вставьте текст в чат.');
        setTimeout(function () { location.href = TG; }, 900);
      });
    }
    if (inFor) {
      var touch = function () { touched = true; render(); };
      on(inFor, 'input', touch); on(inFrom, 'input', touch);
      $$('input[name="pkg"]').forEach(function (r) { on(r, 'change', touch); });
      if (sums) $$('button', sums).forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-sum') === String(sum) ? 'true' : 'false');
        on(b, 'click', function () {
          $$('button', sums).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          sum = +b.getAttribute('data-sum'); touch();
        });
      });
      on($('#orderBtn'), 'click', function () { touched = true; order(); });
      render();
    }
    $$('[data-pick]').forEach(function (a) { on(a, 'click', function () { setPkg(a.getAttribute('data-pick')); }); });
    /* все ссылки на Telegram на этой странице идут через заказ */
    on(d, 'click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href*="t.me/"]');
      if (!a || a.hasAttribute('data-direct')) return;
      e.preventDefault();
      var k = a.getAttribute('data-pkg'); if (k) setPkg(k);
      order(a.getAttribute('data-msg'));
    });

    /* пылинки в луче лампы — под Новый год они похожи на снег */
    var hero = $('[data-lamp]'), cv = $('.motes', hero || d);
    /* сертификат на первом экране: темнеет, когда лампу уводят от него */
    var hc = $('.hero-cert', hero || d), hcx = 0, hcy = 0, shade = -1;
    function hcPos() {
      if (!hc || !hero) return;
      var sb = $('.stage', hero).getBoundingClientRect(), r = hc.getBoundingClientRect();
      hcx = r.left - sb.left + r.width / 2; hcy = r.top - sb.top + r.height / 2;
    }
    function hcShade(lx, ly, R) {
      if (!hc) return;
      var dist = Math.sqrt((lx - hcx) * (lx - hcx) + (ly - hcy) * (ly - hcy));
      var v = Math.round(clamp((dist - R * .45) / (R * 1.3), 0, 1) * 70) / 100;
      if (v !== shade) { shade = v; hc.style.setProperty('--shade', v); }
    }
    hcPos(); resizeFns.push(hcPos);
    if (!hero || !cv || RM || !cv.getContext) return;
    var ctx = cv.getContext('2d'), dpr = Math.min(W.devicePixelRatio || 1, 2), Wc = 0, Hc = 0, ps = [];
    function sz() { Wc = cv.clientWidth; Hc = cv.clientHeight; cv.width = Wc * dpr; cv.height = Hc * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function mk(y) { return { x: Math.random() * Wc, y: y == null ? Math.random() * Hc : y, r: Math.random() * 1.6 + .5, s: Math.random() * .35 + .12, w: Math.random() * 1.1 + .3, p: Math.random() * 6.28, a: Math.random() * .55 + .35 }; }
    sz(); resizeFns.push(sz);
    var N = Wc < 700 ? 70 : 140; for (var i = 0; i < N; i++) ps.push(mk());
    hero._onFrame = function (lx, ly, R, grow) {
      hcShade(lx, ly, R);
      ctx.clearRect(0, 0, Wc, Hc);
      var R2 = R * 1.15;
      for (var i = 0; i < ps.length; i++) {
        var f = ps[i]; f.y += f.s; f.p += .012; f.x += Math.sin(f.p) * f.w * .25;
        if (f.y > Hc + 4) ps[i] = f = mk(-4);
        var dx = f.x - lx, dy = f.y - ly, dist = Math.sqrt(dx * dx + dy * dy);
        var lit_ = clamp(1 - dist / R2, 0, 1); if (lit_ <= 0) continue;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fillStyle = 'rgba(255,226,170,' + (f.a * lit_).toFixed(3) + ')'; ctx.fill();
      }
    };
  })();
})();
