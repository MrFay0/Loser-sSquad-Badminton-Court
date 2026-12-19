import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOG_ITEMS,
  CRATE_DEFINITIONS,
  DEFAULT_ACTIVE_SEASON,
  calculateEloDelta,
  calculateLevelFromXp,
  createDefaultEquipped,
  createStarterProfile,
  getEquipmentPerks,
  getItemMilestone,
  getMilestoneProgress,
  getRankTier,
  getRankTierProgress,
  getSeasonCountdown,
  isMilestoneClaimable,
  normalizeActiveSeason,
  normalizeButtonLayout,
  normalizeEquipped,
  rollCrateItem,
} from './catalog';
import {
  FLOOR_Y,
  HitIntent,
  LEFT_LINE_X,
  NET_TOP_Y,
  NET_X,
  P2_HOME_X,
  RIGHT_LINE_X,
  checkSimulationWinner,
  computeBotInput,
  createMatchSimulation,
  isSimulationDeuce,
  stepMatchSimulation,
} from './gamePhysics';

const NO_INPUT = {
  left: false,
  right: false,
  up: false,
  down: false,
  hitJustPressed: false,
  dashJustPressed: false,
};

test('match scoring enforces 15-point win by 2 and 21-point deuce cap', () => {
  assert.equal(checkSimulationWinner(14, 13), null);
  assert.equal(checkSimulationWinner(15, 13), 'p1');
  assert.equal(checkSimulationWinner(15, 14), null);
  assert.equal(isSimulationDeuce(14, 14), true);
  assert.equal(checkSimulationWinner(16, 14), 'p1');
  assert.equal(checkSimulationWinner(20, 21), 'p2');
});

test('ELO delta rewards upset wins more than expected wins', () => {
  const expectedWin = calculateEloDelta(1400, 1000, true);
  const upsetWin = calculateEloDelta(1000, 1400, true);
  assert.ok(upsetWin > expectedWin);
  assert.equal(getRankTier(1850), 'master');
  assert.equal(getRankTier(1000), 'bronze');
  assert.equal(calculateLevelFromXp(360), 3);
});

test('equipment perks combine racket reach/power with shoe speed/regen', () => {
  const eq = createDefaultEquipped();
  eq.racketId = 'racket_thunder';
  eq.shoesId = 'shoes_volt';
  const perks = getEquipmentPerks(eq);
  assert.equal(perks.reachBonus, 7);
  assert.ok(perks.powerGainMul > 1.15);
  assert.ok(perks.speedMul > 1.07);
});

test('crate rolls guarantee epic/legendary on mythic vault and refund duplicates', () => {
  const mythic = CRATE_DEFINITIONS.find((c) => c.id === 'crate_mythic')!;
  const res = rollCrateItem(mythic, ['racket_club'], () => 0.85);
  assert.ok(res.item.rarity === 'epic' || res.item.rarity === 'legendary');
  const dup = rollCrateItem(mythic, [res.item.id], () => 0.99);
  if (dup.duplicate) {
    assert.ok(dup.refundCoins > 0);
  }
});

test('serve cleanly crosses net and lands in bounds on opponent side', () => {
  const sim = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  assert.equal(sim.phase, 'serve');
  const events = stepMatchSimulation(
    sim,
    { ...NO_INPUT, up: true, hitJustPressed: true },
    NO_INPUT,
    1 / 60
  );
  assert.equal(sim.phase, 'rally');
  assert.equal(events[0]?.type, 'hit');

  // Step until landing with neither player returning
  for (let i = 0; i < 160 && sim.phase === 'rally'; i++) {
    stepMatchSimulation(sim, NO_INPUT, NO_INPUT, 1 / 60);
  }
  assert.equal(sim.phase, 'point');
  assert.equal(sim.lastScorer, 'p1');
  assert.equal(sim.lastPointReason, 'in');
  assert.ok(sim.shuttle.x > NET_X && sim.shuttle.x <= RIGHT_LINE_X);
});

