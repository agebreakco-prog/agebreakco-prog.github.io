/*!
 * Kinetik v1.0.0 - theme.js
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

  // ---------- Class timetable: day tabs + type/level filters ----------
  var list = document.getElementById('sessions');
  if (list) {
    var dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    var sessions = Array.prototype.slice.call(list.querySelectorAll('.session'));
    var dayBtns = Array.prototype.slice.call(document.querySelectorAll('[data-day]')).filter(function (b) { return b.tagName === 'BUTTON'; });
    var typeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-type-filter]'));
    var level = document.getElementById('levelFilter');
    var state = { day: (new Date().getDay() + 6) % 7, type: '' };
    var qs = new URLSearchParams(window.location.search);
    if (qs.get('type')) { state.type = qs.get('type'); }
    var press = function (btns, test) {
      btns.forEach(function (b) { var on = test(b); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    };
    var render = function () {
      var n = 0, lv = level.value;
      sessions.forEach(function (s) {
        var ok = Number(s.dataset.day) === state.day && (!state.type || s.dataset.type === state.type) && (!lv || s.dataset.level === lv || s.dataset.level === 'All levels');
        s.classList.toggle('d-none', !ok);
        if (ok) { n++; }
      });
      press(dayBtns, function (b) { return Number(b.dataset.day) === state.day; });
      press(typeBtns, function (b) { return b.dataset.typeFilter === state.type; });
      document.getElementById('dayTitle').textContent = dayNames[state.day];
      document.getElementById('sessionCount').textContent = n + (n === 1 ? ' class' : ' classes');
      document.getElementById('noSessions').classList.toggle('d-none', n > 0);
    };
    dayBtns.forEach(function (b) { b.addEventListener('click', function () { state.day = Number(b.dataset.day); render(); }); });
    typeBtns.forEach(function (b) { b.addEventListener('click', function () { state.type = b.dataset.typeFilter; render(); }); });
    level.addEventListener('change', render);
    render();
  }

  // Book / waitlist toggles
  document.querySelectorAll('[data-book]').forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? (label === 'Book' ? 'Booked' : 'On waitlist') : label;
    });
  });

  // ---------- Pricing: monthly / yearly ----------
  var billing = document.getElementById('billingSwitch');
  if (billing) {
    var setBilling = function () {
      var yearly = billing.checked;
      document.querySelectorAll('.plan-price').forEach(function (el) { el.textContent = yearly ? el.dataset.yearly : el.dataset.monthly; });
      document.querySelectorAll('[data-billing-note]').forEach(function (el) {
        el.textContent = yearly ? 'Billed yearly, 20% saved' : 'Billed monthly, cancel anytime';
      });
    };
    billing.addEventListener('change', setBilling);
    setBilling();
  }

  // ---------- BMI calculator ----------
  var bh = document.getElementById('bmiH');
  if (bh) {
    var bw = document.getElementById('bmiW'), bv = document.getElementById('bmiValue'),
        bc = document.getElementById('bmiCat'), bp = document.getElementById('bmiPointer');
    var bmi = function () {
      var h = Number(bh.value) / 100, w = Number(bw.value);
      if (!h || !w) { bv.textContent = '-'; bc.textContent = 'Enter height and weight'; return; }
      var v = w / (h * h);
      bv.textContent = v.toFixed(1);
      bc.textContent = v < 18.5 ? 'Underweight' : v < 25 ? 'Healthy range' : v < 30 ? 'Overweight' : 'Obese range';
      var pct = Math.min(Math.max((v - 15) / 25, 0), 1) * 100;
      bp.style.left = pct.toFixed(1) + '%';
    };
    bh.addEventListener('input', bmi); bw.addEventListener('input', bmi);
    bmi();
  }

  // No past trial start dates
  var ts = document.getElementById('tStart');
  if (ts) { ts.min = new Date().toISOString().split('T')[0]; }

})();
