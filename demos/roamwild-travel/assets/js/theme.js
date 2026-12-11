/*!
 * Roamwild v1.0.0 - theme.js
 * Vanilla JavaScript helpers. No dependencies besides Bootstrap's bundle.
 */
(function () {
  'use strict';

  // Enable Bootstrap tooltips and popovers declared with data attributes
  document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(function (el) {
    new bootstrap.Tooltip(el);
  });

  // Client-side form validation (Bootstrap pattern)
  document.querySelectorAll('.needs-validation').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      if (!form.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
      } else {
        event.preventDefault();
        var ok = form.querySelector('.form-success');
        if (ok) { ok.classList.remove('d-none'); ok.focus(); }
        form.reset();
        form.classList.remove('was-validated');
        return;
      }
      form.classList.add('was-validated');
    }, false);
  });

  // Current year in footers
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Navbar shadow on scroll
  var nav = document.querySelector('.navbar-sticky');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------- Roamwild: destinations filter ----------
  var grid = document.getElementById('destGrid');
  if (grid) {
    var region = '', search = document.getElementById('destSearch');
    var applyDest = function () {
      var q = search.value.trim().toLowerCase(), n = 0;
      grid.querySelectorAll('.dest-item').forEach(function (el) {
        var ok = (!region || el.getAttribute('data-region') === region) && el.getAttribute('data-name').indexOf(q) !== -1;
        el.classList.toggle('d-none', !ok); if (ok) n++;
      });
      document.getElementById('destCount').textContent = 'Showing ' + n + (n === 1 ? ' destination' : ' destinations') + (region ? ' in ' + region : '');
      document.getElementById('destEmpty').classList.toggle('d-none', n !== 0);
    };
    document.querySelectorAll('[data-region]').forEach(function (btn) {
      if (btn.tagName !== 'BUTTON') return;
      btn.addEventListener('click', function () {
        region = btn.getAttribute('data-region');
        document.querySelectorAll('button[data-region]').forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        applyDest();
      });
    });
    search.addEventListener('input', applyDest);
  }

  // ---------- Reading progress + table of contents ----------
  var article = document.getElementById('article');
  var bar = document.getElementById('readBar');
  if (article && bar) {
    var wrap = bar.parentNode;
    var onRead = function () {
      var rect = article.getBoundingClientRect();
      var total = article.offsetHeight - window.innerHeight;
      var pct = Math.min(100, Math.max(0, total > 0 ? (-rect.top / total) * 100 : 100));
      bar.style.width = pct + '%';
      wrap.setAttribute('aria-valuenow', Math.round(pct));
    };
    window.addEventListener('scroll', onRead, { passive: true });
    window.addEventListener('resize', onRead);
    onRead();
    if (document.getElementById('toc')) new bootstrap.ScrollSpy(document.body, { target: '#toc', rootMargin: '0px 0px -60%' });
  }

  // ---------- Trip cost estimator ----------
  var costForm = document.getElementById('costForm');
  if (costForm) {
    var nf = new Intl.NumberFormat('en-US');
    var estimate = function () {
      var d = parseInt(document.getElementById('ceDays').value, 10) || 0;
      var p = parseInt(document.getElementById('cePeople').value, 10) || 0;
      var rate = parseInt(document.getElementById('ceStyle').value, 10);
      var extra = document.getElementById('ceFlights').checked ? 60 : 0;
      var per = d * rate + extra;
      document.getElementById('ceTotal').textContent = nf.format(per * p);
      document.getElementById('cePer').textContent = nf.format(per) + ' per person';
    };
    costForm.addEventListener('input', estimate);
    costForm.addEventListener('submit', function (e) { e.preventDefault(); estimate(); });
    estimate();
  }

  // ---------- Packing checklist (remembered in this browser) ----------
  var packs = document.querySelectorAll('[data-pack]');
  if (packs.length) {
    var prog = document.getElementById('packProgress');
    var store = {};
    try { store = JSON.parse(localStorage.getItem('roamwild-pack') || '{}'); } catch (e) {}
    var updatePack = function () {
      var done = 0;
      packs.forEach(function (c) { if (c.checked) done++; store[c.id] = c.checked; });
      var pct = Math.round(done * 100 / packs.length);
      prog.setAttribute('aria-valuenow', pct);
      prog.firstElementChild.style.width = pct + '%';
      document.getElementById('packLabel').textContent = done + ' of ' + packs.length + ' packed' + (done === packs.length ? ' - ready to go!' : '');
      try { localStorage.setItem('roamwild-pack', JSON.stringify(store)); } catch (e) {}
    };
    packs.forEach(function (c) { c.checked = !!store[c.id]; c.addEventListener('change', updatePack); });
    document.getElementById('packReset').addEventListener('click', function () { packs.forEach(function (c) { c.checked = false; }); updatePack(); });
    updatePack();
  }

  // ---------- Animated counters ----------
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, end = parseInt(el.getAttribute('data-count'), 10), start = performance.now();
        var tick = function (now) {
          var k = Math.min(1, (now - start) / 1200);
          el.textContent = Math.round(end * k).toLocaleString('en-US');
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick); io.unobserve(el);
      });
    }, { threshold: .5 });
    counters.forEach(function (c) { io.observe(c); });
  } else {
    counters.forEach(function (c) { c.textContent = parseInt(c.getAttribute('data-count'), 10).toLocaleString('en-US'); });
  }

  // ---------- Message character counter ----------
  var msg = document.getElementById('ctMsg');
  if (msg) msg.addEventListener('input', function () { document.getElementById('ctLeft').textContent = msg.maxLength - msg.value.length; });

})();
