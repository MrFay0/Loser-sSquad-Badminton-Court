import {
  EquippedLoadout,
  createDefaultEquipped,
  getEquipmentPerks,
} from './catalog';

export type Side = 'p1' | 'p2';
export type ShotType = 'clear' | 'drop' | 'drive' | 'smash' | 'power_smash';
export type BotDifficulty = 'easy' | 'medium' | 'hard';
export type MatchPhase = 'countdown' | 'serve' | 'rally' | 'point' | 'over';

export type HitIntent = 'auto' | 'clear' | 'drop' | 'drive' | 'smash';

export interface PlayerInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  moveX?: number; // -1..1 analog joystick horizontal axis
  hitJustPressed: boolean;
  hitType?: HitIntent;
  dashJustPressed: boolean;
}

export interface FighterState {
  side: Side;
  playerId: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  stamina: number;
  power: number;
  dashTimer: number;
  dashCooldown: number;
  swingTimer: number;
  swingActiveTimer: number;
  swingCooldown: number;
  hitBufferTimer: number;
  jumpBufferTimer: number;
  swingIntent: HitIntent;
  swingKind: ShotType;
  facing: 1 | -1;
  hitFlash: number;
  squashX: number;
  squashY: number;
  runDist: number;
  smashes: number;
  perfectHits: number;
  equipped: EquippedLoadout;
}

export interface ShuttleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  lastHitter: Side;
  shotType: ShotType;
  isPower: boolean;
  netCooldown?: number;
  trail: Array<{ x: number; y: number; power: boolean }>;
}

export interface MatchWorldEvent {
  type: 'hit' | 'jump' | 'dash' | 'score' | 'net_cord' | 'match_over';
  side?: Side;
  shotType?: ShotType;
  perfect?: boolean;
  x?: number;
  y?: number;
  reason?: 'in' | 'out';
  winner?: Side;
}

export interface MatchSimulation {
  phase: MatchPhase;
  mode: 'solo' | 'pvp';
  botDifficulty: BotDifficulty;
  p1Score: number;
  p2Score: number;
  serving: Side;
  rallyCount: number;
  bestRally: number;
  netSway: number;
  netSwayVel: number;
  phaseTimer: number;
  hitstop: number;
  shake: number;
  winner: Side | null;
  lastScorer: Side | null;
  lastPointReason: 'in' | 'out' | null;
  bannerText: string;
  bannerColor: string;
  bannerTimer: number;
  landingMark: { x: number; side: Side; reason: 'in' | 'out'; timer: number } | null;
  p1: FighterState;
  p2: FighterState;
  shuttle: ShuttleState;
  botServeWait: number;
  tickCount: number;
}

export const WORLD_W = 1000;
export const WORLD_H = 560;
export const FLOOR_Y = 472;
export const NET_X = 500;
export const NET_TOP_Y = 374;
export const LEFT_LINE_X = 80;
export const RIGHT_LINE_X = 920;
export const MATCH_TARGET = 15;
export const MATCH_CAP = 21;
export const DASH_COST = 22;

export const SHUTTLE_DRAG = 0.85;
export const SHUTTLE_GRAVITY = 780;

export function checkSimulationWinner(p1: number, p2: number): Side | null {
  if (p1 >= MATCH_CAP && p1 > p2) return 'p1';
  if (p2 >= MATCH_CAP && p2 > p1) return 'p2';
  if (p1 >= MATCH_TARGET && p1 - p2 >= 2) return 'p1';
  if (p2 >= MATCH_TARGET && p2 - p1 >= 2) return 'p2';
  return null;
}

export function isSimulationDeuce(p1: number, p2: number): boolean {
  return p1 >= MATCH_TARGET - 1 && p2 >= MATCH_TARGET - 1 && Math.abs(p1 - p2) < 2;
}

export function createFighter(
  side: Side,
  playerId: string,
  name: string,
  equipped?: EquippedLoadout
): FighterState {
  return {
    side,
    playerId,
    name,
    x: side === 'p1' ? 235 : 765,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    grounded: true,
    stamina: 100,
    power: 0,
    dashTimer: 0,
    dashCooldown: 0,
    swingTimer: 0,
    swingActiveTimer: 0,
    swingCooldown: 0,
    hitBufferTimer: 0,
    jumpBufferTimer: 0,
    swingIntent: 'auto',
    swingKind: 'clear',
    facing: side === 'p1' ? 1 : -1,
    hitFlash: 0,
    squashX: 1,
    squashY: 1,
    runDist: 0,
    smashes: 0,
    perfectHits: 0,
    equipped: equipped ? { ...equipped } : createDefaultEquipped(),
  };
}