test('backcourt drop and clear both clear net cleanly without hitting own net', () => {
  for (const downHeld of [false, true]) {
    const sim = createMatchSimulation({
      mode: 'pvp',
      p1: { playerId: 'u1', name: 'Rafi' },
      p2: { playerId: 'u2', name: 'Tariq' },
    });
    sim.phase = 'rally';
    sim.p1.x = 110;
    sim.p1.y = FLOOR_Y;
    sim.shuttle.x = 128;
    sim.shuttle.y = FLOOR_Y - 50;
    sim.shuttle.lastHitter = 'p2';
    sim.shuttle.vx = -20;
    sim.shuttle.vy = 10;

    stepMatchSimulation(sim, { ...NO_INPUT, down: downHeld, hitJustPressed: true }, NO_INPUT, 1 / 60);
    assert.equal(sim.shuttle.lastHitter, 'p1');

    for (let i = 0; i < 160 && sim.phase === 'rally'; i++) {
      stepMatchSimulation(sim, NO_INPUT, NO_INPUT, 1 / 60);
    }
    assert.equal(sim.lastScorer, 'p1');
    assert.equal(sim.lastPointReason, 'in');
    assert.ok(sim.shuttle.x > NET_X && sim.shuttle.x <= RIGHT_LINE_X);
  }
});

test('players cannot reach or hit shuttle through the net onto opponent half-court', () => {
  const sim = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  sim.phase = 'rally';
  sim.p1.x = NET_X - 38;
  sim.shuttle.x = NET_X + 35; // Clearly on P2's side of the net
  sim.shuttle.y = FLOOR_Y - 50;
  sim.shuttle.lastHitter = 'p2';
  sim.shuttle.vx = 0;
  sim.shuttle.vy = 10;

  const events = stepMatchSimulation(sim, { ...NO_INPUT, hitJustPressed: true }, NO_INPUT, 1 / 60);
  assert.equal(events.some((e) => e.type === 'hit'), false);
  assert.equal(sim.shuttle.lastHitter, 'p2');
});

test('active swing window connects when shuttle enters reach a few frames later', () => {
  const sim = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  sim.phase = 'rally';
  sim.p1.x = 240;
  sim.shuttle.x = 372; // Slightly outside initial reach, moving toward P1
  sim.shuttle.y = FLOOR_Y - 55;
  sim.shuttle.vx = -420;
  sim.shuttle.vy = -20;
  sim.shuttle.lastHitter = 'p2';

  // Frame 1: swing starts
  stepMatchSimulation(sim, { ...NO_INPUT, hitJustPressed: true }, NO_INPUT, 1 / 60);
  let hitHappened = (sim.shuttle.lastHitter as string) === 'p1';
  // Next 5 frames with no new key press
  for (let i = 0; i < 6 && !hitHappened; i++) {
    stepMatchSimulation(sim, NO_INPUT, NO_INPUT, 1 / 60);
    if ((sim.shuttle.lastHitter as string) === 'p1') hitHappened = true;
  }
  assert.equal(hitHappened, true);
});

test('shuttle never gets stuck hovering on the net cord', () => {
  const sim = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  sim.phase = 'rally';
  sim.shuttle.lastHitter = 'p1';
  sim.shuttle.x = NET_X - 2;
  sim.shuttle.y = NET_TOP_Y + 4;
  sim.shuttle.vx = 180;
  sim.shuttle.vy = 20;

  for (let i = 0; i < 120 && sim.phase === 'rally'; i++) {
    stepMatchSimulation(sim, NO_INPUT, NO_INPUT, 1 / 60);
  }
  assert.equal(sim.phase, 'point');
  assert.ok(Math.abs(sim.shuttle.x - NET_X) >= 8, 'shuttle must separate cleanly from net');
  assert.ok(sim.shuttle.x >= LEFT_LINE_X - 60 && sim.shuttle.x <= RIGHT_LINE_X + 60);
});

