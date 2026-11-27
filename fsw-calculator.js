// FSW 67-point selection grid calculator: IRCC Federal Skilled Worker Program.
// Sources: IRCC Federal Skilled Worker Program page
// (canada.ca .../express-entry/eligibility/federal-skilled-workers.html, re-checked
// live 27 Nov 2026) and IRPR s.78 for education points (verified 26 Nov 2026 from
// laws-lois.justice.gc.ca). Pure functions, no DOM access.
// Works in the browser and under Node for testing.
(function (global) {
  'use strict';

  // Education points, IRPR s.78(1): highest credential only, except the
  // two-or-more-credentials row which needs an assessment for each credential.
  var EDUCATION_POINTS = {
    secondary: 5,       // secondary school credential
    one_year: 15,       // 1-year post-secondary program credential
    two_year: 19,       // 2-year post-secondary program credential
    three_year: 21,     // post-secondary program credential of 3 years or longer
    two_or_more: 22,    // 2 or more post-secondary credentials, one 3+ years
    master: 23,         // master's level or entry-to-practice professional degree
    phd: 25             // doctoral level
  };

  // First official language: 6 points per ability at CLB 9+, 5 at CLB 8, 4 at CLB 7.
  // Below CLB 7 in any ability the applicant is not eligible for FSW at all.
  function firstLangAbilityPoints(clb) {
    if (clb >= 9) return 6;
    if (clb === 8) return 5;
    if (clb === 7) return 4;
    return 0;
  }

  // Skilled work experience: 1 year 9, 2-3 years 11, 4-5 years 13, 6+ years 15.
  function workPoints(years) {
    var y = parseInt(years, 10);
    if (isNaN(y) || y < 1) return 0;
    if (y >= 6) return 15;
    if (y >= 4) return 13;
    if (y >= 2) return 11;
    return 9;
  }

  // Age on the day IRCC receives the application: 18-35 scores 12, then
  // one point less per year, 0 at 47 and older, 0 under 18.
  function agePoints(age) {
    var a = parseInt(age, 10);
    if (isNaN(a) || a < 18) return 0;
    if (a <= 35) return 12;
    if (a >= 47) return 0;
    return 12 - (a - 35); // 36 -> 11, 37 -> 10, ... 46 -> 1
  }

  function clampClb(v) {
    var n = parseInt(v, 10);
    if (isNaN(n)) return 0;
    if (n < 0) return 0;
    if (n > 10) return 10;
    return n;
  }

  // input:
  //   firstLangCLB: [listening, reading, writing, speaking] CLB levels 0-10
  //   secondLangCLB: same, or null when there is no second official language
  //   education: key of EDUCATION_POINTS
  //   workYears: years of skilled work experience (0, 1, 2, 3, 4, 5, 6 for 6+)
  //   age: age in years
  //   arrangedEmployment: true when a qualifying job offer of at least 1 year exists
  //   adaptability: { spouseLangCLB4, ownStudy, spouseStudy, ownWork, spouseWork,
  //     arranged, relative } booleans. Combined adaptability is capped at 10.
  // Returns { total, pass, languageMinMet, factors: {...}, detail: {...} }.
  // pass means 67 or higher on the grid. languageMinMet is the hard FSW minimum
  // (CLB/NCLC 7 in all four abilities); without it the grid does not apply.
  // The grid score assumes the other program minimums (1 year skilled work,
  // ECA for foreign education, proof of funds) are met; they are checked
  // separately by the eligibility checker.
  function calculateFSW(input) {
    input = input || {};
    var first = (input.firstLangCLB || [0, 0, 0, 0]).map(clampClb);
    var languageMinMet = first.every(function (c) { return c >= 7; });
    var firstLangPts = first.reduce(function (s, c) { return s + firstLangAbilityPoints(c); }, 0);
    var secondPts = 0;
    if (input.secondLangCLB) {
      var second = input.secondLangCLB.map(clampClb);
      if (second.every(function (c) { return c >= 5; })) secondPts = 4;
    }
    var languagePts = firstLangPts + secondPts;
    var eduPts = EDUCATION_POINTS[input.education] || 0;
    var workPts = workPoints(input.workYears);
    var agePts = agePoints(input.age);
    var arrangedPts = input.arrangedEmployment ? 10 : 0;
    var a = input.adaptability || {};
    // The arranged-employment adaptability element only counts when arranged
    // employment points were actually earned.
    var adaptRaw =
      (a.spouseLangCLB4 ? 5 : 0) +
      (a.ownStudy ? 5 : 0) +
      (a.spouseStudy ? 5 : 0) +
      (a.ownWork ? 10 : 0) +
      (a.spouseWork ? 5 : 0) +
      (input.arrangedEmployment && a.arranged ? 5 : 0) +
      (a.relative ? 5 : 0);
    var adaptPts = Math.min(10, adaptRaw);
    var total = languagePts + eduPts + workPts + agePts + arrangedPts + adaptPts;
    return {
      total: total,
      pass: total >= 67,
      languageMinMet: languageMinMet,
      factors: {
        language: languagePts,
        education: eduPts,
        work: workPts,
        age: agePts,
        arranged: arrangedPts,
        adaptability: adaptPts
      },
      detail: {
        firstLanguage: firstLangPts,
        secondLanguage: secondPts,
        adaptabilityRaw: adaptRaw
      }
    };
  }

  var FSW = {
    calculateFSW: calculateFSW,
    EDUCATION_POINTS: EDUCATION_POINTS,
    firstLangAbilityPoints: firstLangAbilityPoints,
    workPoints: workPoints,
    agePoints: agePoints,
    PASS_MARK: 67,
    MAX_SCORE: 100
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FSW;
  } else {
    global.FSW = FSW;
  }
})(typeof window !== 'undefined' ? window : this);