export function createMatchSimulation(params: {
  mode: 'solo' | 'pvp';
  botDifficulty?: BotDifficulty;
  p1: { playerId: string; name: string; equipped?: EquippedLoadout };
  p2: { playerId: string; name: string; equipped?: EquippedLoadout };
}): MatchSimulation {
  const p1 = createFighter('p1', params.p1.playerId, params.p1.name, params.p1.equipped);
  const p2 = createFighter('p2', params.p2.playerId, params.p2.name, params.p2.equipped);
  return {
    phase: 'serve',
    mode: params.mode,
    botDifficulty: params.botDifficulty ?? 'medium',
    p1Score: 0,
    p2Score: 0,
    serving: 'p1',
    rallyCount: 0,
    bestRally: 0,
    netSway: 0,
    netSwayVel: 0,
    phaseTimer: 0,
    hitstop: 0,
    shake: 0,
    winner: null,
    lastScorer: null,
    lastPointReason: null,
    bannerText: '',
    bannerColor: '#34d399',
    bannerTimer: 0,
    landingMark: null,
    p1,
    p2,
    shuttle: {
      x: p1.x + 28,
      y: p1.y - 46,
      vx: 0,
      vy: 0,
      rot: -0.5,
      lastHitter: 'p1',
      shotType: 'clear',
      isPower: false,
      netCooldown: 0,
      trail: [],
    },
    botServeWait: 0.75,
    tickCount: 0,
  };
}

export function resetPointPositions(sim: MatchSimulation, server: Side): void {
  sim.serving = server;
  sim.rallyCount = 0;

  for (const f of [sim.p1, sim.p2]) {
    f.x = f.side === 'p1' ? 235 : 765;
    f.y = FLOOR_Y;
    f.vx = 0;
    f.vy = 0;
    f.grounded = true;
    f.dashTimer = 0;
    f.swingTimer = 0;
    f.swingActiveTimer = 0;
    f.swingCooldown = 0;
    f.hitBufferTimer = 0;
    f.jumpBufferTimer = 0;
    f.swingIntent = 'auto';
    f.stamina = Math.min(100, Math.max(f.stamina, 82));
  }

  const serverFighter = server === 'p1' ? sim.p1 : sim.p2;
  const dir = server === 'p1' ? 1 : -1;
  sim.shuttle.x = serverFighter.x + dir * 28;
  sim.shuttle.y = serverFighter.y - 46;
  sim.shuttle.vx = 0;
  sim.shuttle.vy = 0;
  sim.shuttle.rot = server === 'p1' ? -0.5 : Math.PI + 0.5;
  sim.shuttle.lastHitter = server;
  sim.shuttle.shotType = 'clear';
  sim.shuttle.isPower = false;
  sim.shuttle.netCooldown = 0;
  sim.shuttle.trail = [];
  sim.phase = 'serve';
  sim.botServeWait = 0.75;
}

/**
 * Closed-form projectile solver under exponential air drag (-k*v) + constant gravity (g)
 * so shots fired from anywhere in the player's half-court arc cleanly over the net
 * and land near the intended target zone in the opponent's court.
 */
function solveShotVelocity(
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  flightTime: number,
  minNetClearance: number
): { vx: number; vy: number } {
  const k = SHUTTLE_DRAG;
  const g = SHUTTLE_GRAVITY;
  let T = Math.max(0.22, flightTime);

  for (let attempt = 0; attempt < 6; attempt++) {
    const D = (1 - Math.exp(-k * T)) / k;
    const vx = (targetX - startX) / D;
    const vy = (targetY - startY - (g / k) * T) / D + g / k;

    // Evaluate height at NET_X if trajectory crosses the net
    const dir = targetX > startX ? 1 : -1;
    if ((dir === 1 && startX < NET_X && targetX > NET_X) || (dir === -1 && startX > NET_X && targetX < NET_X)) {
      const Dnet = (NET_X - startX) / vx;
      const ratio = 1 - k * Dnet;
      if (ratio > 0.01) {
        const tNet = -Math.log(ratio) / k;
        const yAtNet = startY + (vy - g / k) * Dnet + (g / k) * tNet;
        if (yAtNet <= NET_TOP_Y - minNetClearance) {
          return { vx, vy };
        }
      }
      // Give slightly higher arc to clear the net cleanly
      T += 0.14;
      continue;
    }
    return { vx, vy };
  }

  const D = (1 - Math.exp(-k * T)) / k;
  return {
    vx: (targetX - startX) / D,
    vy: (targetY - startY - (g / k) * T) / D + g / k,
  };
}

