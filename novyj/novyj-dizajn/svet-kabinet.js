/* Демо личного кабинета: этап исследования переключает древо, документы и переписку.
   Ничего никуда не отправляется: сообщения и фото живут только на странице. */
(function () {
  'use strict';
  var d = document, W = window;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { var e = d.createElement('i'); e.textContent = s; return e.innerHTML; }
  function nb(s) { return esc(s).replace(/(^|[\s(«])([А-Яа-яё]{1,2}) /g, '$1$2\u00a0').replace(/ —/g, '\u00a0—'); }
  function plural(n, a, b, c) { var x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c; }

  /* row — строка переписи 1897 года, картинка img/kabinet/stroka-N.webp */
  var P = {
    vy: { n: 'Ваша ветвь', rel: 'дед, отец и вы', t: 'Живых родных видите только вы. В отчёт они попадут так, как вы решите.' },
    q1: { n: 'Родители Семёна', rel: 'ваши прапрадед и прапрабабушка', t: 'Имён пока нет. Ищем их в переписи 1897 года.' },
    sem: { n: 'Семён Афонасьевич', rel: 'ваш прадед', row: 5, t: 'Восемь лет, сын хозяина. Читать ещё не умеет, живёт при отце. Родился около 1889 года.', t1: 'Имя и примерный год рождения знаем со слов семьи. Отчества никто не помнит.' },
    af: { n: 'Афонасий Арефьевич', rel: 'ваш прапрадед', row: 1, t: 'Хозяин двора, земледелец, 43 года. Родился около 1854 года.' },
    aref: { n: 'Арефий Казанцев', rel: 'отец вашего прапрадеда', t: 'В переписи его уже нет. Имя узнали по отчеству сына: Афонасий Арефьев.' },
    anis: { n: 'Анисья', rel: 'вдова Арефия', row: 12, t: 'Мачеха хозяина, 69 лет. Пасынок содержит её в своём доме.' },
    zh1: { n: 'Первая жена Афонасия', rel: 'мать Ивана', t: 'Василиса старше Ивана всего на девять лет. Значит, у него была другая мать. Ищем запись о браке в метрических книгах 1870-х.', t5: 'Книги за нужные годы не сохранились. Имени мы не придумали: в отчёте на этом месте стоит пометка.' },
    vas: { n: 'Василиса Петровна', rel: 'жена Афонасия', row: 2, t: '33 года. Родом из Уктузской волости Ишимского округа.', t4: '33 года, вторая жена хозяина. Родом из Уктузской волости Ишимского округа. Судя по возрасту детей, мать Семёна — она.' },
    fed: { n: 'Фёдор Казанцев', rel: 'брат Афонасия', t: 'До переписи не дожил. Известен по записям о вдове и сыне.' },
    step: { n: 'Степанида Ивановна', rel: 'вдова Фёдора', row: 9, t: '50 лет. Переписчик отметил: «немая с 1879 года». Живёт в доме деверя.' },
    ivan: { n: 'Иван Афонасьевич', rel: 'старший брат Семёна', row: 3, t: '24 года, ратник ополчения. Ушёл с женой в город на заработки.' },
    avd1: { n: 'Авдотья Еремеевна', rel: 'жена Ивана', row: 4, t: '23 года. Переписчик записал её дочерью, но отчество у неё другое: она невестка.' },
    feod: { n: 'Феодосия Афонасьевна', rel: 'сестра Семёна', row: 6, t: '12 лет. Уже работает на земле вместе с отцом.' },
    agr: { n: 'Агриппия Афонасьевна', rel: 'сестра Семёна', row: 7, t: '11 лет. Как и сестра, помогает отцу на земле.' },
    avd2: { n: 'Авдотья Афонасьевна', rel: 'младшая сестра Семёна', row: 8, t: 'Два года, младшая в доме.' },
    mih: { n: 'Михаил Фёдорович', rel: 'двоюродный брат Семёна', row: 10, t: '19 лет, женат. Работает на земле вместе с дядей.' },
    pal: { n: 'Палагея Максимовна', rel: 'жена Михаила', row: 11, t: '20 лет. Записана на втором листе: на первом не хватило места.' }
  };
  var stage = 4, who = 'sem', ready = false;
  var cap = $('#treeCap'), box = $('#who'), pan = $('.tree-pan');

  function showWho(id) {
    who = id;
    var p = P[id], t = (stage >= 5 && p.t5) || (stage >= 4 && p.t4) || (stage < 3 && p.t1) || p.t, row = stage >= 3 && p.row, sheet = row > 10 ? 2 : 1;
    $$('.tp').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === id ? 'true' : 'false'); });
    box.innerHTML = '<h3>' + esc(stage < 3 && id === 'sem' ? 'Семён Казанцев' : p.n) + '</h3><p class="rel">' + nb(p.rel) + '</p>' +
      '<p class="txt-p">' + nb(t) + '</p>' +
      (row ? '<figure><img src="img/kabinet/stroka-' + row + '.webp" width="564" height="121" alt="Запись в подлиннике переписи 1897 года"><figcaption>Так его записал переписчик: строка '.replace('его', /а$|я$/.test(p.n) ? 'её' : 'его') + row + '</figcaption></figure>' +
        '<button type="button" class="lnk" data-doc="' + sheet + '">Открыть весь лист</button>' : '');
  }
  function count(sel) { return $$(sel).filter(function (e) { return !e.hidden; }).length; }

  function apply(n) {
    var prev = stage, k = 0;
    stage = Math.max(1, Math.min(6, n));
    $$('[data-from]').forEach(function (e) {
      var f = +e.getAttribute('data-from'), to = +(e.getAttribute('data-to') || 6), on = stage >= f && stage <= to, was = !e.hasAttribute('hidden');
      e.toggleAttribute('hidden', !on);
      e.hidden = !on;
      e.classList.toggle('is-new', f === stage && stage > 1);
      var fresh = ready && on && !was && e.closest('.tree');
      e.classList.toggle('is-fresh', !!fresh);
      if (fresh && e.classList.contains('tp')) e.style.setProperty('--d', (k++ * .07).toFixed(2) + 's');
    });
    $$('.stop').forEach(function (l, i) {
      l.classList.toggle('is-now', i + 1 === stage); l.classList.toggle('is-done', i + 1 < stage);
      $('input', l).checked = i + 1 === stage;
    });
    $$('.rail-b').forEach(function (b) { b.disabled = +b.getAttribute('data-step') < 0 ? stage === 1 : stage === 6; });
    var found = count('.tp:not(.is-ghost)') - 1, gens = stage < 3 ? 4 : 6;
    cap.innerHTML = '<b>' + (stage < 3 ? 'Пока известен один прадед.' : 'Найдено ' + found + ' ' + plural(found, 'человек', 'человека', 'человек') + ', вместе с вами ' + gens + ' поколений.') + '</b> Нажмите на имя, чтобы узнать о\u00a0человеке.';
    $('[data-count="doc"]').textContent = count('.doc');
    $('[data-count="chat"]').textContent = count('.chat li');
    if (!$$('.tp').some(function (b) { return !b.hidden && b.getAttribute('data-p') === who; })) who = 'sem';
    showWho(who);
    if (prev !== stage && pan) center();
  }
  function center() { if (pan.scrollWidth > pan.clientWidth) pan.scrollLeft = pan.scrollWidth * .56 - pan.clientWidth / 2; }

  /* ---------- вкладки ---------- */
  var tabs = $$('.tabs [role="tab"]');
  function open(i, focus) {
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      d.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-on', on);
    });
    if (focus) tabs[i].focus({ preventScroll: true });
    if (i === 0) center();
  }
  function toSheet() {
    var y = $('.sheet').getBoundingClientRect().top + W.scrollY - $('#rail').offsetHeight - 60;
    if (W.scrollY > y) W.scrollTo(0, Math.max(0, y));
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { open(i); toSheet(); });
    t.addEventListener('keydown', function (e) {
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n == null) return; e.preventDefault(); open((n + tabs.length) % tabs.length, true);
    });
  });

  $('#rail').addEventListener('change', function (e) { apply(+e.target.value); });
  $$('.rail-b').forEach(function (b) { b.addEventListener('click', function () { apply(stage + +b.getAttribute('data-step')); }); });
  $('.tree').addEventListener('click', function (e) { var b = e.target.closest('.tp'); if (!b) return; showWho(b.getAttribute('data-p')); if (W.innerWidth < 1360) box.scrollIntoView({ block: 'nearest', behavior: W.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });

  d.addEventListener('click', function (e) {
    var l = e.target.closest('[data-doc]'), a = e.target.closest('[data-ask]');
    if (l) {
      open(1, true);
      var doc = $$('.doc').filter(function (x) { return $('.scan', x) && $('.scan', x).getAttribute('href').indexOf(l.getAttribute('data-doc') === '2' ? 'list-2' : 'list.webp') > 0; })[0];
      if (doc) doc.open = true;
      toSheet();
    }
    if (a) { open(2); toSheet(); var t = $('#sayText'); t.value = a.getAttribute('data-ask'); t.focus(); }
  });

  /* ---------- переписка ---------- */
  var last = '';
  $('#say').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('#sayText'), v = t.value.trim(); if (!v) { t.focus(); return; }
    var li = d.createElement('li'); li.className = 'me'; li.innerHTML = '<b>Вы, сейчас</b><p>' + esc(v) + '</p>';
    $('#chat').appendChild(li); last = v; t.value = '';
    $('#sayNote').hidden = false;
    $('[data-count="chat"]').textContent = count('.chat li');
  });
  $('#sayTg').addEventListener('click', function () { if (last && navigator.clipboard) navigator.clipboard.writeText(last).catch(function () {}); });

  /* ---------- свои фото: только на этой странице ---------- */
  var drop = $('#drop');
  function add(files) {
    Array.prototype.forEach.call(files || [], function (f) {
      if (!/^image\//.test(f.type)) return;
      var li = d.createElement('li');
      li.innerHTML = '<figure><img alt="Ваше фото"><figcaption></figcaption></figure>';
      $('img', li).src = URL.createObjectURL(f); $('figcaption', li).textContent = f.name.replace(/\.[^.]+$/, '');
      $('#prints').insertBefore(li, $('.add'));
    });
  }
  $('#addPhoto').addEventListener('change', function () { add(this.files); this.value = ''; });
  ['dragover', 'dragleave', 'drop'].forEach(function (n) {
    drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.toggle('is-over', n === 'dragover'); if (n === 'drop') add(e.dataTransfer.files); });
  });

  open(0); apply(4); center(); ready = true;
})();
