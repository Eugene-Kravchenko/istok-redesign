/* Shared footer for internal pages. Injected into #footer-root. */
(function(){
  var root = document.getElementById('footer-root');
  if(!root) return;
  var year = new Date().getFullYear();
  root.innerHTML = '\
  <footer class="footer">\
    <div class="wrap">\
      <div class="footer__top">\
        <div>\
          <a href="index.html" class="brand">\
            \
            <span class="brand__name">Исток<small style="color:var(--gold-soft)">Родословное бюро</small></span>\
          </a>\
          <p class="footer__about">Находим предков в архивах и сохраняем память рода — честно, бережно и прозрачно. Бюро для семьи, а не элитный клуб.</p>\
          <div class="footer__msgr">\
            <a href="https://t.me/+79220089761" aria-label="Telegram" data-todo="Проверьте ссылку на Telegram"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21 5L3 12l5 2 2 5 3-4 4 3z"/></svg></a>\
            <a href="https://wa.me/79220089761" aria-label="WhatsApp" data-todo="Есть ли WhatsApp на этом номере?"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 19l1.5-4A8 8 0 1112 20a8 8 0 01-4-1z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></a>\
            <a href="mailto:hello@istok-bureau.ru" aria-label="Email"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 6h16v12H4z" stroke="currentColor" stroke-width="1.6"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="1.6"/></svg></a>\
          </div>\
        </div>\
        <div class="footer__col">\
          <h4>Услуги</h4>\
          <a href="usluga.html">Родословное исследование</a>\
          <a href="usluga.html">Генеалогическое древо</a>\
          <a href="usluga.html">Архивный поиск</a>\
          <a href="usluga.html">Расшифровка документов</a>\
          <a href="usluga.html">Книга-летопись</a>\
          <a href="usluga.html">Подарочный сертификат</a>\
        </div>\
        <div class="footer__col">\
          <h4>Бюро</h4>\
          <a href="o-byuro.html">О бюро</a>\
          <a href="index.html#process">Как мы работаем</a>\
          <a href="portfolio.html">Примеры работ</a>\
          <a href="kabinet.html">Личный кабинет</a>\
          <a href="kontakty.html">Контакты</a>\
        </div>\
        <div class="footer__col footer__contact">\
          <h4>Контакты</h4>\
          <a href="tel:+79220089761" class="footer__tel"><b>+7 922 008-97-61</b></a>\
          <p>Пн–Сб, 10:00–20:00<br><span data-todo="Рабочая почта">hello@istok-bureau.ru</span></p>\
          <p>Работаем онлайн по всей России и за рубежом.<br>Исследователи — в архивах России.</p>\
          <a href="kontakty.html" class="btn btn--on-green" style="margin-top:18px">Оставить заявку</a>\
        </div>\
      </div>\
      <div class="footer__bottom">\
        <span>© '+year+' Родословное бюро «Исток». <span data-todo="Реквизиты: ИП/ООО, ИНН, ОГРН(ИП)">ИНН [—] · ОГРНИП [—]</span></span>\
        <span><a href="politika.html">Политика конфиденциальности</a> · <a href="soglasie.html">Согласие на обработку данных</a><span hidden data-todo="Нужен текст договора-оферты. Когда появится — впишите адрес в href и уберите hidden"> · <a href="#">Договор-оферта</a></span></span>\
      </div>\
    </div>\
  </footer>';
})();
