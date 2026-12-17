import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT_RULES } from './courtRules';
import { PRE_MATCH_CHECKLIST } from './courtZones';

test('pre-match checklist items reference valid official court rules', () => {
  assert.equal(PRE_MATCH_CHECKLIST.length, 5);
  const validIds = new Set(COURT_RULES.map((r) => r.id));
  for (const item of PRE_MATCH_CHECKLIST) {
    assert.equal(validIds.has(item.ruleId), true, `invalid ruleId ${item.ruleId}`);
    assert.ok(item.label.bn.length > 0);
    assert.ok(item.label.en.length > 0);
  }
});
