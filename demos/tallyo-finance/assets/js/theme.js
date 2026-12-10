/*!
 * Tallyo v1.0.0 - theme.js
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

  // ---------- Tallyo: color mode ----------
  var root = document.documentElement;
  var CURRENCY = 'USD';
  var fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: CURRENCY });
  try { var saved = localStorage.getItem('tallyo-theme'); if (saved) root.setAttribute('data-bs-theme', saved); } catch (e) {}
  function setTheme(mode) {
    root.setAttribute('data-bs-theme', mode);
    try { localStorage.setItem('tallyo-theme', mode); } catch (e) {}
    document.querySelectorAll('[data-theme-set]').forEach(function (r) { r.checked = r.value === mode; });
    initCharts();
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () { setTheme(root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark'); });
  });
  document.querySelectorAll('[data-theme-set]').forEach(function (r) {
    r.checked = r.value === root.getAttribute('data-bs-theme');
    r.addEventListener('change', function () { if (r.checked) setTheme(r.value); });
  });

  // ---------- Charts (Chart.js) ----------
  var charts = [];
  var cfMonths = 12;
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function initCharts() {
    if (typeof Chart === 'undefined') return;
    charts.forEach(function (c) { c.destroy(); });
    charts = [];
    var dark = root.getAttribute('data-bs-theme') === 'dark';
    var green = dark ? '#34d399' : '#0b7a5c', violet = dark ? '#a78bfa' : '#6d28d9';
    var text = css('--bs-secondary-color') || '#57635e';
    var grid = css('--bs-border-color-translucent') || 'rgba(0,0,0,.1)';
    Chart.defaults.color = text;
    Chart.defaults.font.family = css('--bs-body-font-family');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) Chart.defaults.animation = false;
    var money = function (v) { return '$' + (v / 1000).toFixed(1) + 'k'; };
    var scales = { x: { grid: { display: false } }, y: { grid: { color: grid }, border: { display: false }, ticks: { callback: money } } };
    var el;
    if ((el = document.getElementById('cashflowChart'))) {
      var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      var inc = [5200, 5350, 5280, 5900, 5610, 5750, 6020, 5880, 6150, 6300, 6140, 6711];
      var out = [3420, 3110, 3560, 2980, 3240, 3050, 3380, 2890, 3010, 2760, 2540, 2254];
      var n = cfMonths;
      var net = inc.map(function (v, i) { return v - out[i]; });
      charts.push(new Chart(el, { data: { labels: m.slice(-n), datasets: [
        { type: 'bar', label: 'Income', data: inc.slice(-n), backgroundColor: green, borderRadius: 6, maxBarThickness: 22, order: 2 },
        { type: 'bar', label: 'Spending', data: out.slice(-n), backgroundColor: violet, borderRadius: 6, maxBarThickness: 22, order: 3 },
        { type: 'line', label: 'Net saved', data: net.slice(-n), borderColor: dark ? '#fbbf24' : '#d97706', backgroundColor: dark ? '#fbbf24' : '#d97706', tension: .35, pointRadius: 3, borderWidth: 2.5, order: 1 }
      ] }, options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8 } } }, scales: scales } }));
    }
    if ((el = document.getElementById('spendChart'))) {
      charts.push(new Chart(el, { type: 'doughnut', data: { labels: ['Housing', 'Groceries', 'Dining', 'Transport', 'Shopping', 'Other'], datasets: [{ data: [1450, 412, 228, 96, 213, 248], backgroundColor: [green, '#14b886', violet, '#f59e0b', '#0ea5e9', '#94a3b8'], borderWidth: 0, hoverOffset: 6 }] },
        options: { maintainAspectRatio: false, cutout: '74%', plugins: { legend: { display: false } } } }));
    }
    if ((el = document.getElementById('balanceChart'))) {
      var ctx = el.getContext('2d');
      var grad = ctx.createLinearGradient(0, 0, 0, 300);
      grad.addColorStop(0, dark ? 'rgba(52,211,153,.35)' : 'rgba(11,122,92,.25)'); grad.addColorStop(1, 'rgba(11,122,92,0)');
      charts.push(new Chart(el, { type: 'line', data: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], datasets: [
        { label: 'Total balance', data: [27900, 28600, 28100, 30200, 31050, 31900, 32400, 33800, 34600, 35900, 37420, 38700], borderColor: green, backgroundColor: grad, fill: true, tension: .4, pointRadius: 0, borderWidth: 3 }
      ] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: scales } }));
    }
    if ((el = document.getElementById('budgetChart'))) {
      charts.push(new Chart(el, { type: 'bar', data: { labels: ['Housing', 'Groceries', 'Dining', 'Transport', 'Utilities', 'Shopping', 'Health', 'Fun'], datasets: [
        { label: 'Budget', data: [1500, 600, 250, 180, 220, 200, 120, 100], backgroundColor: dark ? 'rgba(148,163,184,.35)' : '#d5e3dd', borderRadius: 6, maxBarThickness: 26 },
        { label: 'Actual', data: [1450, 412, 228, 96, 168, 213, 22, 58], backgroundColor: green, borderRadius: 6, maxBarThickness: 26 }
      ] }, options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8 } } }, scales: scales } }));
    }
  }
  initCharts();
  document.querySelectorAll('input[name="cfRange"]').forEach(function (r) {
    r.addEventListener('change', function () { cfMonths = parseInt(r.value, 10); initCharts(); });
  });

  // ---------- Transactions: search, filters, sort, totals ----------
  var txTable = document.getElementById('txTable');
  if (txTable) {
    var q = document.getElementById('txSearch'), cat = document.getElementById('txCat');
    var params = new URLSearchParams(window.location.search);
    if (params.get('q')) q.value = params.get('q');
    var applyTx = function () {
      var term = q.value.trim().toLowerCase(), c = cat.value;
      var type = (document.querySelector('input[name="txType"]:checked') || {}).value || '';
      var n = 0, tin = 0, tout = 0;
      Array.prototype.forEach.call(txTable.tBodies[0].rows, function (tr) {
        var ok = tr.textContent.toLowerCase().indexOf(term) !== -1 && (!c || tr.getAttribute('data-cat') === c) && (!type || tr.getAttribute('data-type') === type);
        tr.classList.toggle('d-none', !ok);
        if (ok) { n++; var v = parseFloat(tr.cells[5].getAttribute('data-sort')); if (v > 0) tin += v; else tout += v; }
      });
      document.getElementById('txCount').textContent = n + (n === 1 ? ' transaction' : ' transactions');
      document.getElementById('txIn').textContent = fmt.format(tin);
      document.getElementById('txOut').textContent = fmt.format(Math.abs(tout));
      document.getElementById('txNet').textContent = fmt.format(tin + tout);
      document.getElementById('txEmpty').classList.toggle('d-none', n !== 0);
    };
    q.addEventListener('input', applyTx); cat.addEventListener('change', applyTx);
    document.querySelectorAll('input[name="txType"]').forEach(function (r) { r.addEventListener('change', applyTx); });
    document.getElementById('txReset').addEventListener('click', function () { q.value = ''; cat.value = ''; document.getElementById('tyAll').checked = true; applyTx(); });
    applyTx();
  }
  document.querySelectorAll('[data-sort-col]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var table = btn.closest('table');
      var col = parseInt(btn.getAttribute('data-sort-col'), 10);
      var asc = btn.getAttribute('data-dir') !== 'asc';
      table.querySelectorAll('[data-sort-col]').forEach(function (b) { b.removeAttribute('data-dir'); b.closest('th').removeAttribute('aria-sort'); });
      btn.setAttribute('data-dir', asc ? 'asc' : 'desc');
      btn.closest('th').setAttribute('aria-sort', asc ? 'ascending' : 'descending');
      var rows = Array.prototype.slice.call(table.tBodies[0].rows);
      rows.sort(function (a, b) {
        var x = a.cells[col].getAttribute('data-sort') || a.cells[col].textContent.trim();
        var y = b.cells[col].getAttribute('data-sort') || b.cells[col].textContent.trim();
        var nx = Number(x), ny = Number(y);
        var r = (!isNaN(nx) && !isNaN(ny)) ? nx - ny : x.localeCompare(y);
        return asc ? r : -r;
      });
      rows.forEach(function (r) { table.tBodies[0].appendChild(r); });
    });
  });

  // ---------- Invoices: status filter + line-item calculator ----------
  var invTable = document.getElementById('invTable');
  document.querySelectorAll('[data-inv-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var s = btn.getAttribute('data-inv-filter'), n = 0;
      document.querySelectorAll('[data-inv-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      Array.prototype.forEach.call(invTable.tBodies[0].rows, function (tr) {
        var ok = !s || tr.getAttribute('data-status') === s; tr.classList.toggle('d-none', !ok); if (ok) n++;
      });
      document.getElementById('invCount').textContent = n + (n === 1 ? ' invoice' : ' invoices');
    });
  });
  var lines = document.getElementById('lineItems');
  if (lines) {
    var calc = function () {
      var sub = 0;
      Array.prototype.forEach.call(lines.tBodies[0].rows, function (tr) {
        var v = (parseFloat(tr.querySelector('[data-qty]').value) || 0) * (parseFloat(tr.querySelector('[data-rate]').value) || 0);
        tr.querySelector('[data-line]').textContent = fmt.format(v); sub += v;
      });
      var tax = sub * (parseFloat(document.getElementById('ivTax').value) || 0) / 100;
      document.getElementById('ivSub').textContent = fmt.format(sub);
      document.getElementById('ivTaxAmt').textContent = fmt.format(tax);
      document.getElementById('ivTotal').textContent = fmt.format(sub + tax);
    };
    document.getElementById('invoiceModal').addEventListener('input', calc);
    calc();
  }

  // ---------- Budgets: 50/30/20 planner ----------
  var plIncome = document.getElementById('plIncome');
  if (plIncome) {
    var plSave = document.getElementById('plSave');
    var plan = function () {
      var inc = parseFloat(plIncome.value) || 0, s = parseInt(plSave.value, 10);
      var needs = inc * 0.5, savings = inc * s / 100, wants = Math.max(inc - needs - savings, 0);
      document.getElementById('plSaveOut').textContent = s;
      document.getElementById('plNeeds').textContent = fmt.format(needs).replace(/\.00$/, '');
      document.getElementById('plWants').textContent = fmt.format(wants).replace(/\.00$/, '');
      document.getElementById('plSavings').textContent = fmt.format(savings).replace(/\.00$/, '');
    };
    plIncome.addEventListener('input', plan); plSave.addEventListener('input', plan); plan();
  }

  // ---------- Show / hide password ----------
  document.querySelectorAll('[data-toggle-pass]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = document.querySelector(btn.getAttribute('data-toggle-pass'));
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      btn.querySelector('.bi').className = 'bi ' + (show ? 'bi-eye-slash' : 'bi-eye');
    });
  });

})();
