// js/heat.js: submission counts → heatmap days and the current streak.
import test from 'node:test';
import assert from 'node:assert/strict';

const { heatDays, streak } = await import('../js/heat.js');
const today = new Date(2026, 11, 19);

test('a year of days ending today, with levels from counts', () => {
  const days = heatDays({ '2026-12-19': 1, '2026-12-18': 4, '2026-12-17': 12 }, today);
  assert.equal(days.length, 365);
  assert.deepEqual(days.at(-1), { date: '2026-12-19', level: 1 });
  assert.equal(days.at(-2).level, 2);
  assert.equal(days.at(-3).level, 4);
  assert.equal(days[0].date, '2025-12-20');
});

test('the streak forgives an empty today but not an empty yesterday', () => {
  assert.equal(streak(heatDays({ '2026-12-18': 1, '2026-12-17': 1 }, today)), 2);
  assert.equal(streak(heatDays({ '2026-12-19': 1, '2026-12-17': 1 }, today)), 1);
  assert.equal(streak(heatDays({}, today)), 0);
});
