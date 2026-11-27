// What-if score simulator: scores a baseline profile without an accompanying
// spouse, then re-runs CRS.calculateCRS with one change at a time (and all
// selected changes together). Every point change comes from the real engine.
// No network calls.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var ABILITIES = ['listening', 'reading', 'writing', 'speaking'];
  var TOGGLES = ['lang', 'french', 'canwork', 'eca', 'pnp'];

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

  ABILITIES.forEach(function (a) {
    buildClbSelect($('whatif-clb-' + a), 7);
  });

  function collectBaseline() {
    return {
      withSpouse: false,
      age: parseInt($('whatif-age').value, 10),
      education: $('whatif-education').value,
      firstLangCLB: ABILITIES.map(function (a) { return parseInt($('whatif-clb-' + a).value, 10) || 0; }),
      secondLangCLB: null,
      canWorkYears: parseInt($('whatif-canwork').value, 10),
      highWageTier: $('whatif-highwage').checked ? parseFloat($('whatif-hightier').value) : 0,
      jobOfferTier: parseFloat($('whatif-offer').value),
      foreignWorkYears: parseInt($('whatif-foreign').value, 10),
      certificate: $('whatif-certificate').checked,
      sibling: $('whatif-sibling').checked,
      frenchBonus: parseInt($('whatif-french').value, 10),
      canEducation: $('whatif-canedu').value,
      pnp: $('whatif-pnp').checked
    };
  }

  function clone(input) {
    return JSON.parse(JSON.stringify(input));
  }

  // Applies the named toggles to a copy of the baseline input. Language is
  // applied first, so the French bonus level follows the improved CLB levels.
  function applyToggles(base, toggles) {
    var input = clone(base);
    if (toggles.lang) {
      input.firstLangCLB = input.firstLangCLB.map(function (c) { return Math.min(10, c + 1); });
    }
    if (toggles.french && !input.frenchBonus) {
      var minClb = Math.min.apply(null, input.firstLangCLB);
      input.frenchBonus = minClb >= 5 ? 50 : 25;
    }
    if (toggles.canwork) {
      input.canWorkYears = Math.min(5, input.canWorkYears + 1);
    }
    if (toggles.eca && (input.education === 'secondary' || input.education === 'less_secondary')) {
      input.education = 'bachelor';
    }
    if (toggles.pnp) {
      input.pnp = true;
    }
    return input;
  }

  function singleToggle(name) {
    var t = {};
    t[name] = true;
    return t;
  }

  function noChangeNote(name, base) {
    if (name === 'lang' && base.firstLangCLB.every(function (c) { return c >= 10; })) {
      return 'Already at CLB 10 in all four abilities, so this change adds nothing.';
    }
    if (name === 'french' && base.frenchBonus) {
      return 'You already have a French bonus selected, so this change adds nothing.';
    }
    if (name === 'canwork' && base.canWorkYears >= 5) {
      return 'Already at 5 years of Canadian work, so this change adds nothing.';
    }
    if (name === 'eca' && base.education !== 'secondary' && base.education !== 'less_secondary') {
      return 'Already counted: your education is above secondary level, so an ECA would not change this.';
    }
    if (name === 'pnp' && base.pnp) {
      return 'You already have a provincial nomination selected, so this change adds nothing.';
    }
    return '';
  }

  function recalc() {
    $('whatif-hightier-wrap').classList.toggle('hidden', !$('whatif-highwage').checked);

    var base = collectBaseline();
    var baseline = CRS.calculateCRS(base);
    $('whatif-baseline-total').textContent = baseline.total;
    var bd = baseline.breakdown;
    $('whatif-breakdown-rows').innerHTML = [
      ['Age', bd.age],
      ['Education', bd.education],
      ['First language', bd.firstLanguage],
      ['Labour Market Integration', bd.lmi.total],
      ['Skill transferability', bd.skillTransferability.total],
      ['Additional points', bd.additional.total]
    ].map(function (r) {
      return '<div class="bd-row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
    }).join('');

    var selected = {};
    TOGGLES.forEach(function (name) {
      var checked = $('whatif-toggle-' + name).checked;
      if (checked) selected[name] = true;
      var changed = CRS.calculateCRS(applyToggles(base, singleToggle(name)));
      var delta = changed.total - baseline.total;
      $('whatif-' + name + '-new').textContent = changed.total;
      $('whatif-' + name + '-delta').textContent = delta > 0 ? '+' + delta + ' points' : 'No change';
      $('whatif-' + name + '-note').textContent = noChangeNote(name, base);
    });

    var combined = CRS.calculateCRS(applyToggles(base, selected));
    $('whatif-combined-total').textContent = combined.total;
    var combinedDelta = combined.total - baseline.total;
    $('whatif-combined-delta').textContent = combinedDelta > 0
      ? '+' + combinedDelta + ' points over your baseline'
      : 'No change over your baseline. Tick one or more improvements above to test them together.';
  }

  $('whatif-form').addEventListener('input', recalc);
  $('whatif-form').addEventListener('change', recalc);
  document.querySelectorAll('#whatif-toggles input[type="checkbox"]').forEach(function (el) {
    el.addEventListener('change', recalc);
  });

  recalc();
})();
