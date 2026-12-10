/*!
 * Domora v1.0.0 - theme.js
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

  // ---------- Save (heart) toggles ----------
  document.querySelectorAll('[data-save]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var i = btn.querySelector('.bi');
      if (i) { i.classList.toggle('bi-heart', !on); i.classList.toggle('bi-heart-fill', on); }
    });
  });

  // ---------- Listings: filters + sorting ----------
  var grid = document.getElementById('listingGrid');
  if (grid) {
    var fType = document.getElementById('fType'), fPrice = document.getElementById('fPrice'),
        fBeds = document.getElementById('fBeds'), fSort = document.getElementById('fSort'),
        count = document.getElementById('resultCount'), empty = document.getElementById('noResults');
    var items = Array.prototype.slice.call(grid.children);
    var setIf = function (sel, val) {
      if (val && Array.prototype.some.call(sel.options, function (o) { return o.value === val; })) { sel.value = val; }
    };
    var qs = new URLSearchParams(window.location.search);
    setIf(fType, qs.get('type')); setIf(fPrice, qs.get('price')); setIf(fBeds, qs.get('beds'));
    var apply = function () {
      var type = fType.value, max = Number(fPrice.value) || Infinity, beds = Number(fBeds.value) || 0, shown = 0;
      items.forEach(function (el) {
        var ok = (!type || el.dataset.type === type) && Number(el.dataset.price) <= max && Number(el.dataset.beds) >= beds;
        el.classList.toggle('d-none', !ok);
        if (ok) { shown++; }
      });
      var s = fSort.value, sorted = items.slice();
      sorted.sort(function (a, b) {
        if (s === 'price-asc') { return a.dataset.price - b.dataset.price; }
        if (s === 'price-desc') { return b.dataset.price - a.dataset.price; }
        if (s === 'area-desc') { return b.dataset.area - a.dataset.area; }
        return a.dataset.order - b.dataset.order;
      });
      sorted.forEach(function (el) { grid.appendChild(el); });
      count.textContent = shown + (shown === 1 ? ' home' : ' homes');
      empty.classList.toggle('d-none', shown > 0);
    };
    [fType, fPrice, fBeds, fSort].forEach(function (el) { el.addEventListener('change', apply); });
    document.getElementById('fReset').addEventListener('click', function () {
      fType.value = ''; fPrice.value = ''; fBeds.value = ''; fSort.value = 'newest'; apply();
    });
    apply();
  }

  // ---------- Property gallery ----------
  var main = document.getElementById('galleryMain');
  if (main) {
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('[data-gallery-thumb]'));
    var counter = document.getElementById('galleryCount'), idx = 0;
    var show = function (i) {
      idx = (i + thumbs.length) % thumbs.length;
      main.src = thumbs[idx].dataset.src;
      main.alt = thumbs[idx].dataset.alt;
      thumbs.forEach(function (b, j) {
        b.classList.toggle('active', j === idx);
        b.setAttribute('aria-current', j === idx ? 'true' : 'false');
      });
      counter.textContent = (idx + 1) + ' / ' + thumbs.length;
    };
    thumbs.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
    document.querySelector('[data-gallery-prev]').addEventListener('click', function () { show(idx - 1); });
    document.querySelector('[data-gallery-next]').addEventListener('click', function () { show(idx + 1); });
    main.parentElement.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(idx - 1); }
      if (e.key === 'ArrowRight') { show(idx + 1); }
    });
  }

  // ---------- Mortgage calculator (any [data-mortgage] block) ----------
  var fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  document.querySelectorAll('[data-mortgage]').forEach(function (box) {
    var val = function (n) { var el = box.querySelector('[data-m="' + n + '"]'); return el ? Number(el.value) || 0 : 0; };
    var out = function (n, v) { box.querySelectorAll('[data-out="' + n + '"]').forEach(function (el) { el.textContent = v; }); };
    var calc = function () {
      var price = Math.max(val('price'), 0), downPct = val('down'), rate = val('rate'), years = val('term') || 30;
      var down = price * downPct / 100, loan = Math.max(price - down, 0), n = years * 12, r = rate / 1200;
      var m = loan === 0 ? 0 : (r ? loan * r / (1 - Math.pow(1 + r, -n)) : loan / n);
      var paid = m * n, interest = Math.max(paid - loan, 0);
      out('monthly', fmt.format(m)); out('loan', fmt.format(loan)); out('interest', fmt.format(interest));
      out('total', fmt.format(paid + down)); out('down', fmt.format(down)); out('downpct', downPct + '%');
      var bp = box.querySelector('[data-bar-principal]'), bi = box.querySelector('[data-bar-interest]');
      if (bp && bi) { var pct = paid ? loan / paid * 100 : 100; bp.style.width = pct.toFixed(1) + '%'; bi.style.width = (100 - pct).toFixed(1) + '%'; }
      var tb = box.querySelector('[data-amort]');
      if (tb && loan > 0) {
        var bal = loan, rows = [];
        for (var y = 1; y <= years; y++) {
          var yp = 0, yi = 0;
          for (var k = 0; k < 12; k++) { var it = bal * r, pr = Math.min(m - it, bal); yi += it; yp += pr; bal -= pr; }
          rows.push('<tr><td>' + y + '</td><td class="text-end">' + fmt.format(yp) + '</td><td class="text-end">' + fmt.format(yi) + '</td><td class="text-end">' + fmt.format(Math.max(bal, 0)) + '</td></tr>');
        }
        tb.innerHTML = rows.join('');
      }
    };
    box.querySelectorAll('input, select').forEach(function (el) {
      el.addEventListener('input', calc); el.addEventListener('change', calc);
    });
    calc();
  });

  // No past dates in viewing requests
  var vd = document.getElementById('vDate');
  if (vd) { vd.min = new Date().toISOString().split('T')[0]; }

})();