export function predictShuttleLandingX(shuttle: ShuttleState): number {
  let x = shuttle.x;
  let y = shuttle.y;
  let vx = shuttle.vx;
  let vy = shuttle.vy;
  const dt = 1 / 60;
  const drag = Math.exp(-SHUTTLE_DRAG * dt);
  for (let i = 0; i < 150; i++) {
    vx *= drag;
    vy = vy * drag + SHUTTLE_GRAVITY * dt;
    x += vx * dt;
    y += vy * dt;
    if (x < 24) {
      x = 24;
      vx = Math.abs(vx) * 0.35;
    } else if (x > WORLD_W - 24) {
      x = WORLD_W - 24;
      vx = -Math.abs(vx) * 0.35;
    }
    if (y >= FLOOR_Y - 6) break;
  }
  return Math.max(LEFT_LINE_X - 20, Math.min(RIGHT_LINE_X + 20, x));
}

function launchServe(
  sim: MatchSimulation,
  side: Side,
  input: PlayerInputState,
  events: MatchWorldEvent[]
): void {
  const dir = side === 'p1' ? 1 : -1;
  const fighter = side === 'p1' ? sim.p1 : sim.p2;
  fighter.swingTimer = 0.24;
  fighter.swingCooldown = 0.22;
  fighter.swingActiveTimer = 0;
  fighter.hitBufferTimer = 0;

  let targetX = side === 'p1' ? NET_X + 220 : NET_X - 220;
  let flightTime = 1.02;
  let shotType: ShotType = 'clear';
  const intent = input.hitType ?? fighter.swingIntent ?? 'auto';

  if (intent === 'clear' || (intent === 'auto' && input.up)) {
    // High deep flick serve
    targetX = side === 'p1' ? RIGHT_LINE_X - 55 : LEFT_LINE_X + 55;
    flightTime = 1.32;
    shotType = 'clear';
  } else if (intent === 'drop' || (intent === 'auto' && input.down)) {
    // Tight short serve
    targetX = side === 'p1' ? NET_X + 105 : NET_X - 105;
    flightTime = 0.82;
    shotType = 'drop';
  } else if (intent === 'drive' || (intent === 'auto' && ((dir === 1 && input.right) || (dir === -1 && input.left)))) {
    // Flat quick drive serve
    targetX = side === 'p1' ? NET_X + 265 : NET_X - 265;
    flightTime = 0.78;
    shotType = 'drive';
  } else if (intent === 'smash') {
    // Aggressive fast serve toward back-mid court
    targetX = side === 'p1' ? RIGHT_LINE_X - 85 : LEFT_LINE_X + 85;
    flightTime = 0.86;
    shotType = 'drive';
  }

  const solved = solveShotVelocity(
    sim.shuttle.x,
    sim.shuttle.y,
    targetX,
    FLOOR_Y - 6,
    flightTime,
    26
  );

  sim.shuttle.vx = solved.vx;
  sim.shuttle.vy = solved.vy;
  sim.shuttle.shotType = shotType;
  sim.shuttle.isPower = false;
  sim.shuttle.lastHitter = side;
  sim.rallyCount = 1;
  sim.phase = 'rally';
  fighter.swingKind = shotType;
  events.push({ type: 'hit', side, shotType, x: sim.shuttle.x, y: sim.shuttle.y });
}

