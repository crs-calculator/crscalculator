// Express Entry eligibility checker: reads the form, checks the FSW, CEC and
// FST minimums from the IRCC program pages (re-checked live 27 Nov 2026) and
// runs FSW.calculateFSW for the 67-point grid. No network calls.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var ABILITIES = ['listening', 'reading', 'writing', 'speaking'];
  var ABILITY_LABELS = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };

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
    buildClbSelect($('elig-clb-' + a), 7);
  });

  function clbValues() {
    return ABILITIES.map(function (a) { return parseInt($('elig-clb-' + a).value, 10) || 0; });
  }

  // Education value is "canadian:<fsw key>", "eca:<fsw key>", "noeca" or "none".
  function educationParts() {
    var v = $('elig-education').value;
    if (v === 'noeca') return { fswKey: 'none', hasCredential: false, noEca: true };
    if (v === 'none') return { fswKey: 'none', hasCredential: false, noEca: false };
    var parts = v.split(':');
    return { fswKey: parts[1], hasCredential: true, noEca: false };
  }

  function failingAbilities(clb, need) {
    var out = [];
    ABILITIES.forEach(function (a, i) {
      if (clb[i] < need) out.push(ABILITY_LABELS[a] + ' is CLB ' + clb[i]);
    });
    return out;
  }

  function collectAdaptability() {
    return {
      spouseLangCLB4: $('elig-adapt-spouse-lang').checked,
      ownStudy: $('elig-adapt-own-study').checked,
      spouseStudy: $('elig-adapt-spouse-study').checked,
      ownWork: $('elig-adapt-own-work').checked,
      spouseWork: $('elig-adapt-spouse-work').checked,
      arranged: $('elig-adapt-arranged').checked,
      relative: $('elig-adapt-relative').checked
    };
  }

  function renderProgram(verdictId, listId, ok, missing, okNote) {
    $(verdictId).textContent = ok ? 'Looks possible' : 'Not yet';
    if (ok) {
      $(listId).innerHTML = '<li>' + okNote + '</li>';
    } else {
      $(listId).innerHTML = missing.map(function (m) {
        return '<li>' + m + '</li>';
      }).join('');
    }
  }

  function recalc() {
    $('elig-teer-section').classList.toggle('hidden', $('elig-work').value !== 'canadian');
    $('elig-trade-section').classList.toggle('hidden', $('elig-work').value !== 'trade');

    var clb = clbValues();
    var work = $('elig-work').value;
    var teer = $('elig-teer').value;
    var trade = $('elig-trade').value;
    var edu = educationParts();
    var arranged = $('elig-arranged').checked;
    var age = parseInt($('elig-age').value, 10);

    // Federal Skilled Worker Program
    var langOk = clb.every(function (c) { return c >= 7; });
    // Trade work is in TEER 2 or 3 occupations, so 2 years of trade experience
    // in the last 5 years also meets the FSW 1-year skilled-work minimum
    // (TEER 0, 1, 2 or 3 in the last 10 years). Grid work points use the
    // years the quiz knows: 2 for trade work, 1 as the floor for the rest.
    var workOk = (work === 'canadian' || work === 'foreign' || work === 'trade');
    var eduOk = edu.hasCredential;
    var grid = FSW.calculateFSW({
      firstLangCLB: clb,
      secondLangCLB: null,
      education: edu.fswKey,
      workYears: work === 'trade' ? 2 : (workOk ? 1 : 0),
      age: age,
      arrangedEmployment: arranged,
      adaptability: collectAdaptability()
    });
    var fswMissing = [];
    if (!langOk) {
      fswMissing.push('CLB 7 needed in all four abilities, ' + failingAbilities(clb, 7).join(', '));
    }
    if (!workOk) {
      fswMissing.push('At least 1 year of skilled work in a TEER 0, 1, 2 or 3 occupation in the last 10 years');
    }
    if (!eduOk) {
      if (edu.noEca) {
        fswMissing.push('Foreign credential needs an ECA for immigration purposes, less than 5 years old (without it, education points are 0)');
      } else {
        fswMissing.push('A Canadian credential, or a foreign credential with an ECA for immigration purposes');
      }
    }
    if (langOk && workOk && eduOk && !grid.pass) {
      fswMissing.push('FSW grid score ' + grid.total + ', need 67');
    }
    var fswOk = langOk && workOk && eduOk && grid.pass;
    $('elig-fsw-score').textContent = grid.total + ' / 100';
    renderProgram('elig-fsw-verdict', 'elig-fsw-missing', fswOk, fswMissing,
      'You meet the FSW minimums and score ' + grid.total + ' on the 67-point grid. Meeting the minimums does not guarantee an invitation: ranking in the pool is decided by your CRS score.');
    var f = grid.factors;
    $('elig-fsw-breakdown-rows').innerHTML = [
      ['Language skills', f.language, 28],
      ['Education', f.education, 25],
      ['Skilled work experience', f.work, 15],
      ['Age', f.age, 12],
      ['Arranged employment', f.arranged, 10],
      ['Adaptability', f.adaptability, 10]
    ].map(function (r) {
      return '<div class="bd-row"><dt>' + r[0] + ' (max ' + r[2] + ')</dt><dd>' + r[1] + '</dd></div>';
    }).join('');
    $('elig-fsw-funds').textContent = arranged
      ? 'Proof of funds: a valid job offer can exempt you from the proof of funds requirement. Check the exact exemption on the proof of funds page.'
      : 'Proof of funds is also needed for FSW unless you are authorized to work in Canada and have a valid job offer. Check the amounts on the proof of funds page.';

    // Canadian Experience Class
    var cecMissing = [];
    if (work !== 'canadian') {
      cecMissing.push('1 year (1,560 hours) of skilled Canadian work in the last 3 years in a TEER 0, 1, 2 or 3 occupation');
    } else {
      var need = (teer === '01') ? 7 : 5;
      var failing = failingAbilities(clb, need);
      if (failing.length) {
        cecMissing.push('CLB ' + need + ' needed in all four abilities, ' + failing.join(', '));
      }
    }
    var cecOk = cecMissing.length === 0;
    renderProgram('elig-cec-verdict', 'elig-cec-missing', cecOk, cecMissing,
      'You meet the CEC minimums. No education requirement, no job offer required, and no proof of funds for this program.');

    // Federal Skilled Trades Program
    var fstMissing = [];
    if (work !== 'trade') {
      fstMissing.push('2 years of trade experience in the last 5 years');
    } else if (trade === 'neither') {
      fstMissing.push('A valid job offer of full-time work for at least 1 year, or a certificate of qualification in the trade');
    }
    var slFailing = [];
    if (clb[3] < 5) slFailing.push('Speaking is CLB ' + clb[3]);
    if (clb[0] < 5) slFailing.push('Listening is CLB ' + clb[0]);
    if (slFailing.length) {
      fstMissing.push('CLB 5 needed in speaking and listening, ' + slFailing.join(', '));
    }
    var rwFailing = [];
    if (clb[1] < 4) rwFailing.push('Reading is CLB ' + clb[1]);
    if (clb[2] < 4) rwFailing.push('Writing is CLB ' + clb[2]);
    if (rwFailing.length) {
      fstMissing.push('CLB 4 needed in reading and writing, ' + rwFailing.join(', '));
    }
    var fstOk = fstMissing.length === 0;
    renderProgram('elig-fst-verdict', 'elig-fst-missing', fstOk, fstMissing,
      'You meet the FST minimums. No education requirement. Proof of funds is needed unless you are authorized to work in Canada and have a valid job offer.');

    var possible = (fswOk ? 1 : 0) + (cecOk ? 1 : 0) + (fstOk ? 1 : 0);
    $('elig-summary').textContent = possible === 0
      ? 'No program looks possible yet with these answers. The missing items for each program are listed below.'
      : possible === 3
        ? 'All three programs look possible with these answers. Check the details for each program below.'
        : possible + ' of the 3 programs look possible with these answers. Check the details for each program below.';
  }

  $('elig-form').addEventListener('input', recalc);
  $('elig-form').addEventListener('change', recalc);

  recalc();
})();