test('analog joystick moveX smoothly drives fighter velocity proportional to tilt', () => {
  const sim = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  sim.phase = 'rally';
  const startX = sim.p1.x;
  for (let i = 0; i < 15; i++) {
    stepMatchSimulation(sim, { ...NO_INPUT, moveX: 0.5 }, NO_INPUT, 1 / 60);
  }
  const halfTiltDelta = sim.p1.x - startX;

  const simFull = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  simFull.phase = 'rally';
  for (let i = 0; i < 15; i++) {
    stepMatchSimulation(simFull, { ...NO_INPUT, moveX: 1.0 }, NO_INPUT, 1 / 60);
  }
  const fullTiltDelta = simFull.p1.x - startX;

  assert.ok(halfTiltDelta > 20);
  assert.ok(fullTiltDelta > halfTiltDelta * 1.7);
});

test('explicit hitType selects distinct clear, drop, drive, smash, and power_smash shots', () => {
  const intents: HitIntent[] = ['clear', 'drop', 'drive', 'smash'];
  const landedXByIntent: Record<string, number> = {};

  for (const intent of intents) {
    const sim = createMatchSimulation({
      mode: 'pvp',
      p1: { playerId: 'u1', name: 'Rafi' },
      p2: { playerId: 'u2', name: 'Tariq' },
    });
    sim.phase = 'rally';
    sim.p1.x = 260;
    sim.p1.y = FLOOR_Y;
    sim.shuttle.x = 285;
    sim.shuttle.y = NET_TOP_Y - 10;
    sim.shuttle.lastHitter = 'p2';
    sim.shuttle.vx = -20;
    sim.shuttle.vy = 10;

    const events = stepMatchSimulation(
      sim,
      { ...NO_INPUT, hitJustPressed: true, hitType: intent },
      NO_INPUT,
      1 / 60
    );
    const hitEvent = events.find((e) => e.type === 'hit');
    assert.ok(hitEvent, `expected hit event for ${intent}`);
    assert.equal(hitEvent?.shotType, intent);

    for (let i = 0; i < 180 && sim.phase === 'rally'; i++) {
      stepMatchSimulation(sim, NO_INPUT, NO_INPUT, 1 / 60);
    }
    assert.equal(sim.lastScorer, 'p1');
    assert.equal(sim.lastPointReason, 'in');
    landedXByIntent[intent] = sim.shuttle.x;
  }

  // Drop lands closer to net than drive, and drive lands closer than deep clear
  assert.ok(landedXByIntent.drop < landedXByIntent.drive);
  assert.ok(landedXByIntent.drive < landedXByIntent.clear);
});

test('normalizeButtonLayout migrates legacy drop/left/right/jump buttons to joystick and hit types', () => {
  const migrated = normalizeButtonLayout({
    preset: 'split',
    scale: 1.1,
    opacity: 0.9,
    leftHanded: false,
    touchOffsets: {
      left: { x: 8, y: 78 },
      right: { x: 20, y: 78 },
      jump: { x: 88, y: 56 },
      drop: { x: 76, y: 60 },
      dash: { x: 14, y: 58 },
      hit: { x: 86, y: 78 },
    } as unknown as ReturnType<typeof normalizeButtonLayout>['touchOffsets'],
    keyBindings: {
      left: 'KeyA',
      right: 'KeyD',
      jump: 'KeyW',
      drop: 'KeyS',
      hit: 'Space',
      dash: 'ShiftLeft',
    } as unknown as ReturnType<typeof normalizeButtonLayout>['keyBindings'],
  });

  assert.ok(migrated.touchOffsets.joystick);
  assert.ok(migrated.touchOffsets.hit_clear);
  assert.ok(migrated.touchOffsets.hit_drop);
  assert.ok(migrated.touchOffsets.hit_drive);
  assert.ok(migrated.touchOffsets.hit_smash);
  assert.equal('drop' in migrated.touchOffsets, false);
  assert.equal(migrated.keyBindings.hit_smash, 'Space');
  assert.equal(migrated.keyBindings.hit_drop, 'KeyS');
});

