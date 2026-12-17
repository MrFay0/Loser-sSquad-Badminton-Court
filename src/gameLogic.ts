export type Side = 'player' | 'bot';

export interface CourtBounds {
  leftLineX: number;
  netX: number;
  rightLineX: number;
}

export interface LandingResult {
  scorer: Side;
  reason: 'in' | 'out';
}

export const MATCH_TARGET_POINTS = 15;

export function evaluateShuttleLanding(
  x: number,
  lastHitter: Side,
  bounds: CourtBounds
): LandingResult {
  const inLeftCourt = x >= bounds.leftLineX && x < bounds.netX;
  const inRightCourt = x > bounds.netX && x <= bounds.rightLineX;

  if (inLeftCourt) {
    // Landed inside player's side -> bot scores (even if player accidentally hit own side)
    return { scorer: 'bot', reason: lastHitter === 'bot' ? 'in' : 'out' };
  }
  if (inRightCourt) {
    // Landed inside bot's side -> player scores
    return { scorer: 'player', reason: lastHitter === 'player' ? 'in' : 'out' };
  }
  // Landed outside court boundary lines -> point goes to the opposite side of lastHitter
  return {
    scorer: lastHitter === 'player' ? 'bot' : 'player',
    reason: 'out',
  };
}

export function checkMatchWinner(
  playerScore: number,
  botScore: number,
  target = MATCH_TARGET_POINTS
): Side | null {
  if (playerScore >= target && playerScore > botScore) return 'player';
  if (botScore >= target && botScore > playerScore) return 'bot';
  return null;
}

export function stepShuttleState(
  state: { x: number; y: number; vx: number; vy: number },
  dt: number,
  gravity = 880,
  drag = 1.45
): { x: number; y: number; vx: number; vy: number } {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const damping = Math.exp(-drag * clampedDt);
  const vx = state.vx * damping;
  const vy = state.vy * damping + gravity * clampedDt;
  return {
    x: state.x + vx * clampedDt,
    y: state.y + vy * clampedDt,
    vx,
    vy,
  };
}
