/* Демо личного кабинета: этап исследования переключает новости, древо, отчёт, документы и переписку.
   Ничего никуда не отправляется: сообщения и фото живут только на странице. */
(function () {
  'use strict';
  var d = document, W = window, K = 'img/kabinet/';
  var calm = W.matchMedia('(prefers-reduced-motion: reduce)');
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { var e = d.createElement('i'); e.textContent = s; return e.innerHTML; }
  function nb(s) { return esc(s).replace(/(^|[\s(«])([А-Яа-яё]{1,2}) /g, '$1$2 ').replace(/ —/g, ' —').replace(/(\d) (года?|лет)/g, '$1 $2'); }


  /* люди древа: t — текст, tN — текст с этапа N (t1 — до третьего этапа), ph — фото, docs — ключи документов, ch — глава отчёта */
  var P = {
    grig0: { n: 'Отец Фёдора', rel: 'имя знаем по отчеству: Григорий', t: 'Ищем запись о рождении Фёдора. В ней назовут и отца, и мать.' },
    grig: { n: 'Григорий Иванович', rel: 'отец Фёдора', t: 'Родился 2 января 1850 года в деревне Тупиковой. Четырнадцать детей от двух браков.', docs: ['1850', '1850r', '1869', '1897'] },
    sekl: { n: 'Секлетиния Дмитриевна', rel: 'мать Фёдора', t: 'Писари писали её имя по-разному: Секлетиния, Сиклитикия, Синклитикия. Умерла в 1897 году.', docs: ['1869', 'vypiski'] },
    andr: { n: 'Андрей Григорьевич', rel: 'младший брат Фёдора', ph: ['p-andrey3', 'Андрей Григорьевич в форме'], sign: 1, t: 'Воевал с японцами, в 1910 году был на сельском сходе, дожил до 89 лет. Ещё недавно о нём никто в семье не знал.', docs: ['1897', 'prigovor', 'mogila', 'foto1908'], ch: 3 },
    ekz: { n: 'Екатерина Зотиковна', rel: 'первая жена Фёдора', t: 'Мать Гавриила и Семёна. Умерла в мае 1898 года.', docs: ['1891'] },
    fed: { n: 'Фёдор Григорьевич', rel: 'ваш прапрапрадед', ph: ['p-fedor', 'Фёдор Григорьевич Тупиков'], t: 'Поставил в Больших Ярках рубленый дом под железной крышей. В 1930 году дом отняли, и последние шесть лет он прожил у дочери Екатерины.', docs: ['1869', '1891', '1897', 'rasskaz'], ch: 2 },
    luk: { n: 'Лукерья Александровна', rel: 'вторая жена Фёдора', t: 'Мать Екатерины и Степана. Ещё у неё были дочери Мария и Анастасия.' },
    evd: { n: 'Евдокия Григорьевна', rel: 'сестра Фёдора', t: 'Её крестили в один день с племянником Семёном. Она старше его на три недели.', docs: ['1891'] },
    fed2: { n: 'Фёдор-младший', rel: 'брат Фёдора по отцу', t: 'По рассказам семьи, ушёл с белыми и умер от ран.', t4: 'Умер 17 октября 1919 года «от ранения», в 21 год. Семья помнит, что он отступал с белыми.', docs: ['rasskaz'] },
    gav: { n: 'Гавриил Фёдорович', rel: 'старший брат Семёна', t: 'Родился 19 марта 1889 года.', docs: ['vypiski'] },
    sem: { n: 'Семён Фёдорович', rel: 'ваш прапрадед', ph: ['p-troe', 'Семён в центре, рядом отец и жена'], t: 'Вернулся с Первой мировой с наградами. Какими, выясняем.', t4: 'Младший унтер-офицер. Ранен ночью 25 июля 1916 года в атаке на реке Стоход.', docs: ['1891', '1909', '1916', 'stohod', '1943'], ch: 1 },
    aks: { n: 'Аксинья Яковлевна', rel: 'ваша прапрабабушка', t: 'Урождённая Барабанщикова. В записи о свадьбе её назвали Ксенией, это то же имя.', t1: 'Жена Семёна. Девичью фамилию ищем.', docs: ['1909', 'proshenie'] },
    ekk: { n: 'Екатерина Фёдоровна', rel: 'дочь Фёдора', t: 'Вышла замуж в соседнюю деревню. Забрала отца к себе, когда у него отняли дом.', docs: ['rasskaz'] },
    step: { n: 'Степан Фёдорович', rel: 'сын Фёдора от второго брака', ph: ['p-stepan', 'Степан Фёдорович'], t: 'В 1928 году уехал из села в Ишим.', docs: ['rasskaz'] },
    anna: { n: 'Анна Семёновна', rel: 'ваша прабабушка', t: 'В двенадцать лет села верхом на конную косилку. Когда муж ушёл на фронт, заменила его и стала возчиком.', docs: ['1917', 'gazeta'], ch: 0 },
    kat: { n: 'Екатерина Семёновна', rel: 'младшая сестра Анны', t: 'Родилась 16 ноября 1924 года.' },
    vy: { n: 'Ваша ветвь', rel: 'бабушка, мама и вы', t: 'Живых родных видите только вы. В отчёт они попадут так, как вы решите.' }
  };
  var stage = 5, who = 'fed', page = 3, ready = false;
  var box = $('#who'), pan = $('.tree-pan');

  function docOpen(k) { var e = d.getElementById('d-' + k); return e && +e.getAttribute('data-from') <= stage ? e : null; }
  function showWho(id) {
    who = id;
    var p = P[id], t = p.t, k;
    for (k = 1; k < 7; k++) if (p['t' + k] && (k === 1 ? stage < 3 : stage >= k)) t = p['t' + k];
    $$('.tp').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === id ? 'true' : 'false'); });
    var docs = (p.docs || []).filter(docOpen).map(function (x) {
      return '<li><button type="button" class="lnk" data-doc="' + x + '">' + $('#d-' + x + ' b').innerHTML + '</button></li>';
    }).join('');
    box.innerHTML = (p.ph ? '<img class="who-ph" src="' + K + p.ph[0] + '.webp" alt="' + esc(p.ph[1]) + '">' : '') +
      '<div><h3>' + esc(p.n) + '</h3><p class="rel">' + nb(p.rel) + '</p><p class="txt-p">' + nb(t) + '</p>' +
      (p.sign ? '<img class="who-sign" src="' + K + 'podpis.webp" width="480" height="141" alt="Подпись Андрея Тупикова">' : '') +
      (docs ? '<ul class="who-docs">' + docs + '</ul>' : '') +
      (p.ch != null && stage >= +$('.pg[data-page="' + p.ch + '"] [data-from]').getAttribute('data-from') ? '<button type="button" class="ask" data-ch="' + p.ch + '" data-go>Глава в отчёте</button>' : '') + '</div>';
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
      if (fresh && e.classList.contains('tp')) e.style.setProperty('--d', (k++ * .05).toFixed(2) + 's');
    });
    $$('.stop').forEach(function (l, i) {
      l.classList.toggle('is-now', i + 1 === stage); l.classList.toggle('is-done', i + 1 < stage);
      $('input', l).checked = i + 1 === stage;
    });
    $$('.rail-b').forEach(function (b) { b.disabled = +b.getAttribute('data-step') < 0 ? stage === 1 : stage === 6; });
    $('[data-count="doc"]').textContent = count('.doc');
    $('[data-count="chat"]').textContent = count('.chat li');
    if (!$$('.tp').some(function (b) { return !b.hidden && b.getAttribute('data-p') === who; })) who = 'fed';
    showWho(who);
    if (prev !== stage) center();
  }
  function center() { if (pan.scrollWidth > pan.clientWidth) pan.scrollLeft = pan.scrollWidth * 2.5 / 6 - pan.clientWidth / 2; }

  /* ---------- вкладки ---------- */
  var tabs = $$('.tabs [role="tab"]');
  function open(i, focus) {
    if (typeof i === 'string') i = tabs.indexOf(d.getElementById('t-' + i));
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      d.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-on', on);
    });
    if (focus) tabs[i].focus({ preventScroll: true });
    center();
  }
  function top(el) { return el.getBoundingClientRect().top + W.scrollY - $('#rail').offsetHeight - 14; }
  function toSheet() { var y = top($('.sheet')); if (W.scrollY > y) W.scrollTo(0, Math.max(0, y)); }
  function toEl(el) { W.scrollTo({ top: Math.max(0, top(el)), behavior: calm.matches ? 'auto' : 'smooth' }); }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { open(i); toSheet(); });
    t.addEventListener('keydown', function (e) {
      var n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n == null) return; e.preventDefault(); open((n + tabs.length) % tabs.length, true);
    });
  });

  /* ---------- отчёт: одна глава за раз ---------- */
  function chapter(n) {
    page = n;
    $$('.pg').forEach(function (p) { p.classList.toggle('is-on', +p.getAttribute('data-page') === n); });
    $$('.rep-toc [data-ch]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-ch') === n ? 'true' : 'false'); });
  }

  $('#rail').addEventListener('change', function (e) { apply(+e.target.value); });
  $$('.rail-b').forEach(function (b) { b.addEventListener('click', function () { apply(stage + +b.getAttribute('data-step')); }); });
  $('.tree').addEventListener('click', function (e) {
    var b = e.target.closest('.tp'); if (!b) return;
    showWho(b.getAttribute('data-p'));
    if (box.getBoundingClientRect().top > W.innerHeight - 160) box.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  });

  d.addEventListener('click', function (e) {
    var l = e.target.closest('[data-doc]'), a = e.target.closest('[data-ask]'), c = e.target.closest('[data-ch]');
    if (l) {
      var doc = docOpen(l.getAttribute('data-doc')); if (!doc) return;
      open('docs'); doc.open = true; toEl(doc); $('summary', doc).focus({ preventScroll: true });
    }
    if (a) { open('chat'); toSheet(); var t = $('#sayText'); t.value = a.getAttribute('data-ask'); t.focus(); }
    if (c) {
      chapter(+c.getAttribute('data-ch'));
      if (c.hasAttribute('data-go')) { open('rep', true); toSheet(); }
      else if (W.innerWidth < 900) toEl($('#pages'));
    }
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

  chapter(page); open('obzor'); apply(stage); ready = true;
})();