function computeShotType(
  fighter: FighterState,
  shuttleX: number,
  shuttleY: number,
  input: PlayerInputState
): ShotType {
  const intent = fighter.swingIntent;
  const distToNet = Math.abs(shuttleX - NET_X);
  const highEnoughForPower =
    (!fighter.grounded && shuttleY < NET_TOP_Y + 65) ||
    (shuttleY < NET_TOP_Y + 28 && distToNet < 340);

  if (intent === 'clear') return 'clear';
  if (intent === 'drop') return 'drop';
  if (intent === 'drive') return 'drive';
  if (intent === 'smash') {
    if (fighter.power >= 100 && highEnoughForPower) {
      return 'power_smash';
    }
    return 'smash';
  }

  const dir = fighter.side === 'p1' ? 1 : -1;
  const movingForward = dir === 1 ? input.right : input.left;
  const highEnoughForSmash =
    (!fighter.grounded && shuttleY < NET_TOP_Y + 42) ||
    (shuttleY < NET_TOP_Y + 12 && distToNet < 300);

  if (fighter.power >= 100 && highEnoughForSmash) {
    return 'power_smash';
  }
  if (highEnoughForSmash && !input.down) {
    return 'smash';
  }
  if (input.down) return 'drop';
  if (movingForward) return 'drive';
  return 'clear';
}

function executeShuttleHit(
  sim: MatchSimulation,
  fighter: FighterState,
  input: PlayerInputState,
  dist: number,
  events: MatchWorldEvent[]
): void {
  const perfect = dist <= 44;
  const shot = computeShotType(fighter, sim.shuttle.x, sim.shuttle.y, input);
  fighter.swingKind = shot;
  fighter.swingActiveTimer = 0;

  const isP1 = fighter.side === 'p1';
  const courtSpread = Math.max(-1, Math.min(1, (fighter.x - (isP1 ? 235 : 765)) / 180));
  const oppFront = isP1 ? NET_X + 95 : NET_X - 95;
  const oppMid = isP1 ? NET_X + 225 : NET_X - 225;
  const oppDeep = isP1 ? RIGHT_LINE_X - 60 : LEFT_LINE_X + 60;

  let targetX = oppDeep;
  let flightTime = 1.24;
  let minClearance = 36;

  if (shot === 'power_smash') {
    targetX = oppMid + (isP1 ? 45 : -45) - courtSpread * (isP1 ? 45 : -45);
    flightTime = 0.27;
    minClearance = 6;
    fighter.power = 0;
    fighter.smashes += 1;
    sim.hitstop = 0.055;
    sim.shake = 0.65;
    sim.bannerText = 'POWER SMASH!';
    sim.bannerColor = '#f59e0b';
    sim.bannerTimer = 0.78;
  } else if (shot === 'smash') {
    targetX = oppMid + (isP1 ? 35 : -35) - courtSpread * (isP1 ? 35 : -35);
    flightTime = !fighter.grounded || sim.shuttle.y < NET_TOP_Y + 12 ? 0.39 : 0.48;
    minClearance = 10;
    fighter.smashes += 1;
    sim.hitstop = 0.032;
    sim.shake = 0.34;
  } else if (shot === 'drop') {
    targetX = oppFront + (isP1 ? 22 : -22) + Math.abs(courtSpread) * (isP1 ? 18 : -18);
    flightTime = 0.78;
    minClearance = 10;
  } else if (shot === 'drive') {
    targetX = oppMid + (isP1 ? 65 : -65);
    flightTime = 0.50;
    minClearance = 12;
  } else {
    // High defensive clear deep into opponent court
    targetX = oppDeep - Math.abs(courtSpread) * (isP1 ? 35 : -35);
    flightTime = 1.30;
    minClearance = 64;
  }

  // Easy/Medium bot fires gentler clears/drops so rallies stay super enjoyable
  if (sim.mode === 'solo' && fighter.side === 'p2') {
    if (sim.botDifficulty === 'easy') {
      flightTime *= 1.18;
    } else if (sim.botDifficulty === 'medium') {
      flightTime *= 1.07;
    }
  }

  const solved = solveShotVelocity(
    sim.shuttle.x,
    sim.shuttle.y,
    targetX,
    FLOOR_Y - 6,
    flightTime,
    minClearance
  );

  const perks = getEquipmentPerks(fighter.equipped);
  if (shot !== 'power_smash') {
    const rallyBonus = sim.rallyCount >= 5 ? 1.35 : 1;
    const gain = (shot === 'smash' ? 26 : perfect ? 25 : 16) * rallyBonus * perks.powerGainMul;
    fighter.power = Math.min(100, fighter.power + gain);
  }
  if (perfect) {
    fighter.perfectHits += 1;
    fighter.hitFlash = 0.08;
    if (shot !== 'power_smash') {
      sim.bannerText = 'PERFECT!';
      sim.bannerColor = '#34d399';
      sim.bannerTimer = 0.45;
    }
  }

  sim.shuttle.vx = solved.vx;
  sim.shuttle.vy = solved.vy;
  sim.shuttle.lastHitter = fighter.side;
  sim.shuttle.shotType = shot;
  sim.shuttle.isPower = shot === 'power_smash';
  sim.rallyCount += 1;
  sim.bestRally = Math.max(sim.bestRally, sim.rallyCount);
  fighter.squashX = 1.18;
  fighter.squashY = 0.85;

  events.push({
    type: 'hit',
    side: fighter.side,
    shotType: shot,
    perfect,
    x: sim.shuttle.x,
    y: sim.shuttle.y,
  });
}

