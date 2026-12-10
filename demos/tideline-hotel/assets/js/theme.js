/*!
 * Tideline v1.0.0 - theme.js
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

  // ---------- Tideline helpers ----------
  var DAY = 86400000;
  function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function parse(v) { return v ? new Date(v + 'T12:00:00') : null; }
  function eur(n) { return '€' + Math.round(n).toLocaleString('en-US'); }
  var params = new URLSearchParams(window.location.search);
  var today = new Date(); today.setHours(12, 0, 0, 0);

  // Pair every check-in / check-out field: sensible defaults, min dates, keep out > in
  document.querySelectorAll('[data-checkin]').forEach(function (inEl) {
    var scope = inEl.closest('form, .price-card') || document;
    var outEl = scope.querySelector('[data-checkout]');
    inEl.min = iso(today);
    inEl.value = params.get('in') || iso(new Date(today.getTime() + 14 * DAY));
    if (outEl) {
      outEl.value = params.get('out') || iso(new Date(parse(inEl.value).getTime() + 3 * DAY));
      var sync = function () {
        var a = parse(inEl.value);
        if (!a) return;
        outEl.min = iso(new Date(a.getTime() + DAY));
        var b = parse(outEl.value);
        if (!b || b <= a) { outEl.value = iso(new Date(a.getTime() + DAY)); outEl.dispatchEvent(new Event('change', { bubbles: true })); }
      };
      inEl.addEventListener('change', sync); sync();
    }
  });
  function nightsBetween(a, b) { var x = parse(a), y = parse(b); return x && y ? Math.round((y - x) / DAY) : 0; }

  // ---------- Rooms filter + sort ----------
  var grid = document.getElementById('roomGrid');
  if (grid) {
    var items = Array.prototype.slice.call(grid.querySelectorAll('.room-item'));
    items.forEach(function (el, i) { el.dataset.order = i; });
    var price = document.getElementById('fPrice'), priceOut = document.getElementById('fPriceOut');
    var guests = document.getElementById('fGuests'), sea = document.getElementById('fSea'), sort = document.getElementById('fSort');
    var typeBoxes = document.querySelectorAll('[data-filter-type]');
    var want = (parseInt(params.get('adults') || '0', 10) + parseInt(params.get('kids') || '0', 10));
    if (want) { guests.value = String(Math.min(5, Math.max(1, want))); }
    var apply = function () {
      var max = +price.value, g = +guests.value, types = [];
      priceOut.textContent = '€' + max;
      typeBoxes.forEach(function (b) { if (b.checked) types.push(b.value); });
      var shown = 0;
      items.forEach(function (el) {
        var ok = types.indexOf(el.dataset.type) > -1 && +el.dataset.price <= max && +el.dataset.guests >= g && (!sea.checked || el.dataset.view === 'Sea');
        el.classList.toggle('d-none', !ok); if (ok) shown++;
      });
      var key = sort.value;
      items.slice().sort(function (a, b) {
        if (key === 'price-asc') return a.dataset.price - b.dataset.price;
        if (key === 'price-desc') return b.dataset.price - a.dataset.price;
        if (key === 'rating') return b.dataset.rating - a.dataset.rating;
        return a.dataset.order - b.dataset.order;
      }).forEach(function (el) { grid.appendChild(el); });
      document.getElementById('roomCount').textContent = shown;
      document.getElementById('noRooms').classList.toggle('d-none', shown > 0);
    };
    [price, guests, sea, sort].forEach(function (el) { el.addEventListener('input', apply); el.addEventListener('change', apply); });
    typeBoxes.forEach(function (b) { b.addEventListener('change', apply); });
    document.getElementById('fReset').addEventListener('click', function () {
      price.value = price.max; guests.value = '1'; sea.checked = false; sort.value = 'rec';
      typeBoxes.forEach(function (b) { b.checked = true; }); apply();
    });
    apply();
  }

  // ---------- Room gallery ----------
  var main = document.getElementById('galleryMain');
  document.querySelectorAll('.thumb').forEach(function (btn) {
    btn.addEventListener('click', function () {
      main.src = btn.dataset.src; main.alt = btn.dataset.alt;
      document.querySelectorAll('.thumb').forEach(function (b) { b.classList.toggle('active', b === btn); });
    });
  });

  // ---------- Live price breakdown ----------
  var card = document.getElementById('priceCard');
  if (card) {
    var rate = +card.dataset.rate, clean = +card.dataset.cleaning, tax = +card.dataset.tax;
    var pIn = document.getElementById('pIn'), pOut = document.getElementById('pOut'), pG = document.getElementById('pGuests');
    var calc = function () {
      var n = nightsBetween(pIn.value, pOut.value), g = +pG.value, extras = 0;
      card.querySelectorAll('[data-addon]').forEach(function (c) {
        if (c.checked) extras += +c.dataset.addon * (c.dataset.per === 'guest-night' ? g * Math.max(n, 0) : 1);
      });
      var bad = n < 1;
      document.getElementById('pWarn').classList.toggle('d-none', !bad);
      n = Math.max(n, 0);
      var base = rate * n, t = (base + extras) * tax, total = bad ? 0 : base + extras + clean + t;
      document.getElementById('pNights').textContent = n;
      document.getElementById('pBase').textContent = eur(base);
      document.getElementById('pExtras').textContent = eur(extras);
      document.getElementById('pTax').textContent = eur(t);
      document.getElementById('pTotal').textContent = eur(total);
      var q = new URLSearchParams({ room: card.dataset.room, in: pIn.value, out: pOut.value, guests: pG.value });
      document.getElementById('pBook').href = 'booking.html?' + q.toString();
    };
    card.addEventListener('change', calc); card.addEventListener('input', calc); calc();
  }

  // ---------- Booking steps ----------
  var form = document.getElementById('bookingForm');
  if (form) {
    var steps = form.querySelectorAll('.booking-step'), marks = document.querySelectorAll('.stepper .step');
    var back = document.getElementById('bBack'), next = document.getElementById('bNext'), cur = 1;
    var bRoom = document.getElementById('bRoom'), bIn = document.getElementById('bIn'), bOut = document.getElementById('bOut');
    if (params.get('room')) { Array.prototype.forEach.call(bRoom.options, function (o) { if (o.value === params.get('room')) bRoom.value = o.value; }); }
    if (params.get('guests')) { document.getElementById('bGuests').value = params.get('guests'); }
    var summary = function () {
      var opt = bRoom.options[bRoom.selectedIndex], r = +opt.dataset.rate, n = Math.max(nightsBetween(bIn.value, bOut.value), 0);
      var disc = +(form.querySelector('[name="rate"]:checked') || { value: 0 }).value;
      var base = r * n, d = base * disc, t = (base - d) * 0.09;
      document.getElementById('sRoom').textContent = opt.value;
      document.getElementById('sDates').textContent = bIn.value && bOut.value ? bIn.value.slice(5) + ' → ' + bOut.value.slice(5) : '-';
      document.getElementById('sNights').textContent = n;
      document.getElementById('sBase').textContent = eur(base);
      document.getElementById('sDisc').textContent = d ? '-' + eur(d) : eur(0);
      document.getElementById('sTax').textContent = eur(t);
      document.getElementById('sTotal').textContent = eur(base - d + t);
    };
    form.addEventListener('change', summary); summary();
    var show = function (s) {
      cur = s;
      steps.forEach(function (el) { el.classList.toggle('d-none', +el.dataset.step !== s); });
      marks.forEach(function (m, i) {
        m.classList.toggle('active', i + 1 === s); m.classList.toggle('done', i + 1 < s);
        if (i + 1 === s) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current');
      });
      back.disabled = s === 1 || s === 4;
      next.innerHTML = s === 3 ? 'Confirm booking <i class="bi bi-check2" aria-hidden="true"></i>' : 'Continue <i class="bi bi-arrow-right" aria-hidden="true"></i>';
      document.getElementById('bookNav').classList.toggle('d-none', s === 4);
      if (s === 4) document.getElementById('bookDone').focus();
      window.scrollTo({ top: form.getBoundingClientRect().top + window.scrollY - 100 });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var step = form.querySelector('.booking-step[data-step="' + cur + '"]'), ok = true;
      step.querySelectorAll('[required]').forEach(function (f) {
        var valid = f.checkValidity(); f.classList.toggle('is-invalid', !valid); if (!valid) ok = false;
      });
      if (cur === 1 && nightsBetween(bIn.value, bOut.value) < 1) { bOut.classList.add('is-invalid'); ok = false; }
      if (ok) show(cur + 1);
    });
    back.addEventListener('click', function () { if (cur > 1) show(cur - 1); });
    form.addEventListener('input', function (e) { if (e.target.classList.contains('is-invalid') && e.target.checkValidity()) e.target.classList.remove('is-invalid'); });
  }

})();
