// Principal applicant comparison: scores each partner as principal applicant
// with the other as accompanying spouse, using CRS.calculateCRS from the
// shared engine. Second-language points are not included. No network calls.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var ABILITIES = ['listening', 'reading', 'writing', 'speaking'];

  function buildClbSelect(select, def) {
    var opts = [{ v: 0, label: 'Below CLB 4' }];
    for (var c = 4; c <= 10; c++) opts.push({ v: c, label: 'CLB ' + c });
    opts.forEach(function (o) {
      var el = document.createElement('option');
      el.value = o.v;
      el.textContent = o.label;
      select.appendChild(el);
    });
    select.value = String(def);
  }

  ['a', 'b'].forEach(function (p) {
    ABILITIES.forEach(function (a) {
      buildClbSelect($('comp-' + p + '-clb-' + a), 7);
    });
  });

  // Reads one partner's own profile (no spouse fields).
  function collectOwn(p) {
    return {
      age: parseInt($('comp-' + p + '-age').value, 10),
      education: $('comp-' + p + '-education').value,
      firstLangCLB: ABILITIES.map(function (a) { return parseInt($('comp-' + p + '-clb-' + a).value, 10) || 0; }),
      canWorkYears: parseInt($('comp-' + p + '-canwork').value, 10),
      highWageTier: $('comp-' + p + '-highwage').checked ? parseFloat($('comp-' + p + '-hightier').value) : 0,
      jobOfferTier: parseFloat($('comp-' + p + '-offer').value),
      foreignWorkYears: parseInt($('comp-' + p + '-foreign').value, 10),
      certificate: $('comp-' + p + '-certificate').checked,
      sibling: $('comp-' + p + '-sibling').checked,
      frenchBonus: parseInt($('comp-' + p + '-french').value, 10),
      canEducation: $('comp-' + p + '-canedu').value,
      pnp: $('comp-' + p + '-pnp').checked
    };
  }

  // Scores one partner as principal applicant, with the other as spouse.
  function scoreAsPrincipal(principal, spouse) {
    return CRS.calculateCRS({
      withSpouse: true,
      age: principal.age,
      education: principal.education,
      firstLangCLB: principal.firstLangCLB,
      secondLangCLB: null,
      canWorkYears: principal.canWorkYears,
      highWageTier: principal.highWageTier,
      jobOfferTier: principal.jobOfferTier,
      foreignWorkYears: principal.foreignWorkYears,
      certificate: principal.certificate,
      sibling: principal.sibling,
      frenchBonus: principal.frenchBonus,
      canEducation: principal.canEducation,
      pnp: principal.pnp,
      spouse: {
        education: spouse.education,
        langCLB: spouse.firstLangCLB,
        canWorkYears: spouse.canWorkYears
      }
    });
  }

  function recalc() {
    ['a', 'b'].forEach(function (p) {
      $('comp-' + p + '-hightier-wrap').classList.toggle('hidden', !$('comp-' + p + '-highwage').checked);
    });

    var a = collectOwn('a');
    var b = collectOwn('b');
    var resA = scoreAsPrincipal(a, b);
    var resB = scoreAsPrincipal(b, a);

    $('comp-a-total').textContent = resA.total;
    $('comp-b-total').textContent = resB.total;

    var diff = resA.total - resB.total;
    $('comp-verdict').textContent = diff > 0
      ? 'Partner A scores higher as principal applicant, by ' + diff + ' points.'
      : diff < 0
        ? 'Partner B scores higher as principal applicant, by ' + (-diff) + ' points.'
        : 'Both partners score the same as principal applicant. Either choice gives the same CRS total.';

    var rows = [
      ['Age', resA.breakdown.age, resB.breakdown.age],
      ['Education', resA.breakdown.education, resB.breakdown.education],
      ['First language', resA.breakdown.firstLanguage, resB.breakdown.firstLanguage],
      ['Labour Market Integration', resA.breakdown.lmi.total, resB.breakdown.lmi.total],
      ['Spouse factors', resA.breakdown.spouse.total, resB.breakdown.spouse.total],
      ['Skill transferability', resA.breakdown.skillTransferability.total, resB.breakdown.skillTransferability.total],
      ['Additional points', resA.breakdown.additional.total, resB.breakdown.additional.total],
      ['Total CRS score', resA.total, resB.total]
    ];
    $('comp-breakdown-body').innerHTML = rows.map(function (r) {
      var d = r[1] - r[2];
      var dText = d > 0 ? '+' + d + ' (A)' : d < 0 ? d + ' (B)' : '0';
      return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + dText + '</td></tr>';
    }).join('');
  }

  ['comp-a-form', 'comp-b-form'].forEach(function (id) {
    $(id).addEventListener('input', recalc);
    $(id).addEventListener('change', recalc);
  });

  recalc();
})();
