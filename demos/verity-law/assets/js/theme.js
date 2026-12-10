/*!
 * Verity v1.0.0 - theme.js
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

  // Count-up numbers (stats band). Final values are in the HTML, so this is progressive.
  var counters = document.querySelectorAll('[data-count]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (counters.length && !reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, end = parseInt(el.getAttribute('data-count'), 10), t0 = null;
        var step = function (ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / 900, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US');
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        io.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { io.observe(c); });
  } else {
    counters.forEach(function (c) { c.textContent = parseInt(c.getAttribute('data-count'), 10).toLocaleString('en-US'); });
  }

  // Case results filter
  var grid = document.getElementById('resultGrid');
  if (grid) {
    var btns = document.querySelectorAll('[data-filter]');
    var count = document.getElementById('resultCount');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-filter'), shown = 0;
        btns.forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        grid.querySelectorAll('[data-area]').forEach(function (card) {
          var ok = f === 'all' || card.getAttribute('data-area') === f;
          card.classList.toggle('d-none', !ok);
          if (ok) shown++;
        });
        if (count) count.textContent = 'Showing ' + shown + (shown === 1 ? ' result' : ' results');
      });
    });
  }

  // FAQ live search
  var fs = document.getElementById('faqSearch');
  if (fs) {
    var items = document.querySelectorAll('[data-faq]');
    var empty = document.getElementById('faqEmpty');
    fs.addEventListener('input', function () {
      var q = fs.value.trim().toLowerCase(), shown = 0;
      items.forEach(function (it) {
        var ok = !q || it.textContent.toLowerCase().indexOf(q) !== -1;
        it.classList.toggle('d-none', !ok);
        if (ok) shown++;
      });
      empty.classList.toggle('d-none', shown > 0);
    });
  }

  // Consultation form helpers
  var area = document.getElementById('cArea');
  if (area) {
    var inj = document.getElementById('injuryFields');
    area.addEventListener('change', function () { inj.classList.toggle('d-none', area.value !== 'injury'); });
    var desc = document.getElementById('cDesc'), dc = document.getElementById('descCount');
    desc.addEventListener('input', function () { dc.textContent = desc.value.length + ' / 600'; });
    var date = document.getElementById('cDate');
    date.min = new Date().toISOString().split('T')[0];
    date.addEventListener('change', function () {
      var d = new Date(date.value + 'T12:00:00');
      date.setCustomValidity(d.getDay() === 0 || d.getDay() === 6 ? 'Please choose a weekday.' : '');
    });
  }

})();
