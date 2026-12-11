/*!
 * Pawsley v1.0.0 - theme.js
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

  // Service category filter
  var sgrid = document.getElementById('svcGrid');
  if (sgrid) {
    var chips = document.querySelectorAll('[data-cat-filter]');
    var sc = document.getElementById('svcCount');
    chips.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-cat-filter'), n = 0;
        chips.forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        sgrid.querySelectorAll('[data-cat]').forEach(function (c) {
          var ok = f === 'all' || c.getAttribute('data-cat') === f;
          c.classList.toggle('d-none', !ok); if (ok) n++;
        });
        if (sc) sc.textContent = n + (n === 1 ? ' service' : ' services');
      });
    });
  }

  // Vaccination plan calculator - edit names and prices here
  var VACCINES = {
    dog: { exam: 35, core: [['Core booster (DHP + Lepto)', 42]], young: [['Puppy course, 3 doses', 120], ['Worming + flea start pack', 18]],
      lapsed: [['Restart course, 2 doses', 84]], kennel: ['Kennel cough (nasal)', 32], outdoor: ['Tick check + Lepto top-up', 15], travel: ['Rabies + pet passport', 85] },
    cat: { exam: 35, core: [['Core booster (flu + enteritis)', 38]], young: [['Kitten course, 2 doses', 76], ['Worming + flea start pack', 16]],
      lapsed: [['Restart course, 2 doses', 76]], kennel: ['Cattery flu top-up', 20], outdoor: ['Feline leukaemia (FeLV)', 34], travel: ['Rabies + pet passport', 85] },
    rabbit: { exam: 30, core: [['Myxo-RHD combined', 45], ['RHD2', 35]], young: [['First Myxo-RHD + RHD2 (from 5 weeks)', 80]],
      lapsed: [['Myxo-RHD + RHD2 restart', 80]], kennel: null, outdoor: ['Flystrike prevention', 18], travel: null }
  };
  var vp = document.getElementById('vacPlan');
  if (vp) {
    var vRes = document.getElementById('vResult'), vTot = document.getElementById('vTotal'), vNote = document.getElementById('vNote');
    var vUpd = function () {
      var sp = vp.querySelector('input[name="vspecies"]:checked').value, age = document.getElementById('vAge').value;
      var d = VACCINES[sp], items = [['Health check', d.exam]];
      items = items.concat(age === 'young' ? d.young : age === 'lapsed' ? d.lapsed : d.core);
      ['kennel', 'outdoor', 'travel'].forEach(function (k) {
        var cb = document.getElementById('vl-' + k);
        cb.disabled = !d[k]; if (!d[k]) cb.checked = false;
        if (cb.checked) items.push(d[k]);
      });
      vRes.innerHTML = ''; var sum = 0;
      items.forEach(function (it) {
        sum += it[1];
        var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('strong');
        a.textContent = it[0]; b.textContent = '$' + it[1]; li.appendChild(a); li.appendChild(b); vRes.appendChild(li);
      });
      vTot.textContent = '$' + sum;
      vNote.textContent = age === 'young' ? 'Spread over 2-3 visits, 3-4 weeks apart. Next booster in 12 months.' : 'Includes the health check. Next booster in 12 months.';
    };
    vp.addEventListener('change', vUpd);
    vUpd();
  }

  // Pet age converter
  var ac = document.getElementById('ageCalc');
  if (ac) {
    var aSp = document.getElementById('aSpecies'), aY = document.getElementById('aYears'), aR = document.getElementById('aRange');
    var aOut = document.getElementById('aOut'), aStage = document.getElementById('aStage'), aTip = document.getElementById('aTip');
    var conv = function (sp, y) {
      var per = { 'dog-s': 4, 'dog-m': 5, 'dog-l': 7, cat: 4 }[sp];
      if (y <= 1) return y * 15;
      if (y <= 2) return 15 + (y - 1) * 9;
      return 24 + (y - 2) * per;
    };
    var aUpd = function (src) {
      var y = parseFloat(src === aR ? aR.value : aY.value) || 0;
      y = Math.max(0, Math.min(30, y));
      if (src === aR) aY.value = y; else aR.value = Math.min(20, y);
      var h = Math.round(conv(aSp.value, y));
      aOut.textContent = h;
      var st = h < 15 ? ['Baby', 'Vaccines, socialising and lots of naps.'] : h < 25 ? ['Junior', 'Time to neuter and start dental care.'] :
        h < 50 ? ['Adult', 'A yearly check-up keeps things on track.'] : h < 65 ? ['Mature', 'Watch weight and teeth; consider yearly blood tests.'] : ['Senior', 'Check-ups every six months and joint-friendly exercise.'];
      aStage.textContent = st[0]; aTip.textContent = st[1];
    };
    aY.addEventListener('input', function () { aUpd(aY); });
    aR.addEventListener('input', function () { aUpd(aR); });
    aSp.addEventListener('change', function () { aUpd(aY); });
    aUpd(aY);
  }

  // Opening hours: highlight today + open/closed badge
  var badge = document.getElementById('openBadge');
  if (badge) {
    var now = new Date(), day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
    var row = document.querySelector('.hours-table tr[data-day="' + day + '"]');
    if (row) row.classList.add('is-today');
    var open = day >= 1 && day <= 5 ? mins >= 480 && mins < 1200 : day === 6 ? mins >= 540 && mins < 900 : false;
    badge.textContent = open ? 'Open now' : 'Closed - emergency line open';
    badge.classList.add(open ? 'badge-open' : 'badge-closed');
  }

  // Multi-step booking
  var form = document.getElementById('bookingForm');
  if (form) {
    var steps = Array.prototype.slice.call(form.querySelectorAll('.booking-step'));
    var inds = form.querySelectorAll('[data-step-ind]');
    var names = ['Pet', 'Service', 'Date & time', 'Your details', 'Confirm'];
    var pbar = document.getElementById('bProgress'), status = document.getElementById('bStatus');
    var back = document.getElementById('bBack'), next = document.getElementById('bNext'), conf = document.getElementById('bConfirm');
    var err = document.getElementById('bError');
    var cur = 1;
    var val = function (n) { return form.querySelector('input[name="' + n + '"]:checked'); };
    var setText = function (id, v) { document.getElementById(id).textContent = v; };

    // sample availability - replace with your calendar API
    var slotsFor = function (d) {
      var base = d.getDay() === 6 ? ['09:00', '09:30', '10:20', '11:00', '12:40', '13:20', '14:00'] :
        ['08:20', '09:00', '09:40', '10:20', '11:40', '13:00', '14:20', '15:40', '16:40', '17:20', '18:40', '19:20'];
      return base.map(function (s, i) { return { t: s, free: (d.getDate() + i) % 4 !== 0 }; });
    };
    var strip = document.getElementById('dateStrip'), grid = document.getElementById('slotGrid');
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var dates = [], d0 = new Date(); d0.setHours(0, 0, 0, 0);
    while (dates.length < 10) { d0.setDate(d0.getDate() + 1); if (d0.getDay() !== 0) dates.push(new Date(d0)); }
    dates.forEach(function (d, i) {
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.className = 'btn-check'; inp.name = 'date'; inp.id = 'bd-' + i; inp.value = d.toISOString().slice(0, 10);
      inp.setAttribute('data-label', wd[d.getDay()] + ' ' + d.getDate() + ' ' + mo[d.getMonth()]);
      var lab = document.createElement('label');
      lab.className = 'date-pill'; lab.htmlFor = inp.id;
      lab.innerHTML = '<span class="w">' + wd[d.getDay()] + '</span><span class="d">' + d.getDate() + '</span><span class="m">' + mo[d.getMonth()] + '</span>';
      strip.appendChild(inp); strip.appendChild(lab);
      inp.addEventListener('change', function () {
        grid.innerHTML = '';
        slotsFor(d).forEach(function (s, j) {
          var si = document.createElement('input');
          si.type = 'radio'; si.className = 'btn-check'; si.name = 'slot'; si.id = 'bsl-' + j; si.value = s.t; si.disabled = !s.free;
          var sl = document.createElement('label'); sl.className = 'slot-pill'; sl.htmlFor = si.id; sl.textContent = s.t;
          if (!s.free) sl.title = 'Booked';
          grid.appendChild(si); grid.appendChild(sl);
        });
      });
    });

    var refresh = function () {
      var sp = val('species'), sv = val('service'), vt = val('vet'), dt = val('date'), st = val('slot');
      var pn = document.getElementById('pName').value.trim();
      setText('sPet', sp ? (pn ? pn + ' (' + sp.getAttribute('data-label') + ')' : sp.getAttribute('data-label')) : (pn || '-'));
      setText('sSvc', sv ? sv.getAttribute('data-label').replace('&amp;', '&') : '-');
      setText('sPrice', sv ? sv.getAttribute('data-price') : '-');
      setText('sVet', vt ? vt.getAttribute('data-label') : '-');
      setText('sWhen', dt ? dt.getAttribute('data-label') + (st ? ', ' + st.value : '') : '-');
    };
    form.addEventListener('change', refresh);
    form.addEventListener('input', refresh);

    var checkFs = function (fs) {
      fs.classList.add('was-validated');
      var bad = fs.querySelector(':invalid');
      if (bad) { bad.focus(); return true; }
      return false;
    };
    var check = function (n) {
      if (n === 1 && !val('species')) return 'Please choose the type of pet.';
      if (n === 1 && checkFs(steps[0])) return 'Please add your pet\'s name and age.';
      if (n === 2 && !val('service')) return 'Please choose a service.';
      if (n === 2 && !val('vet')) return 'Please choose a vet or "First available".';
      if (n === 3 && !val('date')) return 'Please pick a date.';
      if (n === 3 && !val('slot')) return 'Please pick a time.';
      if (n === 4 && checkFs(steps[3])) return 'Please complete your details.';
      return '';
    };

    var buildSummary = function () {
      var rows = [['Pet', document.getElementById('sPet').textContent + ', ' + document.getElementById('pAge').value + ' yrs' + (document.getElementById('pNew').checked ? ' (new patient)' : '')],
        ['Service', document.getElementById('sSvc').textContent], ['Price', document.getElementById('sPrice').textContent],
        ['Vet', document.getElementById('sVet').textContent], ['When', document.getElementById('sWhen').textContent],
        ['Owner', document.getElementById('bFirst').value + ' ' + document.getElementById('bLast').value],
        ['Contact', document.getElementById('bEmail').value + ' / ' + document.getElementById('bPhone').value]];
      var notes = document.getElementById('bNotes').value.trim();
      if (notes) rows.push(['Notes', notes]);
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
      if (cur !== 5) { next.click(); return; }
      var pol = document.getElementById('bPolicy');
      if (!pol.checked) { steps[4].classList.add('was-validated'); err.textContent = 'Please accept the cancellation policy.'; err.classList.remove('d-none'); return; }
      steps.forEach(function (s) { s.hidden = true; });
      form.querySelector('.booking-nav').classList.add('d-none');
      form.querySelector('.booking-steps').classList.add('d-none');
      err.classList.add('d-none');
      pbar.style.width = '100%'; pbar.parentNode.setAttribute('aria-valuenow', 100);
      status.textContent = 'Booking confirmed';
      document.getElementById('doneText').textContent = 'We will see ' + (document.getElementById('pName').value || 'your pet') + ' on ' + document.getElementById('sWhen').textContent + '. A confirmation is on its way to ' + document.getElementById('bEmail').value + '.';
      var done = document.getElementById('bookingDone');
      done.classList.remove('d-none'); done.focus();
    });

    // preselect from ?s=key
    var q = new URLSearchParams(window.location.search).get('s');
    if (q) { var pre = document.getElementById('bs-' + q); if (pre) { pre.checked = true; } }
    refresh();
  }

})();
