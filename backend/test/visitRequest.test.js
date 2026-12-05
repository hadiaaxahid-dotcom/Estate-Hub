const test = require('node:test');
const assert = require('node:assert/strict');
const { parseFutureVisitDate } = require('../utils/visitRequest');

const now = new Date('2026-01-01T10:00:00.000Z').getTime();

test('accepts a future visit date', () => {
  assert.equal(
    parseFutureVisitDate('2026-01-01T12:00:00.000Z', now).toISOString(),
    '2026-01-01T12:00:00.000Z'
  );
});

test('rejects missing, invalid, and past visit dates', () => {
  assert.equal(parseFutureVisitDate('', now), null);
  assert.equal(parseFutureVisitDate('not-a-date', now), null);
  assert.equal(parseFutureVisitDate('2026-01-01T10:00:00.000Z', now), null);
});
