require('./helpers');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { dateKey, parseLocalDate, toStoredDate } = require('../utils/dateUtils');
const { clean } = require('../middleware/sanitize');
const SafeJSONParser = require('../utils/jsonParser');

test('process timezone is pinned (default Asia/Kolkata)', () => {
  assert.equal(process.env.TZ, process.env.APP_TIMEZONE || 'Asia/Kolkata');
});

test('dateKey uses the local calendar day, not UTC', () => {
  // 00:30 IST on 6 Dec is still 5 Dec in UTC; the old toISOString() approach got this wrong.
  const d = new Date(2026, 11, 6, 0, 30);
  assert.equal(dateKey(d), '2026-12-06');
});

test('parseLocalDate treats YYYY-MM-DD as that local day', () => {
  const d = parseLocalDate('2026-12-05');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 5);
  assert.equal(d.getHours(), 0);
  assert.equal(parseLocalDate('garbage'), null);
});

test('toStoredDate: date-only -> local noon; empty -> now', () => {
  assert.equal(toStoredDate('2026-12-05').getHours(), 12);
  assert.ok(Math.abs(toStoredDate(undefined) - new Date()) < 2000);
});

test('sanitize strips $ keys, dotted keys, control chars and caps length', () => {
  const out = clean({ a: 'x\u0000y', $ne: 1, 'b.c': 2, __proto__: { z: 1 }, n: { $gt: 5, ok: 'z'.repeat(50) } }, 10);
  assert.deepEqual(Object.keys(out).sort(), ['a', 'n']);
  assert.equal(out.a, 'xy');
  assert.deepEqual(Object.keys(out.n), ['ok']);
  assert.equal(out.n.ok.length, 10);
});

test('SafeJSONParser recovers JSON from fenced / noisy model output', () => {
  const parsed = SafeJSONParser.extractJSON('Sure!\n```json\n{"weeklyPlan":[{"day":1}],}\n```');
  assert.equal(parsed.weeklyPlan[0].day, 1);
});
