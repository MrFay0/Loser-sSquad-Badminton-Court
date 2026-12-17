import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkMatchWinner,
  evaluateShuttleLanding,
  stepShuttleState,
} from './gameLogic';

const BOUNDS = { leftLineX: 60, netX: 450, rightLineX: 840 };

test('evaluates IN and OUT court landings accurately', () => {
  assert.deepEqual(evaluateShuttleLanding(620, 'player', BOUNDS), {
    scorer: 'player',
    reason: 'in',
  });
  assert.deepEqual(evaluateShuttleLanding(875, 'player', BOUNDS), {
    scorer: 'bot',
    reason: 'out',
  });
  assert.deepEqual(evaluateShuttleLanding(250, 'bot', BOUNDS), {
    scorer: 'bot',
    reason: 'in',
  });
  assert.deepEqual(evaluateShuttleLanding(25, 'bot', BOUNDS), {
    scorer: 'player',
    reason: 'out',
  });
});

test('checks 15-point match winner accurately', () => {
  assert.equal(checkMatchWinner(14, 10), null);
  assert.equal(checkMatchWinner(15, 11), 'player');
  assert.equal(checkMatchWinner(12, 15), 'bot');
});

test('shuttle aerodynamic drag slows horizontal speed while gravity pulls down', () => {
  const next = stepShuttleState({ x: 200, y: 200, vx: 600, vy: -200 }, 0.016);
  assert.ok(next.vx < 600);
  assert.ok(next.x > 200);
  assert.ok(next.vy > -200);
});