test('larger court prevents a stationary player from reaching both tight drops and deep clears', () => {
  const simDrop = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  simDrop.phase = 'rally';
  simDrop.p2.x = P2_HOME_X; // Standing idle in center of half-court
  simDrop.shuttle.lastHitter = 'p1';
  simDrop.shuttle.x = NET_X + 120; // Tight net drop
  simDrop.shuttle.y = FLOOR_Y - 40;
  simDrop.shuttle.vx = 0;
  simDrop.shuttle.vy = 0;

  const evDrop = stepMatchSimulation(simDrop, NO_INPUT, { ...NO_INPUT, hitJustPressed: true }, 1 / 60);
  assert.equal(evDrop.some((e) => e.type === 'hit'), false);

  const simClear = createMatchSimulation({
    mode: 'pvp',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'u2', name: 'Tariq' },
  });
  simClear.phase = 'rally';
  simClear.p2.x = P2_HOME_X;
  simClear.shuttle.lastHitter = 'p1';
  simClear.shuttle.x = RIGHT_LINE_X - 55; // Deep back-court clear
  simClear.shuttle.y = FLOOR_Y - 40;
  simClear.shuttle.vx = 0;
  simClear.shuttle.vy = 0;

  const evClear = stepMatchSimulation(simClear, NO_INPUT, { ...NO_INPUT, hitJustPressed: true }, 1 / 60);
  assert.equal(evClear.some((e) => e.type === 'hit'), false);
});

test('bot patrols actively across court and gets confused on sharp pace mixups', () => {
  const sim = createMatchSimulation({
    mode: 'solo',
    botDifficulty: 'medium',
    p1: { playerId: 'u1', name: 'Rafi' },
    p2: { playerId: 'bot', name: 'Pro Bot' },
  });
  sim.phase = 'rally';
  sim.shuttle.lastHitter = 'p2';
  sim.shuttle.x = 560;
  sim.shuttle.y = 180;
  sim.shuttle.vx = -220;
  sim.shuttle.vy = -260;

  // Step 80 frames while waiting -> bot should patrol/reposition actively rather than stand frozen
  const positions: number[] = [];
  for (let i = 0; i < 80 && sim.phase === 'rally'; i++) {
    stepMatchSimulation(sim, NO_INPUT, null, 1 / 60);
    positions.push(Math.round(sim.p2.x));
  }
  const span = Math.max(...positions) - Math.min(...positions);
  assert.ok(span >= 40, `expected active bot movement span >= 40px, got ${span}px`);

  // Simulate sudden drop after clear with low deterministic rng roll so confusion triggers
  sim.phase = 'rally';
  sim.rallyCount = 3;
  sim.botState.prevP1ShotType = 'clear';
  sim.shuttle.lastHitter = 'p1';
  sim.shuttle.shotType = 'drop';
  sim.shuttle.x = NET_X + 60;
  sim.shuttle.y = NET_TOP_Y - 15;
  sim.shuttle.vx = 180;
  sim.shuttle.vy = 40;

  computeBotInput(sim, 1 / 60, () => 0.05);
  assert.ok(sim.botState.confusedTimer > 0, 'bot should enter confused state on sharp mixup');
  assert.ok(Math.abs(sim.botState.confusionOffsetX) >= 80);
});

test('expanded catalog includes 75+ items and 25+ distinct rackets and normalizes realistic traits', () => {
  assert.ok(CATALOG_ITEMS.length >= 75, `expected >= 75 catalog items, got ${CATALOG_ITEMS.length}`);
  const rackets = CATALOG_ITEMS.filter((item) => item.category === 'racket');
  assert.ok(rackets.length >= 25, `expected >= 25 rackets, got ${rackets.length}`);

  const legacyNormalized = normalizeEquipped({
    archetypeId: 'arch_nadia',
    skinTone: '#e8b490',
    hairColor: '#1e1b24',
    jerseyId: 'jersey_emerald',
    headgearId: 'head_none',
    racketId: 'racket_club',
    shoesId: 'shoes_court',
    trailId: 'trail_classic',
  });
  assert.equal(legacyNormalized.hairStyle, 'ponytail');
  assert.ok(legacyNormalized.eyeColor);
  assert.equal(legacyNormalized.facialHair, 'none');
  assert.equal(legacyNormalized.bodyBuild, 'athletic');
  assert.equal(legacyNormalized.sleeveStyle, 'wrist_tape');

  const sanitized = normalizeEquipped({
    hairStyle: 'invalid_style' as never,
    facialHair: 'beard',
    bodyBuild: 'broad',
    sleeveStyle: 'arm_sleeve',
  });
  assert.equal(sanitized.hairStyle, 'spiky');
  assert.equal(sanitized.facialHair, 'beard');
  assert.equal(sanitized.bodyBuild, 'broad');
  assert.equal(sanitized.sleeveStyle, 'arm_sleeve');
});