function checkActiveSwingCollision(
  sim: MatchSimulation,
  fighter: FighterState,
  input: PlayerInputState,
  events: MatchWorldEvent[]
): void {
  if (fighter.swingActiveTimer <= 0 || sim.shuttle.lastHitter === fighter.side) return;
  // Never allow reaching or hitting through the net onto the opponent's half-court
  if (fighter.side === 'p1' && sim.shuttle.x > NET_X + 6) return;
  if (fighter.side === 'p2' && sim.shuttle.x < NET_X - 6) return;

  const perks = getEquipmentPerks(fighter.equipped);
  const reach = (fighter.dashTimer > 0 ? 108 : 96) + perks.reachBonus;
  const hitOriginX = fighter.x + fighter.facing * 20;
  const hitOriginY = fighter.y - 48;
  const dx = sim.shuttle.x - hitOriginX;
  const dy = sim.shuttle.y - hitOriginY;
  const dist = Math.hypot(dx, dy);

  if (dist <= reach) {
    executeShuttleHit(sim, fighter, input, dist, events);
  }
}

function stepFighter(
  sim: MatchSimulation,
  fighter: FighterState,
  input: PlayerInputState,
  dt: number,
  speedScale: number,
  events: MatchWorldEvent[]
): void {
  const perks = getEquipmentPerks(fighter.equipped);
  const moveSpeed = 385 * perks.speedMul * speedScale;

  if (fighter.dashCooldown > 0) fighter.dashCooldown = Math.max(0, fighter.dashCooldown - dt);
  if (fighter.hitFlash > 0) fighter.hitFlash = Math.max(0, fighter.hitFlash - dt);
  if (fighter.swingTimer > 0) fighter.swingTimer = Math.max(0, fighter.swingTimer - dt);
  if (fighter.swingActiveTimer > 0) fighter.swingActiveTimer = Math.max(0, fighter.swingActiveTimer - dt);
  if (fighter.swingCooldown > 0) fighter.swingCooldown = Math.max(0, fighter.swingCooldown - dt);
  if (fighter.hitBufferTimer > 0) fighter.hitBufferTimer = Math.max(0, fighter.hitBufferTimer - dt);
  if (fighter.jumpBufferTimer > 0) fighter.jumpBufferTimer = Math.max(0, fighter.jumpBufferTimer - dt);

  if (input.hitJustPressed) {
    fighter.hitBufferTimer = 0.13;
    fighter.swingIntent = input.hitType ?? 'auto';
  }
  if (input.up && !fighter.grounded) {
    fighter.jumpBufferTimer = 0.11;
  }

  fighter.squashX += (1 - fighter.squashX) * Math.min(1, dt * 14);
  fighter.squashY += (1 - fighter.squashY) * Math.min(1, dt * 14);

  if (fighter.dashTimer > 0) {
    fighter.dashTimer = Math.max(0, fighter.dashTimer - dt);
  } else {
    let dirX = 0;
    if (typeof input.moveX === 'number' && Math.abs(input.moveX) > 0.05) {
      dirX = Math.max(-1, Math.min(1, input.moveX));
    } else {
      if (input.left) dirX -= 1;
      if (input.right) dirX += 1;
    }

    if (input.dashJustPressed && fighter.dashCooldown <= 0 && fighter.stamina >= DASH_COST) {
      fighter.stamina -= DASH_COST;
      const dashDir = Math.abs(dirX) > 0.1 ? Math.sign(dirX) : fighter.facing;
      fighter.vx = dashDir * 720 * perks.speedMul * speedScale;
      fighter.dashTimer = 0.14;
      fighter.dashCooldown = 0.34;
      fighter.squashX = 1.24;
      fighter.squashY = 0.8;
      events.push({ type: 'dash', side: fighter.side, x: fighter.x, y: fighter.y });
    } else {
      const targetVx = dirX * moveSpeed;
      fighter.vx += (targetVx - fighter.vx) * Math.min(1, dt * 24);
    }

    const regenRate = (fighter.grounded ? 30 : 12) * perks.staminaRegenMul;
    fighter.stamina = Math.min(100, fighter.stamina + regenRate * dt);
  }

  if ((input.up || fighter.jumpBufferTimer > 0) && fighter.grounded && sim.phase !== 'serve') {
    fighter.vy = -615;
    fighter.grounded = false;
    fighter.jumpBufferTimer = 0;
    fighter.squashX = 0.84;
    fighter.squashY = 1.2;
    events.push({ type: 'jump', side: fighter.side, x: fighter.x, y: fighter.y });
  }

  fighter.vy += 1550 * dt;
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;

  if (fighter.grounded) {
    fighter.runDist += Math.abs(fighter.vx) * dt;
  }

  const minX = fighter.side === 'p1' ? 54 : NET_X + 38;
  const maxX = fighter.side === 'p1' ? NET_X - 38 : WORLD_W - 54;
  if (fighter.x < minX) {
    fighter.x = minX;
    fighter.vx = 0;
  } else if (fighter.x > maxX) {
    fighter.x = maxX;
    fighter.vx = 0;
  }

  if (fighter.y >= FLOOR_Y) {
    if (!fighter.grounded && fighter.vy > 180) {
      fighter.squashX = 1.2;
      fighter.squashY = 0.82;
    }
    fighter.y = FLOOR_Y;
    fighter.vy = 0;
    fighter.grounded = true;
  }

  if (sim.phase === 'rally') {
    if (fighter.hitBufferTimer > 0 && fighter.swingCooldown <= 0) {
      fighter.swingTimer = 0.24;
      fighter.swingActiveTimer = 0.15;
      fighter.swingCooldown = 0.22;
      fighter.hitBufferTimer = 0;
    }
    checkActiveSwingCollision(sim, fighter, input, events);
  }
}

