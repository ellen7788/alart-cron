import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BREAKS,
  formatDuration,
  getUpcomingBreaks,
  nextDueAt,
} from './schedule.js';

test('defines the requested eye and movement break cadences', () => {
  assert.equal(BREAKS.eye.intervalMs, 20 * 60 * 1000);
  assert.equal(BREAKS.eye.durationMs, 20 * 1000);
  assert.equal(BREAKS.eye.distanceMeters, 6);

  assert.equal(BREAKS.movement.intervalMs, 30 * 60 * 1000);
  assert.equal(BREAKS.movement.durationMs, 150 * 1000);
});

test('calculates the next due time from the app start and interval', () => {
  const startedAt = Date.UTC(2026, 5, 22, 12, 0, 0);

  assert.equal(
    nextDueAt(startedAt, startedAt + 19 * 60 * 1000, BREAKS.eye.intervalMs),
    startedAt + 20 * 60 * 1000,
  );

  assert.equal(
    nextDueAt(startedAt, startedAt + 20 * 60 * 1000, BREAKS.eye.intervalMs),
    startedAt + 40 * 60 * 1000,
  );
});

test('returns upcoming breaks ordered by time and then priority', () => {
  const startedAt = Date.UTC(2026, 5, 22, 12, 0, 0);
  const now = startedAt + 10 * 60 * 1000;

  assert.deepEqual(
    getUpcomingBreaks({ startedAt, now, count: 3 }).map((item) => ({
      type: item.type,
      dueInMs: item.dueAt - now,
    })),
    [
      { type: 'eye', dueInMs: 10 * 60 * 1000 },
      { type: 'movement', dueInMs: 20 * 60 * 1000 },
      { type: 'eye', dueInMs: 30 * 60 * 1000 },
    ],
  );
});

test('formats durations for countdown labels', () => {
  assert.equal(formatDuration(20 * 1000), '0:20');
  assert.equal(formatDuration(150 * 1000), '2:30');
  assert.equal(formatDuration(20 * 60 * 1000), '20:00');
});
