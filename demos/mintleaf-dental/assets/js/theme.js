/*!
 * Mintleaf v1.0.0 - theme.js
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

  // Generic chip filter (treatments page)
  var tgrid = document.getElementById('treatGrid');
  if (tgrid) {
    var chips = document.querySelectorAll('[data-cat-filter]');
    var tc = document.getElementById('treatCount');
    chips.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-cat-filter'), n = 0;
        chips.forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        tgrid.querySelectorAll('[data-cat]').forEach(function (c) {
          var ok = f === 'all' || c.getAttribute('data-cat') === f;
          c.classList.toggle('d-none', !ok); if (ok) n++;
        });
        if (tc) tc.textContent = n + (n === 1 ? ' treatment' : ' treatments');
      });
    });
  }

  // Whitening price estimator
  var calc = document.getElementById('whiteCalc');
  if (calc) {
    var out = document.getElementById('calcTotal'), mo = document.getElementById('calcMonthly');
    var upd = function () {
      var sum = 0;
      calc.querySelectorAll('input:checked').forEach(function (i) { sum += parseInt(i.value, 10); });
      out.textContent = '$' + sum;
      mo.textContent = '$' + Math.ceil(sum / 6);
    };
    calc.addEventListener('change', upd);
    upd();
  }

  // Visit checklist with saved progress
  var cl = document.getElementById('visitChecklist');
  if (cl) {
    var boxes = cl.querySelectorAll('input[type="checkbox"]');
    var bar = document.getElementById('ckProgress');
    var key = 'mintleaf-checklist';
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { saved = []; }
    var paint = function () {
      var done = 0, ids = [];
      boxes.forEach(function (b) { if (b.checked) { done++; ids.push(b.id); } });
      var pct = Math.round(done / boxes.length * 100);
      bar.setAttribute('aria-valuenow', pct);
      bar.firstElementChild.style.width = pct + '%';
      try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) { /* storage unavailable */ }
    };
    boxes.forEach(function (b) { b.checked = saved.indexOf(b.id) !== -1; b.addEventListener('change', paint); });
    paint();
  }

  // Opening hours: highlight today + open/closed badge
  var ht = document.getElementById('hoursTable');
  if (ht) {
    var now = new Date(), day = now.getDay();
    var row = ht.querySelector('[data-day="' + day + '"]');
    var badge = document.getElementById('openBadge');
    if (row) {
      row.classList.add('is-today');
      var m = row.textContent.match(/(\d\d):(\d\d) - (\d\d):(\d\d)/);
      var mins = now.getHours() * 60 + now.getMinutes();
      var open = m && mins >= (+m[1]) * 60 + (+m[2]) && mins < (+m[3]) * 60 + (+m[4]);
      badge.textContent = open ? 'Open now' : 'Closed now';
      badge.classList.add(open ? 'badge-open' : 'badge-closed');
    }
  }

  // Multi-step booking
  var form = document.getElementById('bookingForm');
  if (form) {
    var steps = form.querySelectorAll('.booking-step');
    var inds = form.querySelectorAll('[data-step-ind]');
    var names = ['Treatment', 'Dentist', 'Date and time', 'Your details', 'Confirm'];
    var back = document.getElementById('btnBack'), next = document.getElementById('btnNext'), conf = document.getElementById('btnConfirm');
    var err = document.getElementById('stepError'), pbar = document.getElementById('bookingBar'), status = document.getElementById('stepStatus');
    var cur = 1;
    var val = function (n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el; };
    var setText = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    var fmtDate = function (d) { return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };

    // dates: next 10 working days (Mon-Sat)
    var dl = document.getElementById('dateList'), sl = document.getElementById('slotList');
    dl.innerHTML = '';
    var d = new Date(); d.setHours(12, 0, 0, 0);
    var made = 0;
    while (made < 10) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0) continue;
      var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      var id = 'bdate-' + iso;
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = 'date'; inp.id = id; inp.value = iso; inp.className = 'btn-check';
      inp.setAttribute('data-label', fmtDate(d)); inp.setAttribute('data-dow', d.getDay());
      var lab = document.createElement('label');
      lab.className = 'date-pill'; lab.htmlFor = id;
      lab.innerHTML = '<span class="w">' + d.toLocaleDateString('en-US', { weekday: 'short' }) + '</span><span class="d">' + d.getDate() + '</span><span class="m">' + d.toLocaleDateString('en-US', { month: 'short' }) + '</span>';
      dl.appendChild(inp); dl.appendChild(lab);
      made++;
    }

    // demo availability; replace with your calendar API
    var slotsFor = function (iso, dow) {
      var base = dow === 6 ? ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']
        : ['08:00', '08:30', '09:30', '10:00', '11:00', '12:30', '14:00', '15:00', '16:30', '17:30', '18:00'];
      var seed = parseInt(iso.replace(/-/g, ''), 10);
      return base.map(function (tm, i) { return { time: tm, free: ((seed + i * 7) % 5) !== 0 }; });
    };
    dl.addEventListener('change', function (e) {
      var t = e.target;
      sl.innerHTML = '';
      slotsFor(t.value, +t.getAttribute('data-dow')).forEach(function (s) {
        var sid = 'bslot-' + s.time.replace(':', '');
        var i = document.createElement('input');
        i.type = 'radio'; i.name = 'slot'; i.id = sid; i.value = s.time; i.className = 'btn-check'; i.disabled = !s.free;
        var l = document.createElement('label');
        l.className = 'slot-pill'; l.htmlFor = sid; l.textContent = s.time;
        if (!s.free) l.title = 'Booked';
        sl.appendChild(i); sl.appendChild(l);
      });
      refresh();
    });

    var refresh = function () {
      var tr = val('treatment'), dn = val('dentist'), dt = val('date'), st = val('slot');
      setText('sTreat', tr ? tr.getAttribute('data-label').replace('&amp;', '&') : '-');
      setText('sPrice', tr ? tr.getAttribute('data-price') : '-');
      setText('sDent', dn ? dn.getAttribute('data-label') : '-');
      setText('sWhen', dt ? dt.getAttribute('data-label') + (st ? ', ' + st.value : '') : '-');
    };
    form.addEventListener('change', refresh);

    var check = function (n) {
      if (n === 1 && !val('treatment')) return 'Please choose a treatment.';
      if (n === 2 && !val('dentist')) return 'Please choose a dentist.';
      if (n === 3 && !val('date')) return 'Please pick a date.';
      if (n === 3 && !val('slot')) return 'Please pick a time.';
      if (n === 4) {
        var fs = steps[3];
        fs.classList.add('was-validated');
        var bad = fs.querySelector(':invalid');
        if (bad) { bad.focus(); return 'Please complete your details.'; }
      }
      return '';
    };

    var buildSummary = function () {
      var rows = [['Treatment', document.getElementById('sTreat').textContent], ['Price', document.getElementById('sPrice').textContent],
        ['Dentist', document.getElementById('sDent').textContent], ['When', document.getElementById('sWhen').textContent],
        ['Name', document.getElementById('bFirst').value + ' ' + document.getElementById('bLast').value],
        ['Contact', document.getElementById('bEmail').value + ' / ' + document.getElementById('bPhone').value],
        ['Visit', val('patient').value]];
      var sm = document.getElementById('summary'); sm.innerHTML = '';
      rows.forEach(function (r) {
        var dt = document.createElement('dt'); dt.textContent = r[0];
        var dd = document.createElement('dd'); dd.textContent = r[1];
        sm.appendChild(dt); sm.appendChild(dd);
      });
    };

    var show = function (n) {
      cur = n;
      steps.forEach(function (s) { s.hidden = +s.getAttribute('data-step') !== n; });
      inds.forEach(function (li) {
        var k = +li.getAttribute('data-step-ind');
        li.classList.toggle('active', k === n); li.classList.toggle('done', k < n);
      });
      var pct = n * 20;
      pbar.style.width = pct + '%'; pbar.parentNode.setAttribute('aria-valuenow', pct);
      status.textContent = 'Step ' + n + ' of 5: ' + names[n - 1];
      back.disabled = n === 1;
      next.classList.toggle('d-none', n === 5);
      conf.classList.toggle('d-none', n !== 5);
      err.classList.add('d-none');
      if (n === 5) buildSummary();
      var lg = steps[n - 1].querySelector('legend');
      if (lg && document.activeElement && document.activeElement !== document.body) { lg.setAttribute('tabindex', '-1'); lg.focus(); }
    };

    next.addEventListener('click', function () {
      var m = check(cur);
      if (m) { err.textContent = m; err.classList.remove('d-none'); return; }
      show(cur + 1);
    });
    back.addEventListener('click', function () { if (cur > 1) show(cur - 1); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var pol = document.getElementById('bPolicy');
      if (!pol.checked) { steps[4].classList.add('was-validated'); err.textContent = 'Please accept the cancellation policy.'; err.classList.remove('d-none'); return; }
      steps.forEach(function (s) { s.hidden = true; });
      form.querySelector('.booking-nav').classList.add('d-none');
      form.querySelector('.booking-steps').classList.add('d-none');
      err.classList.add('d-none');
      pbar.style.width = '100%'; pbar.parentNode.setAttribute('aria-valuenow', 100);
      document.getElementById('doneText').textContent = 'See you on ' + document.getElementById('sWhen').textContent + '. A confirmation is on its way to ' + document.getElementById('bEmail').value + '.';
      var done = document.getElementById('bookingDone');
      done.classList.remove('d-none'); done.focus();
    });

    // preselect from ?t=key
    var q = new URLSearchParams(window.location.search).get('t');
    if (q) { var pre = document.getElementById('bt-' + q); if (pre) { pre.checked = true; } }
    refresh();
  }

})();
