/*!
 * Quill Academy v1.0.0 - theme.js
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

  // ---------- Catalog filters, search and sort ----------
  var grid = document.getElementById('courseGrid');
  if (grid) {
    var filters = document.getElementById('catalogFilters');
    var search = document.getElementById('courseSearch');
    var sortBy = document.getElementById('sortBy');
    var countEl = document.getElementById('resultCount');
    var empty = document.getElementById('noResults');
    var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-course]'));
    try { var q0 = new URLSearchParams(window.location.search).get('q'); if (q0) search.value = q0; } catch (e) {}
    function apply() {
      var q = search.value.trim().toLowerCase();
      var cat = (filters.querySelector('input[name="cat"]:checked') || {}).value || 'All';
      var levels = Array.prototype.map.call(filters.querySelectorAll('input[name="level[]"]:checked'), function (i) { return i.value; });
      var free = document.getElementById('freeOnly').checked;
      var n = 0;
      cards.forEach(function (c) {
        var ok = (!q || c.dataset.title.indexOf(q) > -1) && (cat === 'All' || c.dataset.cat === cat) &&
                 levels.indexOf(c.dataset.level) > -1 && (!free || c.dataset.price === '0');
        c.classList.toggle('d-none', !ok);
        if (ok) n++;
      });
      var key = sortBy.value;
      cards.slice().sort(function (a, b) {
        if (key === 'rating') return b.dataset.rating - a.dataset.rating;
        if (key === 'price-asc') return a.dataset.price - b.dataset.price;
        if (key === 'price-desc') return b.dataset.price - a.dataset.price;
        return b.dataset.students - a.dataset.students;
      }).forEach(function (c) { grid.appendChild(c); });
      countEl.textContent = n;
      empty.classList.toggle('d-none', n > 0);
    }
    filters.addEventListener('input', apply);
    filters.addEventListener('change', apply);
    filters.addEventListener('submit', function (e) { e.preventDefault(); });
    filters.addEventListener('reset', function () { setTimeout(apply, 0); });
    sortBy.addEventListener('change', apply);
    apply();
  }

  // ---------- Lesson player ----------
  var KEY = 'quill-done';
  function loadDone() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function saveDone(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  var items = document.querySelectorAll('.lesson-item');
  if (items.length) {
    var current = document.querySelector('.lesson-item.is-current');
    var curId = current ? current.dataset.lesson : null;
    var done = loadDone();
    if (!done) { done = []; items.forEach(function (li) { if (li.classList.contains('is-done')) done.push(li.dataset.lesson); }); }
    var btn = document.getElementById('markComplete');
    function render() {
      items.forEach(function (li) { li.classList.toggle('is-done', done.indexOf(li.dataset.lesson) > -1); });
      var pct = Math.round(done.length * 100 / items.length);
      document.getElementById('doneCount').textContent = done.length;
      document.getElementById('progressPct').textContent = pct;
      var tp = document.getElementById('topProgress');
      tp.setAttribute('aria-valuenow', pct); tp.firstElementChild.style.width = pct + '%';
      var isDone = done.indexOf(curId) > -1;
      btn.classList.toggle('is-done', isDone);
      btn.setAttribute('aria-pressed', isDone ? 'true' : 'false');
      btn.querySelector('span').textContent = isDone ? 'Completed' : 'Mark as complete';
    }
    btn.addEventListener('click', function () {
      var i = done.indexOf(curId);
      if (i > -1) done.splice(i, 1); else done.push(curId);
      saveDone(done); render();
    });
    render();

    // demo video: fake playback progress
    var play = document.getElementById('playBtn'), vp = document.getElementById('videoProgress'), vt = document.getElementById('videoTime');
    var timer = null, sec = 0, total = 700;
    play.addEventListener('click', function () {
      if (timer) { clearInterval(timer); timer = null; play.innerHTML = '<i class="bi bi-play-fill" aria-hidden="true"></i>'; play.setAttribute('aria-label', 'Play lesson video'); return; }
      play.innerHTML = '<i class="bi bi-pause-fill" aria-hidden="true"></i>'; play.setAttribute('aria-label', 'Pause lesson video');
      timer = setInterval(function () {
        sec = Math.min(sec + 5, total);
        var p = Math.round(sec * 100 / total);
        vp.setAttribute('aria-valuenow', p); vp.firstElementChild.style.width = p + '%';
        vt.textContent = Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2);
        if (sec >= total) { clearInterval(timer); timer = null; }
      }, 250);
    });

    // notes saved in the browser
    var notes = document.getElementById('lessonNotes'), saved = document.getElementById('notesSaved');
    try { notes.value = localStorage.getItem('quill-notes-' + curId) || ''; } catch (e) {}
    var nt;
    notes.addEventListener('input', function () {
      clearTimeout(nt);
      nt = setTimeout(function () { try { localStorage.setItem('quill-notes-' + curId, notes.value); saved.textContent = 'Saved'; } catch (e) { saved.textContent = 'Could not save in this browser'; } }, 400);
    });
  }

  // ---------- Show / hide password ----------
  document.querySelectorAll('[data-toggle-password]').forEach(function (b) {
    b.addEventListener('click', function () {
      var input = document.getElementById(b.getAttribute('data-toggle-password'));
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      b.querySelector('i').className = show ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
  });

  // Open the sign-up tab when the URL ends with #signup
  if (window.location.hash === '#signup') {
    var su = document.getElementById('tabSignup');
    if (su) bootstrap.Tab.getOrCreateInstance(su).show();
  }

})();
