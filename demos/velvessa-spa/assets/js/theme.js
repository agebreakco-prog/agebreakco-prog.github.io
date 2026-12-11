/*!
 * Velvessa v1.0.0 - theme.js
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

  // ---------- Chip filters (treatments + team) ----------
  document.querySelectorAll('[data-filter-group]').forEach(function (group) {
    var grid = document.querySelector(group.getAttribute('data-filter-group'));
    if (!grid) return;
    var noun = group.getAttribute('data-noun') || 'items';
    var count = document.getElementById(grid.id === 'teamGrid' ? 'teamCount' : 'treatCount');
    var items = grid.querySelectorAll('[data-cat]');
    var apply = function (cat) {
      var n = 0;
      group.querySelectorAll('[data-filter]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter') === cat ? 'true' : 'false');
      });
      items.forEach(function (it) {
        var show = cat === 'all' || it.getAttribute('data-cat').split(' ').indexOf(cat) > -1;
        it.classList.toggle('d-none', !show);
        if (show) n++;
      });
      if (count) count.textContent = n + ' ' + (n === 1 ? noun.replace(/s$/, '') : noun);
    };
    group.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]');
      if (b) apply(b.getAttribute('data-filter'));
    });
    var q = new URLSearchParams(window.location.search).get('c');
    apply(q && group.querySelector('[data-filter="' + q + '"]') ? q : 'all');
  });

  // ---------- Breathing exercise ----------
  var breath = document.getElementById('breath');
  var breathBtn = document.getElementById('breathBtn');
  if (breath && breathBtn) {
    var label = document.getElementById('breathLabel');
    var phases = [['is-in', 'Breathe in'], ['is-hold', 'Hold'], ['is-out', 'Breathe out'], ['is-rest', 'Rest']];
    var timer = null, ph = 0, rounds = 0;
    var tick = function () {
      breath.classList.remove('is-in', 'is-hold', 'is-out', 'is-rest');
      breath.classList.add(phases[ph][0]);
      label.textContent = phases[ph][1];
      ph = (ph + 1) % phases.length;
      if (ph === 0) rounds++;
      if (rounds >= 3) { stop(); label.textContent = 'Three rounds done. Feel better?'; }
    };
    var stop = function () {
      clearInterval(timer); timer = null;
      breath.classList.remove('is-in', 'is-hold', 'is-out', 'is-rest');
      breathBtn.textContent = 'Start breathing';
    };
    breathBtn.addEventListener('click', function () {
      if (timer) { stop(); label.textContent = 'Paused'; return; }
      ph = 0; rounds = 0; tick();
      timer = setInterval(tick, 4000);
      breathBtn.textContent = 'Pause';
    });
  }

  // ---------- Treatment price calculator ----------
  var calc = document.getElementById('treatCalc');
  if (calc) {
    var updCalc = function () {
      var d = calc.querySelector('input[name="dur"]:checked');
      var total = d ? +d.getAttribute('data-price') : 0;
      calc.querySelectorAll('input[data-addon]:checked').forEach(function (a) { total += +a.getAttribute('data-addon'); });
      document.getElementById('calcTotal').textContent = '$' + total;
      document.getElementById('calcTime').textContent = (d ? d.value : 60) + ' min';
    };
    calc.addEventListener('change', updCalc);
    updCalc();
  }

  // ---------- Gift card builder ----------
  var gf = document.getElementById('giftForm');
  if (gf) {
    var prev = document.getElementById('giftPreview');
    var custom = document.getElementById('gAmountCustom');
    var msg = document.getElementById('gMsg');
    var gset = function (id, v) { document.getElementById(id).textContent = v; };
    var amount = function () {
      var r = gf.querySelector('input[name="amount"]:checked');
      if (r && r.value !== 'custom') return +r.value;
      var c = parseInt(custom.value, 10);
      return c > 0 ? c : 0;
    };
    var sync = function () {
      var r = gf.querySelector('input[name="amount"]:checked');
      custom.disabled = !(r && r.value === 'custom');
      var a = amount();
      gset('gpAmount', a ? '$' + a : '$ -');
      var d = gf.querySelector('input[name="design"]:checked');
      prev.setAttribute('data-design', d ? d.value : 'blush');
      gset('gpTo', document.getElementById('gTo').value.trim() || 'Someone lovely');
      gset('gpFrom', document.getElementById('gFrom').value.trim() || 'You');
      gset('gpMsg', msg.value.trim() || 'A little time to slow down, just for you.');
      gset('gMsgCount', msg.value.length + ' / ' + msg.maxLength);
    };
    gf.addEventListener('input', sync);
    gf.addEventListener('change', sync);
    gf.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = amount(), err = document.getElementById('giftErr');
      gf.classList.add('was-validated');
      if (!gf.checkValidity() || a < 25 || a > 1000) {
        err.textContent = (a < 25 || a > 1000) ? 'Please choose an amount between $25 and $1,000.' : 'Please fill in the highlighted fields.';
        err.classList.remove('d-none');
        var bad = gf.querySelector(':invalid'); if (bad) bad.focus();
        return;
      }
      err.classList.add('d-none');
      var code = 'VLV-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + a;
      var ok = document.getElementById('giftDone');
      ok.querySelector('strong').textContent = code;
      ok.classList.remove('d-none'); ok.focus();
    });
    sync();
  }

  // ---------- Booking (5 steps) ----------
  var bf = document.getElementById('bookingForm');
  if (bf) {
    var steps = [].slice.call(bf.querySelectorAll('.booking-step'));
    var inds = [].slice.call(bf.querySelectorAll('[data-step-ind]'));
    var names = ['Treatment', 'Therapist', 'Date and time', 'Your details', 'Confirm'];
    var cur = 1;
    var back = document.getElementById('bBack'), next = document.getElementById('bNext'), conf = document.getElementById('bConfirm');
    var err = document.getElementById('bErr'), pbar = document.getElementById('bProgress'), status = document.getElementById('bStatus');
    var strip = document.getElementById('dateStrip'), slotGrid = document.getElementById('slotGrid');
    var val = function (n) { return bf.querySelector('input[name="' + n + '"]:checked'); };
    var setText = function (id, v) { document.getElementById(id).textContent = v; };
    var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Sample availability. Replace with a call to your calendar API.
    var slotsFor = function (date) {
      var times = date.getDay() === 6 ? ['09:30', '11:00', '12:30', '14:00', '15:30', '17:00'] : ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00'];
      return times.map(function (tm, i) { return { time: tm, free: (date.getDate() * 7 + i * 3) % 5 !== 0 }; });
    };

    var today = new Date(), made = 0, off = 0, dates = {};
    while (made < 12) {
      var dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + off);
      off++;
      if (dt.getDay() === 0) continue;
      var id = 'bd' + made, lbl = DAYS[dt.getDay()] + ' ' + dt.getDate() + ' ' + MONTHS[dt.getMonth()];
      dates[id] = dt;
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.className = 'btn-check'; inp.name = 'date'; inp.id = id; inp.value = id; inp.setAttribute('data-label', lbl);
      var lab = document.createElement('label');
      lab.className = 'date-pill'; lab.htmlFor = id;
      lab.innerHTML = '<span class="d">' + (made === 0 && off === 1 ? 'Today' : DAYS[dt.getDay()]) + '</span><span class="n">' + dt.getDate() + '</span><span class="m">' + MONTHS[dt.getMonth()] + '</span>';
      strip.appendChild(inp); strip.appendChild(lab);
      made++;
    }

    var renderSlots = function () {
      var d = val('date');
      if (!d) return;
      slotGrid.innerHTML = '';
      slotsFor(dates[d.id]).forEach(function (s, i) {
        var inp = document.createElement('input');
        inp.type = 'radio'; inp.className = 'btn-check'; inp.name = 'slot'; inp.id = 'bsl' + i; inp.value = s.time; inp.disabled = !s.free;
        var lab = document.createElement('label');
        lab.className = 'btn btn-outline-primary'; lab.htmlFor = inp.id;
        lab.textContent = s.time;
        if (!s.free) lab.title = 'Booked';
        slotGrid.appendChild(inp); slotGrid.appendChild(lab);
      });
    };

    var refresh = function () {
      var sv = val('service'), th = val('therapist'), d = val('date'), sl = val('slot');
      setText('sService', sv ? sv.getAttribute('data-label') : '-');
      setText('sDur', sv ? sv.getAttribute('data-dur') : '-');
      setText('sPrice', sv ? sv.getAttribute('data-price') : '-');
      setText('sTher', th ? th.getAttribute('data-label') : '-');
      setText('sWhen', d ? d.getAttribute('data-label') + (sl ? ', ' + sl.value : '') : '-');
    };
    bf.addEventListener('change', function (e) {
      if (e.target.name === 'date') renderSlots();
      refresh();
    });

    var check = function (n) {
      if (n === 1 && !val('service')) return 'Please choose a treatment.';
      if (n === 2 && !val('therapist')) return 'Please choose a therapist, or pick "No preference".';
      if (n === 3 && !val('date')) return 'Please pick a day.';
      if (n === 3 && !val('slot')) return 'Please pick a time.';
      if (n === 4) {
        steps[3].classList.add('was-validated');
        var bad = steps[3].querySelector(':invalid');
        if (bad) { bad.focus(); return 'Please complete your details.'; }
      }
      return '';
    };

    var buildSummary = function () {
      var rows = [['Treatment', document.getElementById('sService').textContent], ['Duration', document.getElementById('sDur').textContent],
        ['Therapist', document.getElementById('sTher').textContent], ['When', document.getElementById('sWhen').textContent],
        ['Price', document.getElementById('sPrice').textContent],
        ['Name', document.getElementById('bFirst').value + ' ' + document.getElementById('bLast').value],
        ['Contact', document.getElementById('bEmail').value + ' / ' + document.getElementById('bPhone').value],
        ['Pressure', document.getElementById('bPressure').value]];
      var sm = document.getElementById('summary');
      sm.innerHTML = '';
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
        li.classList.toggle('active', k === n);
        li.classList.toggle('done', k < n);
      });
      var pct = n * 20;
      pbar.style.width = pct + '%';
      pbar.parentNode.setAttribute('aria-valuenow', pct);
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
    bf.addEventListener('submit', function (e) {
      e.preventDefault();
      var pol = document.getElementById('bPolicy');
      if (!pol.checked) { steps[4].classList.add('was-validated'); err.textContent = 'Please accept the cancellation policy.'; err.classList.remove('d-none'); return; }
      steps.forEach(function (s) { s.hidden = true; });
      bf.querySelector('.booking-nav').classList.add('d-none');
      bf.querySelector('.booking-steps').classList.add('d-none');
      err.classList.add('d-none');
      pbar.style.width = '100%';
      pbar.parentNode.setAttribute('aria-valuenow', 100);
      setText('doneText', 'See you on ' + document.getElementById('sWhen').textContent + '. A confirmation is on its way to ' + document.getElementById('bEmail').value + '.');
      var done = document.getElementById('bookingDone');
      done.classList.remove('d-none'); done.focus();
    });

    // pre-select from ?t=service&th=therapist
    var qs = new URLSearchParams(window.location.search);
    var pt = qs.get('t'), pth = qs.get('th');
    if (pt) { var a1 = document.getElementById('bs-' + pt); if (a1) a1.checked = true; }
    if (pth) { var a2 = document.getElementById('bt-' + pth); if (a2) a2.checked = true; }
    refresh();
  }

  // ---------- Opening hours: today + open/closed ----------
  var hrs = document.getElementById('hoursTable');
  if (hrs) {
    var now = new Date();
    var row = hrs.querySelector('[data-day="' + now.getDay() + '"]');
    var badge = document.getElementById('openBadge');
    if (row) row.classList.add('is-today');
    if (row && badge) {
      var o = row.getAttribute('data-open'), c = row.getAttribute('data-close');
      var toM = function (s) { var p = s.split(':'); return (+p[0]) * 60 + (+p[1]); };
      var mins = now.getHours() * 60 + now.getMinutes();
      var isOpen = !!o && mins >= toM(o) && mins < toM(c);
      badge.textContent = isOpen ? 'Open now until ' + c : 'Closed now';
      badge.classList.add(isOpen ? 'is-open' : 'is-closed');
    }
  }

})();
