/*!
 * Shuttera v1.0.0 - theme.js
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

  // ---------- Gallery filter ----------
  var chips = document.querySelectorAll('.filter-chip');
  var fstatus = document.getElementById('filterStatus');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) { var on = c === chip; c.classList.toggle('active', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var n = 0;
      document.querySelectorAll('#galleryGrid .masonry-item').forEach(function (it) {
        var show = f === 'all' || it.getAttribute('data-cat') === f;
        it.hidden = !show; if (show) n++;
      });
      if (fstatus) fstatus.textContent = 'Showing ' + n + ' photos';
    });
  });

  // ---------- Lightbox (Bootstrap modal) ----------
  var lbEl = document.getElementById('lightbox');
  if (lbEl) {
    var modal = bootstrap.Modal.getOrCreateInstance(lbEl);
    var lbImg = document.getElementById('lbImg');
    var lbTitle = document.getElementById('lbTitle');
    var lbCount = document.getElementById('lbCount');
    var list = [], idx = 0;
    var showAt = function (i) {
      idx = (i + list.length) % list.length;
      var a = list[idx], im = a.querySelector('img');
      lbImg.src = a.getAttribute('href');
      lbImg.alt = im ? im.alt : '';
      if (im) { lbImg.setAttribute('width', im.getAttribute('width')); lbImg.setAttribute('height', im.getAttribute('height')); }
      lbTitle.textContent = a.getAttribute('data-lb-caption') || 'Photo';
      lbCount.textContent = (idx + 1) + ' / ' + list.length;
    };
    document.querySelectorAll('[data-lightbox-group]').forEach(function (group) {
      group.addEventListener('click', function (e) {
        var a = e.target.closest('a.lb-item');
        if (!a) return;
        e.preventDefault();
        list = Array.prototype.filter.call(group.querySelectorAll('a.lb-item'), function (x) { return !x.closest('[hidden]'); });
        showAt(list.indexOf(a));
        modal.show();
      });
    });
    document.getElementById('lbPrev').addEventListener('click', function () { showAt(idx - 1); });
    document.getElementById('lbNext').addEventListener('click', function () { showAt(idx + 1); });
    lbEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { showAt(idx - 1); }
      if (e.key === 'ArrowRight') { showAt(idx + 1); }
    });
  }

  // ---------- Live quote ----------
  var qf = document.getElementById('quoteForm');
  if (qf) {
    var money = function (v) { return '$' + Math.round(v).toLocaleString('en-US'); };
    var hoursIn = document.getElementById('qHoursIn');
    var pre = new URLSearchParams(window.location.search).get('s');
    if (pre) { var r0 = document.getElementById('s-' + pre); if (r0) { r0.checked = true; hoursIn.value = r0.getAttribute('data-hours'); } }
    var lastSession = null;
    var calc = function () {
      var s = qf.querySelector('input[name="session"]:checked');
      if (s !== lastSession) { if (lastSession) hoursIn.value = s.getAttribute('data-hours'); lastSession = s; }
      var base = +s.getAttribute('data-price'), incl = +s.getAttribute('data-hours'), rate = +s.getAttribute('data-rate');
      var h = +hoursIn.value;
      if (h < incl) { h = incl; hoursIn.value = incl; }
      var extraH = (h - incl) * rate;
      var ex = 0;
      qf.querySelectorAll('input[name="extras[]"]:checked').forEach(function (c) { ex += +c.getAttribute('data-price'); });
      var tr = +document.getElementById('qTravel').value;
      var total = base + extraH + ex + tr;
      document.getElementById('qHoursOut').textContent = h + (h === 1 ? ' hour' : ' hours');
      hoursIn.setAttribute('aria-valuetext', h + ' hours');
      document.getElementById('qBaseLabel').textContent = s.getAttribute('data-label') + ' base (' + incl + ' h)';
      document.getElementById('qBase').textContent = money(base);
      document.getElementById('qHours').textContent = money(extraH);
      document.getElementById('qExtras').textContent = money(ex);
      document.getElementById('qTravelOut').textContent = money(tr);
      document.getElementById('qTotal').textContent = money(total);
      document.getElementById('qDeposit').textContent = money(total * 0.3);
    };
    qf.addEventListener('input', calc);
    qf.addEventListener('change', calc);
    var d = document.getElementById('qDate');
    if (d) { var t0 = new Date(Date.now() + 864e5); d.min = t0.toISOString().slice(0, 10); }
    calc();
    qf.addEventListener('reset', function () { setTimeout(calc, 0); });
  }

})();
