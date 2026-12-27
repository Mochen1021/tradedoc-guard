'use strict';

var assert = require('assert');
var Cases = require('../js/cases.js');
var RuleEngine = require('../js/ruleEngine.js');
var ExportTools = require('../js/exportTools.js');

var passed = 0;
var failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log('  PASS  ' + name);
    passed += 1;
  } catch (err) {
    console.error('  FAIL  ' + name + ' -> ' + err.message);
    failed += 1;
  }
}

function getFinding(res, id) {
  return res.findings.find(function (f) { return f.id === id; });
}

console.log('\n1. Built-in cases and baseline compliance');
test('3 discrepancy cases + 1 clean baseline case exist', function () {
  assert.strictEqual(Cases.CASES.length, 3);
  assert.ok(Cases.CLEAN_BASELINE_CASE && Cases.CLEAN_BASELINE_CASE.meta);
});

test('CLEAN_BASELINE_CASE passes all 16 rules with score 100', function () {
  var res = RuleEngine.audit(Cases.CLEAN_BASELINE_CASE, { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  assert.strictEqual(res.summary.totalRules, 16);
  assert.strictEqual(res.summary.highCount, 0);
  assert.strictEqual(res.summary.mediumCount, 0);
  assert.strictEqual(res.score, 100);
  assert.strictEqual(res.status, 'pass');
});

console.log('\n2. Case 1: L/C General Trade discrepancy detection');
test('Case 1 flags L/C late shipment, freight terms, weight inversion, CI arithmetic, and port mismatch', function () {
  var res = RuleEngine.audit(Cases.CASES[0], { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  assert.strictEqual(res.status, 'reject');
  assert.strictEqual(getFinding(res, 'R01_CI_ARITHMETIC').severity, 'high');
  assert.strictEqual(getFinding(res, 'R03_WEIGHT_LOGIC').severity, 'high');
  assert.strictEqual(getFinding(res, 'R06_FREIGHT_TERMS_MATCH').severity, 'high');
  assert.strictEqual(getFinding(res, 'R08_DECLARED_TOTAL_MATCH').severity, 'high');
  assert.strictEqual(getFinding(res, 'R14_LC_DATES_AND_AMOUNT').severity, 'high');
  assert.ok(res.fieldAlerts['pl.grossWeightKg'] === 'high');
  assert.ok(res.fieldAlerts['bl.freightTerms'] === 'high');
});

console.log('\n3. Case 2: 9710 B2B battery rebate drop + three-flow audit');
test('Case 2 flags 8507 battery rebate cap, VAT product name mismatch, funds gap, 9710 order mismatch, and FOB freight', function () {
  var res = RuleEngine.audit(Cases.CASES[1], { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  assert.strictEqual(res.status, 'reject');
  assert.strictEqual(getFinding(res, 'R07_CIF_DECOMPOSITION').severity, 'high');
  assert.strictEqual(getFinding(res, 'R09_HS_CODE_AND_REBATE_POLICY').severity, 'high');
  assert.strictEqual(getFinding(res, 'R10_PRODUCT_NAME_VAT_MATCH').severity, 'high');
  assert.strictEqual(getFinding(res, 'R13_THREE_FLOW_FUNDS').severity, 'high');
  assert.strictEqual(getFinding(res, 'R16_9710_CODE_AND_ORDER').severity, 'high');
});

console.log('\n4. Case 3: 9810 Overseas Warehouse compliance');
test('Case 3 flags missing warehouse code, quantity mismatch, packages/CBM mismatch, VAT arithmetic, and 9810 reconciliation', function () {
  var res = RuleEngine.audit(Cases.CASES[2], { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  assert.strictEqual(res.status, 'reject');
  assert.strictEqual(getFinding(res, 'R02_QTY_CONSISTENCY').severity, 'high');
  assert.strictEqual(getFinding(res, 'R04_PACKAGES_VOLUME').severity, 'medium');
  assert.strictEqual(getFinding(res, 'R11_VAT_INVOICE_ARITHMETIC').severity, 'high');
  assert.strictEqual(getFinding(res, 'R15_9810_WAREHOUSE_COMPLIANCE').severity, 'high');
});

console.log('\n5. Auto-fix round-trip verification');
Cases.CASES.forEach(function (c) {
  test('autoFixBundle brings ' + c.meta.id + ' cleanly to 100 / pass', function () {
    var fixed = RuleEngine.autoFixBundle(c, { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
    var res = RuleEngine.audit(fixed, { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
    assert.strictEqual(res.summary.highCount, 0, 'expected 0 high issues, got ' + res.summary.highCount);
    assert.strictEqual(res.summary.mediumCount, 0, 'expected 0 medium issues, got ' + res.summary.mediumCount);
    assert.strictEqual(res.score, 100, 'expected score 100, got ' + res.score);
    assert.strictEqual(res.status, 'pass');
  });
});

console.log('\n6. Policy watchlist & edge cases');
test('2026 valid battery rebate (6%) still emits low 2027 drop heads-up', function () {
  var b = RuleEngine.autoFixBundle(Cases.CASES[1], { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  b.vatInvoice.rebateRate = 0.06;
  var res = RuleEngine.audit(b, { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  assert.strictEqual(getFinding(res, 'R09_HS_CODE_AND_REBATE_POLICY').severity, 'low');
});

test('PV module HS 8541 with 9% rebate is rejected under 2026 0% cap', function () {
  var b = JSON.parse(JSON.stringify(Cases.CLEAN_BASELINE_CASE));
  b.ci.hsCode = '8541430000';
  b.customs.hsCode = '8541430000';
  b.vatInvoice.rebateRate = 0.09;
  var res = RuleEngine.audit(b, { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  assert.strictEqual(getFinding(res, 'R09_HS_CODE_AND_REBATE_POLICY').severity, 'high');
});

test('Empty/malformed input does not throw and returns finite audit result', function () {
  var res = RuleEngine.audit(null);
  assert.strictEqual(res.summary.totalRules, 16);
  assert.ok(isFinite(res.score));
});

console.log('\n7. ExportTools parsing, HTML report, and amendment emails');
test('parseImportedFileText parses JSON bundle and flat CSV cleanly', function () {
  var jsonRes = ExportTools.parseImportedFileText(JSON.stringify(Cases.CLEAN_BASELINE_CASE), 'sample.json');
  assert.strictEqual(jsonRes.ok, true);
  assert.strictEqual(jsonRes.bundle.ci.quantity, Cases.CLEAN_BASELINE_CASE.ci.quantity);

  var csvText = 'doc,field,value\nci,quantity,500\nci,unitPrice,20\nci,totalAmount,10000\ncustoms,customsCode,9710\n';
  var csvRes = ExportTools.parseImportedFileText(csvText, 'custom.csv');
  assert.strictEqual(csvRes.ok, true);
  assert.strictEqual(Number(csvRes.bundle.ci.quantity), 500);
});

test('buildAuditReportHtml and generateAmendmentEmails produce non-empty safe output', function () {
  var res = RuleEngine.audit(Cases.CASES[0], { policyWatchlist: Cases.HS_POLICY_WATCHLIST });
  var html = ExportTools.buildAuditReportHtml(Cases.CASES[0], res);
  assert.ok(typeof html === 'string' && html.length > 300);
  var emails = ExportTools.generateAmendmentEmails(Cases.CASES[0], res);
  assert.ok(emails.forwarderAmend && emails.forwarderAmend.body.length > 50);
  assert.ok(emails.supplierVatFix && emails.supplierVatFix.body.length > 50);
  assert.ok(emails.buyerLcOrPayFix && emails.buyerLcOrPayFix.body.length > 50);
});

console.log('\n----------------------------------------------------------------');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) {
  console.error('SOME TESTS FAILED');
  process.exit(1);
} else {
  console.log('ALL TESTS PASSED');
  process.exit(0);
}