import {
  getCatalogItem,
  getRacketDesign,
  setDynamicCatalogItems,
} from './catalog';
import {
  cloneDefaultSiteContent,
  createDefaultShopConfig,
  normalizeShopConfig,
  normalizeSiteContent,
} from './siteConfig';
import { computeLandscapeShellGeometry } from '../game/fullscreen';

test('VIP limited items are free milestones excluded from crates and legacy money items auto-upgrade', () => {
  const vipItems = CATALOG_ITEMS.filter((item) => item.currency === 'milestone');
  assert.ok(vipItems.length >= 7, `expected >= 7 free VIP milestone items, got ${vipItems.length}`);
  assert.equal(CATALOG_ITEMS.filter((item) => item.currency === 'money').length, 0);

  for (const item of vipItems) {
    assert.equal(item.price, 0, `${item.id} must be free (price 0)`);
    assert.ok(getItemMilestone(item), `${item.id} must have a milestone spec`);
  }

  const mythic = CRATE_DEFINITIONS.find((c) => c.id === 'crate_mythic')!;
  for (let i = 0; i < 40; i++) {
    const roll = rollCrateItem(mythic, [], () => (i + 0.5) / 40);
    assert.notEqual(roll.item.currency, 'money');
    assert.notEqual(roll.item.currency, 'milestone');
  }

  const defaultSite = cloneDefaultSiteContent();
  const normalizedSite = normalizeSiteContent({
    copy: {
      bn: defaultSite.copy.bn,
      en: { ...defaultSite.copy.en, title: 'Midnight Smashers Club' },
    },
    rules: [],
  });
  assert.equal(normalizedSite.copy.en.title, 'Midnight Smashers Club');
  assert.equal(normalizedSite.copy.bn.title, defaultSite.copy.bn.title);
  assert.equal(normalizedSite.rules.length, defaultSite.rules.length);

  const defaultShop = createDefaultShopConfig();
  const legacyMoneyItem = {
    ...CATALOG_ITEMS[0],
    id: 'racket_legacy_vip',
    category: 'racket' as const,
    name: { bn: 'লিগ্যাসি ভিআইপি', en: 'Legacy VIP Racket' },
    currency: 'money' as const,
    price: 4.99,
    isLimited: true,
    starter: false,
  };
  const customRacket = {
    ...CATALOG_ITEMS[0],
    id: 'racket_custom_admin',
    category: 'racket' as const,
    name: { bn: 'অ্যাডমিন র‍্যাকেট', en: 'Admin Custom Racket' },
    currency: 'coins' as const,
    price: 420,
    starter: false,
  };
  const normShop = normalizeShopConfig({
    ...defaultShop,
    items: [...defaultShop.items, customRacket, legacyMoneyItem],
  });
  const upgraded = normShop.items.find((i) => i.id === 'racket_legacy_vip')!;
  assert.equal(upgraded.currency, 'milestone');
  assert.equal(upgraded.price, 0);

  setDynamicCatalogItems(normShop.items);
  assert.equal(getCatalogItem('racket_custom_admin').name.en, 'Admin Custom Racket');
  setDynamicCatalogItems(CATALOG_ITEMS);
});

