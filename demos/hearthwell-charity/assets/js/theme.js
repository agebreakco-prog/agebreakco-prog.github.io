/*!
 * Hearthwell v1.0.0 - theme.js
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

  // ---------- Impact counters ----------
  var counters = document.querySelectorAll('[data-count]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10), start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 1400, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && !reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { runCounter(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { io.observe(el); });
  }

  // ---------- Category filters (causes, news) ----------
  document.querySelectorAll('[data-filter-group]').forEach(function (group) {
    var gridId = group.getAttribute('data-filter-group');
    var grid = document.getElementById(gridId);
    var count = document.querySelector('[data-filter-count="' + gridId + '"]');
    group.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter'), n = 0;
        group.querySelectorAll('[data-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        grid.querySelectorAll('[data-cat]').forEach(function (item) {
          var show = f === 'All' || item.getAttribute('data-cat') === f;
          item.classList.toggle('d-none', !show);
          if (show) n++;
        });
        if (count) count.textContent = n;
      });
    });
  });

  // ---------- Campaign: days left + copy link ----------
  var daysLeft = document.getElementById('daysLeft');
  if (daysLeft) {
    var end = new Date(new Date().getFullYear(), 11, 31);
    var d = Math.max(0, Math.ceil((end - new Date()) / 86400000));
    daysLeft.textContent = d;
  }
  document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var label = btn.querySelector('span');
      var done = function () { label.textContent = 'Link copied'; setTimeout(function () { label.textContent = 'Copy share link'; }, 2000); };
      if (navigator.clipboard) { navigator.clipboard.writeText(window.location.href).then(done, done); } else { done(); }
    });
  });

  // ---------- Donate form ----------
  var form = document.getElementById('donateForm');
  if (form) {
    var IMPACT = [
      [15, 'keeps a child in school with books and a uniform'],
      [30, 'insulates a window and a door before winter'],
      [50, 'pays for 2 weeks of hot meals for a family'],
      [100, 'buys a winter of firewood for one family'],
      [250, 'patches a leaking family roof'],
      [1000000, 'funds a big share of a full home repair']
    ];
    var custom = document.getElementById('amtCustom');
    var fees = document.getElementById('dFees');
    var fmt = function (n) { return '\u20ac' + n.toFixed(2); };
    function current() {
      var c = parseFloat(custom.value);
      if (c > 0) return c;
      var r = form.querySelector('input[name="amount"]:checked');
      return r ? parseFloat(r.value) : 0;
    }
    function update() {
      var amount = current();
      var monthly = document.getElementById('freqMonthly').checked;
      var fee = fees.checked ? Math.round(amount * 3) / 100 : 0;
      var total = amount + fee;
      var line = IMPACT[IMPACT.length - 1][1];
      for (var i = 0; i < IMPACT.length; i++) { if (amount <= IMPACT[i][0]) { line = IMPACT[i][1]; break; } }
      document.getElementById('impactLine').textContent = '\u20ac' + amount + (monthly ? ' a month ' : ' ') + line + '.';
      document.getElementById('sumAmount').textContent = fmt(amount);
      document.getElementById('sumFees').textContent = fmt(fee);
      document.getElementById('sumFreq').textContent = monthly ? 'Monthly' : 'One-off';
      document.getElementById('sumTotal').textContent = fmt(total);
      document.getElementById('sumYear').textContent = monthly ? fmt(total * 12) : fmt(total);
      document.getElementById('donateBtn').textContent = 'Donate ' + fmt(total) + (monthly ? ' monthly' : '');
    }
    form.querySelectorAll('input[name="amount"]').forEach(function (r) {
      r.addEventListener('change', function () { custom.value = ''; update(); });
    });
    form.querySelectorAll('input[name="freq"]').forEach(function (r) { r.addEventListener('change', update); });
    custom.addEventListener('input', function () {
      if (custom.value) form.querySelectorAll('input[name="amount"]').forEach(function (r) { r.checked = false; });
      update();
    });
    fees.addEventListener('change', update);
    update();
  }

})();
