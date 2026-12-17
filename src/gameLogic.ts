export type Side = 'player' | 'bot';
export type ShotType = 'clear' | 'drop' | 'drive' | 'smash' | 'power_smash';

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
export const MATCH_DEUCE_CAP = 21;
export const MAX_STAMINA = 100;
export const MAX_POWER = 100;
export const DASH_STAMINA_COST = 28;

export function evaluateShuttleLanding(
  x: number,
  lastHitter: Side,
  bounds: CourtBounds
): LandingResult {
  const inLeftCourt = x >= bounds.leftLineX && x < bounds.netX;
  const inRightCourt = x > bounds.netX && x <= bounds.rightLineX;

  if (inLeftCourt) {
    return { scorer: 'bot', reason: lastHitter === 'bot' ? 'in' : 'out' };
  }
  if (inRightCourt) {
    return { scorer: 'player', reason: lastHitter === 'player' ? 'in' : 'out' };
  }
  return {
    scorer: lastHitter === 'player' ? 'bot' : 'player',
    reason: 'out',
  };
}

export function checkMatchWinner(
  playerScore: number,
  botScore: number,
  target = MATCH_TARGET_POINTS,
  cap = MATCH_DEUCE_CAP
): Side | null {
  if (playerScore >= cap && playerScore > botScore) return 'player';
  if (botScore >= cap && botScore > playerScore) return 'bot';
  if (playerScore >= target && playerScore - botScore >= 2) return 'player';
  if (botScore >= target && botScore - playerScore >= 2) return 'bot';
  return null;
}

export function isDeuceState(
  playerScore: number,
  botScore: number,
  target = MATCH_TARGET_POINTS
): boolean {
  return playerScore >= target - 1 && botScore >= target - 1 && Math.abs(playerScore - botScore) < 2;
}

export function classifyShotType(params: {
  grounded: boolean;
  shuttleY: number;
  netTopY: number;
  holdingDown: boolean;
  movingForward: boolean;
  powerMeter: number;
}): ShotType {
  const { grounded, shuttleY, netTopY, holdingDown, movingForward, powerMeter } = params;
  const aboveNet = !grounded && shuttleY < netTopY + 26;
  if (powerMeter >= MAX_POWER && (aboveNet || !grounded)) {
    return 'power_smash';
  }
  if (aboveNet) {
    return 'smash';
  }
  if (holdingDown) {
    return 'drop';
  }
  if (movingForward && shuttleY > netTopY - 35) {
    return 'drive';
  }
  return 'clear';
}

export function consumeDashStamina(currentStamina: number, cost = DASH_STAMINA_COST): {
  allowed: boolean;
  stamina: number;
} {
  if (currentStamina < cost) {
    return { allowed: false, stamina: currentStamina };
  }
  return { allowed: true, stamina: Math.max(0, currentStamina - cost) };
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