export function computeBotInput(sim: MatchSimulation, dt: number): PlayerInputState {
  const input: PlayerInputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    hitJustPressed: false,
    dashJustPressed: false,
  };
  const cfg = {
    easy: { hitWindow: 78, errorBias: 42, smashChance: 0.14, dropChance: 0.15 },
    medium: { hitWindow: 88, errorBias: 16, smashChance: 0.4, dropChance: 0.28 },
    hard: { hitWindow: 96, errorBias: 0, smashChance: 0.72, dropChance: 0.35 },
  }[sim.botDifficulty];

  const bot = sim.p2;
  if (sim.phase === 'serve' && sim.serving === 'p2') {
    sim.botServeWait -= dt;
    if (sim.botServeWait <= 0) {
      input.hitJustPressed = true;
      input.up = Math.random() < 0.3;
    }
    return input;
  }

  let targetX = 760;
  if (sim.shuttle.lastHitter === 'p1' && (sim.shuttle.vx > 0 || sim.shuttle.x > NET_X - 40)) {
    const predictedX = predictShuttleLandingX(sim.shuttle);
    targetX = Math.max(NET_X + 44, Math.min(RIGHT_LINE_X - 18, predictedX));
    if (cfg.errorBias > 0) {
      targetX += Math.sin(sim.tickCount * 0.09) * cfg.errorBias;
    }
  }

  const diff = targetX - bot.x;
  if (diff < -14) input.left = true;
  else if (diff > 14) input.right = true;

  if (
    Math.abs(diff) > 155 &&
    sim.shuttle.x > NET_X + 40 &&
    bot.stamina > 60 &&
    sim.botDifficulty === 'hard'
  ) {
    input.dashJustPressed = true;
  }

  const distToShuttle = Math.hypot(sim.shuttle.x - (bot.x - 18), sim.shuttle.y - (bot.y - 48));
  if (
    sim.shuttle.lastHitter === 'p1' &&
    sim.shuttle.x > NET_X + 20 &&
    sim.shuttle.y < 325 &&
    sim.shuttle.y > 160 &&
    Math.abs(bot.x - sim.shuttle.x) < 95 &&
    bot.grounded &&
    Math.random() < cfg.smashChance * dt * 10
  ) {
    input.up = true;
  }

  if (sim.shuttle.lastHitter === 'p1' && distToShuttle <= cfg.hitWindow && bot.swingCooldown <= 0) {
    input.hitJustPressed = true;
    if (bot.x < NET_X + 195 && Math.random() < cfg.dropChance) {
      input.down = true;
    }
  }

  return input;
}

