/*!
 * Pulse Admin v1.0.0 - theme.js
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

  // ---------- Color mode ----------
  var root = document.documentElement;
  try { var saved = localStorage.getItem('pulse-theme'); if (saved) root.setAttribute('data-bs-theme', saved); } catch (e) {}
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-bs-theme', next);
      try { localStorage.setItem('pulse-theme', next); } catch (e) {}
      initCharts();
    });
  });

  // ---------- Charts (Chart.js) ----------
  var charts = [];
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function initCharts() {
    if (typeof Chart === 'undefined') return;
    charts.forEach(function (c) { c.destroy(); });
    charts = [];
    var text = css('--bs-secondary-color') || '#64748b';
    var grid = css('--bs-border-color-translucent') || 'rgba(0,0,0,.1)';
    Chart.defaults.color = text;
    Chart.defaults.font.family = css('--bs-body-font-family');
    Chart.defaults.animation = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : Chart.defaults.animation;
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var scales = { x: { grid: { display: false } }, y: { grid: { color: grid }, border: { display: false } } };
    var el;
    if ((el = document.getElementById('revenueChart'))) {
      charts.push(new Chart(el, { type: 'line', data: { labels: months, datasets: [
        { label: 'Revenue (k EUR)', data: [28, 30, 29, 33, 35, 34, 38, 40, 39, 43, 45, 48], borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,.12)', fill: true, tension: .4, pointRadius: 0, borderWidth: 3 },
        { label: 'Orders (x10)', data: [70, 76, 72, 80, 86, 84, 95, 98, 96, 110, 118, 128], borderColor: '#14b8a6', borderDash: [6, 4], tension: .4, pointRadius: 0, borderWidth: 2 }
      ] }, options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom' } }, scales: scales } }));
    }
    if ((el = document.getElementById('channelChart'))) {
      charts.push(new Chart(el, { type: 'doughnut', data: { labels: ['Online store', 'Marketplace', 'Retail', 'Other'], datasets: [{ data: [52, 28, 12, 8], backgroundColor: ['#2563eb', '#14b8a6', '#f59e0b', '#a855f7'], borderWidth: 0 }] },
        options: { maintainAspectRatio: false, cutout: '72%', plugins: { legend: { display: false } } } }));
    }
    if ((el = document.getElementById('visitorsChart'))) {
      charts.push(new Chart(el, { type: 'bar', data: { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], datasets: [{ label: 'Visitors', data: [1200, 1450, 1380, 1620, 1890, 1340, 980], backgroundColor: '#2563eb', borderRadius: 6, maxBarThickness: 28 }] },
        options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: scales } }));
    }
    if ((el = document.getElementById('radarChart'))) {
      charts.push(new Chart(el, { type: 'radar', data: { labels: ['Delivery', 'Quality', 'Price', 'Support', 'Website'], datasets: [{ label: 'Score', data: [4.6, 4.8, 4.1, 4.7, 4.4], borderColor: '#14b8a6', backgroundColor: 'rgba(20,184,166,.2)' }] },
        options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { r: { min: 3, max: 5, grid: { color: grid }, angleLines: { color: grid }, ticks: { display: false } } } } }));
    }
    if ((el = document.getElementById('sourcesChart'))) {
      charts.push(new Chart(el, { type: 'bar', data: { labels: ['Search', 'Direct', 'Social', 'Email', 'Referral'], datasets: [{ label: 'Sessions', data: [4200, 3100, 2300, 1500, 900], backgroundColor: ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'], borderRadius: 6 }] },
        options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { color: grid } }, y: { grid: { display: false } } } } }));
    }
  }
  initCharts();

  // ---------- Table filter / sort ----------
  function updateCount(table) {
    var visible = table.querySelectorAll('tbody tr:not(.d-none)').length;
    var out = document.getElementById('rowCount');
    if (out) out.textContent = visible + (visible === 1 ? ' order' : ' orders');
  }
  function applyFilters(table) {
    var q = (document.querySelector('[data-table-filter]') || {}).value || '';
    var st = (document.querySelector('[data-status-filter]') || {}).value || '';
    q = q.toLowerCase();
    table.querySelectorAll('tbody tr').forEach(function (tr) {
      var okText = tr.textContent.toLowerCase().indexOf(q) !== -1;
      var okStatus = !st || tr.textContent.indexOf(st) !== -1;
      tr.classList.toggle('d-none', !(okText && okStatus));
    });
    updateCount(table);
  }
  document.querySelectorAll('[data-table-filter], [data-status-filter]').forEach(function (input) {
    var table = document.querySelector(input.getAttribute('data-table-filter') || input.getAttribute('data-status-filter'));
    input.addEventListener('input', function () { applyFilters(table); });
  });
  document.querySelectorAll('[data-sort-col]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var table = btn.closest('table');
      var col = parseInt(btn.getAttribute('data-sort-col'), 10);
      var asc = btn.getAttribute('data-dir') !== 'asc';
      btn.setAttribute('data-dir', asc ? 'asc' : 'desc');
      table.querySelectorAll('th').forEach(function (th) { th.removeAttribute('aria-sort'); });
      btn.closest('th').setAttribute('aria-sort', asc ? 'ascending' : 'descending');
      var rows = Array.prototype.slice.call(table.tBodies[0].rows);
      rows.sort(function (a, b) {
        var x = a.cells[col].getAttribute('data-sort') || a.cells[col].textContent.trim();
        var y = b.cells[col].getAttribute('data-sort') || b.cells[col].textContent.trim();
        var nx = parseFloat(x), ny = parseFloat(y);
        var r = (!isNaN(nx) && !isNaN(ny) && !/[-]/.test(x)) ? nx - ny : x.localeCompare(y);
        return asc ? r : -r;
      });
      rows.forEach(function (r) { table.tBodies[0].appendChild(r); });
    });
  });
  var selAll = document.getElementById('selAll');
  if (selAll) selAll.addEventListener('change', function () {
    document.querySelectorAll('#ordersTable tbody .form-check-input').forEach(function (c) { c.checked = selAll.checked; });
  });

  // Range output
  var range = document.getElementById('pDiscount');
  if (range) range.addEventListener('input', function () { document.getElementById('discountOut').textContent = range.value; });

})();
