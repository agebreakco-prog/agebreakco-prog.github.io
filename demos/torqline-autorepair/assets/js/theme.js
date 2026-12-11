/*!
 * Torqline v1.0.0 - theme.js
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

  // Plate inputs: uppercase as you type
  document.querySelectorAll('.plate-input').forEach(function (el) {
    el.addEventListener('input', function () {
      var p = el.selectionStart; el.value = el.value.toUpperCase(); el.setSelectionRange(p, p);
    });
  });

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

  // Brake price estimator
  var bc = document.getElementById('brakeCalc');
  if (bc) {
    var bUpd = function () {
      var mult = parseFloat(bc.querySelector('[name="bsize"]:checked').value);
      var job = parseInt(bc.querySelector('[name="bjob"]:checked').value, 10);
      var axles = (document.getElementById('axFront').checked ? 1 : 0) + (document.getElementById('axRear').checked ? 1 : 0);
      var fluid = document.getElementById('bFluid').checked ? 49 : 0;
      var total = Math.round(job * axles * mult) + fluid;
      var hrs = axles * (job > 200 ? 1.5 : 1) + (fluid ? 0.5 : 0);
      document.getElementById('brakeTotal').textContent = '$' + total.toLocaleString('en-US');
      document.getElementById('brakeNote').textContent = axles ? 'Parts, labour and tax included. About ' + hrs + (hrs === 1 ? ' hour.' : ' hours.') : 'Select at least one axle.';
    };
    bc.addEventListener('change', bUpd);
    bUpd();
  }

  // Plans: monthly / yearly switch
  var bt = document.getElementById('billToggle');
  if (bt) {
    var bill = function () {
      document.querySelectorAll('.plan-price .amt').forEach(function (a) { a.textContent = a.getAttribute(bt.checked ? 'data-yearly' : 'data-monthly'); });
      document.querySelectorAll('[data-per]').forEach(function (p) { p.textContent = bt.checked ? '/ year' : '/ month'; });
    };
    bt.addEventListener('change', bill); bill();
  }

  // Next service due calculator
  var dc = document.getElementById('dueCalc');
  if (dc) {
    var dUpd = function () {
      var d = document.getElementById('dueDate').value, km = parseInt(document.getElementById('dueKm').value, 10);
      var iv = document.getElementById('dueInt').value.split('|');
      var outD = document.getElementById('dueOutDate'), outK = document.getElementById('dueOutKm');
      if (d) {
        var dt = new Date(d + 'T12:00:00'); dt.setMonth(dt.getMonth() + parseInt(iv[0], 10));
        outD.textContent = dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      } else { outD.textContent = '-'; }
      outK.textContent = isNaN(km) ? '-' : (km + parseInt(iv[1], 10)).toLocaleString('en-US') + ' km';
    };
    dc.addEventListener('input', dUpd); dc.addEventListener('change', dUpd);
    dUpd();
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

  // Service booking with live estimate
  var bf = document.getElementById('bookForm');
  if (bf) {
    var strip = document.getElementById('dateStrip');
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var d = new Date(), made = 0;
    while (made < 10) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0) continue;
      var id = 'dt' + made, lbl = wd[d.getDay()] + ' ' + d.getDate() + ' ' + mo[d.getMonth()];
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.className = 'btn-check'; inp.name = 'date'; inp.id = id; inp.value = d.toISOString().slice(0, 10); inp.setAttribute('data-label', lbl);
      var lab = document.createElement('label');
      lab.className = 'date-pill'; lab.htmlFor = id;
      lab.innerHTML = '<span class="w">' + wd[d.getDay()] + '</span><span class="d">' + d.getDate() + '</span><span class="m">' + mo[d.getMonth()] + '</span>';
      strip.appendChild(inp); strip.appendChild(lab);
      made++;
    }

    var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
    var esc = function (s) { var x = document.createElement('span'); x.textContent = s; return x.innerHTML; };
    var recalc = function () {
      var size = bf.querySelector('[name="size"]:checked');
      var mult = size ? parseFloat(size.value) : 1;
      var list = document.getElementById('estList'), total = 0, hours = 0, html = '';
      bf.querySelectorAll('input[data-price]:checked').forEach(function (c) {
        var p = parseFloat(c.getAttribute('data-price')) * mult;
        total += p; hours += parseFloat(c.getAttribute('data-hours'));
        html += '<li><span>' + esc(c.getAttribute('data-label')) + '</span><strong>' + money(p) + '</strong></li>';
      });
      list.innerHTML = html || '<li class="text-white-50">No services selected</li>';
      document.getElementById('estTotal').textContent = money(total);
      document.getElementById('estHours').textContent = hours.toLocaleString('en-US');
      var mk = document.getElementById('bMake').value, md = document.getElementById('bModel').value, yr = document.getElementById('bYear').value;
      var pl = document.getElementById('bPlate').value;
      document.getElementById('estVehicle').textContent = (mk || md) ? [pl, mk, md, yr].filter(Boolean).join(' / ') + (size ? ' (' + size.getAttribute('data-label') + ')' : '') : 'No vehicle yet';
      var dt = bf.querySelector('[name="date"]:checked'), sl = bf.querySelector('[name="slot"]:checked');
      document.getElementById('estWhen').textContent = dt ? dt.getAttribute('data-label') + (sl ? ', ' + sl.value : '') : 'no slot picked';
      return total;
    };
    bf.addEventListener('change', recalc);
    bf.addEventListener('input', recalc);

    var q = new URLSearchParams(window.location.search);
    if (q.get('s')) { var pre = document.getElementById('sv-' + q.get('s')); if (pre) pre.checked = true; }
    if (q.get('plate')) document.getElementById('bPlate').value = q.get('plate').toUpperCase().slice(0, 10);
    recalc();

    var err = document.getElementById('bookErr');
    bf.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = '';
      bf.classList.add('was-validated');
      if (!bf.querySelector('input[data-price]:checked')) msg = 'Please choose at least one service.';
      else if (!bf.querySelector('[name="date"]:checked')) msg = 'Please pick a drop-off day.';
      else if (!bf.querySelector('[name="slot"]:checked')) msg = 'Please pick a drop-off time.';
      var bad = bf.querySelector(':invalid');
      if (!msg && bad) { msg = 'Please complete the highlighted fields.'; bad.focus(); }
      if (msg) { err.textContent = msg; err.classList.remove('d-none'); return; }
      err.classList.add('d-none');
      var total = recalc();
      bf.querySelectorAll('fieldset, button[type="submit"]').forEach(function (x) { x.classList.add('d-none'); });
      var ref = 'TQ-' + Math.floor(10000 + Math.random() * 89999);
      document.getElementById('doneText').textContent = 'Reference ' + ref + '. Drop-off ' + document.getElementById('estWhen').textContent + ', estimate ' + money(total) + '. We will text ' + document.getElementById('bPhone').value + ' the day before.';
      var done = document.getElementById('bookDone'); done.classList.remove('d-none'); done.focus();
    });
  }

})();
