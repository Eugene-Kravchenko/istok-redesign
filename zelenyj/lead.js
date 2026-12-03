/* ИСТОК — отправка заявок на /api/lead.
   Экран «Спасибо» показывает app.js. Здесь: сбор данных, согласие на обработку
   персональных данных, рекламные метки (UTM) и запасной способ связи,
   если заявку не удалось доставить. */
(function () {
  'use strict';

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  try {
    var q = new URLSearchParams(location.search), got = {};
    UTM_KEYS.forEach(function (k) { if (q.get(k)) got[k] = q.get(k); });
    if (Object.keys(got).length) sessionStorage.setItem('istok_utm', JSON.stringify(got));
    if (sessionStorage.getItem('istok_ref') === null) sessionStorage.setItem('istok_ref', document.referrer || '');
  } catch (e) {}

  function meta() {
    var m = { page: location.pathname };
    try {
      m.utm = JSON.parse(sessionStorage.getItem('istok_utm') || 'null');
      m.referrer = sessionStorage.getItem('istok_ref') || '';
    } catch (e) {}
    return m;
  }

  /* Текст заявки для ручной отправки: только то, что ввёл человек. */
  function leadText(p) {
    var out = ['Заявка с сайта «Исток»'];
    if (p.name) out.push('Имя: ' + p.name);
    if (p.phone) out.push('Телефон: ' + p.phone);
    if (p.messenger) out.push('Удобная связь: ' + p.messenger);
    if (p.about) out.push('О роде: ' + p.about);
    (p.answers || []).forEach(function (a) { if (a.a && a.a !== '—') out.push(a.q + ' — ' + a.a); });
    return out.join('\n');
  }

  function copyField(t, btn) {
    var done = function (ok) { btn.textContent = ok ? 'Скопировано ✓' : 'Выделите текст и скопируйте'; };
    t.focus(); t.select();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(t.value).then(function () { done(true); }, function () { done(document.execCommand('copy')); });
      } else { done(document.execCommand('copy')); }
    } catch (e) { done(false); }
  }

  /* Заявка не дошла: честно говорим об этом и показываем введённые данные,
     чтобы их можно было скопировать и отправить в Telegram. */
  function showFallback(scope, payload) {
    var box = scope && scope.querySelector('.lead-fallback');
    if (!box) return;
    var wrap = box.parentNode;
    var h = wrap && wrap.querySelector('h3');
    if (h) h.textContent = 'Заявка не отправилась';
    if (wrap) {
      Array.prototype.forEach.call(wrap.children, function (el) {
        var tag = (el.tagName || '').toLowerCase();
        if (tag === 'p' || tag === 'svg') el.style.display = 'none';
      });
    }
    if (payload && !box.querySelector('.lead-fallback__data')) {
      var lab = document.createElement('div');
      lab.style.marginTop = '10px';
      lab.textContent = 'Ваши данные — скопируйте и отправьте нам:';
      var t = document.createElement('textarea');
      t.className = 'lead-fallback__data'; t.readOnly = true; t.rows = 4;
      t.value = leadText(payload);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lead-fallback__copy'; b.textContent = 'Скопировать';
      b.addEventListener('click', function () { copyField(t, b); });
      box.appendChild(lab); box.appendChild(t); box.appendChild(b);
    }
    box.hidden = false;
  }

  function post(payload, scope) {
    var typed = {};
    for (var key in payload) typed[key] = payload[key];
    var fail = function () { showFallback(scope, typed); };
    var m = meta();
    for (var k in m) payload[k] = m[k];
    payload.consent = true;
    try {
      fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.ok ? r.json() : { delivered: false }; })
        .then(function (d) { if (!d || !d.delivered) fail(); })
        .catch(fail);
    } catch (e) { fail(); }
  }

  function val(sel) {
    var el = document.querySelector(sel);
    return el ? (el.value || '').trim() : '';
  }

  function chips(rowSel) {
    var out = [];
    document.querySelectorAll(rowSel + ' .chip.sel').forEach(function (c) { out.push(c.textContent.trim()); });
    return out.join(', ');
  }

  /* Без отметки о согласии форма не отправляется (152-ФЗ). */
  function consentOk(scope) {
    var box = scope && scope.querySelector('.consent input[type="checkbox"]');
    if (!box || box.checked) return true;
    box.closest('.consent').classList.add('consent--err');
    box.focus();
    return false;
  }
  document.addEventListener('change', function (e) {
    var lab = e.target.closest && e.target.closest('.consent');
    if (lab && e.target.checked) lab.classList.remove('consent--err');
  });

  /* ---------- Квиз на главной ---------- */
  var quiz = document.querySelector('.quiz');
  var qSubmit = quiz && quiz.querySelector('[data-quiz-submit]');
  if (qSubmit) {
    // Фаза захвата: проверка согласия срабатывает раньше обработчика квиза в app.js.
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('[data-quiz-submit]')) return;
      if (val('#q-name') && val('#q-phone') && !consentOk(quiz)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    qSubmit.addEventListener('click', function () {
      var name = val('#q-name'), phone = val('#q-phone');
      if (!name || !phone) return; // совпадает с валидацией в app.js
      var answers = [];
      quiz.querySelectorAll('.quiz__step[data-type="single"]').forEach(function (step) {
        var qq = step.querySelector('.quiz__q');
        var sel = step.querySelector('.quiz__opt.sel');
        answers.push({
          q: qq ? qq.textContent.trim() : '',
          a: sel ? sel.textContent.replace(/\s+/g, ' ').trim() : '—'
        });
      });
      post({ source: 'Квиз на главной', name: name, phone: phone, messenger: chips('.quiz__msgrow'), answers: answers }, quiz);
    });
  }

  /* ---------- Форма на «Контактах» ---------- */
  var cForm = document.getElementById('contactForm');
  if (cForm) {
    document.addEventListener('submit', function (e) {
      if (e.target === cForm && !consentOk(cForm)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    cForm.addEventListener('submit', function () {
      var name = val('#c-name'), phone = val('#c-phone');
      if (!name || !phone) return;
      post({ source: 'Форма на «Контактах»', name: name, phone: phone, about: val('#c-about'), messenger: chips('.ct-msgrow') },
           document.getElementById('ctSuccess') || cForm.parentNode);
    });
  }
})();