export function stepMatchSimulation(
  sim: MatchSimulation,
  p1Input: PlayerInputState,
  p2InputInput: PlayerInputState | null,
  rawDt: number
): MatchWorldEvent[] {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const events: MatchWorldEvent[] = [];
  sim.tickCount += 1;

  if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 2.8);
  if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
  if (sim.landingMark) {
    sim.landingMark.timer -= dt;
    if (sim.landingMark.timer <= 0) sim.landingMark = null;
  }

  // Spring net sway
  const netForce = -sim.netSway * 160 - sim.netSwayVel * 11;
  sim.netSwayVel += netForce * dt;
  sim.netSway += sim.netSwayVel * dt;

  if (sim.phase === 'over') {
    return events;
  }

  if (sim.hitstop > 0) {
    sim.hitstop = Math.max(0, sim.hitstop - dt);
    return events;
  }

  if (sim.phase === 'point') {
    sim.phaseTimer -= dt;
    if (sim.phaseTimer <= 0) {
      const w = checkSimulationWinner(sim.p1Score, sim.p2Score);
      if (w) {
        sim.winner = w;
        sim.phase = 'over';
        events.push({ type: 'match_over', winner: w });
      } else {
        resetPointPositions(sim, sim.lastScorer ?? 'p1');
      }
    }
    return events;
  }

  const p2Input =
    sim.mode === 'solo'
      ? computeBotInput(sim, dt)
      : (p2InputInput ?? {
          left: false,
          right: false,
          up: false,
          down: false,
          hitJustPressed: false,
          dashJustPressed: false,
        });

  const p2SpeedScale =
    sim.mode === 'solo'
      ? sim.botDifficulty === 'easy'
        ? 0.62
        : sim.botDifficulty === 'medium'
          ? 0.8
          : 0.96
      : 1;

  stepFighter(sim, sim.p1, p1Input, dt, 1, events);
  stepFighter(sim, sim.p2, p2Input, dt, p2SpeedScale, events);

  if (sim.phase === 'serve') {
    const server = sim.serving === 'p1' ? sim.p1 : sim.p2;
    const serverInput = sim.serving === 'p1' ? p1Input : p2Input;
    const dir = sim.serving === 'p1' ? 1 : -1;
    sim.shuttle.x = server.x + dir * 28;
    sim.shuttle.y = server.y - 46 + Math.sin(sim.tickCount * 0.12) * 3;
    if (serverInput.hitJustPressed || server.hitBufferTimer > 0) {
      launchServe(sim, sim.serving, serverInput, events);
    }
    return events;
  }

  // Shuttle physics
  const drag = Math.exp(-SHUTTLE_DRAG * dt);
  sim.shuttle.vx *= drag;
  sim.shuttle.vy = sim.shuttle.vy * drag + SHUTTLE_GRAVITY * dt;
  const prevX = sim.shuttle.x;
  sim.shuttle.x += sim.shuttle.vx * dt;
  sim.shuttle.y += sim.shuttle.vy * dt;
  sim.shuttle.rot = Math.atan2(sim.shuttle.vy, sim.shuttle.vx);

  if (sim.tickCount % 2 === 0) {
    sim.shuttle.trail.push({ x: sim.shuttle.x, y: sim.shuttle.y, power: sim.shuttle.isPower });
    if (sim.shuttle.trail.length > 16) sim.shuttle.trail.shift();
  }

  // Check active swings once more after shuttle movement so fast smashes never tunnel past a swinging racket
  checkActiveSwingCollision(sim, sim.p1, p1Input, events);
  checkActiveSwingCollision(sim, sim.p2, p2Input, events);

  if ((sim.shuttle.netCooldown ?? 0) > 0) {
    sim.shuttle.netCooldown = Math.max(0, (sim.shuttle.netCooldown ?? 0) - dt);
  }

  // Net cord collision (with cooldown & immediate separation so shuttle never gets stuck)
  const crossedLeftToRight = prevX <= NET_X && sim.shuttle.x >= NET_X;
  const crossedRightToLeft = prevX >= NET_X && sim.shuttle.x <= NET_X;
  const insideNetBand = Math.abs(sim.shuttle.x - NET_X) < 5;
  if (
    (sim.shuttle.netCooldown ?? 0) <= 0 &&
    (crossedLeftToRight || crossedRightToLeft || insideNetBand) &&
    sim.shuttle.y >= NET_TOP_Y - 2 &&
    sim.shuttle.y <= FLOOR_Y
  ) {
    if (sim.shuttle.y <= NET_TOP_Y + 9) {
      const crossDir = crossedLeftToRight ? 1 : crossedRightToLeft ? -1 : sim.shuttle.vx >= 0 ? 1 : -1;
      sim.shuttle.x = NET_X + crossDir * 10;
      sim.shuttle.y = NET_TOP_Y - 5;
      sim.shuttle.vx = crossDir * Math.max(150, Math.abs(sim.shuttle.vx) * 0.65);
      sim.shuttle.vy = -135;
      sim.shuttle.netCooldown = 0.24;
      sim.netSwayVel += crossDir * 14;
      sim.bannerText = 'NET CORD!';
      sim.bannerColor = '#38bdf8';
      sim.bannerTimer = 0.5;
      events.push({ type: 'net_cord', x: NET_X, y: NET_TOP_Y });
    } else {
      const backDir = prevX <= NET_X ? -1 : 1;
      sim.shuttle.x = NET_X + backDir * 10;
      sim.shuttle.vx = backDir * Math.max(75, Math.abs(sim.shuttle.vx) * 0.3);
      sim.shuttle.vy = Math.max(45, sim.shuttle.vy * 0.45);
      sim.shuttle.netCooldown = 0.24;
      sim.netSwayVel += -backDir * 18;
      events.push({ type: 'net_cord', x: NET_X, y: sim.shuttle.y });
    }
  }

  // Arena walls bounce softly
  if (sim.shuttle.x < 24) {
    sim.shuttle.x = 24;
    sim.shuttle.vx = Math.abs(sim.shuttle.vx) * 0.35;
  } else if (sim.shuttle.x > WORLD_W - 24) {
    sim.shuttle.x = WORLD_W - 24;
    sim.shuttle.vx = -Math.abs(sim.shuttle.vx) * 0.35;
  }
  if (sim.shuttle.y < 32) {
    sim.shuttle.y = 32;
    sim.shuttle.vy = Math.abs(sim.shuttle.vy) * 0.4;
  }

  // Floor landing check
  if (sim.shuttle.y >= FLOOR_Y - 6) {
    sim.shuttle.y = FLOOR_Y - 6;
    const x = sim.shuttle.x;
    const inLeft = x >= LEFT_LINE_X && x < NET_X;
    const inRight = x > NET_X && x <= RIGHT_LINE_X;

    let scorer: Side;
    let reason: 'in' | 'out';
    if (inLeft) {
      scorer = 'p2';
      reason = sim.shuttle.lastHitter === 'p2' ? 'in' : 'out';
    } else if (inRight) {
      scorer = 'p1';
      reason = sim.shuttle.lastHitter === 'p1' ? 'in' : 'out';
    } else {
      scorer = sim.shuttle.lastHitter === 'p1' ? 'p2' : 'p1';
      reason = 'out';
    }

    if (scorer === 'p1') sim.p1Score += 1;
    else sim.p2Score += 1;

    sim.lastScorer = scorer;
    sim.lastPointReason = reason;
    sim.phase = 'point';
    sim.phaseTimer = 1.05;
    sim.landingMark = { x, side: scorer, reason, timer: 1.05 };
    sim.bannerText = reason === 'in' ? 'IN!' : 'OUT!';
    sim.bannerColor = reason === 'in' ? '#34d399' : '#fbbf24';
    sim.bannerTimer = 1.0;

    events.push({ type: 'score', side: scorer, reason, x, y: FLOOR_Y });
  }

  return events;
}
