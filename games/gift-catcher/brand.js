/* White-label config. Edit the defaults below, or override per link with URL params:
   ?name=Acme+Gifts&tagline=Catch+the+deals&accent=%23e63946&c1=%23102a43&c2=%23334e68
   &logo=https://example.com/logo.png&code=ACME15&cta=15%25+off&link=https://example.com/shop */
(function () {
  var B = window.BRAND = {
    name: 'Gift Catcher',
    tagline: 'Catch the gifts, dodge the coal',
    accent: '#e8506b',
    theme: ['#20244d', '#6b4fa0'],   // background gradient top / bottom
    logo: '',                         // image URL shown on title screen (optional)
    code: '',                         // end-screen discount code (optional)
    cta: 'Your reward',               // label before the code
    link: ''                          // opened when the code button is tapped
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
    if (g('cta')) B.cta = g('cta').slice(0, 24);
    if (g('link')) B.link = url(g('link'));
  } catch (e) { }
})();
