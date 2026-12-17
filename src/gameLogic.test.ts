import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkMatchWinner,
  classifyShotType,
  consumeDashStamina,
  evaluateShuttleLanding,
  isDeuceState,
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

test('checks 15-point match winner and deuce rules accurately', () => {
  assert.equal(checkMatchWinner(14, 10), null);
  assert.equal(checkMatchWinner(15, 11), 'player');
  assert.equal(checkMatchWinner(12, 15), 'bot');
  // Deuce at 14-14 requires 2-point lead up to cap 21
  assert.equal(isDeuceState(14, 14), true);
  assert.equal(checkMatchWinner(15, 14), null);
  assert.equal(checkMatchWinner(16, 14), 'player');
  assert.equal(checkMatchWinner(20, 21), 'bot');
});

test('classifies clear, drop, drive, smash, and power_smash shots', () => {
  assert.equal(
    classifyShotType({
      grounded: true,
      shuttleY: 360,
      netTopY: 328,
      holdingDown: false,
      movingForward: false,
      powerMeter: 40,
    }),
    'clear'
  );
  assert.equal(
    classifyShotType({
      grounded: true,
      shuttleY: 360,
      netTopY: 328,
      holdingDown: true,
      movingForward: false,
      powerMeter: 40,
    }),
    'drop'
  );
  assert.equal(
    classifyShotType({
      grounded: true,
      shuttleY: 340,
      netTopY: 328,
      holdingDown: false,
      movingForward: true,
      powerMeter: 40,
    }),
    'drive'
  );
  assert.equal(
    classifyShotType({
      grounded: false,
      shuttleY: 300,
      netTopY: 328,
      holdingDown: false,
      movingForward: false,
      powerMeter: 50,
    }),
    'smash'
  );
  assert.equal(
    classifyShotType({
      grounded: false,
      shuttleY: 300,
      netTopY: 328,
      holdingDown: false,
      movingForward: false,
      powerMeter: 100,
    }),
    'power_smash'
  );
});

test('dash stamina check enforces minimum stamina cost', () => {
  assert.deepEqual(consumeDashStamina(50), { allowed: true, stamina: 22 });
  assert.deepEqual(consumeDashStamina(20), { allowed: false, stamina: 20 });
});

test('shuttle aerodynamic drag slows horizontal speed while gravity pulls down', () => {
  const next = stepShuttleState({ x: 200, y: 200, vx: 600, vy: -200 }, 0.016);
  assert.ok(next.vx < 600);
  assert.ok(next.x > 200);
  assert.ok(next.vy > -200);
});
