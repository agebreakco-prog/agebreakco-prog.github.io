/*!
 * Nestly v1.0.0 - theme.js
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

  var FREE_SHIPPING = 50;
  var euro = function (n) { return '\u20AC' + n.toFixed(2); };

  // Wishlist toggle
  document.querySelectorAll('.wish-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.querySelector('i').className = on ? 'bi bi-heart-fill' : 'bi bi-heart';
    });
  });

  // Add to cart (demo counter)
  document.querySelectorAll('[data-add-to-cart]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (b.closest('form')) e.preventDefault();
      var c = document.querySelector('[data-cart-count]');
      var q = document.getElementById('qty');
      if (c) c.textContent = parseInt(c.textContent, 10) + (q && b.closest('form') ? parseInt(q.value, 10) || 1 : 1);
      var old = b.textContent; b.textContent = 'Added \u2713';
      setTimeout(function () { b.textContent = old; }, 1400);
    });
  });

  // Quantity steppers
  document.querySelectorAll('[data-qty]').forEach(function (b) {
    b.addEventListener('click', function () {
      var input = b.parentElement.querySelector('input');
      var v = Math.min(parseInt(input.max || 99, 10), Math.max(1, (parseInt(input.value, 10) || 1) + parseInt(b.getAttribute('data-qty'), 10)));
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  // Product gallery
  var main = document.getElementById('galleryMain');
  document.querySelectorAll('[data-gallery-src]').forEach(function (th) {
    th.addEventListener('click', function () {
      main.src = th.getAttribute('data-gallery-src');
      main.alt = th.getAttribute('data-gallery-alt');
      document.querySelectorAll('[data-gallery-src]').forEach(function (x) { x.classList.toggle('active', x === th); });
    });
  });
  document.querySelectorAll('input[name="color"]').forEach(function (r) {
    r.addEventListener('change', function () { var n = document.getElementById('colorName'); if (n) n.textContent = r.value; });
  });

  // Shop filters + sorting
  var grid = document.getElementById('productGrid');
  if (grid) {
    var priceMax = document.getElementById('priceMax');
    var apply = function () {
      var cats = Array.prototype.map.call(document.querySelectorAll('[data-cat-filter]:checked'), function (c) { return c.value; });
      var max = parseFloat(priceMax.value);
      document.getElementById('priceOut').textContent = max;
      var n = 0;
      grid.querySelectorAll('.product-col').forEach(function (col) {
        var ok = (!cats.length || cats.indexOf(col.dataset.category) !== -1) && parseFloat(col.dataset.price) <= max;
        col.classList.toggle('is-hidden', !ok);
        if (ok) n++;
      });
      document.getElementById('resultCount').textContent = n;
    };
    document.querySelectorAll('[data-cat-filter]').forEach(function (c) { c.addEventListener('change', apply); });
    priceMax.addEventListener('input', apply);
    var cols = Array.prototype.slice.call(grid.children);
    document.getElementById('sortBy').addEventListener('change', function (e) {
      var v = e.target.value, list = cols.slice();
      if (v !== 'featured') list.sort(function (a, b) { return (v === 'low' ? 1 : -1) * (a.dataset.price - b.dataset.price); });
      list.forEach(function (c) { grid.appendChild(c); });
    });
  }

  // Cart totals
  var cart = document.getElementById('cartList');
  if (cart) {
    var recalc = function () {
      var sub = 0, count = 0;
      cart.querySelectorAll('.cart-item').forEach(function (li) {
        var q = parseInt(li.querySelector('input').value, 10) || 1;
        var line = q * parseFloat(li.dataset.price);
        li.querySelector('.line-total').textContent = euro(line);
        sub += line; count += q;
      });
      var ship = sub >= FREE_SHIPPING || sub === 0 ? 0 : 4.9;
      document.querySelector('[data-subtotal]').textContent = euro(sub);
      document.querySelector('[data-shipping]').textContent = ship ? euro(ship) : 'Free';
      document.querySelector('[data-total]').textContent = euro(sub + ship);
      var pct = Math.min(100, Math.round(sub / FREE_SHIPPING * 100));
      document.querySelector('[data-free-bar]').style.width = pct + '%';
      document.querySelector('[data-free-bar]').parentElement.setAttribute('aria-valuenow', pct);
      document.querySelector('[data-free-msg]').innerHTML = pct >= 100 ? 'You qualify for <strong>free shipping</strong>!' : 'Add <strong>' + euro(FREE_SHIPPING - sub) + '</strong> more for free shipping.';
      var c = document.querySelector('[data-cart-count]'); if (c) c.textContent = count;
      document.querySelector('[data-empty]').classList.toggle('d-none', count > 0);
    };
    cart.addEventListener('input', recalc);
    cart.querySelectorAll('[data-remove]').forEach(function (b) {
      b.addEventListener('click', function () { b.closest('.cart-item').remove(); recalc(); });
    });
    recalc();
  }

})();
