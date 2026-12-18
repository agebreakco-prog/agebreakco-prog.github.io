/* White-label config. Edit the defaults below, or override per link with URL params:
   ?name=Rosewood+Florist&tagline=Say+it+with+flowers&accent=%23e63946&c1=%23430d2b&c2=%23a4133c
   &logo=https://example.com/logo.png&code=LOVE20&cta=20%25+off&link=https://example.com/shop&min=100
   min = score needed to unlock the coupon (0 = always shown). */
(function () {
  var B = window.BRAND = {
    name: 'Sweetheart Co.',
    tagline: 'Happy Valentine\'s Day',
    accent: '#ff4d6d',
    theme: ['#4a0d2e', '#c9184a'],   // background gradient top / bottom
    logo: '',                         // image URL shown on title + score screens (optional)
    code: '',                         // coupon code on the score screen (optional)
    cta: 'Your Valentine reward',     // label above the code
    link: '',                         // opened when the coupon / shop button is tapped
    min: 0                            // score needed to unlock the code
  };
  try {
    var q = new URLSearchParams(location.search), g = function (k) { return q.get(k); };
    var hex = function (v) { return /^#?[0-9a-fA-F]{3,8}$/.test(v) ? (v[0] === '#' ? v : '#' + v) : null; };
    var url = function (v) { return /^https?:\/\//i.test(v) ? v : ''; };
    if (g('name')) B.name = g('name').slice(0, 24);
    if (g('tagline')) B.tagline = g('tagline').slice(0, 60);
    if (hex(g('accent') || '')) B.accent = hex(g('accent'));
    var c1 = hex(g('c1') || ''), c2 = hex(g('c2') || '');
    if (c1) B.theme[0] = c1; if (c2) B.theme[1] = c2;
    if (g('logo')) B.logo = url(g('logo'));
    if (g('code')) B.code = g('code').slice(0, 20);
    if (g('cta')) B.cta = g('cta').slice(0, 28);
    if (g('link')) B.link = url(g('link'));
    if (g('min') && +g('min') >= 0) B.min = Math.min(+g('min'), 100000) | 0;
  } catch (e) { }
})();
