/*!
 * Hivedesk v1.0.0 - theme.js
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

  var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };

  // Generic chip filter (spaces + events)
  document.querySelectorAll('[data-filter-target]').forEach(function (bar) {
    var grid = document.getElementById(bar.getAttribute('data-filter-target'));
    var status = document.getElementById(bar.getAttribute('data-filter-target') + 'Status');
    if (!grid) return;
    var btns = bar.querySelectorAll('[data-filter]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-filter'), n = 0;
        btns.forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        grid.querySelectorAll('[data-cat]').forEach(function (it) {
          var show = k === 'all' || it.getAttribute('data-cat') === k;
          it.classList.toggle('d-none', !show); if (show) n++;
        });
        if (status) status.textContent = n + ' items shown';
      });
    });
  });

  // Pricing: monthly / yearly switch
  var bt = document.getElementById('billingToggle');
  if (bt) {
    var applyBilling = function () {
      var y = bt.checked;
      document.querySelectorAll('.plan-price[data-m]').forEach(function (el) { el.textContent = money(+el.getAttribute(y ? 'data-y' : 'data-m')); });
      document.querySelectorAll('[data-note]').forEach(function (el) { el.textContent = y ? 'Billed yearly, 15% saved' : 'Billed monthly, cancel anytime'; });
      document.getElementById('billingStatus').textContent = y ? 'Showing yearly prices' : 'Showing monthly prices';
      var ty = document.getElementById('teamYearly');
      if (ty) { ty.checked = y; ty.dispatchEvent(new Event('change', { bubbles: true })); }
    };
    bt.addEventListener('change', applyBilling);
  }

  // Pricing: team calculator
  var calc = document.getElementById('teamCalc');
  if (calc) {
    var size = document.getElementById('teamSize'), plan = document.getElementById('teamPlan');
    var credits = document.getElementById('teamCredits'), yearly = document.getElementById('teamYearly');
    var runCalc = function () {
      var n = +size.value, opt = plan.options[plan.selectedIndex];
      var seat = yearly.checked ? +opt.getAttribute('data-y') : +opt.value;
      if (credits.checked) seat += 15;
      var disc = n >= 20 ? 0.10 : (n >= 10 ? 0.05 : 0);
      var month = n * seat * (1 - disc);
      document.getElementById('teamSizeOut').textContent = n;
      document.getElementById('calcMonthly').textContent = money(month);
      document.getElementById('calcDiscount').textContent = disc ? '-' + (disc * 100) + '% (' + money(n * seat * disc) + ')' : 'from 10 seats';
      document.getElementById('calcYearly').textContent = money(month * 12);
    };
    calc.addEventListener('input', runCalc);
    calc.addEventListener('change', runCalc);
    runCalc();
  }

  // Date inputs: no past dates, default to tomorrow
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  ['bDate', 'cDate'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    var now = new Date(), tmr = new Date(now.getTime() + 864e5);
    el.min = iso(now);
    if (id === 'bDate') el.value = iso(tmr);
  });

  // Tour form: preselect location from ?loc=
  var cl = document.getElementById('cLocation');
  if (cl) {
    var lq = new URLSearchParams(window.location.search).get('loc');
    if (lq !== null && cl.querySelector('option[value="' + lq + '"]')) cl.value = lq;
  }

  // Meeting room booking with live total
  var rf = document.getElementById('roomForm');
  if (rf) {
    var people = document.getElementById('bPeople'), capWarn = document.getElementById('capWarn');
    var set = function (id, v) { document.getElementById(id).textContent = v; };
    var state = {};
    var recalc = function () {
      var room = rf.querySelector('input[name="room"]:checked');
      var hrs = +document.getElementById('bHours').value, ppl = Math.max(1, +people.value || 1);
      var rate = room ? +room.getAttribute('data-rate') : 0, cap = room ? +room.getAttribute('data-cap') : 0;
      var roomCost = rate * hrs, extras = 0;
      rf.querySelectorAll('[data-per]').forEach(function (x) {
        if (x.checked) extras += +x.getAttribute('data-price') * (x.getAttribute('data-per') === 'person' ? ppl : 1);
      });
      var member = document.getElementById('bMember').checked;
      var disc = member ? roomCost * 0.2 : 0;
      var total = roomCost + extras - disc;
      var over = room && ppl > cap;
      people.setCustomValidity(over ? 'Too many people for this room' : '');
      capWarn.textContent = over ? 'The ' + room.getAttribute('data-label') + ' fits up to ' + cap + ' people.' : 'Please enter the number of attendees.';
      if (over) people.classList.add('is-invalid'); else people.classList.remove('is-invalid');
      var d = document.getElementById('bDate').value, st = document.getElementById('bStart').value;
      var when = '-';
      if (d) {
        var dt = new Date(d + 'T00:00:00');
        var endH = (+st.slice(0, 2) + hrs);
        when = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + st + '-' + (endH > 23 ? '23:59' : String(endH).padStart(2, '0') + ':00');
      }
      set('sRoom', room ? room.getAttribute('data-label') : '-');
      set('sWhen', when);
      set('sRoomCost', room ? money(rate) + ' x ' + hrs + ' h = ' + money(roomCost) : '-');
      set('sExtras', money(extras));
      set('sDiscount', member ? '-' + money(disc) : '-');
      set('sTotal', money(total));
      state = { room: room ? room.getAttribute('data-label') : '', when: when, total: money(total) };
    };
    rf.addEventListener('input', recalc);
    rf.addEventListener('change', recalc);
    rf.addEventListener('submit', function (e) {
      e.preventDefault();
      recalc();
      rf.classList.add('was-validated');
      if (!rf.checkValidity()) { var bad = rf.querySelector(':invalid'); if (bad) bad.focus(); return; }
      var done = document.getElementById('bookDone');
      document.getElementById('bookDoneText').textContent = state.room + ', ' + state.when + '. Total ' + state.total + '. A confirmation is on its way to ' + document.getElementById('bEmail').value + '.';
      done.classList.remove('d-none'); done.focus();
    });
    recalc();
  }

  // Locations: open / closed badges from data-open / data-close (hours, local time)
  document.querySelectorAll('.open-badge[data-open]').forEach(function (b) {
    var h = new Date().getHours(), o = +b.getAttribute('data-open'), c = +b.getAttribute('data-close');
    var open = h >= o && h < c;
    b.classList.add(open ? 'is-open' : 'is-closed');
    b.textContent = (open ? 'Staffed now' : 'Members only now');
  });

  // Events: RSVP toggle updates the going count
  document.querySelectorAll('[data-rsvp]').forEach(function (btn) {
    var key = btn.getAttribute('data-rsvp');
    var count = document.querySelector('[data-going="' + key + '"]');
    var label = btn.firstChild;
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      label.nodeValue = on ? 'Going ' : 'RSVP';
      if (count) count.textContent = +count.textContent + (on ? 1 : -1);
    });
  });

})();
