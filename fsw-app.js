// FSW 67-point calculator page: reads the form, runs FSW.calculateFSW,
// renders the score, pass/fail and factor breakdown. No network calls.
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
    buildClbSelect($('fsw-clb-' + a), 9);
    buildClbSelect($('fsw2-clb-' + a), 5);
  });

  function clbValues(prefix) {
    return ABILITIES.map(function (a) { return parseInt($(prefix + a).value, 10) || 0; });
  }

  function collectInput() {
    return {
      firstLangCLB: clbValues('fsw-clb-'),
      secondLangCLB: $('fsw-has-second').checked ? clbValues('fsw2-clb-') : null,
      education: $('fsw-education').value,
      workYears: parseInt($('fsw-work').value, 10),
      age: parseInt($('fsw-age').value, 10),
      arrangedEmployment: $('fsw-arranged').checked,
      adaptability: {
        spouseLangCLB4: $('fsw-adapt-spouse-lang').checked,
        ownStudy: $('fsw-adapt-own-study').checked,
        spouseStudy: $('fsw-adapt-spouse-study').checked,
        ownWork: $('fsw-adapt-own-work').checked,
        spouseWork: $('fsw-adapt-spouse-work').checked,
        arranged: $('fsw-adapt-arranged').checked,
        relative: $('fsw-adapt-relative').checked
      }
    };
  }

  function render(result) {
    $('fsw-total').textContent = result.total;
    var badge = $('fsw-verdict');
    var msg = $('fsw-message');
    if (!result.languageMinMet) {
      badge.textContent = 'Not eligible: language minimum not met';
      msg.textContent = 'You need CLB or NCLC 7 in all four abilities to qualify for the Federal Skilled Worker Program. With any ability below CLB 7, the 67-point grid does not apply, whatever the total below says. Raise the lowest ability to CLB 7 first, then recheck.';
    } else if (result.pass) {
      badge.textContent = 'Pass: 67 or higher';
      msg.textContent = 'You meet the 67-point pass mark for the Federal Skilled Worker Program. That means you may qualify to submit an Express Entry profile. It does not guarantee an invitation: ranking in the pool is decided by your CRS score out of 1,270.';
    } else {
      badge.textContent = 'Below 67: ' + (67 - result.total) + ' points short';
      msg.textContent = 'You are ' + (67 - result.total) + ' points short of the 67-point pass mark, so you would not qualify through the Federal Skilled Worker Program. Language and age are the biggest levers on this grid. If you cannot reach 67, check whether you qualify through the Canadian Experience Class or the Federal Skilled Trades Program instead.';
    }

    var f = result.factors;
    var rows = [
      ['Language skills', f.language, 28],
      ['Education', f.education, 25],
      ['Skilled work experience', f.work, 15],
      ['Age', f.age, 12],
      ['Arranged employment', f.arranged, 10],
      ['Adaptability', f.adaptability, 10]
    ];
    $('fsw-breakdown-rows').innerHTML = rows.map(function (r) {
      return '<div class="bd-row"><dt>' + r[0] + ' (max ' + r[2] + ')</dt><dd>' + r[1] + '</dd></div>';
    }).join('');
  }

  function syncVisibility() {
    $('fsw-second-section').classList.toggle('hidden', !$('fsw-has-second').checked);
  }

  function recalc() {
    syncVisibility();
    render(FSW.calculateFSW(collectInput()));
  }

  $('fsw-form').addEventListener('input', recalc);
  $('fsw-form').addEventListener('change', recalc);

  recalc();
})();
