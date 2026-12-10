/*!
 * Keynota v1.0.0 - theme.js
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

  // ---------- Keynota helpers ----------
  function eur(n) { return '€' + Math.round(n).toLocaleString('en-US'); }

  // Countdown
  document.querySelectorAll('[data-countdown]').forEach(function (el) {
    var target = new Date(el.dataset.countdown).getTime();
    var parts = {}; el.querySelectorAll('[data-cd]').forEach(function (s) { parts[s.dataset.cd] = s; });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var diff = target - Date.now();
      if (diff <= 0) { el.innerHTML = '<p class="h3 fw-black mb-0">We are live!</p>'; clearInterval(timer); return; }
      parts.d.textContent = Math.floor(diff / 86400000);
      parts.h.textContent = pad(Math.floor(diff / 3600000) % 24);
      parts.m.textContent = pad(Math.floor(diff / 60000) % 60);
      parts.s.textContent = pad(Math.floor(diff / 1000) % 60);
    };
    var timer = setInterval(tick, 1000); tick();
  });

  // Track filters (speakers + schedule)
  document.querySelectorAll('[data-filter-group]').forEach(function (group) {
    var cls = group.dataset.filterGroup;
    var buttons = group.querySelectorAll('[data-filter]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.dataset.filter;
        buttons.forEach(function (b) { var on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        document.querySelectorAll('.' + cls).forEach(function (item) {
          item.classList.toggle('d-none', !(f === 'all' || item.dataset.track === f));
        });
        document.querySelectorAll('.tab-pane').forEach(function (pane) {
          var empty = pane.querySelector('.empty-day');
          if (empty) empty.classList.toggle('d-none', pane.querySelectorAll('.' + cls + ':not(.d-none)').length > 0);
        });
      });
    });
  });

  // Bookmark sessions
  var favCount = document.getElementById('favCount');
  document.querySelectorAll('.btn-fav').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('.bi').className = on ? 'bi bi-bookmark-fill' : 'bi bi-bookmark';
      if (favCount) favCount.textContent = document.querySelectorAll('.btn-fav[aria-pressed="true"]').length;
    });
  });

  // Ticket calculator
  var PROMOS = { KEYNOTA10: 0.10, STUDENT5: 0.05 };
  var GROUP_MIN = 5, GROUP_RATE = 0.15, VAT = 0.20;
  var cards = document.querySelectorAll('.ticket-card');
  if (cards.length) {
    var promo = 0;
    var lines = document.getElementById('orderLines');
    var update = function () {
      var sub = 0, count = 0, html = '', q = [];
      cards.forEach(function (c) {
        var input = c.querySelector('.qty-input');
        var n = Math.max(0, Math.min(20, parseInt(input.value, 10) || 0));
        input.value = n;
        if (n) {
          var line = n * +c.dataset.price; sub += line; count += n;
          html += '<li><span>' + n + ' &times; ' + c.dataset.name + '</span><span>' + eur(line) + '</span></li>';
          q.push(c.dataset.ticket + '=' + n);
        }
      });
      if (!html) html = '<li><span class="text-body-secondary">No tickets selected yet</span><span></span></li>';
      lines.innerHTML = html;
      var disc = sub * (count >= GROUP_MIN ? GROUP_RATE : 0) + sub * promo;
      var vat = (sub - disc) * VAT;
      document.getElementById('oSub').textContent = eur(sub);
      document.getElementById('oDisc').textContent = disc ? '-' + eur(disc) : eur(0);
      document.getElementById('oVat').textContent = eur(vat);
      document.getElementById('oTotal').textContent = eur(sub - disc + vat);
      var btn = document.getElementById('checkoutBtn');
      btn.href = 'register.html' + (q.length ? '?' + q.join('&') : '');
      btn.classList.toggle('disabled', !count);
      if (!count) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
    };
    cards.forEach(function (c) {
      var input = c.querySelector('.qty-input');
      c.querySelectorAll('.qty-btn').forEach(function (b) {
        b.addEventListener('click', function () { input.value = (parseInt(input.value, 10) || 0) + +b.dataset.step; update(); });
      });
      input.addEventListener('input', update);
    });
    document.getElementById('promoForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var code = document.getElementById('promo').value.trim().toUpperCase(), msg = document.getElementById('promoMsg');
      msg.classList.remove('d-none');
      if (PROMOS[code]) { promo = PROMOS[code]; msg.className = 'small mb-3 text-success'; msg.textContent = 'Code ' + code + ' applied: ' + (promo * 100) + '% off.'; }
      else { promo = 0; msg.className = 'small mb-3 text-danger'; msg.textContent = 'That code is not valid.'; }
      update();
    });
    update();
  }

  // Registration: preselect ticket from URL, limit workshops to two
  var rTicket = document.getElementById('rTicket');
  if (rTicket) {
    var params = new URLSearchParams(window.location.search);
    Array.prototype.forEach.call(rTicket.options, function (o) { if (params.get(o.value)) rTicket.value = o.value; });
    var checks = document.querySelectorAll('.ws-check'), wsMsg = document.getElementById('wsMsg');
    checks.forEach(function (c) {
      c.addEventListener('change', function () {
        var n = document.querySelectorAll('.ws-check:checked').length;
        if (n > 2) { c.checked = false; wsMsg.classList.remove('d-none'); } else { wsMsg.classList.add('d-none'); }
      });
    });
  }

})();
