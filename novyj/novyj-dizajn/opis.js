/* «Опись» — общий скрипт главной и открытки. Без библиотек. */
(function () {
  'use strict';

  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia ? matchMedia('(min-width: 1000px)') : { matches: true };
  var TG = 'https://t.me/+79220089761';

  /* ---------- Копирование и сообщения ---------- */
  function copyText(s, cb) {
    var legacy = function () {
      var ok = false;
      try {
        var t = doc.createElement('textarea');
        t.value = s; t.setAttribute('readonly', '');
        t.style.position = 'fixed'; t.style.top = '0'; t.style.left = '0'; t.style.opacity = '0';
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
  var toast = $('#toast'), toastT;
  function flash(text) {
    if (!toast) return;
    toast.textContent = text; toast.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 3600);
  }

  /* ---------- Модальные окна (dialog) ---------- */
  function openDialog(d) {
    if (!d) return;
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); }
    else d.setAttribute('open', '');
    doc.documentElement.style.overflow = 'hidden';
  }
  function closeDialog(d) {
    if (!d) return;
    if (typeof d.close === 'function' && d.open) d.close(); else d.removeAttribute('open');
    doc.documentElement.style.overflow = '';
  }
  $$('dialog').forEach(function (d) {
    d.addEventListener('close', function () { doc.documentElement.style.overflow = ''; });
    d.addEventListener('click', function (e) { if (e.target === d) closeDialog(d); });
    $$('[data-close]', d).forEach(function (b) { b.addEventListener('click', function () { closeDialog(d); }); });
  });

  /* ---------- Вкладки (документы, отчёты) ---------- */
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab, p = doc.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (p) { if (on) p.removeAttribute('data-off'); else p.setAttribute('data-off', ''); }
      });
      if (focus) tab.focus();
      list.dispatchEvent(new CustomEvent('tabchange', { detail: { tab: tab } }));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === 'Home') n = tabs[0]; if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* ---------- Подлинник / расшифровка ---------- */
  $$('.cmp').forEach(function (box) {
    var handle = $('.cmp__handle', box), drag = false, pos = 50;
    function set(p) {
      pos = Math.max(0, Math.min(100, p));
      box.style.setProperty('--pos', pos + '%');
      handle.setAttribute('aria-valuenow', Math.round(pos));
      handle.setAttribute('aria-valuetext', pos < 8 ? 'видна расшифровка' : pos > 92 ? 'виден подлинник' : 'подлинник слева, расшифровка справа');
    }
    function fromEvent(e) { var r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); }
    box.addEventListener('pointerdown', function (e) {
      drag = true; fromEvent(e);
      if (box.setPointerCapture) try { box.setPointerCapture(e.pointerId); } catch (x) {}
    });
    box.addEventListener('pointermove', function (e) { if (drag) fromEvent(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { box.addEventListener(ev, function () { drag = false; }); });
    handle.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 20 : 5;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); set(pos - step); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); set(pos + step); }
      if (e.key === 'Home') { e.preventDefault(); set(0); }
      if (e.key === 'End') { e.preventDefault(); set(100); }
    });
    set(50);
  });

  /* ---------- Окно просмотра документа ---------- */
  var viewer = $('#viewer');
  var V = { items: [], i: 0, back: null };
  function vRender() {
    var it = V.items[V.i]; if (!it) return;
    var img = $('#vImg');
    viewer.classList.remove('is-zoom'); $('#vZoom').textContent = 'Увеличить';
    img.removeAttribute('width'); img.removeAttribute('height');
    img.src = it.src; img.alt = it.title || '';
    $('#vTitle').textContent = it.title || '';
    $('#vSub').textContent = it.sub || '';
    $('#vCount').textContent = V.items.length > 1 ? (V.i + 1) + ' из ' + V.items.length : '';
    $('#vPrev').hidden = $('#vNext').hidden = V.items.length < 2;
    $('#vPrev').disabled = V.i === 0; $('#vNext').disabled = V.i === V.items.length - 1;
    $('#vScroll').scrollTop = 0;
  }
  function itemOf(el) { return { src: el.getAttribute('data-src'), title: el.getAttribute('data-title'), sub: el.getAttribute('data-sub') || el.getAttribute('data-src-note') || '' }; }
  function openViewer(els, start) {
    if (!viewer) return;
    V.items = els.map(itemOf); V.i = Math.max(0, start); V.back = doc.activeElement;
    vRender(); openDialog(viewer);
  }
  if (viewer) {
    $('#vPrev').addEventListener('click', function () { if (V.i > 0) { V.i--; vRender(); } });
    $('#vNext').addEventListener('click', function () { if (V.i < V.items.length - 1) { V.i++; vRender(); } });
    $('#vClose').addEventListener('click', function () { closeDialog(viewer); });
    function zoom() {
      var on = viewer.classList.toggle('is-zoom');
      $('#vZoom').textContent = on ? 'Вписать в экран' : 'Увеличить';
    }
    $('#vZoom').addEventListener('click', zoom);
    $('#vImg').addEventListener('click', zoom);
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' && V.i > 0) { V.i--; vRender(); }
      if (e.key === 'ArrowRight' && V.i < V.items.length - 1) { V.i++; vRender(); }
    });
    viewer.addEventListener('close', function () { if (V.back && V.back.focus) V.back.focus(); });
  }
  doc.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-view]'); if (!el) return;
    e.preventDefault();
    var g = el.getAttribute('data-group');
    var list = g ? $$('[data-view][data-group="' + g + '"]') : [el];
    openViewer(list, list.indexOf(el));
  });

  /* ---------- Дело Зудилова: поиск фамилии ---------- */
  var zIn = $('#zSearch');
  if (zIn) {
    var paras = $$('#zText p[data-l]'), zSum = $('#zSum'), zHits = $('#zHits'), zNone = $('#zNone'), chips = $$('#poisk .chips .chip');
    var src = paras.map(function (p) { return { v: p.getAttribute('data-v'), l: p.getAttribute('data-l'), t: p.textContent }; });
    function norm(s) { return s.toLowerCase().replace(/ё/g, 'е'); }
    function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function plural(n, a, b, c) { var x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x >= 2 && x <= 4 && (y < 12 || y > 14) ? b : c; }
    function find(q) {
      q = (q || '').trim();
      chips.forEach(function (c) { c.setAttribute('aria-pressed', norm(c.textContent) === norm(q) ? 'true' : 'false'); });
      zHits.innerHTML = ''; zHits.hidden = true; zNone.hidden = true; zSum.textContent = '';
      if (q.length < 3) return;
      /* по основе слова: «Быков» найдёт и «Быкова», «Казанцев» — и «Казанцов» */
      var stem = norm(q).replace(/(ова|ева|ина|ова|ов|ев|ин|ын|ой|ий|ая|а)$/, '');
      if (stem.length < 3) stem = norm(q);
      var loose = stem.length > 4 ? stem.slice(0, -1) : stem;
      var found = [], total = 0;
      src.forEach(function (r) {
        var low = norm(r.t), idx = low.indexOf(loose); if (idx < 0) return;
        var out = '', last = 0, n = 0;
        while (idx >= 0) {
          var st = idx; while (st > 0 && /[а-яё]/i.test(r.t[st - 1])) st--;
          var end = idx + loose.length; while (end < r.t.length && /[а-яё]/i.test(r.t[end])) end++;
          /* только начало слова, чтобы «ков» не находилось внутри «Быкова» при поиске «Ков» */
          if (st === idx) { out += esc(r.t.slice(last, st)) + '<mark>' + esc(r.t.slice(st, end)) + '</mark>'; last = end; n++; }
          idx = low.indexOf(loose, end);
        }
        if (!n) return;
        out += esc(r.t.slice(last)); total += n;
        found.push('<li><span class="hits__where"><b>Лист ' + r.l + '</b>' + (r.v && r.v !== '—' ? 'деревня ' + esc(r.v) : 'начало и конец описи') + '</span><p>' + out + '</p></li>');
      });
      if (!found.length) { zNone.hidden = false; return; }
      zSum.textContent = 'Нашлось: ' + total + ' ' + plural(total, 'упоминание', 'упоминания', 'упоминаний') + ' в ' + found.length + ' ' + plural(found.length, 'записи', 'записях', 'записях');
      zHits.innerHTML = found.join(''); zHits.hidden = false;
    }
    var zt = 0;
    zIn.addEventListener('input', function () { clearTimeout(zt); zt = setTimeout(function () { find(zIn.value); }, 200); });
    chips.forEach(function (c) { c.addEventListener('click', function () { zIn.value = c.textContent; find(c.textContent); }); });
  }

  /* ---------- Опись документов: фильтр и просмотр ---------- */
  var catList = $('#catList');
  if (catList) {
    var catItems = $$('.cat__item', catList), cur = catItems[0];
    function visibleItems() { return catItems.filter(function (b) { return !b.closest('li').hidden; }); }
    function show(b) {
      cur = b;
      catItems.forEach(function (x) { x.setAttribute('aria-current', x === b ? 'true' : 'false'); });
      var img = $('#catImg');
      img.src = b.getAttribute('data-mid'); img.alt = b.getAttribute('data-title');
      img.removeAttribute('width'); img.removeAttribute('height');
      $('#catTitle').textContent = b.getAttribute('data-title');
      $('#catSub').textContent = b.getAttribute('data-sub');
      $('#catSrc').textContent = b.getAttribute('data-src-note');
    }
    catItems.forEach(function (b) {
      b.addEventListener('click', function () {
        if (wide.matches) show(b);
        else { var v = visibleItems(); openViewer(v, v.indexOf(b)); }
      });
    });
    function openCur() { var v = visibleItems(); openViewer(v, Math.max(0, v.indexOf(cur))); }
    $('#catStage').addEventListener('click', openCur);
    $('#catOpen').addEventListener('click', openCur);
    $$('#katalog .filters .chip').forEach(function (f, _, all) {
      f.addEventListener('click', function () {
        var age = f.getAttribute('data-age');
        all.forEach(function (x) { x.setAttribute('aria-pressed', x === f ? 'true' : 'false'); });
        $$('li', catList).forEach(function (li) { li.hidden = age !== 'all' && li.getAttribute('data-age') !== age; });
        var v = visibleItems(); if (v.length && v.indexOf(cur) < 0) show(v[0]);
      });
    });
  }

  /* ---------- Отчёт-книга: оглавление и страница ---------- */
  var bookImg = $('#bookImg');
  if (bookImg) {
    var bookCur = null;
    function page(b) {
      bookCur = b;
      $$('.toc button', b.closest('.toc')).forEach(function (x) { x.setAttribute('aria-current', x === b ? 'true' : 'false'); });
      bookImg.src = b.getAttribute('data-src');
      bookImg.alt = 'Страница отчёта: ' + b.getAttribute('data-title') + '. ' + b.getAttribute('data-sub');
      $('#bookTitle').textContent = b.getAttribute('data-title');
      $('#bookSub').textContent = b.getAttribute('data-sub');
    }
    $$('.toc button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (wide.matches) page(b);
        else { var all = $$('button', b.closest('.toc')); openViewer(all, all.indexOf(b)); }
      });
    });
    bookCur = $('.toc button[aria-current="true"]');
    $('#bookStage').addEventListener('click', function () {
      var all = $$('button', bookCur.closest('.toc')); openViewer(all, all.indexOf(bookCur));
    });
    var bl = $('#bkTab1') && $('#bkTab1').parentNode;
    if (bl) bl.addEventListener('tabchange', function (e) {
      var p = doc.getElementById(e.detail.tab.getAttribute('aria-controls'));
      var first = $('.toc button[aria-current="true"]', p) || $('.toc button', p);
      if (first) page(first);
    });
  }

  /* ---------- Цены: рубли / евро ---------- */
  var segBtns = $$('.seg [data-cur]');
  function setCur(c) {
    segBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cur') === c ? 'true' : 'false'); });
    $$('#ceny [data-rub]').forEach(function (el) {
      var v = el.getAttribute('data-' + c); if (v == null) return;
      el.innerHTML = v;
    });
    try { localStorage.setItem('opis-cur', c); } catch (e) {}
  }
  if (segBtns.length) {
    segBtns.forEach(function (b) { b.addEventListener('click', function () { setCur(b.getAttribute('data-cur')); }); });
    var saved = null; try { saved = localStorage.getItem('opis-cur'); } catch (e) {}
    if (/[?&]cur=eur/.test(location.search)) saved = 'eur';
    if (saved === 'eur') setCur('eur');
    $$('[data-cur-go]').forEach(function (a) { a.addEventListener('click', function () { setCur(a.getAttribute('data-cur-go')); }); });
  }

  /* ---------- Шапка: в каком разделе описи мы сейчас ---------- */
  var now = $('#topNow'), navLinks = $$('.nav a');
  var secs = $$('[data-rec]');
  if (now && secs.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var s = e.target, rec = s.getAttribute('data-rec'), name = s.getAttribute('data-name');
        now.innerHTML = '<span>' + (rec === '—' ? 'Опись разделов' : '№ ' + rec) + '</span><b>' + name + '</b>';
        navLinks.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + s.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-30% 0px -65% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  }

  /* ---------- Опись на телефоне: лист снизу ---------- */
  var sheet = $('#opisSheet'), inv = $('#invList');
  if (sheet && inv) {
    var copy = inv.cloneNode(true); copy.removeAttribute('id'); sheet.appendChild(copy);
    copy.addEventListener('click', function (e) { if (e.target.closest('a')) closeDialog(sheet); });
    $$('[data-opis-open]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); openDialog(sheet); });
    });
  }

  /* ---------- Подстановка темы в заявку ---------- */
  $$('[data-prefill]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = $('#leadForm textarea[name="about"]');
      if (t && !t.value.trim()) t.value = a.getAttribute('data-prefill');
    });
  });

  /* ---------- Заявка: сервера нет, честно показываем текст для Telegram ---------- */
  var form = $('#leadForm');
  if (form) {
    var fb = $('#leadFallback'), ta = $('#leadText');
    function err(input, msg) {
      var em = input.type === 'checkbox' ? $('#consentErr') : input.parentNode.querySelector('.fld__err');
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (em) em.textContent = msg || '';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, bad = null;
      var name = f.name.value.trim(), contact = f.contact.value.trim(), about = f.about.value.trim();
      err(f.name, name ? '' : 'Напишите, как к вам обращаться'); if (!name) bad = bad || f.name;
      var okC = /^@?[A-Za-z0-9_]{4,}$/.test(contact) || contact.replace(/\D/g, '').length >= 7;
      err(f.contact, okC ? '' : 'Укажите телефон или имя в Telegram, например @ivanova'); if (!okC) bad = bad || f.contact;
      err(f.consent, f.consent.checked ? '' : 'Без согласия мы не можем принять заявку'); if (!f.consent.checked) bad = bad || f.consent;
      if (bad) { bad.focus(); return; }
      var msg = 'Здравствуйте! Заявка на бесплатную оценку с сайта «Истока».\nИмя: ' + name + '\nКак связаться: ' + contact + (about ? '\nЧто известно о семье: ' + about : '') + '\nСогласие на обработку персональных данных: да';
      ta.value = msg; fb.hidden = false;
      fb.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      ta.focus({ preventScroll: true }); ta.setSelectionRange(0, msg.length);
    });
    $('#leadCopy').addEventListener('click', function () {
      var b = this;
      copyText(ta.value, function (ok) {
        b.textContent = ok ? 'Скопировано' : 'Выделите текст и скопируйте';
        if (ok) flash('Текст заявки скопирован. Вставьте его в чат Telegram.');
        else { ta.focus(); ta.setSelectionRange(0, ta.value.length); }
      });
    });
  }

  /* =================== Открытка =================== */
  var make = $('#make');
  if (!make) return;

  /* метка источника для будущих заявок */
  try { if (!sessionStorage.getItem('istok_utm') && !/[?&]utm_/.test(location.search)) sessionStorage.setItem('istok_utm', JSON.stringify({ utm_campaign: 'srbija' })); } catch (e) {}

  /* бонус для читателей канала: ?b=10 | card | meet; без b, но с utm_source=…serbia… — открытка */
  var BONUS = {
    '10': 'скидка 10 % на любой пакет',
    'card': 'печатная открытка-сертификат с доставкой по Сербии в подарок',
    'meet': 'личная встреча: покажем настоящий отчёт-книгу'
  };
  var bonus = null;
  try {
    var qs = new URLSearchParams(location.search);
    bonus = BONUS[qs.get('b')] || (/serbia/i.test(qs.get('utm_source') || '') ? BONUS.card : null);
  } catch (e) {}
  if (bonus) $$('[data-promo]').forEach(function (p) {
    p.innerHTML = 'Для читателей «Сербия — LIVE»: по слову <b>СЕРБИЯ</b> — ' + bonus;
    p.hidden = false;
  });

  /* дата выдачи на сертификате и дни до Нового года */
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var today = new Date();
  $$('[data-today]').forEach(function (el) { el.textContent = today.getDate() + ' ' + MONTHS[today.getMonth()] + ' ' + today.getFullYear() + ' г.'; });
  var ny = new Date(today.getFullYear() + 1, 0, 1), days = Math.ceil((ny - today) / 864e5);
  function dPlural(n) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'дня' : 'дней'; }
  $$('[data-ny]').forEach(function (el) { if (days <= 45) el.innerHTML = '<b>' + days + '</b> ' + dPlural(days) + ' до Нового года'; });

  /* конструктор сертификата */
  var PKG = {
    first: { name: 'Первый шаг', price: '390 €', cert: '«Первый шаг» · 2–3 поколения' },
    line: { name: 'Линия', price: '790 €', cert: '«Линия» · 4–6 поколений' },
    rod: { name: 'Род', price: '1 290 €', cert: '«Род» · 5–7 поколений и древо' },
    card: { name: 'Подарочная карта', price: '', cert: '' }
  };
  var inFor = $('#inFor'), inFrom = $('#inFrom'), cFor = $('#certFor'), cFrom = $('#certFrom'), cPkg = $('#certPkg'), cPkgL = $('#certPkgL');
  var sums = $('#cardSums'), note = $('#orderNote'), pickName = $('#pickName'), pickPrice = $('#pickPrice');
  var sum = 250, touched = false;
  function pkg() { var r = $('input[name="pkg"]:checked'); return r ? r.value : 'line'; }
  /* поле уже подписано «для» и «от»: если человек напечатал предлог сам, не повторяем его */
  function clean(el, re) { return (el.value || '').trim().replace(re, ''); }
  function forText() { return clean(inFor, /^для\s+/i) || 'мамы и папы'; }
  function fromText() { return clean(inFrom, /^от\s+/i); }
  function render() {
    var f = forText(), fr = fromText(), k = pkg();
    cFor.textContent = f;
    cFor.className = 'cert__v' + (f.length > 30 ? ' xlong' : f.length > 18 ? ' long' : '');
    cFrom.textContent = fr || 'с любовью';
    cFrom.className = 'cert__v' + (fr.length > 22 ? ' long' : '');
    sums.hidden = k !== 'card';
    if (k === 'card') { cPkgL.textContent = 'Подарочная карта'; cPkg.textContent = sum + ' € на любое исследование'; }
    else { cPkgL.textContent = 'Исследование'; cPkg.textContent = PKG[k].cert; }
    pickName.textContent = PKG[k].name;
    pickPrice.textContent = k === 'card' ? sum + ' €' : PKG[k].price;
    $$('[data-hero-for]').forEach(function (el) { el.textContent = f; });
  }
  function setPkg(k) {
    var r = $('input[name="pkg"][value="' + k + '"]');
    if (r) { r.checked = true; touched = true; render(); }
  }
  function orderMsg() {
    var tail = (bonus ? '\nБонус для читателей канала: ' + bonus + '.' : '') + '\nКодовое слово: СЕРБИЯ.';
    if (!touched) return 'Здравствуйте! Хочу подарить сертификат «История вашего рода». Подскажите, какой пакет подойдёт.' + tail;
    var k = pkg(), fr = fromText();
    var what = k === 'card' ? 'подарочная карта на ' + sum + ' €' : PKG[k].name + ' (' + PKG[k].price + ')';
    return 'Здравствуйте! Хочу подарочный сертификат «История вашего рода».\nКому: для ' + forText() + (fr ? '\nОт кого: от ' + fr : '') + '\nПакет: ' + what + '.' + tail;
  }
  var oSheet = $('#orderSheet'), oText = $('#sheetText'), oCopy = $('#sheetCopy');
  function showSheet(msg) {
    if (!oSheet) { location.href = TG; return; }
    oText.value = msg; oCopy.textContent = 'Скопировать';
    openDialog(oSheet);
    oText.focus(); oText.setSelectionRange(0, msg.length);
  }
  if (oCopy) oCopy.addEventListener('click', function () {
    oText.focus(); oText.setSelectionRange(0, oText.value.length);
    copyText(oText.value, function (ok) {
      oCopy.textContent = ok ? 'Скопировано' : 'Выделите текст и скопируйте';
      if (!ok) { oText.focus(); oText.setSelectionRange(0, oText.value.length); }
    });
  });
  function order() {
    var msg = orderMsg();
    copyText(msg, function (ok) {
      if (!ok) { showSheet(msg); return; }
      if (note) { note.textContent = 'Текст заказа скопирован — вставьте его в чат Telegram.'; note.className = 'order-note ok'; }
      flash('Текст заказа скопирован. Открываем Telegram — вставьте текст в чат.');
      setTimeout(function () { location.href = TG; }, 900);
    });
  }
  var touch = function () { touched = true; render(); };
  inFor.addEventListener('input', touch); inFrom.addEventListener('input', touch);
  $$('input[name="pkg"]').forEach(function (r) { r.addEventListener('change', touch); });
  $$('.chip', sums).forEach(function (b, _, all) {
    b.addEventListener('click', function () {
      all.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      sum = +b.getAttribute('data-sum'); touch();
    });
  });
  $('#orderBtn').addEventListener('click', function () { touched = true; order(); });
  $$('[data-pick]').forEach(function (a) { a.addEventListener('click', function () { setPkg(a.getAttribute('data-pick')); }); });
  /* все ссылки на Telegram на открытке идут через заказ (кроме «Открыть Telegram» в окне) */
  doc.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href*="t.me/"]');
    if (!a || a.hasAttribute('data-direct')) return;
    e.preventDefault();
    var k = a.getAttribute('data-pkg'); if (k) setPkg(k);
    order();
  });
  render();
})();
