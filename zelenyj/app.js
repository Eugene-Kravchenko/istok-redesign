/* ИСТОК — interactions */
(function(){
  'use strict';

  /* ---------- Sticky header shadow ---------- */
  var header = document.querySelector('.header');
  if(header){
    var onScroll = function(){ header.classList.toggle('scrolled', window.scrollY > 12); };
    onScroll(); window.addEventListener('scroll', onScroll, {passive:true});
  }

  /* ---------- Mobile drawer ---------- */
  var burger = document.querySelector('.burger');
  var drawer = document.querySelector('.drawer');
  if(burger && drawer){
    var toggle = function(open){
      drawer.classList.toggle('open', open);
      burger.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function(){ toggle(!drawer.classList.contains('open')); });
    drawer.querySelector('.drawer__scrim').addEventListener('click', function(){ toggle(false); });
    drawer.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ toggle(false); }); });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll('[data-reveal]');
  var revealAll = function(){ reveals.forEach(function(el){ el.classList.add('in'); }); };
  // Visibility guard: a hidden/backgrounded document freezes CSS animations
  // at frame 0, which would trap reveal content invisible. Force-show then.
  var vguard = function(){
    if(document.hidden){ document.documentElement.classList.add('force-show'); }
    else { document.documentElement.classList.remove('force-show'); }
  };
  vguard();
  document.addEventListener('visibilitychange', vguard);
  if('IntersectionObserver' in window && reveals.length){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, {threshold:.08, rootMargin:'0px 0px -6% 0px'});
    reveals.forEach(function(el){ io.observe(el); });
    // Failsafe: reveal anything already within the viewport on load, and
    // guarantee everything is shown shortly after (covers capture/no-IO cases).
    var revealInView = function(){
      var vh = window.innerHeight || document.documentElement.clientHeight;
      reveals.forEach(function(el){
        var r = el.getBoundingClientRect();
        if(r.top < vh * 0.96 && r.bottom > 0){ el.classList.add('in'); }
      });
    };
    requestAnimationFrame(revealInView);
    setTimeout(revealInView, 250);
    window.addEventListener('load', revealInView);
    setTimeout(revealAll, 2600);
  } else {
    revealAll();
  }

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll('.faq__item').forEach(function(item){
    var q = item.querySelector('.faq__q');
    var a = item.querySelector('.faq__a');
    if(!q || !a) return;
    q.addEventListener('click', function(){
      var open = item.classList.contains('open');
      // close siblings within same .faq
      var group = item.closest('.faq');
      if(group){ group.querySelectorAll('.faq__item.open').forEach(function(o){ if(o!==item){ o.classList.remove('open'); o.querySelector('.faq__a').style.maxHeight=null; } }); }
      item.classList.toggle('open', !open);
      a.style.maxHeight = !open ? (a.scrollHeight + 'px') : null;
    });
  });

  /* ---------- Testimonials slider ---------- */
  document.querySelectorAll('.tslider').forEach(function(slider){
    var track = slider.querySelector('.tslider__track');
    var slides = slider.querySelectorAll('.tslide');
    var dotsWrap = slider.querySelector('.tslider__dots');
    var prev = slider.querySelector('.tslider__btn.prev');
    var next = slider.querySelector('.tslider__btn.next');
    if(!track || !slides.length) return;
    var perView = function(){ return window.innerWidth >= 900 ? 2 : 1; };
    var idx = 0;
    var pages = function(){ return Math.max(1, slides.length - perView() + 1); };
    if(dotsWrap){
      dotsWrap.innerHTML='';
      for(var i=0;i<pages();i++){ var b=document.createElement('b'); if(i===0)b.className='active'; (function(n){ b.addEventListener('click',function(){ idx=n; render(); }); })(i); dotsWrap.appendChild(b); }
    }
    var render = function(){
      var max = pages()-1; if(idx>max) idx=max; if(idx<0) idx=0;
      var slideW = 100/perView();
      track.style.transform = 'translateX(-'+(idx*slideW)+'%)';
      if(dotsWrap){ dotsWrap.querySelectorAll('b').forEach(function(d,i){ d.classList.toggle('active', i===idx); }); }
    };
    if(next) next.addEventListener('click', function(){ idx = (idx+1) % pages(); render(); });
    if(prev) prev.addEventListener('click', function(){ idx = (idx-1+pages()) % pages(); render(); });
    var rebuild = function(){
      if(dotsWrap){ dotsWrap.innerHTML=''; for(var i=0;i<pages();i++){ var b=document.createElement('b'); (function(n){ b.addEventListener('click',function(){ idx=n; render(); }); })(i); dotsWrap.appendChild(b);} }
      render();
    };
    window.addEventListener('resize', rebuild);
    render();
  });

  /* ---------- Lightbox gallery ---------- */
  var lb = document.querySelector('.lightbox');
  if(lb){
    var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-lb]'));
    var lbImg = lb.querySelector('.lightbox__img image-slot');
    var lbCat = lb.querySelector('[data-lb-cat]');
    var lbTitle = lb.querySelector('[data-lb-title]');
    var lbDesc = lb.querySelector('[data-lb-desc]');
    var cur = 0;
    var open = function(i){
      cur = (i+tiles.length)%tiles.length;
      var t = tiles[cur];
      if(lbImg){ var ts = t.querySelector('image-slot'), tsrc = t.getAttribute('data-full') || (ts && ts.getAttribute('src')); lbImg.setAttribute('id', 'lb-'+(t.getAttribute('data-slot')||cur)); lbImg.setAttribute('placeholder', t.getAttribute('data-title')||'Изображение'); if(tsrc) lbImg.setAttribute('src', tsrc); else lbImg.removeAttribute('src'); }
      if(lbCat) lbCat.textContent = t.getAttribute('data-cat')||'';
      if(lbTitle) lbTitle.textContent = t.getAttribute('data-title')||'';
      if(lbDesc) lbDesc.textContent = t.getAttribute('data-desc')||'';
      lb.classList.add('open'); document.body.style.overflow='hidden';
    };
    var close = function(){ lb.classList.remove('open'); document.body.style.overflow=''; };
    tiles.forEach(function(t,i){ t.addEventListener('click', function(){ open(i); }); });
    lb.querySelector('.lightbox__close').addEventListener('click', close);
    lb.addEventListener('click', function(e){ if(e.target===lb) close(); });
    var pv = lb.querySelector('.lightbox__nav.prev'), nx = lb.querySelector('.lightbox__nav.next');
    if(pv) pv.addEventListener('click', function(){ open(cur-1); });
    if(nx) nx.addEventListener('click', function(){ open(cur+1); });
    document.addEventListener('keydown', function(e){
      if(!lb.classList.contains('open')) return;
      if(e.key==='Escape') close();
      if(e.key==='ArrowLeft') open(cur-1);
      if(e.key==='ArrowRight') open(cur+1);
    });
  }

  /* ---------- Quiz ---------- */
  var quiz = document.querySelector('.quiz');
  if(quiz){
    var steps = Array.prototype.slice.call(quiz.querySelectorAll('.quiz__step'));
    var bar = quiz.querySelector('.quiz__bar i');
    var stepNow = quiz.querySelector('[data-step-now]');
    var stepTotal = quiz.querySelector('[data-step-total]');
    var backBtn = quiz.querySelector('.quiz__back');
    var total = steps.length;
    // v4.7: экран «Спасибо» — не шаг; счётчик показывает только шаги с вопросами
    var asked = steps.filter(function(s){ return s.dataset.final===undefined; }).length || total;
    var current = 0;
    if(stepTotal) stepTotal.textContent = asked;

    var show = function(n){
      current = Math.max(0, Math.min(total-1, n));
      steps.forEach(function(s,i){ s.classList.toggle('active', i===current); });
      if(bar) bar.style.width = ((Math.min(current+1, asked)/asked)*100) + '%';
      if(stepNow) stepNow.textContent = Math.min(current+1, asked);
      if(backBtn) backBtn.hidden = current===0 || steps[current].dataset.final!==undefined;
      var meta = quiz.querySelector('.quiz__meta');
      if(meta) meta.style.visibility = (current===total-1 && steps[current].dataset.final!==undefined) ? 'hidden' : 'visible';
    };

    // single-choice options auto-advance
    quiz.querySelectorAll('.quiz__step[data-type="single"]').forEach(function(step){
      step.querySelectorAll('.quiz__opt').forEach(function(opt){
        opt.addEventListener('click', function(){
          step.querySelectorAll('.quiz__opt').forEach(function(o){ o.classList.remove('sel'); });
          opt.classList.add('sel');
          setTimeout(function(){ show(current+1); }, 320);
        });
      });
    });

    // messenger chips (multi toggle)
    quiz.querySelectorAll('.quiz__msgrow .chip').forEach(function(chip){
      chip.addEventListener('click', function(){ chip.classList.toggle('sel'); });
    });

    // next buttons (for input steps)
    quiz.querySelectorAll('[data-quiz-next]').forEach(function(btn){
      btn.addEventListener('click', function(){ show(current+1); });
    });
    if(backBtn) backBtn.addEventListener('click', function(){ show(current-1); });

    // final submit
    var submit = quiz.querySelector('[data-quiz-submit]');
    if(submit){
      submit.addEventListener('click', function(e){
        e.preventDefault();
        var name = quiz.querySelector('#q-name');
        var phone = quiz.querySelector('#q-phone');
        var ok = true;
        [name,phone].forEach(function(f){
          if(f && !f.value.trim()){ f.style.borderColor='#b4452f'; ok=false; }
          else if(f){ f.style.borderColor=''; }
        });
        if(!ok) return;
        show(total-1); // final screen is last step
      });
    }
    show(0);
  }

  /* ---------- Smooth-scroll for in-page anchors + close drawer ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click', function(e){
      var id = a.getAttribute('href');
      if(id.length<2) return;
      var target = document.querySelector(id);
      if(target){ e.preventDefault(); var y = target.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo({top:y, behavior:'smooth'}); }
    });
  });

  /* ---------- Year ---------- */
  document.querySelectorAll('[data-year]').forEach(function(el){ el.textContent = new Date().getFullYear(); });
})();

