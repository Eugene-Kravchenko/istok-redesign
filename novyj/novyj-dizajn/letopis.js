/* «Исток», мир «Летопись»: общий скрипт для letopis.html и letopis-podarok.html.
   Каждый блок проверяет, есть ли его разметка на странице, и молча пропускается, если нет. */
(function () {
  'use strict';

  var d = document;
  var TG = 'https://t.me/+79220089761';
  var CODE = 'СЕРБИЯ';
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function store(k, v) {
    try {
      if (v === undefined) return window.localStorage.getItem(k);
      window.localStorage.setItem(k, v);
    } catch (e) { /* хранилище недоступно: работаем без него */ }
    return null;
  }

  /* ---------- одометр: колонка цифр на каждое место, текст для чтения экраном отдельно ---------- */
  function makeOdo(el) {
    var val = el.textContent.trim();
    var sr = d.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = val;
    var box = d.createElement('span');
    box.className = 'odo';
    box.setAttribute('aria-hidden', 'true');
    var cols = [];
    for (var i = 0; i < val.length; i++) {
      var dg = d.createElement('span');
      dg.className = 'odo__d';
      var s = d.createElement('span');
      s.className = 'odo__s';
      for (var n = 0; n < 10; n++) {
        var c = d.createElement('span');
        c.textContent = String(n);
        s.appendChild(c);
      }
      dg.appendChild(s);
      box.appendChild(dg);
      cols.push(s);
    }
    el.textContent = '';
    el.appendChild(sr);
    el.appendChild(box);
    function set(v) {
      v = String(v);
      sr.textContent = v;
      for (var j = 0; j < cols.length; j++) cols[j].style.setProperty('--n', v.charAt(j) || '0');
    }
    set(val);
    return { set: set };
  }

  /* ---------- первый экран: документ на полке прокручивает год ---------- */
  var heroNum = $('[data-hero-odo]');
  var heroCap = $('[data-hero-cap]');
  if (heroNum) {
    var heroOdo = makeOdo(heroNum);
    var capBase = heroCap ? heroCap.textContent : '';
    var shelf = $('.shelf');
    var showDoc = function (a) {
      heroOdo.set(a.getAttribute('data-year'));
      if (heroCap) heroCap.textContent = a.getAttribute('data-cap');
    };
    var resetDoc = function () {
      heroOdo.set('2026');
      if (heroCap) heroCap.textContent = capBase;
    };
    $$('.shelf__doc').forEach(function (a) {
      a.addEventListener('mouseenter', function () { showDoc(a); });
      a.addEventListener('focus', function () { showDoc(a); });
    });
    if (shelf) {
      shelf.addEventListener('mouseleave', resetDoc);
      shelf.addEventListener('focusout', function (e) {
        if (!shelf.contains(e.relatedTarget)) resetDoc();
      });
    }
  }

  /* ---------- бегущий год в шапке: какой год сейчас под серединой экрана ---------- */
  var run = $('.run');
  var runYear = $('[data-run]');
  var runLabel = $('[data-run-label]');
  if (run && runYear && 'IntersectionObserver' in window) {
    var runOdo = makeOdo(runYear);
    var hero = $('.hero');
    if (hero) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { run.classList.toggle('is-on', !e.isIntersecting); });
      }, { rootMargin: '-' + (parseInt(getComputedStyle(d.documentElement).getPropertyValue('--mast-h'), 10) || 76) + 'px 0px 0px 0px' }).observe(hero);
    } else {
      run.classList.add('is-on');
    }
    // год берётся у последней отметки, верх которой уже поднялся выше середины экрана
    var marks = $$('[data-chron]');
    var lastMark = null;
    var ticking = false;
    var updateRun = function () {
      ticking = false;
      var mid = window.innerHeight * 0.5;
      var cur = marks[0];
      for (var i = 0; i < marks.length; i++) {
        var r = marks[i].getBoundingClientRect();
        if (r.height && r.top <= mid) cur = marks[i];
      }
      if (cur === lastMark) return;
      lastMark = cur;
      runOdo.set(cur.getAttribute('data-chron'));
      if (runLabel) runLabel.textContent = cur.getAttribute('data-chron-label') || '';
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateRun); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateRun();
  }

  /* ---------- меню на телефоне ---------- */
  var menuBtn = $('.mast__menu');
  var menu = $('#menu');
  if (menuBtn && menu) {
    var setMenu = function (open) {
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.classList.toggle('is-open', open);
    };
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* ---------- подлинник и расшифровка: ползунок ---------- */
  $$('[data-cmp]').forEach(function (cmp) {
    var handle = $('.cmp__handle', cmp);
    var pos = 50;
    var set = function (p) {
      pos = Math.max(0, Math.min(100, p));
      cmp.style.setProperty('--pos', pos + '%');
      if (handle) {
        handle.setAttribute('aria-valuenow', String(Math.round(pos)));
        handle.setAttribute('aria-valuetext', pos < 8 ? 'почти вся расшифровка' : pos > 92 ? 'почти весь подлинник' : 'подлинник слева, расшифровка справа');
      }
    };
    var fromX = function (x) {
      var r = cmp.getBoundingClientRect();
      set((x - r.left) / r.width * 100);
    };
    var dragging = false;
    cmp.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      try { cmp.setPointerCapture(e.pointerId); } catch (err) { /* не критично */ }
      fromX(e.clientX);
    });
    cmp.addEventListener('pointermove', function (e) { if (dragging) fromX(e.clientX); });
    var stop = function () { dragging = false; };
    cmp.addEventListener('pointerup', stop);
    cmp.addEventListener('pointercancel', stop);
    if (handle) {
      handle.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowLeft' || k === 'ArrowDown') set(pos - 5);
        else if (k === 'ArrowRight' || k === 'ArrowUp') set(pos + 5);
        else if (k === 'Home') set(0);
        else if (k === 'End') set(100);
        else return;
        e.preventDefault();
      });
    }
    set(50);
  });

  /* ---------- скоропись 1699: строка расшифровки ведёт синюю линию по подлиннику ---------- */
  var guide = $('[data-guide]');
  var lineBtns = $$('.lines button[data-gy]');
  if (guide && lineBtns.length) {
    var pick = function (b) {
      lineBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      guide.style.setProperty('--gy', b.getAttribute('data-gy') + '%');
    };
    lineBtns.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
    var first = lineBtns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || lineBtns[0];
    pick(first);
  }

  /* ---------- мельница: планы сменяют друг друга, пока читаешь ---------- */
  var plates = $$('.mill__frame figure');
  var panels = $$('.mill__panel[data-plate]');
  if (plates.length && panels.length) {
    var plateOn = 0;
    var millTick = false;
    var updateMill = function () {
      millTick = false;
      var mid = window.innerHeight * 0.55;
      var n = +panels[0].getAttribute('data-plate');
      panels.forEach(function (p) { if (p.getBoundingClientRect().top <= mid) n = +p.getAttribute('data-plate'); });
      if (n === plateOn) return;
      plateOn = n;
      plates.forEach(function (f, i) { f.classList.toggle('is-on', i === n); });
    };
    window.addEventListener('scroll', function () {
      if (!millTick) { millTick = true; window.requestAnimationFrame(updateMill); }
    }, { passive: true });
    updateMill();
  }

  /* ---------- дело 1767: поиск фамилии ---------- */
  // [фамилия, имя, деревня, листы, что записано]
  var ZUD = [
    ['Ишин', 'Малафей', 'Долинина', '40', 'В Петров пост 1768 года приехал на исповедь, а священник сначала заставил работать на себя.'],
    ['Пелымский', 'Иван', 'Долинина', '40', 'В Петров пост 1768 года приехал на исповедь, а священник сначала заставил работать на себя.'],
    ['Казанцев', 'Леонтей', 'Долинина', '40', 'В Петров пост 1768 года приехал на исповедь, а священник сначала заставил работать на себя.'],
    ['Долинин', 'Петр', 'Долинина', '40', 'В Петров пост 1768 года приехал на исповедь, а священник сначала заставил работать на себя.'],
    ['Власов', 'Егор', 'Долинина', '40', 'В Петров пост 1768 года приехал на исповедь, а священник сначала заставил работать на себя.'],
    ['Казанцов', 'Пуд', 'Долинина', '40', 'Отдал 3 рубля за венчание, но священник не обвенчал и отослал в Красноярскую слободу.'],
    ['Софронов', 'Федор', 'Долинина', '40', 'За венчание священник взял 2 рубля и четыре четверти пшеницы.'],
    ['Улыбин', 'Василий', 'Ярковая', '40', 'Священнику показалась мелкой могила жены, и он «бил своеручно нещадно». За второй брак взял 3 рубля.'],
    ['Пургин', 'Герасим', 'Ярковая', '40', 'В 1769 году попадья взяла у него коноплю, а когда он просил вернуть, прыснула ему в глаза пивом.'],
    ['Сабаев', 'Степан', 'Ярковая', '40', 'В его доме Пургин просил попадью вернуть коноплю.'],
    ['Ваганов', 'Афанасий', '', '41', 'За венчание отдал 5 рублей и десять аршин холста, а венчали его в Красноярской слободе.'],
    ['Зорин', 'Федор', '', '41', 'Священник бил его в доме крестьянина Афанасия Малцова.'],
    ['Малцов', 'Афанасий', '', '41', 'В его доме священник бил Федора Зорина.'],
    ['Суботин', 'Евдоким', '', '41', 'Отдал за венчание 2 рубля.'],
    ['Крылов', 'Игнатей', '', '41', 'Отдал за венчание 3 рубля.'],
    ['Медведев', 'Василий', '', '41', 'За молитву и крещение младенца отдал 15 копеек и двух поросят.'],
    ['Куроптев', 'Степан', 'Нижние Ярки', '41', 'За молитву младенцу день работал на священника.'],
    ['Куроптев', 'Семен', 'Нижние Ярки', '41, 42', 'За молитву младенцу делал священнику двери, за венчание отдал 3 рубля 30 копеек.'],
    ['Валов', 'Антон', 'Нижние Ярки', '41', 'Священник взял у него пуд железа, два топора и две косы и не заплатил.'],
    ['Брекоткин', 'Иван', 'Нижние Ярки', '41', 'Его сына Анисима священник записал не бывшим у исповеди.'],
    ['Рябов', 'Петр', 'Нижние Ярки', '41', 'За венчание второго брака отдал 3 рубля 50 копеек.'],
    ['Метелев', 'Федор', 'Нижние Ярки', '41', 'За венчание отдал 4 рубля.'],
    ['Штинников', 'Степан', 'Боровлянка', '42', 'В Успенский пост 1769 года заплатил, чтобы его записали бывшим у исповеди, а священник не записал.'],
    ['Алферов', 'Евтихий', 'Боровлянка', '42', 'В Успенский пост 1769 года заплатил, чтобы его записали бывшим у исповеди, а священник не записал.'],
    ['Крюков', 'Борис', 'Боровлянка', '42', 'В Успенский пост 1769 года заплатил, чтобы его записали бывшим у исповеди, а священник не записал.'],
    ['Шевелев', 'Иван', 'Боровлянка', '42', 'В Успенский пост 1769 года заплатил, чтобы его записали бывшим у исповеди, а священник не записал.'],
    ['Волков', 'Михайло', 'Боровлянка', '42', 'В Успенский пост 1769 года заплатил, чтобы его записали бывшим у исповеди, а священник не записал.'],
    ['Кошуков', 'Тимофей', 'Казанцова', '42', 'С женой пришёл на исповедь, священник не принял.'],
    ['Огорелков', 'Иван', 'Казанцова', '42', 'С братом Прохором и сестрой Афимьей пришёл на исповедь, священник не принял.'],
    ['Томних', 'Клеметей', 'Казанцова', '42', 'Десятник. Пожаловался, что священник занял покосы и грозился зарубить косой всякого, кто зайдёт.'],
    ['Долгих', 'Яков', 'Казанцова', '42', 'Пришёл на исповедь, священник не принял.'],
    ['Быков', 'Степан', 'Казанцова', '42', 'За похороны отдал рубль и четверть овса. Когда не дал ещё двух рублей, священник его бил.'],
    ['Феклистов', 'Михайло', 'Казанцова', '42', 'За венчание отдал рубль 50 копеек.'],
    ['Быков', 'Леонтий', 'Казанцова', '42', 'Немой и глухой. Священник каждый год пишет его не бывшим у исповеди.'],
    ['Бухалов', 'Филип', 'Казанцова', '42', 'Священник не допустил его к причастию.'],
    ['Шевелев', 'Иван', 'Казанцова', '42', 'Звал священника с молитвой к родильнице, а тот уехал по ягоды.'],
    ['Бухалов', 'Нифонт', '', '43', 'Церковный староста. Священник взял церковные плахи на свой дом и не вернул.'],
    ['Семибратова', 'Фёкла', 'Селезнева', '43', 'В 1767 году с двумя дочерьми пришла на исповедь, священник не принял и записал не бывшими.'],
    ['Третьякова', 'Катерина', 'Селезнева', '43', 'Пришла на исповедь, священник не принял и записал не бывшей.'],
    ['Фугаева', 'Матрена', 'Селезнева', '43', 'Пришла на исповедь, священник не принял и записал не бывшей.'],
    ['Гребенщиков', 'Петр', 'Селезнева', '43', 'За венчание отдал 2 рубля, а венчали его в Красноярской слободе.'],
    ['Долгушин', 'Александр', 'Селезнева', '43', 'За венчание отдал 3 рубля 50 копеек.'],
    ['Попков', 'Никита', 'Шадринская', '43', 'За венчание отдал 2 рубля 50 копеек.'],
    ['Русаков', 'Тимофей', 'Ренева', '43', 'В 1767 году священник отнял у него чарки, бил до крови и выдрал бороду.'],
    ['Санников', 'Захар', 'Ренева', '43', 'За венчание отдал 2 рубля 15 копеек.'],
    ['Обрядов', 'Борис', 'Яровская', '43', 'В 1767 году отдал два пуда рыбы, чтобы его записали бывшим у исповеди.'],
    ['Шепелин', 'Семен', 'Яровская', '43', 'Отдал 40 копеек, чтобы его записали бывшим у исповеди.'],
    ['Дорохин', 'Михайло', 'Яровская', '43', 'Священник увёз с его луга 25 копён сена.'],
    ['Батурин', 'Семен', '', '43', 'Староста. Опись подписана за него, по его просьбе.'],
    ['Пневской', 'Иван', '', '43', 'Приложил руку к описи вместо старосты.']
  ];
  var VILLAGES = ['Долинина', 'Ярковая', 'Нижние Ярки', 'Боровлянка', 'Казанцова', 'Селезнева', 'Шадринская', 'Ренева', 'Яровская'];
  function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z\- ]/g, '').trim(); }
  function stem(s) { return norm(s).replace(/(ова|ева|ина|ов|ев|ин|ын|ой|ий|ая|их)$/, ''); }
  function stemKeep(s) { var n = norm(s); return /их$/.test(n) ? n : stem(n); }

  var zForm = $('[data-zud]');
  if (zForm) {
    var zInput = $('#zq', zForm);
    var zOut = $('[data-found]', zForm);
    var chips = $$('.chip', zForm);
    var sheets = $$('.zud__sheet[data-sheet]');
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var zSearch = function (q) {
      var qs = stemKeep(q);
      sheets.forEach(function (s) { s.classList.remove('is-hit'); });
      if (qs.length < 2) {
        zOut.innerHTML = '<p class="found__msg">Впишите фамилию, хотя бы три буквы.</p>';
        return;
      }
      var hits = ZUD.filter(function (r) {
        var es = stemKeep(r[0]);
        return es === qs || (qs.length >= 4 && es.indexOf(qs) === 0);
      });
      var village = VILLAGES.filter(function (v) { return stem(v.split(' ').pop()) === qs; })[0];
      var html = '';
      if (hits.length) {
        var hitSheets = {};
        hits.forEach(function (r) { r[3].split(', ').forEach(function (n) { hitSheets[n] = true; }); });
        sheets.forEach(function (s) { s.classList.toggle('is-hit', !!hitSheets[s.getAttribute('data-sheet')]); });
        var n = hits.length;
        var word = (n % 10 === 1 && n % 100 !== 11) ? 'запись' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'записи' : 'записей';
        html += '<p class="found__msg">В деле ' + n + ' ' + word + '. Листы с ними отмечены синим.</p><ul class="found__list">';
        hits.forEach(function (r) {
          html += '<li><b>' + esc(r[0] + ' ' + r[1]) + (r[2] ? ', д.&nbsp;' + esc(r[2]) : '') + '</b><span class="shifr">л.&nbsp;' + esc(r[3]) + '</span><p>' + esc(r[4]) + '</p></li>';
        });
        html += '</ul>';
        if (village) html += '<p class="found__msg">А ещё в деле есть деревня ' + esc(village) + '.</p>';
      } else {
        html = '<p class="found__msg">' + (village ? 'Такой фамилии в этих листах нет, но есть деревня ' + esc(village) + '. ' : 'В этих четырёх листах такой фамилии нет. ') +
          'Это одно дело из тысяч: на бесплатной оценке скажем, где искать ваш род. <a class="link" href="#zayavka">Получить оценку</a></p>';
      }
      zOut.innerHTML = html;
    };
    zForm.addEventListener('submit', function (e) {
      e.preventDefault();
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.textContent.trim() === zInput.value.trim() ? 'true' : 'false'); });
      zSearch(zInput.value);
    });
    chips.forEach(function (c) {
      c.setAttribute('aria-pressed', 'false');
      c.addEventListener('click', function () {
        zInput.value = c.textContent.trim();
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        zSearch(zInput.value);
      });
    });
  }

  /* ---------- вкладки отчётов ---------- */
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    var select = function (t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
        var p = d.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (j === null) return;
        e.preventDefault();
        select(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
    var cur = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    if (cur) select(cur);
  });

  /* ---------- цены: рубли или евро ---------- */
  var prices = $('.prices[data-cur]');
  if (prices) {
    var curBtns = $$('[data-cur-btn]', prices);
    var setCur = function (c) {
      prices.setAttribute('data-cur', c);
      curBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cur-btn') === c ? 'true' : 'false'); });
      store('letopis-cur', c);
    };
    curBtns.forEach(function (b) { b.addEventListener('click', function () { setCur(b.getAttribute('data-cur-btn')); }); });
    var saved = store('letopis-cur');
    if (saved === 'eur' || saved === 'rub') setCur(saved);
    $$('[data-show-eur]').forEach(function (a) { a.addEventListener('click', function () { setCur('eur'); }); });
  }

  /* ---------- просмотр документа ---------- */
  var viewer = $('#viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    var vImg = d.createElement('img');
    vImg.alt = '';
    $('[data-viewer-body]', viewer).appendChild(vImg);
    var vCap = $('#viewer-cap');
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a.zoom[data-full]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var inner = $('img', a);
      vImg.src = a.getAttribute('data-full');
      vImg.alt = inner ? inner.alt : '';
      vCap.textContent = a.getAttribute('data-cap') || (inner ? inner.alt : '');
      viewer.showModal();
    });
    $('[data-close]', viewer).addEventListener('click', function () { viewer.close(); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener('close', function () { vImg.removeAttribute('src'); });
  }

  /* ---------- копирование текста ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = d.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    d.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = d.execCommand('copy'); } catch (e) { ok = false; }
    d.body.removeChild(ta);
    return ok;
  }
  var toastEl = null;
  var toastT = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = d.createElement('p');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      d.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    void toastEl.offsetWidth;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3200);
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var src = $(b.getAttribute('data-copy'));
    if (!src) return;
    copyText(src.value || src.textContent).then(function (ok) {
      if (ok) toast('Текст скопирован');
      else { src.focus(); src.select && src.select(); toast('Выделите текст и скопируйте вручную'); }
    });
  });

  /* ---------- заявка: проверка и честный запасной путь ---------- */
  var lead = $('#lead');
  if (lead) {
    var fName = $('#f-name'), fContact = $('#f-contact'), fAbout = $('#f-about'), fConsent = $('#f-consent');
    var fb = $('[data-fallback]', lead), fText = $('#f-text');
    var setErr = function (input, msg) {
      var help = d.getElementById(input.id + '-help');
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (help) help.textContent = msg || '';
      if (msg) input.setAttribute('aria-describedby', input.id + '-help');
    };
    [fName, fContact].forEach(function (i) { i.addEventListener('input', function () { if (i.value.trim()) setErr(i, ''); }); });
    fConsent.addEventListener('change', function () { if (fConsent.checked) setErr(fConsent, ''); });
    lead.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      if (!fName.value.trim()) { setErr(fName, 'Напишите, как к вам обращаться'); bad = bad || fName; }
      if (fContact.value.trim().length < 5) { setErr(fContact, 'Нужен телефон или ник в Telegram, чтобы мы ответили'); bad = bad || fContact; }
      if (!fConsent.checked) { setErr(fConsent, 'Без согласия на обработку данных мы не сможем ответить'); bad = bad || fConsent; }
      if (bad) { bad.focus(); return; }
      var text = 'Заявка на бесплатную оценку («Исток»)\n' +
        'Имя: ' + fName.value.trim() + '\n' +
        'Контакт: ' + fContact.value.trim() + '\n' +
        (fAbout.value.trim() ? 'О семье: ' + fAbout.value.trim() + '\n' : '') +
        'Согласие на обработку персональных данных: да';
      var endpoint = lead.getAttribute('data-endpoint');
      var showFallback = function () {
        fText.value = text;
        fb.hidden = false;
        fb.scrollIntoView({ block: 'nearest', behavior: mqReduce && mqReduce.matches ? 'auto' : 'smooth' });
        $('[data-copy]', fb).focus({ preventScroll: true });
      };
      if (!endpoint) { showFallback(); return; }
      var btn = $('button[type="submit"]', lead);
      btn.setAttribute('aria-busy', 'true');
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: fName.value.trim(), contact: fContact.value.trim(), about: fAbout.value.trim(), consent: true })
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        lead.innerHTML = '<p class="lead">Спасибо! Заявка у нас. Ответим в течение рабочего дня.</p>';
      }).catch(showFallback).then(function () { btn.removeAttribute('aria-busy'); });
    });
  }

  /* ---------- нижняя панель на телефоне прячется у формы ---------- */
  var dock = $('[data-dock]');
  var dockHide = $$('#zayavka, #make, .foot');
  if (dock && dockHide.length && 'IntersectionObserver' in window) {
    var seen = new Set();
    var dockIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      dock.classList.toggle('is-away', seen.size > 0);
    }, { rootMargin: '0px 0px -20% 0px' });
    dockHide.forEach(function (el) { dockIo.observe(el); });
  }

  /* =========================================================
     страница подарка
     ========================================================= */
  var make = $('#make-form');
  if (!make) return;

  var PKG = {
    first: { name: 'Первый шаг', sum: '390 €', cert: 'Первый шаг: одна линия, 2-3 поколения' },
    line: { name: 'Линия', sum: '790 €', cert: 'Линия: одна ветвь рода вглубь, 4-6 поколений' },
    rod: { name: 'Род', sum: '1 290 €', cert: 'Род: несколько линий, 5-7 поколений' },
    card: { name: 'Подарочная карта', sum: '', cert: '' }
  };
  var BONUS = {
    '10': 'скидка 10 % на любой пакет',
    card: 'печатная открытка-сертификат с доставкой по Сербии в подарок',
    meet: 'личная встреча: покажем настоящий отчёт-книгу'
  };
  var params = new URLSearchParams(window.location.search);
  var bKey = params.get('b');
  if (!BONUS[bKey]) bKey = /serbia/i.test(params.get('utm_source') || '') ? 'card' : null;
  var bonus = bKey ? BONUS[bKey] : '';
  var promo = $('[data-promo]');
  if (promo && bonus) {
    promo.innerHTML = 'Для читателей «Сербия — LIVE»: по слову ' + CODE + ' <b>' + bonus + '</b>.';
    promo.hidden = false;
  }

  var gTo = $('#g-to'), gFrom = $('#g-from');
  var sums = $('[data-sums]');
  var cTo = $('[data-cert-to]'), cFrom = $('[data-cert-from]'), cFromRow = $('[data-cert-from-row]'), cPkg = $('[data-cert-pkg]');
  var phTo = cTo ? cTo.textContent : '';

  function cleanTo(v) { return v.trim().replace(/^для\s+/i, ''); }
  function state() {
    var p = (make.querySelector('input[name="pkg"]:checked') || {}).value || 'line';
    var s = (make.querySelector('input[name="sum"]:checked') || {}).value || '100';
    var pk = PKG[p];
    var sum = p === 'card' ? s + ' €' : pk.sum;
    var cert = p === 'card' ? 'Подарочная карта на ' + s + ' €' : pk.cert;
    return { to: cleanTo(gTo.value), from: gFrom.value.trim(), key: p, name: pk.name, sum: sum, cert: cert };
  }
  function render() {
    var st = state();
    if (sums) sums.hidden = st.key !== 'card';
    cTo.textContent = st.to || phTo;
    cTo.classList.toggle('is-ph', !st.to);
    cFrom.textContent = st.from;
    cFromRow.hidden = !st.from;
    cPkg.textContent = st.cert;
  }
  make.addEventListener('input', render);
  make.addEventListener('change', render);
  make.addEventListener('submit', function (e) { e.preventDefault(); order(orderMsg()); });
  render();

  function orderMsg() {
    var st = state();
    return 'Здравствуйте! Хочу заказать подарочный сертификат «Истока».\n' +
      'Для кого: ' + (st.to || 'напишу в чате') + '\n' +
      'От кого: ' + (st.from || 'напишу в чате') + '\n' +
      'Исследование: ' + st.name + ', ' + st.sum + '\n' +
      (bonus ? 'Бонус для читателей: ' + bonus + '\n' : '') +
      'Кодовое слово: ' + CODE;
  }
  function plainMsg(text) {
    return text + '\n' + (bonus ? 'Бонус для читателей: ' + bonus + '\n' : '') + 'Кодовое слово: ' + CODE;
  }

  var sheet = $('#sheet');
  function showSheet(text) {
    var ta = $('#sheet-text');
    ta.value = text;
    if (sheet && typeof sheet.showModal === 'function') {
      sheet.showModal();
      ta.focus();
      ta.select();
    } else {
      window.location.href = TG;
    }
  }
  if (sheet) {
    $('[data-close]', sheet).addEventListener('click', function () { sheet.close(); });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  }
  function order(text) {
    copyText(text).then(function (ok) {
      if (!ok) { showSheet(text); return; }
      toast('Текст заказа скопирован. Открываем Telegram: вставьте его в чат.');
      setTimeout(function () { window.location.href = TG; }, 900);
    });
  }

  $$('[data-order]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); order(orderMsg()); });
  });
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="https://t.me/"]');
    if (!a || a.hasAttribute('data-direct') || a.hasAttribute('data-order') || a.closest('#sheet')) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    order(plainMsg(a.getAttribute('data-msg') || 'Здравствуйте! Хочу спросить о подарочном сертификате «Истока».'));
  });

  $$('[data-pick]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = make.querySelector('input[name="pkg"][value="' + b.getAttribute('data-pick') + '"]');
      if (r) { r.checked = true; render(); }
      var target = $('#make');
      target.scrollIntoView({ behavior: mqReduce && mqReduce.matches ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () { gTo.focus({ preventScroll: true }); }, 450);
    });
  });
  $$('[data-focus]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = $(a.getAttribute('data-focus'));
      if (t) setTimeout(function () { t.focus({ preventScroll: true }); }, 450);
    });
  });
})();
