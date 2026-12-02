/* =====================================================================
   «Исток» — мир «Камера в прошлое». Общий скрипт главной и открытки.
   Без библиотек. Движение — только transform и opacity.
   ===================================================================== */
(function () {
  'use strict';
  window.__kamera = true;

  var doc = document, root = doc.documentElement;
  var TG = 'https://t.me/+79220089761';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ---------- сообщения и копирование ---------- */
  var toastEl = $('#toast'), toastT = 0;
  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3800);
  }
  function copyText(s, cb) {
    var legacy = function () {
      var ok = false;
      try {
        var t = doc.createElement('textarea');
        t.value = s; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.top = '0'; t.style.left = '0'; t.style.opacity = '0';
        doc.body.appendChild(t); t.select(); t.setSelectionRange(0, s.length);
        ok = doc.execCommand('copy');
        doc.body.removeChild(t);
      } catch (e) { ok = false; }
      cb(!!ok);
    };
    try {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(function () { cb(true); }, legacy);
      else legacy();
    } catch (e) { legacy(); }
  }

  /* ---------- меню на телефоне ---------- */
  (function () {
    var btn = $('.hd__menu'), menu = $('#menu');
    if (!btn || !menu) return;
    function open() { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); doc.body.style.overflow = 'hidden'; var f = $('nav a', menu); if (f) f.focus(); }
    function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); doc.body.style.overflow = ''; }
    btn.addEventListener('click', open);
    $$('[data-close]', menu).forEach(function (a) { a.addEventListener('click', function () { close(); if (a.tagName === 'BUTTON') btn.focus(); }); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });
  })();

  /* ---------- нижняя панель под большой палец ---------- */
  (function () {
    var bar = $('#thumb');
    if (!bar) return;
    var form = $('#zayavka') || $('#sertifikat'), formIn = false, lim = -1, a = 0, b = 0;
    /* во время спуска панель не нужна: внизу сцены — подписи к кадрам */
    function calc() {
      var d = $('[data-descent]'), h = window.innerHeight;
      lim = h * .7; a = b = 0;
      if (d && root.classList.contains('cine')) { a = d.offsetTop - h * .5; b = d.offsetTop + d.offsetHeight - h * .9; }
    }
    function upd() {
      if (lim < 0) calc();
      var y = window.scrollY;
      bar.classList.toggle('is-on', y > lim && !(y > a && y < b) && !formIn);
    }
    window.addEventListener('resize', function () { lim = -1; upd(); });
    window.addEventListener('load', function () { lim = -1; upd(); });
    if (form && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { formIn = es[0].isIntersecting; upd(); }, { threshold: .15 }).observe(form);
    }
    window.addEventListener('scroll', upd, { passive: true });
    upd();
  })();

  /* =====================================================================
     КАМЕРА. Каждый кадр — подобие (масштаб + поворот + сдвиг) предыдущего.
     Камера в промежутке между кадрами i и i+1 вращается и приближается
     вокруг неподвижной точки этого подобия — получается «спираль внутрь».
     Комплексные числа: [x, y].
     ===================================================================== */
  function cm(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
  function ca(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function cs(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function cd(a, b) { var d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
  function cpol(s, a) { return [s * Math.cos(a), s * Math.sin(a)]; }
  function cabs(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1]); }
  function carg(a) { return Math.atan2(a[1], a[0]); }
  var DEG = Math.PI / 180;

  function initDescent(sec) {
    if (!root.classList.contains('cine')) return;
    var stage = $('.descent__stage', sec), box = $('.descent__layers', sec);
    var heroBook = $('[data-hero-book]', sec), hero = $('.hero', sec);
    var frames = $$('.frame', sec);
    var yr = $('.yr', sec), yrN = yr && $('.yr__n', yr), yrPre = yr && $('.yr__pre', yr);
    var rail = $('.rail', sec), railFill = rail && $('.rail__fill', rail);
    var bars = $$('.bars i', sec), scrim = $('.scrim', sec), hint = $('.hint', sec), skip = $('.skip', sec);
    var mob = false;

    /* слои */
    var nodes = [], fin = null;
    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function mk(el, d, cap) {
      return {
        el: el, cap: cap, w0: num(d.w, 1), h0: num(d.h, 1), year: d.year || '', about: !!d.about,
        nx: num(d.nextX, .5), ny: num(d.nextY, .5), nw: num(d.nextW, 0), nh: num(d.nextH, 0), nr: num(d.nextRot, 0), seam: !!d.nextSeam,
        fx: num(d.fx, .5), fy: num(d.fy, .5), zoom: num(d.zoom, 4)
      };
    }
    if (heroBook) {
      var src = $('[data-w]', heroBook), clone = src.cloneNode(true);
      clone.classList.add('lay'); clone.setAttribute('aria-hidden', 'true');
      $$('img', clone).forEach(function (im) { im.removeAttribute('fetchpriority'); im.alt = ''; });
      box.appendChild(clone);
      var hcap = $('.cap', heroBook);
      if (hcap) stage.appendChild(hcap);
      nodes.push({ virtual: true, year: src.getAttribute('data-year') || '' });
      nodes.push(mk(clone, src.dataset, hcap));
    }
    frames.forEach(function (f) {
      var el = $('.frame__doc', f); if (!el) return;
      el.classList.add('lay');
      var n = mk(el, f.dataset, $('.cap', f));
      if (f.classList.contains('frame--final')) fin = n; else nodes.push(n);
    });
    if (!nodes[0].virtual) nodes[0].first = true;
    var D = nodes.length - 1, S = D + (fin ? 1 : 0);
    sec.style.setProperty('--segs', (S + .5).toFixed(2));

    /* метки на линейке */
    var rests = [];
    nodes.forEach(function (n, k) { if (!n.virtual) rests.push({ p: k, y: n.year }); });
    if (fin) rests.push({ p: S, y: (fin.about ? '≈' : '') + fin.year });
    if (rail) rests.forEach(function (r) {
      if (!r.y) return;
      var s = doc.createElement('span'); s.textContent = r.y; s.style.top = (r.p / S * 100) + '%'; rail.appendChild(s);
    });

    var W = 0, H = 0, axis = [0, 0], seg = [], sW = [], cW = [];
    function size() {
      W = stage.clientWidth; H = stage.clientHeight; mob = W < 761;
      axis = mob ? [W / 2, H * .47] : [W * .63, H * .52];
      var BW = mob ? W - 32 : W * .5, BH = mob ? H * .5 : H * .72;
      function fit(n, bw, bh) {
        var a = n.w0 / n.h0;
        if (a > bw / bh) { n.w = bw; n.h = bw / a; } else { n.h = bh; n.w = bh * a; }
        n.el.style.width = n.w + 'px'; n.el.style.height = n.h + 'px';
        n.el.style.marginLeft = (-n.w / 2) + 'px'; n.el.style.marginTop = (-n.h / 2) + 'px';
      }
      nodes.forEach(function (n) { if (!n.virtual) fit(n, BW, BH); });
      if (fin) fit(fin, mob ? W - 24 : W * .56, mob ? H * .46 : H * .72);

      /* отрезки: r — подобие «ребёнок в координатах родителя», A — его центр */
      seg = [];
      for (var i = 0; i < D; i++) {
        var p = nodes[i], c = nodes[i + 1], r, A;
        if (p.virtual) {
          var hb = heroBook.getBoundingClientRect(), sb = stage.getBoundingClientRect();
          var hc = [hb.left - sb.left + hb.width / 2, hb.top - sb.top + hb.height / 2];
          A = cs(hc, axis);
          r = cpol(hb.width / c.w, -2 * DEG);
        } else {
          var s = p.nw ? p.nw * p.w / c.w : (p.nh ? p.nh * p.h / c.h : .3);
          A = [(p.nx - .5) * p.w, (p.ny - .5) * p.h];
          r = cpol(s, p.nr * DEG);
        }
        seg.push({ r: r, A: A, P: cd(A, cs([1, 0], r)), lr: Math.log(cabs(r)), ar: carg(r) });
      }
      /* мир: sW — масштаб, cW — центр каждого кадра в координатах первого */
      sW = [[1, 0]]; cW = [[0, 0]];
      for (var j = 0; j < D; j++) { sW.push(cm(sW[j], seg[j].r)); cW.push(ca(cW[j], cm(sW[j], seg[j].A))); }
      tgt = cur = target();
      render(cur);
    }

    function put(n, T, K, o) {
      var el = n.el;
      if (o <= .002) { if (n.vis !== false) { el.style.visibility = 'hidden'; el.style.opacity = '0'; n.vis = false; } return; }
      var k = cabs(K), a = carg(K) / DEG;
      el.style.visibility = 'visible'; n.vis = true;
      el.style.opacity = o.toFixed(3);
      el.style.transform = 'translate3d(' + (axis[0] - W / 2 + T[0]).toFixed(1) + 'px,' + (axis[1] - H / 2 + T[1]).toFixed(1) + 'px,0) rotate(' + a.toFixed(2) + 'deg) scale(' + k.toFixed(4) + ')';
    }
    function hide(n) { if (n && !n.virtual && n.vis !== false) { n.el.style.visibility = 'hidden'; n.el.style.opacity = '0'; n.vis = false; } }
    function dwell(t) { return sstep(.1, .9, t); }

    var lastYear = '';
    function render(p) {
      var i, t, te, k, n;
      if (p <= D || !fin) {
        var pp = clamp(p, 0, D);
        i = Math.min(Math.floor(pp), D - 1); t = pp - i; te = dwell(t);
        if (D === 0) { i = 0; te = 0; }
        var sg = seg[i], q = sg ? cpol(Math.exp(-sg.lr * te), -sg.ar * te) : [1, 0];
        for (k = 0; k < nodes.length; k++) {
          n = nodes[k];
          if (n.virtual) continue;
          if (k < i || k > i + 1) { hide(n); continue; }
          var K = cm(q, cd(sW[k], sW[i]));
          var T = sg ? ca(cm(q, cs(cd(cs(cW[k], cW[i]), sW[i]), sg.P)), sg.P) : [0, 0];
          var o = 1;
          if (k === i + 1) o = nodes[i].seam || nodes[i].virtual ? 1 : sstep(.06, .46, te);
          if (k === i && !n.virtual && i < D) o = 1 - sstep(.6, .96, te) * (nodes[i].seam ? .94 : 1);
          if (k === i && t === 0) o = 1;
          put(n, T, K, o);
        }
        if (fin) hide(fin);
        var y0 = +(nodes[i].year || nodes[i + 1 >= nodes.length ? i : i + 1].year), y1 = +(nodes[Math.min(i + 1, D)].year || y0);
        setYear(Math.round(y0 + (y1 - y0) * te), 0);
      } else {
        t = clamp(p - D, 0, 1);
        var last = nodes[D];
        for (k = 0; k < D; k++) hide(nodes[k]);
        var z = 1 + 1.6 * sstep(0, .7, t);
        put(last, [0, 0], [z, 0], 1 - sstep(.08, .5, t));
        var e2 = sstep(.32, 1, t), kz = Math.exp(Math.log(fin.zoom) * (1 - e2));
        var focus = [(fin.fx - .5) * fin.w, (fin.fy - .5) * fin.h];
        put(fin, [-focus[0] * kz * (1 - e2), -focus[1] * kz * (1 - e2)], [kz, 0], sstep(.14, .46, t));
        var ya = +last.year, yb = +fin.year;
        if (fin.year) setYear(Math.round(ya + (yb - ya) * sstep(0, .5, t)), fin.about ? sstep(.42, .7, t) : 0);
        else setYear(+last.year, 0, 1 - sstep(.05, .35, t));
      }

      /* подписи */
      var all = nodes.map(function (nn, kk) { return { n: nn, r: kk }; }).filter(function (x) { return !x.n.virtual; });
      if (fin) all.push({ n: fin, r: S });
      all.forEach(function (x) {
        var c = x.n.cap; if (!c) return;
        var d = p - x.r, o = clamp(1 - Math.abs(d) / .34, 0, 1);
        if (x.r === S && p >= S) o = 1;
        if (o <= 0) { if (c.vo !== 0) { c.style.opacity = '0'; c.style.visibility = 'hidden'; c.classList.remove('is-on'); c.vo = 0; } return; }
        c.vo = o;
        c.style.visibility = 'visible'; c.style.opacity = o.toFixed(3);
        c.style.transform = 'translateY(' + clamp(-d * 36, -16, 16).toFixed(1) + 'px)';
        c.classList.toggle('is-on', o > .6);
      });

      var start = heroBook ? sstep(.08, .55, p) : 1;
      if (hero) {
        var ho = 1 - sstep(0, .32, p);
        hero.style.opacity = ho.toFixed(3);
        hero.style.transform = 'translateY(' + (-p * 60).toFixed(1) + 'px)';
        hero.style.visibility = ho <= 0 ? 'hidden' : '';
      }
      if (yr) yr.style.opacity = (heroBook ? sstep(.3, .8, p) : 1) * yrFade;
      bars.forEach(function (b) { b.style.transform = 'scaleY(' + start.toFixed(3) + ')'; });
      if (scrim) scrim.style.opacity = start.toFixed(3);
      if (hint) hint.style.opacity = (1 - sstep(0, .2, p)).toFixed(3);
      if (rail) rail.style.opacity = (heroBook ? sstep(.3, .8, p) : 1).toFixed(3);
      if (railFill) railFill.style.transform = (mob ? 'scaleX(' : 'scaleY(') + (p / S).toFixed(4) + ')';
      if (skip) {
        var sk = p > .3 && p < S - .15;
        if (skip.vis !== sk) { skip.style.opacity = sk ? '1' : '0'; skip.style.visibility = sk ? 'visible' : 'hidden'; skip.vis = sk; }
      }
    }
    var yrFade = 1;
    function setYear(y, pre, fade) {
      yrFade = fade == null ? 1 : fade;
      var s = String(y);
      if (yrN && s !== lastYear) { yrN.textContent = s; lastYear = s; }
      if (yrPre) yrPre.style.opacity = (pre || 0).toFixed(3);
    }

    /* прокрутка → прогресс */
    var tgt = 0, cur = 0, raf = 0;
    function target() {
      var r = sec.getBoundingClientRect(), segPx = (sec.offsetHeight - stage.offsetHeight) / (S + .5);
      return clamp(-r.top / segPx, 0, S);
    }
    function loop() {
      raf = 0;
      var d = tgt - cur;
      cur = Math.abs(d) < .0006 ? tgt : cur + d * .16;
      render(cur);
      if (cur !== tgt) raf = requestAnimationFrame(loop);
    }
    function onScroll() { tgt = target(); if (!raf) raf = requestAnimationFrame(loop); }
    window.addEventListener('scroll', onScroll, { passive: true });
    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 120); });

    /* «Пропустить спуск» — сразу к следующему разделу */
    if (skip) skip.addEventListener('click', function (e) {
      var to = doc.querySelector(skip.getAttribute('href'));
      if (!to) return;
      e.preventDefault();
      window.scrollTo(0, to.getBoundingClientRect().top + window.scrollY - ($('#hd') ? $('#hd').offsetHeight : 0));
      to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true });
    });

    /* картинки кадров грузим заранее, но после первого экрана */
    function eager() { $$('img', sec).forEach(function (im) { im.loading = 'eager'; }); }
    if (doc.readyState === 'complete') setTimeout(eager, 300); else window.addEventListener('load', function () { setTimeout(eager, 300); });

    sec.classList.add('is-ready');
    size();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(size);
  }
  $$('[data-descent]').forEach(function (sec) {
    try { initDescent(sec); } catch (e) { root.classList.remove('cine'); if (window.console) console.error(e); }
  });

  /* =====================================================================
     Сравнение «подлинник / расшифровка»
     ===================================================================== */
  $$('[data-cmp]').forEach(function (cmp) {
    var handle = $('.cmp__handle', cmp), pos = 50, drag = false;
    function set(v) {
      pos = clamp(v, 0, 100);
      cmp.style.setProperty('--pos', pos + '%');
      handle.setAttribute('aria-valuenow', Math.round(pos));
      handle.setAttribute('aria-valuetext', pos < 15 ? 'почти весь подлинник' : pos > 85 ? 'почти вся расшифровка' : Math.round(100 - pos) + ' % расшифровки');
    }
    function fromX(x) { var b = cmp.getBoundingClientRect(); set((x - b.left) / b.width * 100); }
    /* на телефоне перепись шире экрана: пальцем лист листается, а черта двигается только за ручку */
    var pan = cmp.parentNode.classList.contains('cmp-pan') ? cmp.parentNode : null;
    function panned() { return !!pan && pan.scrollWidth > pan.clientWidth + 2; }
    var base = panned() ? 30 : 50;
    cmp.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' && panned() && !e.target.closest('.cmp__handle')) return;
      drag = true; cmp.classList.remove('is-hint'); fromX(e.clientX); try { cmp.setPointerCapture(e.pointerId); } catch (er) {}
    });
    cmp.addEventListener('pointermove', function (e) { if (drag) fromX(e.clientX); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { cmp.addEventListener(ev, function () { drag = false; }); });
    handle.addEventListener('keydown', function (e) {
      var st = e.shiftKey ? 10 : 4;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { set(pos - st); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { set(pos + st); e.preventDefault(); }
      else if (e.key === 'Home') { set(0); e.preventDefault(); }
      else if (e.key === 'End') { set(100); e.preventDefault(); }
    });
    set(base);
    /* одна подсказка: черта сама отъезжает, когда документ впервые виден */
    if (!RM && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        cmp.classList.add('is-hint'); set(base + 28);
        setTimeout(function () { set(base - 18); setTimeout(function () { set(base); setTimeout(function () { cmp.classList.remove('is-hint'); }, 950); }, 950); }, 950);
      }, { threshold: .3 });
      io.observe(cmp);
    }
  });
  (function () {
    var tabs = $$('.read__tab');
    if (!tabs.length) return;
    function sel(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { sel(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { sel((i + 1) % tabs.length, true); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { sel((i - 1 + tabs.length) % tabs.length, true); e.preventDefault(); }
      });
    });
  })();

  /* =====================================================================
     Дело Зудилова: поиск фамилии
     ===================================================================== */
  (function () {
    var inp = $('#zdQ'), out = $('#zdOut'), hits = $('#zdHits'), text = $('#zdText');
    if (!inp || !text) return;
    var rows = [], village = '';
    $$('h4, p', text).forEach(function (el) {
      if (el.tagName === 'H4') village = el.textContent.trim();
      else if (village) rows.push({ v: village, t: el.textContent });
    });
    function norm(s) { return s.toLowerCase().replace(/ё/g, 'е'); }
    function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function plural(n, a, b, c) { var x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x >= 2 && x <= 4 && (y < 12 || y > 14) ? b : c; }
    function find(q) {
      q = q.trim(); hits.innerHTML = '';
      if (q.length < 2) { out.textContent = 'Впишите фамилию — покажем строки дела, где она встречается.'; return; }
      /* ищем по основе: «Быков» найдёт и «Быкова», «Казанцев» — и «Казанцов» */
      var stem = norm(q).replace(/(ова|ева|ина|ов|ев|ин|ын|ой|ий|ая|а)$/, '');
      if (stem.length < 3) stem = norm(q);
      var re = new RegExp('(' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/е/g, '[её]').replace(/о/g, '[оа]') + '[а-яё]*)', 'gi');
      var found = rows.filter(function (r) { re.lastIndex = 0; return re.test(r.t); });
      if (!found.length) { out.innerHTML = 'В&nbsp;этом деле фамилии «' + esc(q) + '» нет. Похожих дел в&nbsp;архивах много — подскажем, где искать вашу.'; return; }
      out.innerHTML = 'Нашлось <strong>' + found.length + '</strong> ' + plural(found.length, 'место', 'места', 'мест') + ' в&nbsp;деле:';
      hits.innerHTML = found.map(function (r) {
        return '<p class="zd-hit"><small>' + esc(r.v) + '</small>' + esc(r.t).replace(re, '<mark>$1</mark>') + '</p>';
      }).join('');
    }
    var t0 = 0;
    inp.addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(function () { find(inp.value); }, 200); });
    $$('.zd-chips button').forEach(function (b) { b.addEventListener('click', function () { inp.value = b.textContent; find(inp.value); }); });
  })();

  /* ---------- плёнка: кнопки ---------- */
  $$('[data-reel]').forEach(function (b) {
    b.addEventListener('click', function () {
      var film = b.closest('.reel').querySelector('.film');
      var fr = film.querySelector('.film__fr');
      film.scrollBy({ left: (+b.getAttribute('data-reel')) * ((fr ? fr.offsetWidth + 14 : 300) * 2), behavior: RM ? 'auto' : 'smooth' });
    });
  });

  /* ---------- проектор отчёта ---------- */
  $$('[data-proj]').forEach(function (pj) {
    var img = $('[data-proj-img]', pj), cap = $('[data-proj-cap]', pj), links = $$('.proj__list a', pj);
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        links.forEach(function (x) { x.setAttribute('aria-current', x === a ? 'true' : 'false'); });
        var th = $('img', a);
        img.classList.add('is-swap');
        var nx = new Image();
        nx.onload = nx.onerror = function () {
          img.src = a.getAttribute('href');
          img.alt = (a.getAttribute('data-cap') || '').replace(/\s+$/, '');
          img.classList.remove('is-swap');
        };
        nx.src = a.getAttribute('href');
        if (cap) cap.textContent = a.getAttribute('data-cap') || '';
        if (window.innerWidth < 901) img.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
        if (th) th.blur && th.blur();
      });
    });
  });

  /* ---------- цены: ₽ / € ---------- */
  (function () {
    var btns = $$('[data-cur]');
    if (!btns.length) return;
    function set(c) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cur') === c ? 'true' : 'false'); });
      $$('[data-rub]').forEach(function (e) { e.hidden = c !== 'rub'; });
      $$('[data-eur]').forEach(function (e) { e.hidden = c !== 'eur'; });
      try { localStorage.setItem('istok_cur', c); } catch (er) {}
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-cur')); }); });
    var saved = null;
    try { saved = localStorage.getItem('istok_cur'); } catch (er) {}
    if (saved === 'eur') set('eur');
  })();

  /* ---------- заявка: честный запасной путь через Telegram ---------- */
  (function () {
    var f = $('#leadForm');
    if (!f) return;
    var err = $('#formErr'), fb = $('#leadFallback'), ta = $('#leadText'), cp = $('#leadCopy');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = f.name.value.trim(), contact = f.contact.value.trim(), about = f.about.value.trim();
      var miss = [];
      if (!name) miss.push('имя');
      if (!contact) miss.push('телефон или @telegram');
      if (!f.consent.checked) miss.push('галочку согласия');
      if (miss.length) {
        err.textContent = 'Заполните: ' + miss.join(', ') + '.'; err.hidden = false;
        (!name ? f.name : !contact ? f.contact : f.consent).focus();
        return;
      }
      err.hidden = true;
      /* Сервера заявок в предпросмотре нет: показываем текст для Telegram. */
      ta.value = 'Здравствуйте! Хочу бесплатную оценку перспектив исследования.\nИмя: ' + name + '\nКак связаться: ' + contact + (about ? '\nЧто известно о семье: ' + about : '') + '\nС сайта «Исток».';
      fb.hidden = false;
      ta.focus(); ta.select();
    });
    if (cp) cp.addEventListener('click', function () {
      copyText(ta.value, function (ok) {
        cp.textContent = ok ? 'Скопировано' : 'Выделите текст и скопируйте';
        if (ok) toast('Текст заявки скопирован. Вставьте его в чат Telegram.');
        else { ta.focus(); ta.select(); }
      });
    });
  })();

  /* =====================================================================
     ОТКРЫТКА: бонус, живой сертификат, заказ через Telegram
     ===================================================================== */
  (function () {
    if (!doc.body.hasAttribute('data-gift')) return;

    try { if (!sessionStorage.getItem('istok_utm') && !/[?&]utm_/.test(location.search)) sessionStorage.setItem('istok_utm', JSON.stringify({ utm_campaign: 'srbija' })); } catch (e) {}

    /* бонус для читателей канала: ?b=10 | card | meet; без b, но с utm_source~serbia — открытка */
    var BONUS = {
      '10': 'скидка 10&nbsp;% на&nbsp;любой пакет',
      'card': 'печатная открытка-сертификат с&nbsp;доставкой по&nbsp;Сербии в&nbsp;подарок',
      'meet': 'личная встреча: покажем настоящий отчёт-книгу'
    };
    var BONUS_TXT = { '10': 'скидка 10 % на любой пакет', 'card': 'печатная открытка-сертификат с доставкой по Сербии', 'meet': 'личная встреча с показом отчёта-книги' };
    var bk = null;
    try {
      var qs = new URLSearchParams(location.search);
      bk = BONUS[qs.get('b')] ? qs.get('b') : (/serbia/i.test(qs.get('utm_source') || '') ? 'card' : null);
    } catch (e) {}
    if (bk) $$('[data-promo]').forEach(function (pr) {
      pr.innerHTML = 'Для читателей «Сербия — LIVE»: по&nbsp;слову <b>СЕРБИЯ</b> — ' + BONUS[bk];
      pr.hidden = false;
    });

    var PKG = {
      first: { n: 'Первый шаг', p: '390 €', c: 'Исследование «Первый шаг»: 2–3 поколения' },
      line: { n: 'Линия', p: '790 €', c: 'Исследование «Линия»: 4–6 поколений' },
      rod: { n: 'Род', p: '1 290 €', c: 'Исследование «Род»: 5–7 поколений и древо' },
      card: { n: 'Подарочная карта', p: '', c: '' }
    };
    var inFor = $('#inFor'), inFrom = $('#inFrom'), sums = $('#cardSums'), note = $('#orderNote');
    var sum = 250, touched = false;
    function pkg() { var r = $('input[name=pkg]:checked'); return r ? r.value : 'line'; }
    function forText() { return ((inFor && inFor.value) || '').trim() || 'мамы и папы'; }
    function render() {
      var f = forText(), fr = ((inFrom && inFrom.value) || '').trim(), k = pkg();
      $$('[data-c-for]').forEach(function (el) {
        el.textContent = f;
        var p = el.parentNode;
        p.classList.toggle('is-long', f.length > 18 && f.length <= 30);
        p.classList.toggle('is-xlong', f.length > 30);
      });
      $$('[data-c-from]').forEach(function (el) { el.textContent = fr ? 'от ' + fr : 'с любовью'; });
      $$('[data-c-pkg]').forEach(function (el) { el.textContent = k === 'card' ? 'Подарочная карта на ' + sum + ' €: целиком идёт в оплату любого исследования' : PKG[k].c; });
      if (sums) sums.hidden = k !== 'card';
      $$('[data-c-price]').forEach(function (el) { el.textContent = k === 'card' ? sum + ' €' : PKG[k].p; });
    }
    function setPkg(k) { var r = $('input[name=pkg][value="' + k + '"]'); if (r) { r.checked = true; touched = true; render(); } }

    /* текст заказа: слово СЕРБИЯ — во всех заказах с этой страницы */
    function orderMsg() {
      var tail = (bk ? ' Бонус для читателей «Сербия — LIVE»: ' + BONUS_TXT[bk] + '.' : '') + ' Кодовое слово: СЕРБИЯ.';
      if (!touched) return 'Здравствуйте! Хочу подарить сертификат «История вашего рода». Подскажите, какой пакет подойдёт.' + tail;
      var k = pkg(), fr = ((inFrom && inFrom.value) || '').trim();
      var what = k === 'card' ? 'подарочная карта на ' + sum + ' €' : PKG[k].n + ' (' + PKG[k].p + ')';
      return 'Здравствуйте! Хочу подарочный сертификат «История вашего рода»: ' + what + '. Кому: для ' + forText() + '.' + (fr ? ' От кого: ' + fr + '.' : '') + tail;
    }

    /* окно с текстом, если скопировать не получилось */
    var sheet = $('#sheet'), sheetText = $('#sheetText'), sheetCopy = $('#sheetCopy'), lastFocus = null;
    function closeSheet() { if (sheet) { sheet.hidden = true; if (lastFocus) lastFocus.focus(); } }
    function showSheet(msg) {
      if (!sheet) { location.href = TG; return; }
      lastFocus = doc.activeElement;
      sheetText.value = msg; sheetCopy.textContent = 'Скопировать'; sheet.hidden = false;
      sheetText.focus(); sheetText.setSelectionRange(0, msg.length);
    }
    if (sheet) {
      $('#sheetX').addEventListener('click', closeSheet);
      sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
      sheetCopy.addEventListener('click', function () {
        sheetText.focus(); sheetText.setSelectionRange(0, sheetText.value.length);
        copyText(sheetText.value, function (ok) {
          sheetCopy.textContent = ok ? 'Скопировано' : 'Выделите текст и скопируйте';
        });
      });
    }
    function order() {
      var msg = orderMsg();
      copyText(msg, function (ok) {
        if (!ok) { showSheet(msg); return; }
        if (note) { note.textContent = 'Текст заказа скопирован — вставьте его в чат Telegram.'; note.classList.add('ok'); }
        toast('Текст заказа скопирован. Открываем Telegram — вставьте текст в чат.');
        setTimeout(function () { location.href = TG; }, 900);
      });
    }

    if (inFor) {
      var touch = function () { touched = true; render(); };
      inFor.addEventListener('input', touch); inFrom.addEventListener('input', touch);
      $$('input[name=pkg]').forEach(function (r) { r.addEventListener('change', touch); });
      if (sums) $$('button', sums).forEach(function (b) {
        b.addEventListener('click', function () {
          $$('button', sums).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          sum = +b.getAttribute('data-sum'); touch();
        });
      });
      $('#orderBtn').addEventListener('click', function () { touched = true; order(); });
      render();
    }

    /* «Впишите имя»: прокрутить к конструктору и поставить курсор в поле */
    $$('[data-focus-for]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!inFor) return;
        e.preventDefault();
        var t = $('#sertifikat');
        window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - ($('#hd') ? $('#hd').offsetHeight : 0), behavior: RM ? 'auto' : 'smooth' });
        setTimeout(function () { inFor.focus({ preventScroll: true }); }, RM ? 0 : 500);
      });
    });
    $$('[data-pick]').forEach(function (a) { a.addEventListener('click', function () { setPkg(a.getAttribute('data-pick')); }); });

    /* все ссылки на Telegram идут через заказ (кроме data-direct) */
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href*="t.me/"]');
      if (!a || a.hasAttribute('data-direct')) return;
      e.preventDefault();
      var k = a.getAttribute('data-pkg'); if (k) setPkg(k);
      order();
    });

    /* пылинки в луче проектора — они же снег; только на первом экране */
    var cv = $('#dust');
    if (cv && !RM && cv.getContext) {
      var cx = cv.getContext('2d'), fl = [], w = 0, h = 0, run = false, rq = 0;
      var mkF = function (any) { return { x: Math.random() * w, y: any ? Math.random() * h : -6, r: Math.random() * 1.6 + .5, s: Math.random() * .4 + .18, sw: Math.random() * 1.1 + .3, ph: Math.random() * 6.28, a: Math.random() * .45 + .25 }; };
      var sizeC = function () {
        var d = Math.min(window.devicePixelRatio || 1, 2);
        w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; cx.setTransform(d, 0, 0, d, 0, 0);
        fl = []; for (var i = 0, n = w < 700 ? 40 : 90; i < n; i++) fl.push(mkF(true));
      };
      var tick = function () {
        cx.clearRect(0, 0, w, h);
        for (var i = 0; i < fl.length; i++) {
          var q = fl[i]; q.y += q.s; q.ph += .01; q.x += Math.sin(q.ph) * q.sw * .3;
          if (q.y > h + 6) fl[i] = mkF(false);
          cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fillStyle = 'rgba(240,233,220,' + q.a + ')'; cx.fill();
        }
        if (run) rq = requestAnimationFrame(tick);
      };
      sizeC(); window.addEventListener('resize', sizeC);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
        var was = run; run = es[0].isIntersecting;
        if (run && !was) rq = requestAnimationFrame(tick); if (!run) cancelAnimationFrame(rq);
      }).observe(cv);
    }
  })();
})();