/* v4: режим проверки. Откройте любую страницу с ?check — подсветится всё,
   что нужно заменить реальными данными перед запуском (атрибут data-todo). */
(function(){
  if(!/[?&]check(&|=|$)/.test(location.search)) return;
  var items = document.querySelectorAll('[data-todo]');
  document.documentElement.classList.add('check-mode');
  items.forEach(function(el){ el.title = '⚠ ' + el.getAttribute('data-todo'); });
  var b = document.createElement('div'); b.className = 'check-banner';
  b.textContent = 'Режим проверки: ' + items.length + ' мест для реальных данных. Наведите на красную рамку — увидите, что вписать.';
  document.body.appendChild(b);
})();

/* v4.4: плавающая кнопка «Написать» — Telegram и MAX, на всех страницах.
   MAX появится, когда в MAX_URL будет ссылка (профиль или канал в MAX). */
(function(){
  var TG_URL = 'https://t.me/+79220089761';
  var MAX_URL = '';
  if (document.querySelector('.msgfab')) return;
  var tgIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 3.6 2.9 10.8c-1.3.5-1.2 1.3-.2 1.6l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.5-1.4zM9.6 14.4l-.4 4 -1.6-5.1 10.6-6.7-8.6 7.8z"/></svg>';
  var html = '<a class="msgfab__btn msgfab__btn--tg" href="' + TG_URL + '" target="_blank" rel="noopener" aria-label="Написать в Telegram">' + tgIcon + '<span>Написать в Telegram</span></a>';
  if (MAX_URL) html += '<a class="msgfab__btn msgfab__btn--max" href="' + MAX_URL + '" target="_blank" rel="noopener" aria-label="Написать в MAX"><b>M</b><span>MAX</span></a>';
  var box = document.createElement('div');
  box.className = 'msgfab';
  box.innerHTML = html;
  document.body.appendChild(box);
  var on = false, away = 0;
  function tick(){ var s = window.scrollY > 480 && away === 0; if (s !== on) { on = s; box.classList.toggle('is-on', s); } }
  window.addEventListener('scroll', tick, { passive: true });
  // v4.7: кнопка не перекрывает квиз и формы заявки — прячется, пока они на экране
  var forms = document.querySelectorAll('.quiz, #ct-form, .sr-make');
  if (forms.length && 'IntersectionObserver' in window) {
    var seen = [];
    var fio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        var i = seen.indexOf(e.target);
        if (e.isIntersecting && i < 0) seen.push(e.target);
        if (!e.isIntersecting && i >= 0) seen.splice(i, 1);
      });
      away = seen.length; tick();
    });
    forms.forEach(function(f){ fio.observe(f); });
  }
  tick();
})();
