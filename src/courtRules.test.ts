import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COURT_FAQS,
  COURT_RULES,
  COURT_SECTIONS,
  filterFaqs,
  filterRules,
  toLocaleNumber,
} from './courtRules';

test('contains exact 14 rules across 4 sections', () => {
  assert.equal(COURT_SECTIONS.length, 4);
  assert.equal(COURT_RULES.length, 14);
  assert.deepEqual(
    COURT_RULES.map((r) => r.id),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
  );
});

test('section counts match 5, 4, 2, 3', () => {
  assert.equal(filterRules(COURT_RULES, 'fees', '').length, 5);
  assert.equal(filterRules(COURT_RULES, 'conduct', '').length, 4);
  assert.equal(filterRules(COURT_RULES, 'age-curfew', '').length, 2);
  assert.equal(filterRules(COURT_RULES, 'care-belongings', '').length, 3);
});

test('bilingual keyword search filters accurately', () => {
  const feeMatch = filterRules(COURT_RULES, 'all', '৫০০');
  assert.equal(feeMatch.length, 1);
  assert.equal(feeMatch[0]?.id, 1);

  const curfewMatch = filterRules(COURT_RULES, 'all', '10:00');
  assert.equal(curfewMatch.length, 1);
  assert.equal(curfewMatch[0]?.id, 11);

  const emptyMatch = filterRules(COURT_RULES, 'all', 'xyznonexistent');
  assert.equal(emptyMatch.length, 0);
});

test('formats numbers in Bangla and English with optional zero padding', () => {
  assert.equal(toLocaleNumber(1, 'bn', 2), '০১');
  assert.equal(toLocaleNumber(14, 'bn', 2), '১৪');
  assert.equal(toLocaleNumber(5, 'en', 2), '05');
  assert.equal(toLocaleNumber(14, 'en', 1), '14');
});

test('FAQ section covers court reservations and tournament schedules', () => {
  assert.ok(COURT_FAQS.length >= 6);
  assert.ok(filterFaqs(COURT_FAQS, 'reservations').length >= 2);
  assert.ok(filterFaqs(COURT_FAQS, 'tournaments').length >= 2);
  assert.equal(filterFaqs(COURT_FAQS, 'all').length, COURT_FAQS.length);
});