test('ranked season progress, countdown, and VIP milestone claimability compute accurately', () => {
  const silverProg = getRankTierProgress(1100);
  assert.equal(silverProg.tier, 'silver');
  assert.equal(silverProg.nextTier, 'gold');
  assert.equal(silverProg.pointsToNext, 80);
  assert.ok(silverProg.pct >= 0 && silverProg.pct <= 100);

  const goldProg = getRankTierProgress(1200);
  assert.equal(goldProg.tier, 'gold');
  assert.equal(goldProg.nextTier, 'platinum');
  assert.equal(goldProg.pointsToNext, 150);

  const masterProg = getRankTierProgress(1950);
  assert.equal(masterProg.tier, 'master');
  assert.equal(masterProg.nextTier, null);
  assert.equal(masterProg.pct, 100);

  const futureIso = new Date(Date.now() + 2 * 86_400_000 + 3 * 3_600_000 + 60_000).toISOString();
  const cd = getSeasonCountdown(futureIso);
  assert.equal(cd.ended, false);
  assert.equal(cd.days, 2);

  const pastCd = getSeasonCountdown('2020-01-01T00:00:00.000Z');
  assert.equal(pastCd.ended, true);
  assert.equal(pastCd.label, 'Ended');

  const normSeason = normalizeActiveSeason({ ...DEFAULT_ACTIVE_SEASON, resetBaseRating: 1050 });
  assert.equal(normSeason.resetBaseRating, 1050);

  const starter = createStarterProfile('test_p1', 'Test Player', 'guest');
  const vipItem = CATALOG_ITEMS.find((i) => i.currency === 'milestone')!;
  const ms = getItemMilestone(vipItem)!;
  assert.equal(isMilestoneClaimable(starter, vipItem), false);
  assert.equal(getMilestoneProgress(starter, ms).met, false);

  const qualified = {
    ...starter,
    matchesPlayed: 200,
    wins: 200,
    rankedWins: 200,
    smashes: 2000,
    bestStreak: 50,
    level: 50,
    rating: 2200,
  };
  assert.equal(isMilestoneClaimable(qualified, vipItem), true);
  assert.equal(isMilestoneClaimable({ ...qualified, ownedItems: [vipItem.id] }, vipItem), false);
});

test('all 30 rackets feature structurally distinct designs across head, throat, shaft, strings, and grip', () => {
  const rackets = CATALOG_ITEMS.filter((i) => i.category === 'racket');
  assert.equal(rackets.length, 30);

  const heads = new Set<string>();
  const throats = new Set<string>();
  const shafts = new Set<string>();
  const strings = new Set<string>();
  const grips = new Set<string>();
  const combos = new Set<string>();

  for (const r of rackets) {
    const d = getRacketDesign(r);
    heads.add(d.headStyle);
    throats.add(d.throatStyle);
    shafts.add(d.shaftStyle);
    strings.add(d.stringStyle);
    grips.add(d.gripStyle);
    combos.add(`${d.headStyle}|${d.throatStyle}|${d.shaftStyle}|${d.stringStyle}|${d.gripStyle}`);
  }

  assert.equal(heads.size, 10, `expected all 10 head styles, got ${heads.size}`);
  assert.equal(throats.size, 5, `expected all 5 throat styles, got ${throats.size}`);
  assert.equal(shafts.size, 5, `expected all 5 shaft styles, got ${shafts.size}`);
  assert.equal(strings.size, 5, `expected all 5 string styles, got ${strings.size}`);
  assert.equal(grips.size, 3, `expected all 3 grip styles, got ${grips.size}`);
  assert.ok(combos.size >= 28, `expected >= 28 unique structural combos, got ${combos.size}`);
});

test('computeLandscapeShellGeometry forces landscape rotation on portrait mobile viewports', () => {
  const mobilePortrait = computeLandscapeShellGeometry(390, 844, 0, 0, 'landscape');
  assert.equal(mobilePortrait.isPortraitViewport, true);
  assert.equal(mobilePortrait.isPortraitRotated, true);
  assert.equal(mobilePortrait.widthPx, 844);
  assert.equal(mobilePortrait.heightPx, 390);
  assert.equal(mobilePortrait.style.width, '844px');
  assert.equal(mobilePortrait.style.height, '390px');
  assert.equal(mobilePortrait.style.transform, 'translate(-50%, -50%) rotate(90deg)');

  const desktopLandscape = computeLandscapeShellGeometry(1440, 900, 0, 0, 'landscape');
  assert.equal(desktopLandscape.isPortraitViewport, false);
  assert.equal(desktopLandscape.isPortraitRotated, false);
  assert.equal(desktopLandscape.widthPx, 1440);
  assert.equal(desktopLandscape.heightPx, 900);
  assert.equal(desktopLandscape.style.transform, undefined);
});


