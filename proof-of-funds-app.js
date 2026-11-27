// Proof of funds calculator: required settlement funds by family size.
// Amounts from the IRCC table updated July 7, 2025. No network calls.
// All calculations happen in the browser.
(function () {
  'use strict';

  var TABLE = {
    1: 15263,
    2: 19001,
    3: 23360,
    4: 28362,
    5: 32168,
    6: 36280,
    7: 40392
  };
  var EXTRA_PER_PERSON = 4112;
  var MIN_SIZE = 1;
  var MAX_SIZE = 20;

  function fundsForFamily(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 1) return 0;
    if (n <= 7) return TABLE[n];
    return 40392 + (n - 7) * EXTRA_PER_PERSON;
  }

  var POF = { fundsForFamily: fundsForFamily };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = POF;
  } else if (typeof window !== 'undefined') {
    window.POF = POF;
  }

  function formatCAD(n) {
    return '$' + n.toLocaleString('en-CA');
  }

  function render() {
    var input = document.getElementById('pof-family-size');
    var n = parseInt(input.value, 10);
    if (isNaN(n)) {
      document.getElementById('pof-result-amount').textContent = '-';
      document.getElementById('pof-result-text').textContent = 'Enter your family size, from 1 to 20, to see the amount you need.';
      document.getElementById('pof-bd-size').textContent = '-';
      document.getElementById('pof-bd-amount').textContent = '-';
      document.getElementById('pof-bd-extra').textContent = '-';
      return;
    }
    if (n < MIN_SIZE) n = MIN_SIZE;
    if (n > MAX_SIZE) n = MAX_SIZE;
    input.value = n;
    var amount = fundsForFamily(n);
    document.getElementById('pof-result-amount').textContent = formatCAD(amount);
    document.getElementById('pof-result-text').textContent = 'For a family of ' + n + ' you need ' + formatCAD(amount) + ' CAD.';
    document.getElementById('pof-bd-size').textContent = String(n);
    document.getElementById('pof-bd-amount').textContent = formatCAD(amount) + ' CAD';
    document.getElementById('pof-bd-extra').textContent = n > 7 ? String(n - 7) + ' (at $4,112 each)' : 'None';
    var buttons = document.querySelectorAll('#pof-quick-select [data-pof-size]');
    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(parseInt(btn.getAttribute('data-pof-size'), 10) === n));
    });
  }

  // DOM wiring only runs in the browser; under Node the pure function above
  // is exported for testing and no DOM code executes.
  if (typeof document !== 'undefined') {
    document.getElementById('pof-family-size').addEventListener('input', render);
    document.getElementById('pof-family-size').addEventListener('change', render);
    document.getElementById('pof-quick-select').addEventListener('click', function (event) {
      var btn = event.target.closest('[data-pof-size]');
      if (!btn) return;
      document.getElementById('pof-family-size').value = btn.getAttribute('data-pof-size');
      render();
    });

    render();
  }
})();
