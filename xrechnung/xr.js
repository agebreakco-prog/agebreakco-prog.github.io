/* XRechnung / ZUGFeRD generator - runs fully in the browser, no network, no dependencies. */
(function (root) {
  'use strict';
  var UNITS = { C62: 'Stück', HUR: 'Stunde', DAY: 'Tag', MON: 'Monat', KGM: 'kg', MTR: 'm', LTR: 'l', MTK: 'm²', KMT: 'km', LS: 'pauschal' };

  function r2(n) { return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100; }
  function f2(n) { return r2(n).toFixed(2); }
  function f4(n) { var s = (Math.round(n * 10000) / 10000).toFixed(4); while (s.length > 2 && s.slice(-1) === '0' && s.charAt(s.length - 3) !== '.') s = s.slice(0, -1); return s; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function d102(iso) { return iso.replace(/-/g, ''); }
  function num(v) { if (typeof v === 'number') return v; return parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); }

  /* Compute all amounts from lines. */
  function compute(d) {
    var lines = d.lines.map(function (l, i) {
      var q = num(l.qty), p = num(l.price), rate = num(l.vat);
      return { no: i + 1, name: l.name, qty: q, unit: l.unit || 'C62', price: p, rate: rate, cat: l.cat || (rate > 0 ? 'S' : 'Z'), net: r2(q * p) };
    });
    var groups = {}, order = [];
    lines.forEach(function (l) {
      var k = l.cat + '|' + l.rate;
      if (!groups[k]) { groups[k] = { cat: l.cat, rate: l.rate, basis: 0 }; order.push(k); }
      groups[k].basis = r2(groups[k].basis + l.net);
    });
    var taxes = order.map(function (k) { var g = groups[k]; g.tax = r2(g.basis * g.rate / 100); return g; });
    var net = r2(lines.reduce(function (a, l) { return a + l.net; }, 0));
    var tax = r2(taxes.reduce(function (a, g) { return a + g.tax; }, 0));
    return { lines: lines, taxes: taxes, net: net, tax: tax, gross: r2(net + tax) };
  }

  /* Pre-checks (subset of the business rules, German wording). Official check: see page text. */
  function check(d) {
    var e = [];
    function req(v, msg) { if (v == null || String(v).trim() === '') e.push(msg); }
    req(d.number, 'Rechnungsnummer fehlt (BT-1).');
    req(d.date, 'Rechnungsdatum fehlt (BT-2).');
    req(d.deliveryDate, 'Leistungs-/Lieferdatum fehlt (BT-72).');
    req(d.buyerRef, 'Leitweg-ID bzw. Käuferreferenz fehlt (BT-10, Pflicht in XRechnung). Bei B2B z. B. Ihre Kundennummer.');
    ['name', 'street', 'zip', 'city', 'country'].forEach(function (k) {
      req(d.seller[k], 'Verkäufer: Feld "' + k + '" fehlt.');
      req(d.buyer[k], 'Käufer: Feld "' + k + '" fehlt.');
    });
    req(d.seller.contact, 'Verkäufer: Ansprechpartner fehlt (BT-41, Pflicht in XRechnung).');
    req(d.seller.phone, 'Verkäufer: Telefon fehlt (BT-42, Pflicht in XRechnung).');
    req(d.seller.email, 'Verkäufer: E-Mail fehlt (BT-43/BT-34).');
    req(d.buyer.email, 'Käufer: E-Mail fehlt (BT-49, Pflicht in XRechnung).');
    if (!d.seller.vatId && !d.seller.taxNo) e.push('Verkäufer: USt-IdNr. (BT-31) oder Steuernummer (BT-32) fehlt.');
    if (d.seller.vatId && !/^[A-Z]{2}[A-Z0-9]{2,12}$/.test(d.seller.vatId.replace(/\s/g, ''))) e.push('USt-IdNr. sieht ungültig aus (Beispiel: DE123456789).');
    var iban = (d.iban || '').replace(/\s/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban) || !ibanOk(iban)) e.push('IBAN ist ungültig (Prüfziffer).');
    if (!d.lines || !d.lines.length) e.push('Mindestens eine Rechnungsposition erforderlich.');
    (d.lines || []).forEach(function (l, i) {
      if (!l.name || !String(l.name).trim()) e.push('Position ' + (i + 1) + ': Bezeichnung fehlt.');
      if (!(num(l.qty) > 0)) e.push('Position ' + (i + 1) + ': Menge muss größer 0 sein.');
      if (!(num(l.price) >= 0)) e.push('Position ' + (i + 1) + ': Einzelpreis (netto) ungültig.');
      var c = l.cat || (num(l.vat) > 0 ? 'S' : 'Z');
      if (c === 'S' && !(num(l.vat) > 0)) e.push('Position ' + (i + 1) + ': Steuersatz muss bei Kategorie S größer 0 sein.');
      if ((c === 'E' || c === 'Z') && num(l.vat) !== 0) e.push('Position ' + (i + 1) + ': Steuersatz muss 0 sein.');
    });
    var hasE = (d.lines || []).some(function (l) { return l.cat === 'E'; });
    if (hasE && !d.exemptReason) e.push('Steuerbefreiung: Grund (BT-120), z. B. "Kein Ausweis der Umsatzsteuer, Kleinunternehmer gemäß § 19 UStG".');
    if (d.date && d.dueDate && d.dueDate < d.date) e.push('Fälligkeitsdatum liegt vor dem Rechnungsdatum.');
    return e;
  }
  function checkZugferd(d) {
    var e = [];
    if (!d.seller.vatId) e.push('ZUGFeRD/EN 16931 verlangt die USt-IdNr. des Verkäufers (BR-CO-26). Mit nur einer Steuernummer erzeugen Sie bitte XRechnung (XML).');
    return e;
  }
  function ibanOk(s) {
    var t = s.slice(4) + s.slice(0, 4), n = '';
    for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); n += (c >= 65 ? String(c - 55) : t[i]); }
    var rem = 0; for (var j = 0; j < n.length; j++) rem = (rem * 10 + (n.charCodeAt(j) - 48)) % 97;
    return rem === 1;
  }

  var GUIDE_XR = 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0';
  var GUIDE_ZF = 'urn:cen.eu:en16931:2017';

  function buildCII(d, mode) {
    var c = compute(d), cur = d.currency || 'EUR';
    var iban = d.iban.replace(/\s/g, '').toUpperCase();
    var s = d.seller, b = d.buyer, x = [];
    function p(str) { x.push(str); }
    function party(t, tag, isSeller) {
      var o = '<ram:' + tag + '><ram:Name>' + esc(t.name) + '</ram:Name>';
      if (isSeller) {
        o += '<ram:DefinedTradeContact><ram:PersonName>' + esc(t.contact) + '</ram:PersonName>' +
          '<ram:TelephoneUniversalCommunication><ram:CompleteNumber>' + esc(t.phone) + '</ram:CompleteNumber></ram:TelephoneUniversalCommunication>' +
          '<ram:EmailURIUniversalCommunication><ram:URIID>' + esc(t.email) + '</ram:URIID></ram:EmailURIUniversalCommunication></ram:DefinedTradeContact>';
      }
      o += '<ram:PostalTradeAddress><ram:PostcodeCode>' + esc(t.zip) + '</ram:PostcodeCode><ram:LineOne>' + esc(t.street) + '</ram:LineOne><ram:CityName>' + esc(t.city) + '</ram:CityName><ram:CountryID>' + esc(t.country) + '</ram:CountryID></ram:PostalTradeAddress>';
      o += '<ram:URIUniversalCommunication><ram:URIID schemeID="EM">' + esc(t.email) + '</ram:URIID></ram:URIUniversalCommunication>';
      if (isSeller) {
        if (t.vatId) o += '<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">' + esc(t.vatId.replace(/\s/g, '')) + '</ram:ID></ram:SpecifiedTaxRegistration>';
        if (t.taxNo) o += '<ram:SpecifiedTaxRegistration><ram:ID schemeID="FC">' + esc(t.taxNo) + '</ram:ID></ram:SpecifiedTaxRegistration>';
      } else if (t.vatId) {
        o += '<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">' + esc(t.vatId.replace(/\s/g, '')) + '</ram:ID></ram:SpecifiedTaxRegistration>';
      }
      return o + '</ram:' + tag + '>';
    }
    p('<?xml version="1.0" encoding="UTF-8"?>\n<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">\n');
    p('<rsm:ExchangedDocumentContext>' + (mode === 'zugferd' ? '' : '<ram:BusinessProcessSpecifiedDocumentContextParameter><ram:ID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</ram:ID></ram:BusinessProcessSpecifiedDocumentContextParameter>') + '<ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>' + (mode === 'zugferd' ? GUIDE_ZF : GUIDE_XR) + '</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter></rsm:ExchangedDocumentContext>\n');
    p('<rsm:ExchangedDocument><ram:ID>' + esc(d.number) + '</ram:ID><ram:TypeCode>' + (d.typeCode || '380') + '</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">' + d102(d.date) + '</udt:DateTimeString></ram:IssueDateTime>');
    if (d.note) p('<ram:IncludedNote><ram:Content>' + esc(d.note) + '</ram:Content></ram:IncludedNote>');
    p('</rsm:ExchangedDocument>\n<rsm:SupplyChainTradeTransaction>\n');
    c.lines.forEach(function (l) {
      p('<ram:IncludedSupplyChainTradeLineItem><ram:AssociatedDocumentLineDocument><ram:LineID>' + l.no + '</ram:LineID></ram:AssociatedDocumentLineDocument>' +
        '<ram:SpecifiedTradeProduct><ram:Name>' + esc(l.name) + '</ram:Name></ram:SpecifiedTradeProduct>' +
        '<ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>' + f4(l.price) + '</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>' +
        '<ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="' + l.unit + '">' + f4(l.qty) + '</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>' +
        '<ram:SpecifiedLineTradeSettlement><ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>' + l.cat + '</ram:CategoryCode><ram:RateApplicablePercent>' + f2(l.rate) + '</ram:RateApplicablePercent></ram:ApplicableTradeTax>' +
        '<ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>' + f2(l.net) + '</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem>\n');
    });
    p('<ram:ApplicableHeaderTradeAgreement><ram:BuyerReference>' + esc(d.buyerRef) + '</ram:BuyerReference>' + party(s, 'SellerTradeParty', true) + party(b, 'BuyerTradeParty', false) + '</ram:ApplicableHeaderTradeAgreement>\n');
    p('<ram:ApplicableHeaderTradeDelivery><ram:ActualDeliverySupplyChainEvent><ram:OccurrenceDateTime><udt:DateTimeString format="102">' + d102(d.deliveryDate) + '</udt:DateTimeString></ram:OccurrenceDateTime></ram:ActualDeliverySupplyChainEvent></ram:ApplicableHeaderTradeDelivery>\n');
    p('<ram:ApplicableHeaderTradeSettlement><ram:PaymentReference>' + esc(d.number) + '</ram:PaymentReference><ram:InvoiceCurrencyCode>' + cur + '</ram:InvoiceCurrencyCode>' +
      '<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>58</ram:TypeCode><ram:PayeePartyCreditorFinancialAccount><ram:IBANID>' + esc(iban) + '</ram:IBANID></ram:PayeePartyCreditorFinancialAccount></ram:SpecifiedTradeSettlementPaymentMeans>');
    c.taxes.forEach(function (g) {
      p('<ram:ApplicableTradeTax><ram:CalculatedAmount>' + f2(g.tax) + '</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>' + (g.cat === 'E' ? '<ram:ExemptionReason>' + esc(d.exemptReason) + '</ram:ExemptionReason>' : '') + '<ram:BasisAmount>' + f2(g.basis) + '</ram:BasisAmount><ram:CategoryCode>' + g.cat + '</ram:CategoryCode><ram:RateApplicablePercent>' + f2(g.rate) + '</ram:RateApplicablePercent></ram:ApplicableTradeTax>');
    });
    var terms = d.terms || (d.dueDate ? 'Zahlbar bis ' + d.dueDate.split('-').reverse().join('.') + ' ohne Abzug.' : '');
    if (terms || d.dueDate) p('<ram:SpecifiedTradePaymentTerms>' + (terms ? '<ram:Description>' + esc(terms) + '</ram:Description>' : '') + (d.dueDate ? '<ram:DueDateDateTime><udt:DateTimeString format="102">' + d102(d.dueDate) + '</udt:DateTimeString></ram:DueDateDateTime>' : '') + '</ram:SpecifiedTradePaymentTerms>');
    p('<ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>' + f2(c.net) + '</ram:LineTotalAmount><ram:TaxBasisTotalAmount>' + f2(c.net) + '</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="' + cur + '">' + f2(c.tax) + '</ram:TaxTotalAmount><ram:GrandTotalAmount>' + f2(c.gross) + '</ram:GrandTotalAmount><ram:DuePayableAmount>' + f2(c.gross) + '</ram:DuePayableAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation></ram:ApplicableHeaderTradeSettlement>\n');
    p('</rsm:SupplyChainTradeTransaction>\n</rsm:CrossIndustryInvoice>\n');
    return x.join('');
  }

  function buildUBL(d) {
    var c = compute(d), cur = d.currency || 'EUR', s = d.seller, b = d.buyer;
    var iban = d.iban.replace(/\s/g, '').toUpperCase();
    function addr(t) { return '<cac:PostalAddress><cbc:StreetName>' + esc(t.street) + '</cbc:StreetName><cbc:CityName>' + esc(t.city) + '</cbc:CityName><cbc:PostalZone>' + esc(t.zip) + '</cbc:PostalZone><cac:Country><cbc:IdentificationCode>' + esc(t.country) + '</cbc:IdentificationCode></cac:Country></cac:PostalAddress>'; }
    function taxCat(cat, rate) { return '<cac:TaxCategory><cbc:ID>' + cat + '</cbc:ID><cbc:Percent>' + f2(rate) + '</cbc:Percent>' + (cat === 'E' ? '<cbc:TaxExemptionReason>' + esc(d.exemptReason) + '</cbc:TaxExemptionReason>' : '') + '<cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory>'; }
    var o = '<?xml version="1.0" encoding="UTF-8"?>\n<ubl:Invoice xmlns:ubl="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">\n';
    o += '<cbc:CustomizationID>' + GUIDE_XR + '</cbc:CustomizationID><cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID><cbc:ID>' + esc(d.number) + '</cbc:ID><cbc:IssueDate>' + d.date + '</cbc:IssueDate>' + (d.dueDate ? '<cbc:DueDate>' + d.dueDate + '</cbc:DueDate>' : '') + '<cbc:InvoiceTypeCode>' + (d.typeCode || '380') + '</cbc:InvoiceTypeCode>' + (d.note ? '<cbc:Note>' + esc(d.note) + '</cbc:Note>' : '') + '<cbc:DocumentCurrencyCode>' + cur + '</cbc:DocumentCurrencyCode><cbc:BuyerReference>' + esc(d.buyerRef) + '</cbc:BuyerReference>\n';
    o += '<cac:AccountingSupplierParty><cac:Party><cbc:EndpointID schemeID="EM">' + esc(s.email) + '</cbc:EndpointID><cac:PartyName><cbc:Name>' + esc(s.name) + '</cbc:Name></cac:PartyName>' + addr(s);
    if (s.vatId) o += '<cac:PartyTaxScheme><cbc:CompanyID>' + esc(s.vatId.replace(/\s/g, '')) + '</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>';
    if (s.taxNo) o += '<cac:PartyTaxScheme><cbc:CompanyID>' + esc(s.taxNo) + '</cbc:CompanyID><cac:TaxScheme><cbc:ID>FC</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>';
    o += '<cac:PartyLegalEntity><cbc:RegistrationName>' + esc(s.name) + '</cbc:RegistrationName></cac:PartyLegalEntity><cac:Contact><cbc:Name>' + esc(s.contact) + '</cbc:Name><cbc:Telephone>' + esc(s.phone) + '</cbc:Telephone><cbc:ElectronicMail>' + esc(s.email) + '</cbc:ElectronicMail></cac:Contact></cac:Party></cac:AccountingSupplierParty>\n';
    o += '<cac:AccountingCustomerParty><cac:Party><cbc:EndpointID schemeID="EM">' + esc(b.email) + '</cbc:EndpointID><cac:PartyName><cbc:Name>' + esc(b.name) + '</cbc:Name></cac:PartyName>' + addr(b);
    if (b.vatId) o += '<cac:PartyTaxScheme><cbc:CompanyID>' + esc(b.vatId.replace(/\s/g, '')) + '</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>';
    o += '<cac:PartyLegalEntity><cbc:RegistrationName>' + esc(b.name) + '</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>\n';
    o += '<cac:Delivery><cbc:ActualDeliveryDate>' + d.deliveryDate + '</cbc:ActualDeliveryDate></cac:Delivery>\n';
    o += '<cac:PaymentMeans><cbc:PaymentMeansCode>58</cbc:PaymentMeansCode><cbc:PaymentID>' + esc(d.number) + '</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>' + esc(iban) + '</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>\n';
    var terms = d.terms || (d.dueDate ? 'Zahlbar bis ' + d.dueDate.split('-').reverse().join('.') + ' ohne Abzug.' : '');
    if (terms) o += '<cac:PaymentTerms><cbc:Note>' + esc(terms) + '</cbc:Note></cac:PaymentTerms>\n';
    o += '<cac:TaxTotal><cbc:TaxAmount currencyID="' + cur + '">' + f2(c.tax) + '</cbc:TaxAmount>';
    c.taxes.forEach(function (g) { o += '<cac:TaxSubtotal><cbc:TaxableAmount currencyID="' + cur + '">' + f2(g.basis) + '</cbc:TaxableAmount><cbc:TaxAmount currencyID="' + cur + '">' + f2(g.tax) + '</cbc:TaxAmount>' + taxCat(g.cat, g.rate) + '</cac:TaxSubtotal>'; });
    o += '</cac:TaxTotal>\n<cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="' + cur + '">' + f2(c.net) + '</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="' + cur + '">' + f2(c.net) + '</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="' + cur + '">' + f2(c.gross) + '</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="' + cur + '">' + f2(c.gross) + '</cbc:PayableAmount></cac:LegalMonetaryTotal>\n';
    c.lines.forEach(function (l) {
      o += '<cac:InvoiceLine><cbc:ID>' + l.no + '</cbc:ID><cbc:InvoicedQuantity unitCode="' + l.unit + '">' + f4(l.qty) + '</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="' + cur + '">' + f2(l.net) + '</cbc:LineExtensionAmount><cac:Item><cbc:Name>' + esc(l.name) + '</cbc:Name><cac:ClassifiedTaxCategory><cbc:ID>' + l.cat + '</cbc:ID><cbc:Percent>' + f2(l.rate) + '</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory></cac:Item><cac:Price><cbc:PriceAmount currencyID="' + cur + '">' + f4(l.price) + '</cbc:PriceAmount></cac:Price></cac:InvoiceLine>\n';
    });
    return o + '</ubl:Invoice>\n';
  }

  /* ---- Minimal PDF writer with embedded factur-x.xml (Helvetica, WinAnsi) ---- */
  function winAnsi(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c === 0x20AC) out.push(0x80); else if (c === 0x2013 || c === 0x2014) out.push(0x2D); else if (c < 256) out.push(c); else out.push(63);
    }
    return out;
  }
  function utf8(str) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str); return Uint8Array.from(Buffer.from(str, 'utf8')); }
  var HW = null;
  function textWidth(str, size) { return str.length * size * 0.5; }
  function pdfEsc(a) { var o = []; a.forEach(function (c) { if (c === 40 || c === 41 || c === 92) o.push(92); o.push(c); }); return o; }
  function money(n) { var s = f2(n), parts = s.split('.'); return parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + parts[1]; }
  function dDe(iso) { return iso ? iso.split('-').reverse().join('.') : ''; }

  function buildPDF(d, xml) {
    var c = compute(d), cur = d.currency || 'EUR', s = d.seller, b = d.buyer, pages = [], ops = null, y = 0;
    function newPage() { ops = []; y = 800; pages.push(ops); }
    function T(x, yy, size, txt, bold, right) {
      var w = txt.length * size * 0.52, xx = right ? x - w : x;
      ops.push(['BT', '/' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf', xx.toFixed(1) + ' ' + yy.toFixed(1) + ' Td', { s: txt }, 'Tj', 'ET']);
    }
    function Ln(x1, y1, x2, y2) { ops.push([x1 + ' ' + y1 + ' m ' + x2 + ' ' + y2 + ' l S']); }
    newPage();
    T(50, 800, 9, s.name + ' - ' + s.street + ' - ' + s.zip + ' ' + s.city, false);
    T(50, 770, 11, b.name, true); T(50, 756, 11, b.street, false); T(50, 742, 11, b.zip + ' ' + b.city, false);
    T(545, 770, 18, 'Rechnung', true, true);
    var meta = [['Rechnungsnr.', d.number], ['Rechnungsdatum', dDe(d.date)], ['Leistungsdatum', dDe(d.deliveryDate)], ['Referenz', d.buyerRef]];
    if (d.dueDate) meta.push(['Fällig am', dDe(d.dueDate)]);
    meta.forEach(function (m, i) { T(400, 748 - i * 13, 9, m[0], false); T(545, 748 - i * 13, 9, String(m[1]), false, true); });
    y = 670;
    T(50, y, 9, 'Pos', true); T(80, y, 9, 'Bezeichnung', true); T(330, y, 9, 'Menge', true, true); T(380, y, 9, 'Einheit', true); T(450, y, 9, 'Einzel netto', true, true); T(490, y, 9, 'USt', true, true); T(545, y, 9, 'Summe netto', true, true);
    Ln(50, y - 4, 545, y - 4); y -= 18;
    c.lines.forEach(function (l) {
      if (y < 160) { newPage(); y = 780; }
      T(50, y, 9, String(l.no), false); T(80, y, 9, l.name.slice(0, 55), false); T(330, y, 9, String(l.qty).replace('.', ','), false, true); T(380, y, 9, UNITS[l.unit] || l.unit, false);
      T(450, y, 9, money(l.price), false, true); T(490, y, 9, String(l.rate).replace('.', ',') + '%', false, true); T(545, y, 9, money(l.net), false, true); y -= 14;
    });
    if (y < 190) { newPage(); y = 780; }
    y -= 6; Ln(330, y + 8, 545, y + 8);
    T(330, y, 10, 'Nettobetrag', false); T(545, y, 10, money(c.net) + ' ' + cur, false, true); y -= 14;
    c.taxes.forEach(function (g) { T(330, y, 10, 'USt ' + String(g.rate).replace('.', ',') + '% auf ' + money(g.basis), false); T(545, y, 10, money(g.tax) + ' ' + cur, false, true); y -= 14; });
    T(330, y, 11, 'Gesamtbetrag', true); T(545, y, 11, money(c.gross) + ' ' + cur, true, true); y -= 26;
    if (d.exemptReason && c.taxes.some(function (g) { return g.cat === 'E'; })) { T(50, y, 9, d.exemptReason, false); y -= 14; }
    var terms = d.terms || (d.dueDate ? 'Zahlbar bis ' + dDe(d.dueDate) + ' ohne Abzug.' : '');
    if (terms) { T(50, y, 9, terms, false); y -= 14; }
    T(50, y, 9, 'Bitte überweisen Sie auf IBAN ' + d.iban.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim() + ', Verwendungszweck ' + d.number + '.', false); y -= 14;
    if (d.note) { T(50, y, 9, d.note.slice(0, 110), false); y -= 14; }
    T(50, 70, 8, s.name + ' | ' + s.street + ', ' + s.zip + ' ' + s.city + ' | ' + (s.vatId ? 'USt-IdNr. ' + s.vatId : 'Steuernr. ' + s.taxNo) + ' | ' + s.email + ' | ' + s.phone, false);
    T(50, 58, 7, 'Dieses PDF enthält die strukturierte Rechnung als factur-x.xml (EN 16931). Maßgeblich sind die eingebetteten XML-Daten.', false);

    var chunks = [], len = 0, offs = [];
    function put(x) { var u = (typeof x === 'string') ? Uint8Array.from(winAnsi(x)) : x; chunks.push(u); len += u.length; }
    function obj(n, body) { offs[n] = len; put(n + ' 0 obj\n'); (Array.isArray(body) ? body : [body]).forEach(put); put('\nendobj\n'); }
    var xmlBytes = utf8(xml), nPages = pages.length;
    // object numbers: 1 catalog, 2 pages, 3 F1, 4 F2, 5 filespec, 6 ef stream, 7 xmp, 8.. pages+contents
    var mod = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    put('%PDF-1.7\n%âãÏÓ\n');
    var kids = [], first = 8;
    for (var i = 0; i < nPages; i++) kids.push((first + i * 2) + ' 0 R');
    obj(1, '<< /Type /Catalog /Pages 2 0 R /Metadata 7 0 R /Names << /EmbeddedFiles << /Names [(factur-x.xml) 5 0 R] >> >> /AF [5 0 R] >>');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + nPages + ' >>');
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    obj(5, '<< /Type /Filespec /F (factur-x.xml) /UF (factur-x.xml) /Desc (Factur-X/ZUGFeRD invoice, profile EN 16931) /AFRelationship /Alternative /EF << /F 6 0 R /UF 6 0 R >> >>');
    obj(6, ['<< /Type /EmbeddedFile /Subtype /text#2Fxml /Params << /Size ' + xmlBytes.length + ' /ModDate (D:' + mod.replace(/[-:T]/g, '').replace('Z', 'Z') + ') >> /Length ' + xmlBytes.length + ' >>\nstream\n', xmlBytes, '\nendstream']);
    var xmp = '<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">Rechnung ' + esc(d.number) + '</rdf:li></rdf:Alt></dc:title></rdf:Description><rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"><fx:DocumentType>INVOICE</fx:DocumentType><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
    var xb = utf8(xmp);
    obj(7, ['<< /Type /Metadata /Subtype /XML /Length ' + xb.length + ' >>\nstream\n', xb, '\nendstream']);
    pages.forEach(function (po, k) {
      var content = po.map(function (op) { return op.map(function (t) { return (typeof t === 'object') ? '(' + String.fromCharCode.apply(null, pdfEsc(winAnsi(t.s))) + ')' : t; }).join(' '); }).join('\n');
      var pn = first + k * 2, cn = pn + 1, cl = winAnsi(content).length;
      obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cn + ' 0 R >>');
      obj(cn, ['<< /Length ' + cl + ' >>\nstream\n', content, '\nendstream']);
    });
    var total = first + nPages * 2, xref = len;
    put('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (var n = 1; n < total; n++) put(('0000000000' + offs[n]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var out = new Uint8Array(len), p0 = 0; chunks.forEach(function (u) { out.set(u, p0); p0 += u.length; });
    return out;
  }

  root.XR = { compute: compute, check: check, checkZugferd: checkZugferd, buildCII: buildCII, buildUBL: buildUBL, buildPDF: buildPDF, UNITS: UNITS };
  if (typeof module !== 'undefined') module.exports = root.XR;
})(typeof window !== 'undefined' ? window : globalThis);
