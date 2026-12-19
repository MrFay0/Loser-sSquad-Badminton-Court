export type ItemCategory = 'archetype' | 'jersey' | 'headgear' | 'racket' | 'shoes' | 'trail';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type CurrencyType = 'coins' | 'gems' | 'milestone' | 'money';
export type RankTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';
export type MilestoneMetric =
  | 'matchesPlayed'
  | 'wins'
  | 'rankedWins'
  | 'smashes'
  | 'bestStreak'
  | 'level'
  | 'rating';

export interface VipMilestoneSpec {
  metric: MilestoneMetric;
  target: number;
  label: { bn: string; en: string };
}

export interface ActiveSeasonConfig {
  seasonId: string;
  number: number;
  name: { bn: string; en: string };
  startAt: string;
  endAt: string;
  resetBaseRating: number;
  rewards: {
    gold: { coins: number; gems: number };
    platinum: { coins: number; gems: number };
    diamond: { coins: number; gems: number };
    master: { coins: number; gems: number };
  };
  archive?: Array<{
    seasonId: string;
    name: { bn: string; en: string };
    endedAt: string;
    championName: string;
    championRating: number;
    topThree: Array<{ displayName: string; rating: number; tier: RankTier }>;
  }>;
}

export type PlayerPresenceStatus = 'lobby' | 'queue' | 'in_room' | 'in_match';

export interface OnlinePlayerPresence {
  playerId: string;
  connId?: string;
  displayName: string;
  rating: number;
  tier: RankTier;
  status: PlayerPresenceStatus;
  roomCode?: string;
  source?: 'ws' | 'firestore';
  lastSeenAt?: number | string;
}

export interface PendingChallengeInvite {
  id: string;
  fromPlayerId: string;
  fromName: string;
  fromRating: number;
  fromTier: RankTier;
  toPlayerId: string;
  roomCode: string;
  roomId: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  createdAt: number | string;
}
export type AuthProviderType = 'google' | 'password' | 'facebook' | 'guest';

export type HairStyle = 'spiky' | 'sweep' | 'fade' | 'ponytail' | 'curls' | 'bob';
export type HairStyleId = HairStyle;
export type FacialHairStyle = 'none' | 'stubble' | 'goatee' | 'beard';
export type FacialHairId = FacialHairStyle;
export type BodyBuild = 'slim' | 'athletic' | 'broad';
export type BodyBuildId = BodyBuild;
export type SleeveStyle = 'none' | 'wrist_tape' | 'arm_sleeve' | 'pro_band';
export type SleeveStyleId = SleeveStyle;

export type FrameShape = 'oval' | 'isometric' | 'teardrop' | 'aero' | 'box';
export type RacketHeadStyle =
  | 'classic_oval'
  | 'iso_weighted'
  | 'aero_vented'
  | 'teardrop_crest'
  | 'box_armor'
  | 'hex_cyber'
  | 'phoenix_wing'
  | 'dragon_claw'
  | 'lightning_split'
  | 'sovereign_halo';
export type RacketThroatStyle =
  | 'classic_t'
  | 'y_fork'
  | 'twin_truss'
  | 'winged_guard'
  | 'diamond_core';
export type RacketShaftStyle =
  | 'standard'
  | 'twin_flex'
  | 'spiral_weave'
  | 'heavy_taper'
  | 'blade_rib';
export type RacketStringStyle =
  | 'classic'
  | 'sweetspot_stencil'
  | 'power_fan'
  | 'dual_cross'
  | 'lightning_stencil';
export type RacketGripStyle = 'classic_wrap' | 'spiral_ridge' | 'pro_flared';

export interface RacketDesignSpec {
  headStyle: RacketHeadStyle;
  throatStyle: RacketThroatStyle;
  shaftStyle: RacketShaftStyle;
  stringStyle: RacketStringStyle;
  gripStyle: RacketGripStyle;
}

export type HeadgearStyle =
  | 'none'
  | 'sweatband'
  | 'ninja'
  | 'visor'
  | 'shades'
  | 'cap'
  | 'crown'
  | 'headset';
export type JerseyPattern =
  | 'solid'
  | 'stripe'
  | 'chevron'
  | 'gradient'
  | 'tiger'
  | 'sash'
  | 'halves';

export interface CatalogItem {
  id: string;
  category: ItemCategory;
  name: { bn: string; en: string };
  description: { bn: string; en: string };
  rarity: Rarity;
  price: number;
  currency: CurrencyType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  isLimited?: boolean;
  limitedTag?: { bn: string; en: string };
  milestone?: VipMilestoneSpec;
  frameShape?: FrameShape;
  racketDesign?: RacketDesignSpec;
  headgearStyle?: HeadgearStyle;
  jerseyPattern?: JerseyPattern;
  perk?: {
    speedMul?: number;
    powerGainMul?: number;
    reachBonus?: number;
    staminaRegenMul?: number;
  };
  perkLabel?: { bn: string; en: string };
  starter?: boolean;
}

export interface CrateDefinition {
  id: string;
  name: { bn: string; en: string };
  description: { bn: string; en: string };
  cost: number;
  currency: 'coins' | 'gems';
  accentColor: string;
  odds: Record<Rarity, number>;
}

export interface EquippedLoadout {
  archetypeId: string;
  skinTone: string;
  hairColor: string;
  eyeColor?: string;
  hairStyle?: HairStyle;
  facialHair?: FacialHairStyle;
  bodyBuild?: BodyBuild;
  sleeveStyle?: SleeveStyle;
  jerseyId: string;
  headgearId: string;
  racketId: string;
  shoesId: string;
  trailId: string;
}

export interface GameSettings {
  masterVolume: number;
  sfxEnabled: boolean;
  ambienceEnabled: boolean;
  particles: 'low' | 'high';
  screenShake: boolean;
  showPerf: boolean;
  language: 'bn' | 'en';
}

export type TouchActionId =
  | 'joystick'
  | 'dash'
  | 'hit_clear'
  | 'hit_drop'
  | 'hit_drive'
  | 'hit_smash';
export type KeyActionId =
  | 'left'
  | 'right'
  | 'jump'
  | 'dash'
  | 'hit_clear'
  | 'hit_drop'
  | 'hit_drive'
  | 'hit_smash';

export interface TouchButtonOffset {
  x: number;
  y: number;
}

export interface ButtonLayoutConfig {
  preset: 'split' | 'claw' | 'compact' | 'lefty' | 'custom';
  scale: number;
  opacity: number;
  leftHanded: boolean;
  touchOffsets: Record<TouchActionId, TouchButtonOffset>;
  keyBindings: Record<KeyActionId, string>;
}

export interface PlayerProfile {
  playerId: string;
  displayName: string;
  authProvider: AuthProviderType;
  coins: number;
  gems: number;
  rating: number;
  wins: number;
  losses: number;
  matchesPlayed: number;
  smashes: number;
  winStreak: number;
  bestStreak: number;
  xp: number;
  level: number;
  seasonId?: string;
  seasonRating?: number;
  seasonWins?: number;
  seasonLosses?: number;
  seasonPeakTier?: RankTier;
  rankedMatchesPlayed?: number;
  rankedWins?: number;
  claimedMilestones?: string[];
  equipped: EquippedLoadout;
  ownedItems: string[];
  settings: GameSettings;
  buttonLayout: ButtonLayoutConfig;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeaderboardEntry {
  playerId: string;
  displayName: string;
  rating: number;
  wins: number;
  losses: number;
  matchesPlayed: number;
  smashes: number;
  bestStreak: number;
  level: number;
  tier: RankTier;
  seasonId?: string;
  seasonRating?: number;
  seasonWins?: number;
  seasonLosses?: number;
  seasonPeakTier?: RankTier;
  equipped: EquippedLoadout;
  updatedAt?: string;
}

export const DEFAULT_VIP_MILESTONES: Record<string, VipMilestoneSpec> = {
  trail_celestial_gold: {
    metric: 'smashes',
    target: 15,
    label: { bn: '১৫টি পাওয়ার স্ম্যাশ করুন', en: 'Score 15 Power Smashes' },
  },
  shoes_titanium_apex: {
    metric: 'wins',
    target: 5,
    label: { bn: '৫টি ম্যাচ জিতুন', en: 'Win 5 Matches' },
  },
  head_emperor_halo: {
    metric: 'bestStreak',
    target: 3,
    label: { bn: 'টানা ৩ ম্যাচ জিতুন', en: 'Reach a 3-Win Streak' },
  },
  jersey_royal_vip: {
    metric: 'matchesPlayed',
    target: 10,
    label: { bn: '১০টি ম্যাচ খেলুন', en: 'Play 10 Matches' },
  },
  arch_vikram: {
    metric: 'level',
    target: 5,
    label: { bn: 'লেভেল ৫-এ পৌঁছান', en: 'Reach Level 5' },
  },
  racket_sovereign_gold: {
    metric: 'rating',
    target: 1180,
    label: { bn: 'গোল্ড টায়ারে পৌঁছান (1180+ ELO)', en: 'Reach Gold Tier (1180+ ELO)' },
  },
  racket_celestial_dragon: {
    metric: 'rankedWins',
    target: 10,
    label: { bn: '১০টি র‍্যাঙ্কড PvP ম্যাচ জিতুন', en: 'Win 10 Ranked PvP Matches' },
  },
};

export const SKIN_TONES = [
  '#f6d1b8',
  '#e8b490',
  '#cc8e63',
  '#a56943',
  '#754427',
  '#4f2b18',
];

export const HAIR_COLORS = [
  '#111827',
  '#3f2314',
  '#7c2d12',
  '#d97706',
  '#0f766e',
  '#2563eb',
  '#dc2626',
  '#e2e8f0',
];

export const EYE_COLORS = [
  '#1f2937',
  '#451a03',
  '#0369a1',
  '#047857',
  '#6d28d9',
  '#b45309',
];

export const HAIR_STYLES: Array<{ id: HairStyle; bn: string; en: string }> = [
  { id: 'spiky', bn: 'স্পাইকড কাট', en: 'Spiked' },
  { id: 'sweep', bn: 'উইন্ড সুইপ', en: 'Wind Sweep' },
  { id: 'fade', bn: 'ক্লিন ফেড', en: 'Crisp Fade' },
  { id: 'ponytail', bn: 'হাই পনিটেইল', en: 'Ponytail' },
  { id: 'curls', bn: 'টেক্সচার্ড কার্ল', en: 'Curls' },
  { id: 'bob', bn: 'স্লিক বব', en: 'Layered Bob' },
];
export const HAIR_STYLE_OPTIONS = HAIR_STYLES;

export const FACIAL_HAIRS: Array<{ id: FacialHairStyle; bn: string; en: string }> = [
  { id: 'none', bn: 'ক্লিন শেভ', en: 'Clean' },
  { id: 'stubble', bn: 'হালকা স্টাবল', en: 'Stubble' },
  { id: 'goatee', bn: 'গোটি', en: 'Goatee' },
  { id: 'beard', bn: 'ফুল বিয়ার্ড', en: 'Full Beard' },
];
export const FACIAL_HAIR_OPTIONS = FACIAL_HAIRS;

export const BODY_BUILDS: Array<{ id: BodyBuild; bn: string; en: string }> = [
  { id: 'slim', bn: 'স্লিম (অ্যাজাইল)', en: 'Lean Agile' },
  { id: 'athletic', bn: 'অ্যাথলেটিক', en: 'Athletic' },
  { id: 'broad', bn: 'পাওয়ার ব্রড', en: 'Power Broad' },
];
export const BODY_BUILD_OPTIONS = BODY_BUILDS;

export const SLEEVE_STYLES: Array<{ id: SleeveStyle; bn: string; en: string }> = [
  { id: 'none', bn: 'সাধারণ হাত', en: 'Bare Arms' },
  { id: 'wrist_tape', bn: 'রিস্ট টেপ', en: 'Wrist Tape' },
  { id: 'arm_sleeve', bn: 'কম্প্রেশন স্লিভ', en: 'Arm Sleeve' },
  { id: 'pro_band', bn: 'প্রো ডুয়াল ব্যান্ড', en: 'Pro Dual Bands' },
];
export const SLEEVE_STYLE_OPTIONS = SLEEVE_STYLES;

export const STARTER_ITEMS: string[] = [
  'arch_rafi',
  'jersey_emerald',
  'head_none',
  'racket_club',
  'shoes_court',
  'trail_classic',
];

export const RACKET_DESIGN_BY_ID: Record<string, RacketDesignSpec> = {
  racket_club: {
    headStyle: 'classic_oval',
    throatStyle: 'classic_t',
    shaftStyle: 'standard',
    stringStyle: 'classic',
    gripStyle: 'classic_wrap',
  },
  racket_breeze: {
    headStyle: 'aero_vented',
    throatStyle: 'y_fork',
    shaftStyle: 'standard',
    stringStyle: 'power_fan',
    gripStyle: 'classic_wrap',
  },
  racket_emerald_lite: {
    headStyle: 'iso_weighted',
    throatStyle: 'twin_truss',
    shaftStyle: 'spiral_weave',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'spiral_ridge',
  },
  racket_ash_duo: {
    headStyle: 'teardrop_crest',
    throatStyle: 'classic_t',
    shaftStyle: 'heavy_taper',
    stringStyle: 'classic',
    gripStyle: 'classic_wrap',
  },
  racket_sparrow: {
    headStyle: 'aero_vented',
    throatStyle: 'winged_guard',
    shaftStyle: 'twin_flex',
    stringStyle: 'power_fan',
    gripStyle: 'pro_flared',
  },
  racket_graphite_star: {
    headStyle: 'hex_cyber',
    throatStyle: 'twin_truss',
    shaftStyle: 'twin_flex',
    stringStyle: 'dual_cross',
    gripStyle: 'spiral_ridge',
  },
  racket_carbon: {
    headStyle: 'box_armor',
    throatStyle: 'y_fork',
    shaftStyle: 'spiral_weave',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'pro_flared',
  },
  racket_falcon_wing: {
    headStyle: 'phoenix_wing',
    throatStyle: 'winged_guard',
    shaftStyle: 'blade_rib',
    stringStyle: 'power_fan',
    gripStyle: 'spiral_ridge',
  },
  racket_cobalt_edge: {
    headStyle: 'hex_cyber',
    throatStyle: 'twin_truss',
    shaftStyle: 'heavy_taper',
    stringStyle: 'dual_cross',
    gripStyle: 'pro_flared',
  },
  racket_crimson_swift: {
    headStyle: 'teardrop_crest',
    throatStyle: 'diamond_core',
    shaftStyle: 'blade_rib',
    stringStyle: 'lightning_stencil',
    gripStyle: 'spiral_ridge',
  },
  racket_titanium_mesh: {
    headStyle: 'box_armor',
    throatStyle: 'twin_truss',
    shaftStyle: 'twin_flex',
    stringStyle: 'dual_cross',
    gripStyle: 'pro_flared',
  },
  racket_monsoon: {
    headStyle: 'lightning_split',
    throatStyle: 'y_fork',
    shaftStyle: 'spiral_weave',
    stringStyle: 'power_fan',
    gripStyle: 'classic_wrap',
  },
  racket_jade_wave: {
    headStyle: 'iso_weighted',
    throatStyle: 'diamond_core',
    shaftStyle: 'heavy_taper',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'spiral_ridge',
  },
  racket_venom: {
    headStyle: 'dragon_claw',
    throatStyle: 'y_fork',
    shaftStyle: 'blade_rib',
    stringStyle: 'power_fan',
    gripStyle: 'pro_flared',
  },
  racket_blaze_force: {
    headStyle: 'box_armor',
    throatStyle: 'winged_guard',
    shaftStyle: 'heavy_taper',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'pro_flared',
  },
  racket_cyclone_z: {
    headStyle: 'lightning_split',
    throatStyle: 'twin_truss',
    shaftStyle: 'twin_flex',
    stringStyle: 'dual_cross',
    gripStyle: 'spiral_ridge',
  },
  racket_obsidian_arc: {
    headStyle: 'hex_cyber',
    throatStyle: 'diamond_core',
    shaftStyle: 'blade_rib',
    stringStyle: 'lightning_stencil',
    gripStyle: 'pro_flared',
  },
  racket_glacier_mint: {
    headStyle: 'aero_vented',
    throatStyle: 'diamond_core',
    shaftStyle: 'twin_flex',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'spiral_ridge',
  },
  racket_scarlet_sabre: {
    headStyle: 'phoenix_wing',
    throatStyle: 'y_fork',
    shaftStyle: 'blade_rib',
    stringStyle: 'power_fan',
    gripStyle: 'pro_flared',
  },
  racket_storm_breaker: {
    headStyle: 'lightning_split',
    throatStyle: 'winged_guard',
    shaftStyle: 'twin_flex',
    stringStyle: 'lightning_stencil',
    gripStyle: 'pro_flared',
  },
  racket_dragon_pulse: {
    headStyle: 'dragon_claw',
    throatStyle: 'diamond_core',
    shaftStyle: 'spiral_weave',
    stringStyle: 'dual_cross',
    gripStyle: 'pro_flared',
  },
  racket_thunder: {
    headStyle: 'lightning_split',
    throatStyle: 'diamond_core',
    shaftStyle: 'twin_flex',
    stringStyle: 'lightning_stencil',
    gripStyle: 'pro_flared',
  },
  racket_astrox_apex: {
    headStyle: 'box_armor',
    throatStyle: 'diamond_core',
    shaftStyle: 'heavy_taper',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'pro_flared',
  },
  racket_hyperion_lux: {
    headStyle: 'sovereign_halo',
    throatStyle: 'winged_guard',
    shaftStyle: 'spiral_weave',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'pro_flared',
  },
  racket_valkyrie_frost: {
    headStyle: 'phoenix_wing',
    throatStyle: 'twin_truss',
    shaftStyle: 'twin_flex',
    stringStyle: 'power_fan',
    gripStyle: 'spiral_ridge',
  },
  racket_inferno_phoenix: {
    headStyle: 'phoenix_wing',
    throatStyle: 'diamond_core',
    shaftStyle: 'blade_rib',
    stringStyle: 'lightning_stencil',
    gripStyle: 'pro_flared',
  },
  racket_eclipse_prime: {
    headStyle: 'hex_cyber',
    throatStyle: 'winged_guard',
    shaftStyle: 'blade_rib',
    stringStyle: 'dual_cross',
    gripStyle: 'pro_flared',
  },
  racket_zenith_emerald: {
    headStyle: 'iso_weighted',
    throatStyle: 'winged_guard',
    shaftStyle: 'spiral_weave',
    stringStyle: 'sweetspot_stencil',
    gripStyle: 'pro_flared',
  },
  racket_sovereign_gold: {
    headStyle: 'sovereign_halo',
    throatStyle: 'diamond_core',
    shaftStyle: 'heavy_taper',
    stringStyle: 'lightning_stencil',
    gripStyle: 'pro_flared',
  },
  racket_celestial_dragon: {
    headStyle: 'dragon_claw',
    throatStyle: 'winged_guard',
    shaftStyle: 'blade_rib',
    stringStyle: 'lightning_stencil',
    gripStyle: 'pro_flared',
  },
};

export function getRacketDesign(item: Pick<CatalogItem, 'id' | 'frameShape' | 'rarity' | 'racketDesign'>): RacketDesignSpec {
  if (item.racketDesign) return item.racketDesign;
  const known = RACKET_DESIGN_BY_ID[item.id];
  if (known) return known;

  const shapeHeadMap: Record<FrameShape, RacketHeadStyle> = {
    oval: 'classic_oval',
    isometric: 'iso_weighted',
    teardrop: 'teardrop_crest',
    aero: 'aero_vented',
    box: 'box_armor',
  };
  return {
    headStyle: shapeHeadMap[item.frameShape ?? 'isometric'],
    throatStyle:
      item.rarity === 'legendary'
        ? 'diamond_core'
        : item.rarity === 'epic'
          ? 'winged_guard'
          : item.rarity === 'rare'
            ? 'twin_truss'
            : 'classic_t',
    shaftStyle:
      item.rarity === 'legendary'
        ? 'blade_rib'
        : item.rarity === 'epic'
          ? 'twin_flex'
          : 'standard',
    stringStyle:
      item.rarity === 'legendary'
        ? 'lightning_stencil'
        : item.rarity === 'epic'
          ? 'sweetspot_stencil'
          : 'classic',
    gripStyle: item.rarity === 'common' ? 'classic_wrap' : 'pro_flared',
  };
}

function mkRacket(
  id: string,
  en: string,
  bn: string,
  rarity: Rarity,
  price: number,
  currency: CurrencyType,
  pCol: string,
  sCol: string,
  aCol: string,
  reach: number,
  pwrPct: number,
  frameShape: FrameShape,
  descEn: string,
  descBn: string
): CatalogItem {
  return {
    id,
    category: 'racket',
    name: { en, bn },
    description: { en: descEn, bn: descBn },
    rarity,
    price,
    currency,
    primaryColor: pCol,
    secondaryColor: sCol,
    accentColor: aCol,
    frameShape,
    racketDesign: RACKET_DESIGN_BY_ID[id],
    perk: { reachBonus: reach, powerGainMul: Number((1 + pwrPct / 100).toFixed(2)) },
    perkLabel: {
      en: `+${reach}px Reach · +${pwrPct}% Power`,
      bn: `+${reach}px রিচ · +${pwrPct}% পাওয়ার`,
    },
  };
}

export const CATALOG_ITEMS: CatalogItem[] = [
  // ---------- Archetypes (8) ----------
  {
    id: 'arch_rafi',
    category: 'archetype',
    name: { bn: 'রাফি "দুরন্ত"', en: 'Rafi "The Dash"' },
    description: { bn: 'স্পাইকড হেয়ার ও দ্রুত ফুটওয়ার্ক স্ট্যান্স', en: 'Spiked hair & balanced club striker stance' },
    rarity: 'common',
    price: 0,
    currency: 'coins',
    primaryColor: '#0d7a5f',
    secondaryColor: '#34d399',
    accentColor: '#ffffff',
    starter: true,
  },
  {
    id: 'arch_nadia',
    category: 'archetype',
    name: { bn: 'নাদিয়া "স্কাই এইস"', en: 'Nadia "Sky Ace"' },
    description: { bn: 'হাই পনিটেইল ও নেট-ড্রপ স্পেশালিস্ট', en: 'High ponytail & nimble net-play silhouette' },
    rarity: 'rare',
    price: 260,
    currency: 'coins',
    primaryColor: '#0ea5e9',
    secondaryColor: '#bae6fd',
    accentColor: '#f59e0b',
  },
  {
    id: 'arch_tariq',
    category: 'archetype',
    name: { bn: 'তারেক "আয়রন ওয়াল"', en: 'Tariq "Iron Wall"' },
    description: { bn: 'চওড়া শোল্ডার ও শক্তিশালী ডিফেন্স লুক', en: 'Broad-shoulder power build with crisp fade' },
    rarity: 'epic',
    price: 520,
    currency: 'coins',
    primaryColor: '#dc2626',
    secondaryColor: '#fca5a5',
    accentColor: '#fbbf24',
  },
  {
    id: 'arch_zayed',
    category: 'archetype',
    name: { bn: 'জায়েদ "শ্যাডো"', en: 'Zayed "Shadow"' },
    description: { bn: 'রহস্যময় প্রো চ্যাম্পিয়ন হেয়ারস্টাইল', en: 'Swept wind-cut hair & intense focused gaze' },
    rarity: 'legendary',
    price: 75,
    currency: 'gems',
    primaryColor: '#4f46e5',
    secondaryColor: '#c7d2fe',
    accentColor: '#facc15',
  },
  {
    id: 'arch_mehedi',
    category: 'archetype',
    name: { bn: 'মেহেদী "স্টিল"', en: 'Mehedi "Steel"' },
    description: { bn: 'ক্লিন স্টাবল ও ডানহাতে স্ম্যাশ স্পেশালিস্ট', en: 'Athletic build, sharp stubble & rally precision' },
    rarity: 'common',
    price: 180,
    currency: 'coins',
    primaryColor: '#0284c7',
    secondaryColor: '#cbd5e1',
    accentColor: '#38bdf8',
  },
  {
    id: 'arch_farhan',
    category: 'archetype',
    name: { bn: 'ফারহান "ব্লিটজ"', en: 'Farhan "Blitz"' },
    description: { bn: 'ডাইনামিক স্প্রিন্টার বডি ও টেক্সচার্ড কার্ল', en: 'Lean sprinter posture built for tight net lunges' },
    rarity: 'rare',
    price: 340,
    currency: 'coins',
    primaryColor: '#059669',
    secondaryColor: '#a7f3d0',
    accentColor: '#fde047',
  },
  {
    id: 'arch_ananya',
    category: 'archetype',
    name: { bn: 'অনন্যা "নাইটহক"', en: 'Ananya "Nighthawk"' },
    description: { bn: 'শ্রেণিবদ্ধ প্রো অ্যাক্রিলিক টার্ন মাস্টার', en: 'Crisp layered bob & aggressive cross-court reach' },
    rarity: 'epic',
    price: 620,
    currency: 'coins',
    primaryColor: '#7c3aed',
    secondaryColor: '#ddd6fe',
    accentColor: '#f472b6',
  },
  {
    id: 'arch_vikram',
    category: 'archetype',
    name: { bn: 'ভিক্টর "এপেক্স" (VIP)', en: 'Viktor "Apex" VIP' },
    description: { bn: 'ফ্রি মাইলস্টোন রিওয়ার্ড — লেভেল ৫-এ আনলক করুন', en: 'Free VIP Milestone · Reach Level 5 to unlock' },
    rarity: 'legendary',
    price: 0,
    currency: 'milestone',
    isLimited: true,
    limitedTag: { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
    milestone: DEFAULT_VIP_MILESTONES.arch_vikram,
    primaryColor: '#b45309',
    secondaryColor: '#fef08a',
    accentColor: '#f59e0b',
  },

  // ---------- Jerseys (15) ----------
  {
    id: 'jersey_emerald',
    category: 'jersey',
    name: { bn: 'ক্লাব এমেরাল্ড কিট', en: 'Emerald Club Kit' },
    description: { bn: 'স্থানীয় ব্যাডমিন্টন মাঠের অফিশিয়াল সবুজ জার্সি', en: 'Official local court green & slate stripe kit' },
    rarity: 'common',
    price: 0,
    currency: 'coins',
    primaryColor: '#0d7a5f',
    secondaryColor: '#ecfdf5',
    accentColor: '#34d399',
    jerseyPattern: 'stripe',
    starter: true,
  },
  {
    id: 'jersey_navy_club',
    category: 'jersey',
    name: { bn: 'ডাকআউট নেভি কিট', en: 'Dugout Navy Kit' },
    description: { bn: 'সন্ধ্যায় অনুশীলনের হালকা নেভি-সাদা কিট', en: 'Breathable evening training navy & pearl kit' },
    rarity: 'common',
    price: 140,
    currency: 'coins',
    primaryColor: '#1e3a8a',
    secondaryColor: '#e2e8f0',
    accentColor: '#60a5fa',
    jerseyPattern: 'solid',
  },
  {
    id: 'jersey_coral',
    category: 'jersey',
    name: { bn: 'কোরাল স্প্রিন্ট জার্সি', en: 'Coral Sprint Jersey' },
    description: { bn: 'উদ্দীপ্ত কোরাল রেড ও সাদা ব্রেদেবল ফ্যাব্রিক', en: 'High-visibility coral red mesh training top' },
    rarity: 'common',
    price: 170,
    currency: 'coins',
    primaryColor: '#e11d48',
    secondaryColor: '#ffe4e6',
    accentColor: '#fb7185',
    jerseyPattern: 'chevron',
  },
  {
    id: 'jersey_olive',
    category: 'jersey',
    name: { bn: 'টার্ফ অলিভ ড্রিফট', en: 'Turf Olive Drift' },
    description: { bn: 'অলিভ-মস স্পোর্টস ডাবলস জার্সি', en: 'Tactical olive & mint stripe tournament jersey' },
    rarity: 'common',
    price: 190,
    currency: 'coins',
    primaryColor: '#3f6212',
    secondaryColor: '#ecfccb',
    accentColor: '#a3e635',
    jerseyPattern: 'stripe',
  },
  {
    id: 'jersey_crimson',
    category: 'jersey',
    name: { bn: 'ক্রিমসন ড্রাগন জার্সি', en: 'Crimson Dragon Kit' },
    description: { bn: 'গোল্ড চেভ্রন ও লাল ম্যাচ-ডে ডিজাইন', en: 'Deep scarlet kit with gold chevron accents' },
    rarity: 'rare',
    price: 220,
    currency: 'coins',
    primaryColor: '#b91c1c',
    secondaryColor: '#1e293b',
    accentColor: '#fbbf24',
    jerseyPattern: 'chevron',
  },
  {
    id: 'jersey_midnight',
    category: 'jersey',
    name: { bn: 'ঢাকা নাইট প্রো', en: 'Dhaka Night Pro' },
    description: { bn: 'ফ্লাডলাইট নাইট ম্যাচের নেভি-সায়ান কিট', en: 'Floodlight navy kit with electric ice trim' },
    rarity: 'rare',
    price: 280,
    currency: 'coins',
    primaryColor: '#0f172a',
    secondaryColor: '#1e3a8a',
    accentColor: '#38bdf8',
    jerseyPattern: 'gradient',
  },
  {
    id: 'jersey_volt_teal',
    category: 'jersey',
    name: { bn: 'আর্কটিক ভোল্ট প্রো', en: 'Arctic Volt Pro' },
    description: { bn: 'ঠান্ডা সায়ান ও গোল্ডেন লাইন জ্যামিতিক জার্সি', en: 'Crisp glacier teal with golden collar trim' },
    rarity: 'rare',
    price: 330,
    currency: 'coins',
    primaryColor: '#0e7490',
    secondaryColor: '#cffafe',
    accentColor: '#facc15',
    jerseyPattern: 'stripe',
  },
  {
    id: 'jersey_sunset',
    category: 'jersey',
    name: { bn: 'ফ্লাডলাইট অ্যাম্বার কিট', en: 'Floodlight Amber Kit' },
    description: { bn: 'গরম সন্ধ্যার গোধূলি রঙের গ্রেডিয়েন্ট কিট', en: 'Dusk-orange gradient court uniform' },
    rarity: 'rare',
    price: 360,
    currency: 'coins',
    primaryColor: '#c2410c',
    secondaryColor: '#431407',
    accentColor: '#fdba74',
    jerseyPattern: 'gradient',
  },
  {
    id: 'jersey_tiger',
    category: 'jersey',
    name: { bn: 'রয়্যাল টাইগার স্ট্রাইপ', en: 'Royal Tiger Stripe' },
    description: { bn: 'বেঙ্গল টাইগার স্ট্রাইপ প্যাটার্ন প্রো কিট', en: 'Bold amber & obsidian Bengal stripe kit' },
    rarity: 'epic',
    price: 480,
    currency: 'coins',
    primaryColor: '#ea580c',
    secondaryColor: '#18181b',
    accentColor: '#fde047',
    jerseyPattern: 'tiger',
  },
  {
    id: 'jersey_phantom',
    category: 'jersey',
    name: { bn: 'ফ্যান্টম ভায়োলেট প্রো', en: 'Phantom Violet Pro' },
    description: { bn: 'ইন্ডোর-আউটডোর এপিক গ্র্যাডিয়েন্ট ডাবলস জার্সি', en: 'Sleek ultraviolet gradient uniform' },
    rarity: 'epic',
    price: 540,
    currency: 'coins',
    primaryColor: '#5b21b6',
    secondaryColor: '#1e1b4b',
    accentColor: '#c4b5fd',
    jerseyPattern: 'chevron',
  },
  {
    id: 'jersey_carbon_stealth',
    category: 'jersey',
    name: { bn: 'স্টেলথ কার্বন ব্লেড', en: 'Stealth Carbon Weave' },
    description: { bn: 'ম্যাট ব্ল্যাক ও নিওন গ্রিন হাই-টেক কিট', en: 'Matte obsidian weave with lime seam lines' },
    rarity: 'epic',
    price: 610,
    currency: 'coins',
    primaryColor: '#111827',
    secondaryColor: '#030712',
    accentColor: '#84cc16',
    jerseyPattern: 'stripe',
  },
  {
    id: 'jersey_champion',
    category: 'jersey',
    name: { bn: 'গোল্ডেন চ্যাম্পিয়ন', en: 'Golden Champion Regalia' },
    description: { bn: 'সোনালি ও সাদা প্রিমিয়াম টুর্নামেন্ট জার্সি', en: 'Ivory & 24k gold championship uniform' },
    rarity: 'legendary',
    price: 80,
    currency: 'gems',
    primaryColor: '#f8fafc',
    secondaryColor: '#0f172a',
    accentColor: '#f59e0b',
    jerseyPattern: 'chevron',
  },
  {
    id: 'jersey_aurora',
    category: 'jersey',
    name: { bn: 'অরোরা ফিনিক্স কিট', en: 'Aurora Phoenix Vest' },
    description: { bn: 'রঙিন ক্রিস্টাল ফিনিক্স গ্রেডিয়েন্ট জার্সি', en: 'Iridescent emerald-sapphire tournament vest' },
    rarity: 'legendary',
    price: 110,
    currency: 'gems',
    primaryColor: '#047857',
    secondaryColor: '#1e3a8a',
    accentColor: '#fbbf24',
    jerseyPattern: 'gradient',
  },
  {
    id: 'jersey_royal_vip',
    category: 'jersey',
    name: { bn: 'সোভেরেইন রয়েল প্যাকেজ (VIP)', en: 'Sovereign Gold VIP Suit' },
    description: { bn: 'ফ্রি মাইলস্টোন রিওয়ার্ড — ১০টি ম্যাচ খেলে আনলক করুন', en: 'Free VIP Milestone · Play 10 matches to unlock' },
    rarity: 'legendary',
    price: 0,
    currency: 'milestone',
    isLimited: true,
    limitedTag: { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
    milestone: DEFAULT_VIP_MILESTONES.jersey_royal_vip,
    primaryColor: '#18181b',
    secondaryColor: '#b45309',
    accentColor: '#fde047',
    jerseyPattern: 'tiger',
  },
  {
    id: 'jersey_cyber_pulse',
    category: 'jersey',
    name: { bn: 'সাইবার নিয়োন স্যুট', en: 'Cyber Neon Pulse' },
    description: { bn: 'ইলেকট্রিক পিঙ্ক ও ব্ল্যাক মাস্টার্স কিট', en: 'Cyber crimson & electric blue arena jersey' },
    rarity: 'epic',
    price: 590,
    currency: 'coins',
    primaryColor: '#9d174d',
    secondaryColor: '#0f172a',
    accentColor: '#22d3ee',
    jerseyPattern: 'gradient',
  },

  // ---------- Headgear (14) ----------
  {
    id: 'head_none',
    category: 'headgear',
    name: { bn: 'কোনো হেডগিয়ার নয়', en: 'Classic Clean' },
    description: { bn: 'হেডগিয়ার ছাড়া স্বাভাবিক লুক', en: 'No headwear equipped' },
    rarity: 'common',
    price: 0,
    currency: 'coins',
    primaryColor: '#64748b',
    secondaryColor: '#cbd5e1',
    accentColor: '#ffffff',
    headgearStyle: 'none',
    starter: true,
  },
  {
    id: 'head_sweatband',
    category: 'headgear',
    name: { bn: 'অ্যাথলেটিক সোয়েটব্যান্ড', en: 'Pro Sweatband' },
    description: { bn: 'কপালে স্পোর্টি টেরি-ক্লথ ব্যান্ড', en: 'Crisp court sweatband for intense rallies' },
    rarity: 'common',
    price: 120,
    currency: 'coins',
    primaryColor: '#e11d48',
    secondaryColor: '#ffffff',
    accentColor: '#fda4af',
    headgearStyle: 'sweatband',
  },
  {
    id: 'head_emerald_band',
    category: 'headgear',
    name: { bn: 'এমেরাল্ড হেডব্যান্ড', en: 'Emerald Club Band' },
    description: { bn: 'মাঠের অফিশিয়াল সবুজ স্পোর্টস ব্যান্ড', en: 'Official emerald breathable terry headband' },
    rarity: 'common',
    price: 135,
    currency: 'coins',
    primaryColor: '#10b981',
    secondaryColor: '#064e3b',
    accentColor: '#a7f3d0',
    headgearStyle: 'sweatband',
  },
  {
    id: 'head_cap_navy',
    category: 'headgear',
    name: { bn: 'স্ট্রিট কোর্ট ক্যাপ', en: 'Court Backwards Cap' },
    description: { bn: 'রিভার্স ব্রিম ক্লাসিক স্ট্রিট ক্যাপ', en: 'Reversed-brim classic street badminton cap' },
    rarity: 'common',
    price: 190,
    currency: 'coins',
    primaryColor: '#1e293b',
    secondaryColor: '#38bdf8',
    accentColor: '#f8fafc',
    headgearStyle: 'cap',
  },
  {
    id: 'head_ninja',
    category: 'headgear',
    name: { bn: 'ফ্লোটিং হেডব্যান্ড', en: 'Flowing Ninja Band' },
    description: { bn: 'পেছনে ওড়া স্টাইলিশ রিবন ব্যান্ড', en: 'Tailed cloth headband reacting to sprints' },
    rarity: 'rare',
    price: 290,
    currency: 'coins',
    primaryColor: '#0f172a',
    secondaryColor: '#ef4444',
    accentColor: '#f87171',
    headgearStyle: 'ninja',
  },
  {
    id: 'head_ninja_azure',
    category: 'headgear',
    name: { bn: 'অ্যাজুর উইন্ড রিবন', en: 'Azure Wind Ribbon' },
    description: { bn: 'গতিতে পেছনে দুলতে থাকা আকাশী রিবন', en: 'Sky-blue tailed band fluttering mid-rally' },
    rarity: 'rare',
    price: 310,
    currency: 'coins',
    primaryColor: '#0369a1',
    secondaryColor: '#38bdf8',
    accentColor: '#e0f2fe',
    headgearStyle: 'ninja',
  },
  {
    id: 'head_cap_crimson',
    category: 'headgear',
    name: { bn: 'রেড ডেভিল প্রো ক্যাপ', en: 'Crimson Striker Cap' },
    description: { bn: 'রেসিং স্ট্রাইপসহ অ্যাথলেটিক ক্যাপ', en: 'Racing-trim crimson outdoor cap' },
    rarity: 'rare',
    price: 340,
    currency: 'coins',
    primaryColor: '#b91c1c',
    secondaryColor: '#f8fafc',
    accentColor: '#fbbf24',
    headgearStyle: 'cap',
  },
  {
    id: 'head_visor',
    category: 'headgear',
    name: { bn: 'টার্ফ সান ভাইজর', en: 'Court Aero Visor' },
    description: { bn: 'হালকা অ্যারোডাইনামিক স্পোর্টস ভাইজর', en: 'Lightweight aerodynamic court visor cap' },
    rarity: 'epic',
    price: 420,
    currency: 'coins',
    primaryColor: '#0284c7',
    secondaryColor: '#f8fafc',
    accentColor: '#38bdf8',
    headgearStyle: 'visor',
  },
  {
    id: 'head_visor_gold',
    category: 'headgear',
    name: { bn: 'অ্যাম্বার প্রো ভাইজর', en: 'Amber Floodlight Visor' },
    description: { bn: 'হাই-ফ্লাডলাইট গ্লেয়ার প্রোটেকশন ভাইজর', en: 'Glare-shielded translucent amber visor' },
    rarity: 'epic',
    price: 460,
    currency: 'coins',
    primaryColor: '#18181b',
    secondaryColor: '#f59e0b',
    accentColor: '#fde047',
    headgearStyle: 'visor',
  },
  {
    id: 'head_shades',
    category: 'headgear',
    name: { bn: 'নাইট শেডস গগলস', en: 'Night Flash Shades' },
    description: { bn: 'স্টাইলিশ স্লিক স্পোর্টস সানগ্লাস', en: 'Sleek tinted wraparound court eyewear' },
    rarity: 'epic',
    price: 540,
    currency: 'coins',
    primaryColor: '#111827',
    secondaryColor: '#f59e0b',
    accentColor: '#fde047',
    headgearStyle: 'shades',
  },
  {
    id: 'head_shades_cyber',
    category: 'headgear',
    name: { bn: 'হলো ভিশন গগলস', en: 'Holo Cyber Shades' },
    description: { bn: 'ফিউচারিস্টিক সায়ান ভিশন স্পোর্টস গ্লাস', en: 'Iridescent cyan court tactical visor shades' },
    rarity: 'epic',
    price: 620,
    currency: 'coins',
    primaryColor: '#0f172a',
    secondaryColor: '#22d3ee',
    accentColor: '#a5f3fc',
    headgearStyle: 'shades',
  },
  {
    id: 'head_crown',
    category: 'headgear',
    name: { bn: 'কোর্ট কিং ক্রাউন', en: 'Smash Sovereign Crown' },
    description: { bn: 'টুর্নামেন্ট চ্যাম্পিয়নদের রাজকীয় মুকুট', en: 'Gleaming gold crown for court legends' },
    rarity: 'legendary',
    price: 90,
    currency: 'gems',
    primaryColor: '#f59e0b',
    secondaryColor: '#fef08a',
    accentColor: '#ef4444',
    headgearStyle: 'crown',
  },
  {
    id: 'head_ice_crown',
    category: 'headgear',
    name: { bn: 'ডায়মন্ড এইস ক্রাউন', en: 'Diamond Ace Tiara' },
    description: { bn: 'প্ল্যাটিনাম ও আইস-ক্রিস্টাল চ্যাম্পিয়ন মুকুট', en: 'Platinum-trimmed crystal tournament crown' },
    rarity: 'legendary',
    price: 115,
    currency: 'gems',
    primaryColor: '#e2e8f0',
    secondaryColor: '#38bdf8',
    accentColor: '#ffffff',
    headgearStyle: 'crown',
  },
  {
    id: 'head_emperor_halo',
    category: 'headgear',
    name: { bn: 'এম্পেরর গোল্ড হ্যালো (VIP)', en: 'Emperor 24K Crown' },
    description: { bn: 'ফ্রি মাইলস্টোন রিওয়ার্ড — টানা ৩ জয়ে আনলক করুন', en: 'Free VIP Milestone · Reach a 3-win streak to unlock' },
    rarity: 'legendary',
    price: 0,
    currency: 'milestone',
    isLimited: true,
    limitedTag: { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
    milestone: DEFAULT_VIP_MILESTONES.head_emperor_halo,
    primaryColor: '#fbbf24',
    secondaryColor: '#fffbeb',
    accentColor: '#f97316',
    headgearStyle: 'crown',
  },

  // ---------- Rackets (30 total — spanning club, speed, control, smash & VIP tiers!) ----------
  {
    id: 'racket_club',
    category: 'racket',
    name: { bn: 'ক্লাব অ্যালয় র‍্যাকেট', en: 'Club Alloy Racket' },
    description: { bn: 'সুস্থির কন্ট্রোলসহ স্ট্যান্ডার্ড র‍্যাকেট', en: 'Reliable balanced aluminum-frame club racket' },
    rarity: 'common',
    price: 0,
    currency: 'coins',
    primaryColor: '#475569',
    secondaryColor: '#cbd5e1',
    accentColor: '#34d399',
    frameShape: 'oval',
    racketDesign: RACKET_DESIGN_BY_ID.racket_club,
    starter: true,
    perkLabel: { bn: 'ব্যালান্সড স্ট্যাটস', en: 'Balanced Control' },
  },
  mkRacket('racket_breeze', 'Breeze Steel 100', 'ব্রিজ স্টিল ১০০', 'common', 130, 'coins', '#64748b', '#e2e8f0', '#38bdf8', 2, 2, 'oval', 'Smooth starter steel frame for steady clears', 'নির্ভুল ক্লিয়ারের জন্য টেকসই স্টিল ফ্রেম'),
  mkRacket('racket_emerald_lite', 'Emerald Lite 200', 'এমেরাল্ড লাইট ২০০', 'common', 165, 'coins', '#065f46', '#6ee7b7', '#ffffff', 2, 3, 'isometric', 'Club green graphite composite with extra sweet spot', 'বড় সুইট-স্পটসহ গ্রিন গ্রাফাইট র‍্যাকেট'),
  mkRacket('racket_ash_duo', 'Ashwood Classic', 'অ্যাশউড ক্লাসিক', 'common', 185, 'coins', '#78350f', '#fde68a', '#f59e0b', 3, 2, 'oval', 'Heritage matte frame tuned for crisp drop control', 'নিখুঁত নেট ড্রপের জন্য ক্লাসিক ব্যালান্সড ফ্রেম'),
  mkRacket('racket_sparrow', 'Sparrow Feather 15', 'স্প্যারো ফেদার ১৫', 'common', 210, 'coins', '#334155', '#94a3b8', '#f43f5e', 3, 3, 'aero', 'Head-light maneuverable frame for quick defense', 'দ্রুত ডিফেন্সের জন্য হেড-লাইট অ্যারো ফ্রেম'),
  mkRacket('racket_graphite_star', 'Graphite Star 250', 'গ্রাফাইট স্টার ২৫০', 'common', 240, 'coins', '#1e293b', '#e2e8f0', '#22d3ee', 3, 4, 'isometric', 'Twin-carbon shaft delivering reliable punch', 'স্থির শট ও পাওয়ারের জন্য টুইন-কার্বন শ্যাফ্ট'),

  mkRacket('racket_carbon', 'Carbon Striker 300', 'কার্বন স্ট্রাইকার ৩০০', 'rare', 320, 'coins', '#1e293b', '#38bdf8', '#e0f2fe', 4, 5, 'isometric', 'Crisp carbon weave with +4px hit reach', 'দ্রুত সুইং ও বাড়তি সুইট-স্পট রেঞ্জ'),
  mkRacket('racket_falcon_wing', 'Falcon Wing 400', 'ফ্যালকন উইং ৪০০', 'rare', 350, 'coins', '#0f766e', '#5eead4', '#facc15', 4, 6, 'aero', 'Slender aerodynamic bevel slicing through rallies', 'অ্যারোডাইনামিক ফ্রেমে ঝড়ো র‍্যালি স্পিড'),
  mkRacket('racket_cobalt_edge', 'Cobalt Edge 500', 'কোবাল্ট এজ ৫০০', 'rare', 380, 'coins', '#1d4ed8', '#93c5fd', '#ffffff', 5, 5, 'isometric', 'Extended shaft adding 5px net & overhead reach', 'বাড়তি শ্যাফ্ট লেন্থসহ ৫px অতিরিক্ত রিচ'),
  mkRacket('racket_crimson_swift', 'Crimson Swift 6', 'ক্রিমসন সুইফট ৬', 'rare', 410, 'coins', '#be123c', '#fda4af', '#fde047', 4, 7, 'teardrop', 'Stiff frame boosting mid-court flat drive snap', 'মিড-কোর্ট ড্রাইভ শটে বাড়তি গতি'),
  mkRacket('racket_titanium_mesh', 'Titanium Mesh 77', 'টাইটানিয়াম মেশ ৭৭', 'rare', 440, 'coins', '#475569', '#f1f5f9', '#34d399', 5, 6, 'aero', 'Titanium-reinforced crown resisting string torque', 'শক্তিশালী ফ্রেমে স্ট্রিং টেনশন ধরে রাখে'),
  mkRacket('racket_monsoon', 'Monsoon Cut X2', 'মনসুন কাট এক্স২', 'rare', 465, 'coins', '#0369a1', '#0ea5e9', '#a7f3d0', 5, 7, 'teardrop', 'Teardrop power pocket built for steep drops', 'ডিপ ক্লিয়ার ও শার্প ড্রপের আদর্শ সমন্বয়'),
  mkRacket('racket_jade_wave', 'Jade Wave 66', 'জেড ওয়েভ ৬৬', 'rare', 485, 'coins', '#047857', '#a7f3d0', '#fbbf24', 5, 8, 'isometric', 'High-repulsion jade weave for crisp clear shots', 'হাই-রিপালশন স্ট্রিংসহ গভীর ব্যাককোর্ট শট'),

  mkRacket('racket_venom', 'Venom Fang Pro', 'ভেনম ফ্যাং প্রো', 'epic', 580, 'coins', '#064e3b', '#10b981', '#a3e635', 5, 12, 'teardrop', 'High-tension neon strings · +12% Power gain', 'হাই-টেনশন স্ট্রিং ও দ্রুত পাওয়ার চার্জ'),
  mkRacket('racket_blaze_force', 'Blaze Force 880', 'ব্লেজ ফোর্স ৮৮০', 'epic', 620, 'coins', '#9a3412', '#fb923c', '#fef08a', 6, 11, 'isometric', 'Heavy-head smash specialist with molten trim', 'হেভি-হেড স্ম্যাশ স্পেশালিস্ট প্রো র‍্যাকেট'),
  mkRacket('racket_cyclone_z', 'Cyclone Z-Force', 'সাইক্লোন জেড-ফোর্স', 'epic', 660, 'coins', '#312e81', '#818cf8', '#38bdf8', 6, 12, 'aero', 'Vortex frame geometry stabilizing fast drives', 'ফ্ল্যাট ড্রাইভ ও কাউন্টার অ্যাটাকে অসাধারণ'),
  mkRacket('racket_obsidian_arc', 'Obsidian Arc 9', 'অবসিডিয়ান আর্ক ৯', 'epic', 710, 'coins', '#0f172a', '#64748b', '#f43f5e', 7, 10, 'isometric', '7px reach advantage across defensive dives', 'ডিফেন্সিভ ডাইভে ৭px অতিরিক্ত রিচ'),
  mkRacket('racket_glacier_mint', 'Glacier Mint Pro', 'গ্লেসিয়ার মিন্ট প্রো', 'epic', 750, 'coins', '#0f766e', '#2dd4bf', '#ffffff', 6, 13, 'aero', 'Cryo-cured carbon shaft charging smashes faster', 'অति দ্রুত স্ম্যাশ মিটার পূর্ণ করে'),
  mkRacket('racket_scarlet_sabre', 'Scarlet Sabre S', 'স্কারলেট স্যাবার এস', 'epic', 790, 'coins', '#881337', '#f43f5e', '#fde047', 6, 14, 'teardrop', 'Razor-thin aero edge built for steep net kills', 'নেট কিল ও ক্রস-স্ম্যাশের জন্য সেরা'),
  mkRacket('racket_storm_breaker', 'Storm Breaker 7', 'স্টর্ম ব্রেকার ৭', 'epic', 830, 'coins', '#1e1b4b', '#6366f1', '#22d3ee', 7, 13, 'isometric', 'Dual-whip flex shaft amplifying overhead smashes', 'ওভারহেড স্ম্যাশে বাড়তি ফ্লেক্স গতি'),
  mkRacket('racket_dragon_pulse', 'Dragon Pulse V', 'ড্রাগন পালস ভি', 'epic', 55, 'gems', '#7f1d1d', '#ef4444', '#fbbf24', 7, 14, 'teardrop', 'Tournament-grade crimson dragon tension frame', 'টুর্নামেন্ট গ্রেড ড্রাগন স্ট্রিং ফ্রেম'),

  mkRacket('racket_thunder', 'Thunderbolt X', 'থান্ডারবোল্ট এক্স', 'legendary', 85, 'gems', '#b45309', '#fbbf24', '#fef08a', 7, 16, 'isometric', 'Twin-carbon frame · +7px Reach · +16% Power', 'অতি দ্রুত স্ম্যাশ চার্জ ও বড় রিচ'),
  mkRacket('racket_astrox_apex', 'Astrox Apex 99', 'অ্যাস্ট্রক্স এপেক্স ৯৯', 'legendary', 105, 'gems', '#1e293b', '#f97316', '#fde047', 8, 17, 'teardrop', 'Pro tungsten balance weighting explosive smashes', 'টাংস্টেন ব্যালেন্সে বিস্ফোরক স্ম্যাশ পাওয়ার'),
  mkRacket('racket_hyperion_lux', 'Hyperion Lux Tour', 'হাইপেরিয়ন লাক্স ট্যুর', 'legendary', 120, 'gems', '#4c1d95', '#a855f7', '#e0f2fe', 8, 18, 'aero', 'Ultralight aerospace weave with +8px hit window', 'অ্যারোস্পেস কার্বন উইভে +৮px হিট রেঞ্জ'),
  mkRacket('racket_valkyrie_frost', 'Valkyrie Frost IX', 'ভালকিরি ফ্রস্ট ৯', 'legendary', 135, 'gems', '#0c4a6e', '#38bdf8', '#f8fafc', 9, 17, 'isometric', 'Glacial precision head for unstoppable cross-drops', 'আইসি ক্রস-ড্রপ ও স্ম্যাশের মাস্টার র‍্যাকেট'),
  mkRacket('racket_inferno_phoenix', 'Inferno Phoenix Z', 'ইনফার্নো ফিনিক্স জেড', 'legendary', 150, 'gems', '#7c2d12', '#ef4444', '#facc15', 8, 20, 'teardrop', 'Blazing +20% smash meter fill on every rally hit', 'প্রতি হিটে +২০% দ্রুত পাওয়ার চার্জ'),
  mkRacket('racket_eclipse_prime', 'Eclipse Prime 01', 'এক্লিপ্স প্রাইম ০১', 'legendary', 165, 'gems', '#09090b', '#a855f7', '#34d399', 9, 19, 'aero', 'Stealth pro signature carbon blade', 'প্রো সিগনেচার ব্ল্যাক-নিওন কার্বন ব্লেড'),
  mkRacket('racket_zenith_emerald', 'Zenith Emerald Tour', 'জেনিথ এমেরাল্ড ট্যুর', 'legendary', 175, 'gems', '#022c22', '#10b981', '#fde047', 9, 20, 'isometric', 'Master series club flagship celebrating the court', 'ক্লাব ফ্ল্যাগশিপ মাস্টার সিরিজ র‍্যাকেট'),
  {
    id: 'racket_sovereign_gold',
    category: 'racket',
    name: { bn: 'সোভেরেইন গোল্ড ২৪কে (VIP)', en: 'Sovereign 24K Gold VIP' },
    description: { bn: 'ফ্রি মাইলস্টোন — গোল্ড টায়ার (1180+ ELO) · +১০px রিচ ও +২২% পাওয়ার', en: 'Free VIP Milestone · Reach Gold Tier · +10px Reach · +22% Power' },
    rarity: 'legendary',
    price: 0,
    currency: 'milestone',
    isLimited: true,
    limitedTag: { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
    milestone: DEFAULT_VIP_MILESTONES.racket_sovereign_gold,
    primaryColor: '#78350f',
    secondaryColor: '#facc15',
    accentColor: '#ffffff',
    frameShape: 'aero',
    racketDesign: RACKET_DESIGN_BY_ID.racket_sovereign_gold,
    perk: { reachBonus: 10, powerGainMul: 1.22 },
    perkLabel: { bn: '+১০px রিচ · +২২% পাওয়ার', en: '+10px Reach · +22% Power' },
  },
  {
    id: 'racket_celestial_dragon',
    category: 'racket',
    name: { bn: 'সেলেস্টিয়াল ড্রাগন X (VIP)', en: 'Celestial Dragon X VIP' },
    description: { bn: 'ফ্রি মাইলস্টোন — ১০টি র‍্যাঙ্কড PvP জয় · +৯px রিচ ও +২৪% পাওয়ার', en: 'Free VIP Milestone · Win 10 Ranked PvP · +9px Reach · +24% Power' },
    rarity: 'legendary',
    price: 0,
    currency: 'milestone',
    isLimited: true,
    limitedTag: { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
    milestone: DEFAULT_VIP_MILESTONES.racket_celestial_dragon,
    primaryColor: '#450a0a',
    secondaryColor: '#f59e0b',
    accentColor: '#38bdf8',
    frameShape: 'teardrop',
    racketDesign: RACKET_DESIGN_BY_ID.racket_celestial_dragon,
    perk: { reachBonus: 9, powerGainMul: 1.24 },
    perkLabel: { bn: '+৯px রিচ · +২৪% পাওয়ার', en: '+9px Reach · +24% Power' },
  },

  // ---------- Shoes (11) ----------
  {
    id: 'shoes_court',
    category: 'shoes',
    name: { bn: 'ক্লাসিক কোর্ট ট্রেইনার', en: 'Classic Court Trainers' },
    description: { bn: 'নন-মার্কিং সোল ও স্বাভাবিক গ্রিপ', en: 'Standard non-marking court grip sneakers' },
    rarity: 'common',
    price: 0,
    currency: 'coins',
    primaryColor: '#f8fafc',
    secondaryColor: '#334155',
    accentColor: '#0d7a5f',
    starter: true,
    perkLabel: { bn: 'স্ট্যান্ডার্ড স্পিড', en: 'Standard Footwork' },
  },
  {
    id: 'shoes_gum_basic',
    category: 'shoes',
    name: { bn: 'গাম-সোল ক্লাব গ্রিপ', en: 'Gum-Sole Club Grip' },
    description: { bn: 'হালকা অ্যাক্রিলিক কোর্ট ট্র্যাকশন', en: 'Reliable gum rubber tread · +2% Speed' },
    rarity: 'common',
    price: 160,
    currency: 'coins',
    primaryColor: '#cbd5e1',
    secondaryColor: '#92400e',
    accentColor: '#0f172a',
    perk: { speedMul: 1.02, staminaRegenMul: 1.03 },
    perkLabel: { bn: '+২% স্পিড · +৩% স্ট্যামিনা', en: '+2% Speed · +3% Stamina' },
  },
  {
    id: 'shoes_aero',
    category: 'shoes',
    name: { bn: 'স্প্রিন্ট অ্যারো ৯', en: 'Sprint Aero IX' },
    description: { bn: 'হালকা জাল বডি ও +৪% মুভমেন্ট স্পিড', en: 'Featherweight mesh · +4% court speed' },
    rarity: 'rare',
    price: 250,
    currency: 'coins',
    primaryColor: '#0284c7',
    secondaryColor: '#ffffff',
    accentColor: '#7dd3fc',
    perk: { speedMul: 1.04, staminaRegenMul: 1.06 },
    perkLabel: { bn: '+৪% স্পিড · +৬% স্ট্যামিনা', en: '+4% Speed · +6% Stamina' },
  },
  {
    id: 'shoes_emerald_glide',
    category: 'shoes',
    name: { bn: 'এমেরাল্ড গ্লাইড প্রো', en: 'Emerald Glide Pro' },
    description: { bn: 'উন্নত কুশনিং ও দ্রুত কর্নার টার্ন', en: 'Cushioned heel · +5% Speed · +8% Stamina' },
    rarity: 'rare',
    price: 340,
    currency: 'coins',
    primaryColor: '#059669',
    secondaryColor: '#0f172a',
    accentColor: '#6ee7b7',
    perk: { speedMul: 1.05, staminaRegenMul: 1.08 },
    perkLabel: { bn: '+৫% স্পিড · +৮% স্ট্যামিনা', en: '+5% Speed · +8% Stamina' },
  },
  {
    id: 'shoes_magma',
    category: 'shoes',
    name: { bn: 'ম্যাগমা ড্যাশ বুট', en: 'Magma Dash Runners' },
    description: { bn: 'দ্রুত ড্যাশ রিকভারি ও +৬% স্পিড', en: 'Responsive sole · +6% speed & +12% regen' },
    rarity: 'epic',
    price: 490,
    currency: 'coins',
    primaryColor: '#991b1b',
    secondaryColor: '#f97316',
    accentColor: '#fde047',
    perk: { speedMul: 1.06, staminaRegenMul: 1.12 },
    perkLabel: { bn: '+৬% স্পিড · +১২% স্ট্যামিনা', en: '+6% Speed · +12% Stamina' },
  },
  {
    id: 'shoes_carbon_step',
    category: 'shoes',
    name: { bn: 'কার্বন স্টেপ এক্স', en: 'Carbon Step X' },
    description: { bn: 'কার্বন প্লেট সাপোর্ট ও +৭% ফুটওয়ার্ক স্পিড', en: 'Carbon torsion plate · +7% Speed · +12% Stamina' },
    rarity: 'epic',
    price: 620,
    currency: 'coins',
    primaryColor: '#1e1b4b',
    secondaryColor: '#6366f1',
    accentColor: '#38bdf8',
    perk: { speedMul: 1.07, staminaRegenMul: 1.12 },
    perkLabel: { bn: '+৭% স্পিড · +১২% স্ট্যামিনা', en: '+7% Speed · +12% Stamina' },
  },
  {
    id: 'shoes_volt',
    category: 'shoes',
    name: { bn: 'ভোল্ট গোল্ড রানার্স', en: 'Volt Gold Runners' },
    description: { bn: 'সর্বোচ্চ ফুটওয়ার্ক ও অ্যারেনা গ্রিপ', en: 'Pro elite tread · +8% speed & +15% regen' },
    rarity: 'legendary',
    price: 70,
    currency: 'gems',
    primaryColor: '#18181b',
    secondaryColor: '#facc15',
    accentColor: '#ffffff',
    perk: { speedMul: 1.08, staminaRegenMul: 1.15 },
    perkLabel: { bn: '+৮% স্পিড · +১৫% স্ট্যামিনা', en: '+8% Speed · +15% Stamina' },
  },
  {
    id: 'shoes_phantom_air',
    category: 'shoes',
    name: { bn: 'ফ্যান্টম এয়ার এলিট', en: 'Phantom Air Elite' },
    description: { bn: 'অতি হালকা প্রো বাউন্স ও +৯% স্পিড', en: 'Air-chamber sole · +9% Speed · +16% Stamina' },
    rarity: 'legendary',
    price: 95,
    currency: 'gems',
    primaryColor: '#312e81',
    secondaryColor: '#22d3ee',
    accentColor: '#e0f2fe',
    perk: { speedMul: 1.09, staminaRegenMul: 1.16 },
    perkLabel: { bn: '+৯% স্পিড · +১৬% স্ট্যামিনা', en: '+9% Speed · +16% Stamina' },
  },
  {
    id: 'shoes_crimson_jet',
    category: 'shoes',
    name: { bn: 'ক্রিমসন জেট প্রো', en: 'Crimson Jet Stride' },
    description: { bn: 'বিস্ফোরক লঞ্জ গ্রিপ ও +৮% স্পিড', en: 'Zero-slip court sole · +8% Speed · +18% Stamina' },
    rarity: 'legendary',
    price: 110,
    currency: 'gems',
    primaryColor: '#7f1d1d',
    secondaryColor: '#f8fafc',
    accentColor: '#fbbf24',
    perk: { speedMul: 1.08, staminaRegenMul: 1.18 },
    perkLabel: { bn: '+৮% স্পিড · +১৮% স্ট্যামিনা', en: '+8% Speed · +18% Stamina' },
  },
  {
    id: 'shoes_titanium_apex',
    category: 'shoes',
    name: { bn: 'টাইটানিয়াম এপেক্স বুট (VIP)', en: 'Titanium Apex Boots VIP' },
    description: { bn: 'ফ্রি মাইলস্টোন — ৫টি ম্যাচ জিতুন · +১১% স্পিড ও +২০% স্ট্যামিনা', en: 'Free VIP Milestone · Win 5 matches · +11% Speed · +20% Regen' },
    rarity: 'legendary',
    price: 0,
    currency: 'milestone',
    isLimited: true,
    limitedTag: { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
    milestone: DEFAULT_VIP_MILESTONES.shoes_titanium_apex,
    primaryColor: '#09090b',
    secondaryColor: '#f59e0b',
    accentColor: '#fde047',
    perk: { speedMul: 1.11, staminaRegenMul: 1.2 },
    perkLabel: { bn: '+১১% স্পিড · +২০% স্ট্যামিনা', en: '+11% Speed · +20% Stamina' },
  },
  {
    id: 'shoes_mint_pulse',
    category: 'shoes',
    name: { bn: 'মিন্ট পালস স্প্রিন্টার', en: 'Mint Pulse Sprinters' },
    description: { bn: 'দ্রুত পায়ের মুভমেন্টের জন্য মিন্ট-হোয়াইট জুতা', en: 'Breathable mint sprint shoes · +5% Speed' },
    rarity: 'rare',
    price: 295,
    currency: 'coins',
    primaryColor: '#14b8a6',
    secondaryColor: '#f8fafc',
    accentColor: '#0f172a',
    perk: { speedMul: 1.05, staminaRegenMul: 1.05 },
    perkLabel: { bn: '+৫% স্পিড · +৫% স্ট্যামিনা', en: '+5% Speed · +5% Stamina' },
  },

  // ---------- Trails (10) ----------
  {
    id: 'trail_classic',
    category: 'trail',
    name: { bn: 'ক্লাসিক হোয়াইট ফেদার', en: 'Classic Feather Breeze' },
    description: { bn: 'পরিচ্ছন্ন সাদা শাটল ট্রেইল', en: 'Clean white shuttle flight arc' },
    rarity: 'common',
    price: 0,
    currency: 'coins',
    primaryColor: '#f8fafc',
    secondaryColor: '#cbd5e1',
    accentColor: '#94a3b8',
    starter: true,
  },
  {
    id: 'trail_mist',
    category: 'trail',
    name: { bn: 'আকাশী মিস্ট ট্রেইল', en: 'Sky Mist Arc' },
    description: { bn: 'নরম নীলাভ শাটল বাতাসের রেখা', en: 'Soft sky-blue airflow streak behind clears' },
    rarity: 'common',
    price: 150,
    currency: 'coins',
    primaryColor: '#bae6fd',
    secondaryColor: '#38bdf8',
    accentColor: '#f0f9ff',
  },
  {
    id: 'trail_emerald',
    category: 'trail',
    name: { bn: 'এমেরাল্ড উইন্ড ট্রেইল', en: 'Emerald Wind Stream' },
    description: { bn: 'সবুজ ঝলমলে শাটল বাতাস ট্রেইল', en: 'Crisp mint-green wind ribbons behind shots' },
    rarity: 'rare',
    price: 240,
    currency: 'coins',
    primaryColor: '#34d399',
    secondaryColor: '#10b981',
    accentColor: '#d1fae5',
  },
  {
    id: 'trail_crimson_cut',
    category: 'trail',
    name: { bn: 'ক্রিমসন স্ল্যাশ ট্রেইল', en: 'Crimson Slash Arc' },
    description: { bn: 'তীক্ষ্ণ লাল রিবন শাটল ফ্লাইট', en: 'Sharp ruby ribbon trailing fast flat drives' },
    rarity: 'rare',
    price: 310,
    currency: 'coins',
    primaryColor: '#fb7185',
    secondaryColor: '#e11d48',
    accentColor: '#ffe4e6',
  },
  {
    id: 'trail_inferno',
    category: 'trail',
    name: { bn: 'ইনফার্নো ফ্লেম ট্রেইল', en: 'Inferno Flame Trail' },
    description: { bn: 'আগুনের ফুলকিসহ বিধ্বংসী স্ম্যাশ ট্রেইল', en: 'Blazing amber embers on every smash' },
    rarity: 'epic',
    price: 510,
    currency: 'coins',
    primaryColor: '#f97316',
    secondaryColor: '#ef4444',
    accentColor: '#fef08a',
  },
  {
    id: 'trail_void_violet',
    category: 'trail',
    name: { bn: 'ভয়েড প্লাজমা ট্রেইল', en: 'Void Plasma Stream' },
    description: { bn: 'নিওন বেগুনি প্লাজমা শাটল ট্রেইল', en: 'Deep ultraviolet plasma wake on power shots' },
    rarity: 'epic',
    price: 580,
    currency: 'coins',
    primaryColor: '#a855f7',
    secondaryColor: '#6366f1',
    accentColor: '#f3e8ff',
  },
  {
    id: 'trail_frost_spark',
    category: 'trail',
    name: { bn: 'আইস ক্রিস্টাল ট্রেইল', en: 'Frost Crystal Wake' },
    description: { bn: 'তুষারকণার ঝিকিমিকি শাটল স্ট্রিম', en: 'Crystalline frost glint along high lobs' },
    rarity: 'epic',
    price: 640,
    currency: 'coins',
    primaryColor: '#67e8f9',
    secondaryColor: '#0284c7',
    accentColor: '#ffffff',
  },
  {
    id: 'trail_lightning',
    category: 'trail',
    name: { bn: 'আর্ক লাইটনিং ট্রেইল', en: 'Arc Lightning Trail' },
    description: { bn: 'বিদ্যুৎ চমকানো ইলেকট্রিক ট্রেইল', en: 'Crackling sky-blue electric arcs on impact' },
    rarity: 'legendary',
    price: 65,
    currency: 'gems',
    primaryColor: '#38bdf8',
    secondaryColor: '#6366f1',
    accentColor: '#e0f2fe',
  },
  {
    id: 'trail_phoenix_nova',
    category: 'trail',
    name: { bn: 'ফিনিক্স সুপারনোভা', en: 'Phoenix Supernova' },
    description: { bn: 'সোনালি ও রুবি আগুনের ঝড়', en: 'Radiant gold-and-ruby comet arc on every smash' },
    rarity: 'legendary',
    price: 85,
    currency: 'gems',
    primaryColor: '#fbbf24',
    secondaryColor: '#dc2626',
    accentColor: '#fffbeb',
  },
  {
    id: 'trail_celestial_gold',
    category: 'trail',
    name: { bn: 'সেলেস্টিয়াল স্টারডাস্ট (VIP)', en: 'Celestial 24K Stardust VIP' },
    description: { bn: 'ফ্রি মাইলস্টোন — ১৫টি পাওয়ার স্ম্যাশ করে আনলক করুন', en: 'Free VIP Milestone · Score 15 power smashes to unlock' },
    rarity: 'legendary',
    price: 0,
    currency: 'milestone',
    isLimited: true,
    limitedTag: { bn: 'VIP মাইলস্টোন', en: 'FREE MILESTONE' },
    milestone: DEFAULT_VIP_MILESTONES.trail_celestial_gold,
    primaryColor: '#facc15',
    secondaryColor: '#f59e0b',
    accentColor: '#ffffff',
  },
];

let activeCatalogItems: CatalogItem[] = CATALOG_ITEMS;

export function setDynamicCatalogItems(items: CatalogItem[]): void {
  if (Array.isArray(items) && items.length > 0) {
    activeCatalogItems = items;
  } else {
    activeCatalogItems = CATALOG_ITEMS;
  }
}

export function getActiveCatalogItems(): CatalogItem[] {
  return activeCatalogItems;
}

export const CRATE_DEFINITIONS: CrateDefinition[] = [
  {
    id: 'crate_club',
    name: { bn: 'ক্লাব মেম্বার ক্রেট', en: 'Club Member Crate' },
    description: {
      bn: 'সাধারণ ও রেয়ার জার্সি, হেডগিয়ার এবং জুতার জন্য সাশ্রয়ী বক্স',
      en: 'Affordable starter box for jerseys, headwear & court shoes',
    },
    cost: 160,
    currency: 'coins',
    accentColor: '#0d7a5f',
    odds: { common: 45, rare: 40, epic: 13, legendary: 2 },
  },
  {
    id: 'crate_champion',
    name: { bn: 'চ্যাম্পিয়ন প্রো ক্রেট', en: 'Champion Pro Crate' },
    description: {
      bn: 'উচ্চ এপিক ও লেজেন্ডারি চান্সসহ র‍্যাকেট ও ট্রেইল ক্রেট',
      en: 'Elevated Epic & Legendary odds featuring pro rackets & trails',
    },
    cost: 420,
    currency: 'coins',
    accentColor: '#0284c7',
    odds: { common: 10, rare: 45, epic: 35, legendary: 10 },
  },
  {
    id: 'crate_mythic',
    name: { bn: 'মিথিক এইস ভল্ট', en: 'Mythic Ace Vault' },
    description: {
      bn: 'গ্যারান্টিড এপিক অথবা লেজেন্ডারি আইটেম!',
      en: 'Guaranteed Epic or Legendary showcase drop!',
    },
    cost: 45,
    currency: 'gems',
    accentColor: '#d97706',
    odds: { common: 0, rare: 0, epic: 62, legendary: 38 },
  },
];

export const BUTTON_LAYOUT_PRESETS: Record<
  Exclude<ButtonLayoutConfig['preset'], 'custom'>,
  {
    name: { bn: string; en: string };
    leftHanded: boolean;
    touchOffsets: Record<TouchActionId, TouchButtonOffset>;
  }
> = {
  split: {
    name: { bn: 'ডিফল্ট স্প্লিট', en: 'Default Split' },
    leftHanded: false,
    touchOffsets: {
      joystick: { x: 14, y: 71 },
      dash: { x: 64, y: 78 },
      hit_drive: { x: 76, y: 81 },
      hit_drop: { x: 79, y: 58 },
      hit_clear: { x: 91, y: 54 },
      hit_smash: { x: 89, y: 77 },
    },
  },
  claw: {
    name: { bn: 'প্রো ক্ল (Claw)', en: 'Pro 4-Finger Claw' },
    leftHanded: false,
    touchOffsets: {
      joystick: { x: 13, y: 73 },
      dash: { x: 14, y: 34 },
      hit_clear: { x: 88, y: 30 },
      hit_drop: { x: 76, y: 61 },
      hit_drive: { x: 75, y: 81 },
      hit_smash: { x: 89, y: 77 },
    },
  },
  compact: {
    name: { bn: 'কম্প্যাক্ট থাম্ব', en: 'Compact Thumb' },
    leftHanded: false,
    touchOffsets: {
      joystick: { x: 13, y: 73 },
      dash: { x: 68, y: 80 },
      hit_drive: { x: 79, y: 82 },
      hit_drop: { x: 81, y: 61 },
      hit_clear: { x: 91, y: 59 },
      hit_smash: { x: 91, y: 80 },
    },
  },
  lefty: {
    name: { bn: 'বাম-হাতি ফ্লিপ', en: 'Left-Handed Flip' },
    leftHanded: true,
    touchOffsets: {
      joystick: { x: 86, y: 71 },
      dash: { x: 36, y: 78 },
      hit_drive: { x: 24, y: 81 },
      hit_drop: { x: 21, y: 58 },
      hit_clear: { x: 9, y: 54 },
      hit_smash: { x: 11, y: 77 },
    },
  },
};

export const DEFAULT_KEY_BINDINGS: Record<KeyActionId, string> = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  dash: 'ShiftLeft',
  hit_clear: 'KeyJ',
  hit_drop: 'KeyK',
  hit_drive: 'KeyL',
  hit_smash: 'Space',
};

export function createDefaultEquipped(): EquippedLoadout {
  return {
    archetypeId: 'arch_rafi',
    skinTone: SKIN_TONES[1],
    hairColor: HAIR_COLORS[0],
    eyeColor: EYE_COLORS[0],
    hairStyle: 'spiky',
    facialHair: 'none',
    bodyBuild: 'athletic',
    sleeveStyle: 'wrist_tape',
    jerseyId: 'jersey_emerald',
    headgearId: 'head_none',
    racketId: 'racket_club',
    shoesId: 'shoes_court',
    trailId: 'trail_classic',
  };
}

const VALID_HAIR_STYLES: HairStyle[] = ['spiky', 'sweep', 'fade', 'ponytail', 'curls', 'bob'];
const VALID_FACIAL_HAIRS: FacialHairStyle[] = ['none', 'stubble', 'goatee', 'beard'];
const VALID_BODY_BUILDS: BodyBuild[] = ['slim', 'athletic', 'broad'];
const VALID_SLEEVE_STYLES: SleeveStyle[] = ['none', 'wrist_tape', 'arm_sleeve', 'pro_band'];

export function getDefaultHairStyleForArchetype(archetypeId: string): HairStyle {
  if (archetypeId === 'arch_nadia') return 'ponytail';
  if (archetypeId === 'arch_tariq') return 'fade';
  if (archetypeId === 'arch_zayed') return 'sweep';
  if (archetypeId === 'arch_ananya') return 'bob';
  if (archetypeId === 'arch_farhan') return 'curls';
  return 'spiky';
}

function inferDefaultTraitsFromArchetype(archetypeId: string): {
  hairStyle: HairStyle;
  bodyBuild: BodyBuild;
} {
  if (archetypeId === 'arch_nadia') return { hairStyle: 'ponytail', bodyBuild: 'athletic' };
  if (archetypeId === 'arch_tariq') return { hairStyle: 'fade', bodyBuild: 'broad' };
  if (archetypeId === 'arch_zayed') return { hairStyle: 'sweep', bodyBuild: 'athletic' };
  if (archetypeId === 'arch_ananya') return { hairStyle: 'bob', bodyBuild: 'slim' };
  if (archetypeId === 'arch_farhan') return { hairStyle: 'curls', bodyBuild: 'slim' };
  return { hairStyle: 'spiky', bodyBuild: 'athletic' };
}

export function normalizeEquipped(raw?: Partial<EquippedLoadout> | null): EquippedLoadout {
  const base = createDefaultEquipped();
  if (!raw || typeof raw !== 'object') return base;

  const archetypeId =
    typeof raw.archetypeId === 'string' && raw.archetypeId.trim() ? raw.archetypeId : base.archetypeId;
  const inferred = inferDefaultTraitsFromArchetype(archetypeId);

  return {
    archetypeId,
    skinTone: typeof raw.skinTone === 'string' && raw.skinTone.trim() ? raw.skinTone : base.skinTone,
    hairColor: typeof raw.hairColor === 'string' && raw.hairColor.trim() ? raw.hairColor : base.hairColor,
    eyeColor: typeof raw.eyeColor === 'string' && raw.eyeColor.trim() ? raw.eyeColor : base.eyeColor,
    hairStyle:
      raw.hairStyle && VALID_HAIR_STYLES.includes(raw.hairStyle) ? raw.hairStyle : inferred.hairStyle,
    facialHair:
      raw.facialHair && VALID_FACIAL_HAIRS.includes(raw.facialHair) ? raw.facialHair : base.facialHair,
    bodyBuild:
      raw.bodyBuild && VALID_BODY_BUILDS.includes(raw.bodyBuild) ? raw.bodyBuild : inferred.bodyBuild,
    sleeveStyle:
      raw.sleeveStyle && VALID_SLEEVE_STYLES.includes(raw.sleeveStyle)
        ? raw.sleeveStyle
        : base.sleeveStyle,
    jerseyId: typeof raw.jerseyId === 'string' && raw.jerseyId.trim() ? raw.jerseyId : base.jerseyId,
    headgearId:
      typeof raw.headgearId === 'string' && raw.headgearId.trim() ? raw.headgearId : base.headgearId,
    racketId: typeof raw.racketId === 'string' && raw.racketId.trim() ? raw.racketId : base.racketId,
    shoesId: typeof raw.shoesId === 'string' && raw.shoesId.trim() ? raw.shoesId : base.shoesId,
    trailId: typeof raw.trailId === 'string' && raw.trailId.trim() ? raw.trailId : base.trailId,
  };
}

export function createDefaultSettings(language: 'bn' | 'en' = 'bn'): GameSettings {
  return {
    masterVolume: 0.75,
    sfxEnabled: true,
    ambienceEnabled: true,
    particles: 'high',
    screenShake: true,
    showPerf: false,
    language,
  };
}

export function createDefaultButtonLayout(): ButtonLayoutConfig {
  return {
    preset: 'split',
    scale: 1,
    opacity: 0.88,
    leftHanded: false,
    touchOffsets: { ...BUTTON_LAYOUT_PRESETS.split.touchOffsets },
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
  };
}

export function normalizeButtonLayout(
  raw?: Partial<ButtonLayoutConfig> | null
): ButtonLayoutConfig {
  const base = createDefaultButtonLayout();
  if (!raw || typeof raw !== 'object') return base;

  const presetKey =
    raw.preset && raw.preset !== 'custom' && raw.preset in BUTTON_LAYOUT_PRESETS
      ? raw.preset
      : 'split';
  const presetOffsets = BUTTON_LAYOUT_PRESETS[presetKey].touchOffsets;
  const rawOffsets = (raw.touchOffsets ?? {}) as Record<string, TouchButtonOffset | undefined>;
  const hasNewFormat = Boolean(rawOffsets.joystick && rawOffsets.hit_smash);

  const touchOffsets: Record<TouchActionId, TouchButtonOffset> = {
    joystick:
      hasNewFormat && rawOffsets.joystick
        ? { ...rawOffsets.joystick }
        : { ...presetOffsets.joystick },
    dash:
      hasNewFormat && rawOffsets.dash
        ? { ...rawOffsets.dash }
        : { ...presetOffsets.dash },
    hit_clear:
      hasNewFormat && rawOffsets.hit_clear
        ? { ...rawOffsets.hit_clear }
        : { ...presetOffsets.hit_clear },
    hit_drop:
      hasNewFormat && rawOffsets.hit_drop
        ? { ...rawOffsets.hit_drop }
        : { ...presetOffsets.hit_drop },
    hit_drive:
      hasNewFormat && rawOffsets.hit_drive
        ? { ...rawOffsets.hit_drive }
        : { ...presetOffsets.hit_drive },
    hit_smash:
      hasNewFormat && rawOffsets.hit_smash
        ? { ...rawOffsets.hit_smash }
        : { ...presetOffsets.hit_smash },
  };

  const rawKeys = (raw.keyBindings ?? {}) as Record<string, string | undefined>;
  const keyBindings: Record<KeyActionId, string> = {
    left: rawKeys.left || DEFAULT_KEY_BINDINGS.left,
    right: rawKeys.right || DEFAULT_KEY_BINDINGS.right,
    jump: rawKeys.jump || DEFAULT_KEY_BINDINGS.jump,
    dash: rawKeys.dash || DEFAULT_KEY_BINDINGS.dash,
    hit_clear: rawKeys.hit_clear || DEFAULT_KEY_BINDINGS.hit_clear,
    hit_drop: rawKeys.hit_drop || rawKeys.drop || DEFAULT_KEY_BINDINGS.hit_drop,
    hit_drive: rawKeys.hit_drive || DEFAULT_KEY_BINDINGS.hit_drive,
    hit_smash: rawKeys.hit_smash || rawKeys.hit || DEFAULT_KEY_BINDINGS.hit_smash,
  };

  return {
    preset: raw.preset ?? base.preset,
    scale:
      typeof raw.scale === 'number' && Number.isFinite(raw.scale)
        ? Math.max(0.7, Math.min(1.5, raw.scale))
        : base.scale,
    opacity:
      typeof raw.opacity === 'number' && Number.isFinite(raw.opacity)
        ? Math.max(0.3, Math.min(1.0, raw.opacity))
        : base.opacity,
    leftHanded: Boolean(raw.leftHanded),
    touchOffsets,
    keyBindings,
  };
}

export const DEFAULT_ACTIVE_SEASON: ActiveSeasonConfig = {
  seasonId: 'season_1',
  number: 1,
  name: { bn: 'সিজন ১: ফ্লাডলাইট সার্জ', en: 'Season 1: Floodlight Surge' },
  startAt: '2026-12-01T00:00:00.000Z',
  endAt: '2027-01-17T23:59:59.000Z',
  resetBaseRating: 1000,
  rewards: {
    gold: { coins: 400, gems: 25 },
    platinum: { coins: 800, gems: 55 },
    diamond: { coins: 1400, gems: 100 },
    master: { coins: 2500, gems: 180 },
  },
  archive: [],
};

export function createStarterProfile(
  playerId: string,
  displayName: string,
  authProvider: AuthProviderType,
  language: 'bn' | 'en' = 'bn'
): PlayerProfile {
  return {
    playerId,
    displayName: displayName.trim().slice(0, 24) || 'Player',
    authProvider,
    coins: 350,
    gems: 30,
    rating: 1000,
    wins: 0,
    losses: 0,
    matchesPlayed: 0,
    smashes: 0,
    winStreak: 0,
    bestStreak: 0,
    xp: 0,
    level: 1,
    seasonId: DEFAULT_ACTIVE_SEASON.seasonId,
    seasonRating: 1000,
    seasonWins: 0,
    seasonLosses: 0,
    seasonPeakTier: 'bronze',
    rankedMatchesPlayed: 0,
    rankedWins: 0,
    claimedMilestones: [],
    equipped: createDefaultEquipped(),
    ownedItems: [...STARTER_ITEMS],
    settings: createDefaultSettings(language),
    buttonLayout: createDefaultButtonLayout(),
  };
}

export function getCatalogItem(id: string, items: CatalogItem[] = activeCatalogItems): CatalogItem {
  return items.find((i) => i.id === id) ?? items[0] ?? CATALOG_ITEMS[0];
}

export function getEquipmentPerks(
  equipped: EquippedLoadout,
  items: CatalogItem[] = activeCatalogItems
): {
  speedMul: number;
  powerGainMul: number;
  reachBonus: number;
  staminaRegenMul: number;
} {
  const racket = getCatalogItem(equipped.racketId, items);
  const shoes = getCatalogItem(equipped.shoesId, items);
  return {
    speedMul: shoes.perk?.speedMul ?? 1,
    powerGainMul: racket.perk?.powerGainMul ?? 1,
    reachBonus: racket.perk?.reachBonus ?? 0,
    staminaRegenMul: shoes.perk?.staminaRegenMul ?? 1,
  };
}

export function getRankTier(rating: number): RankTier {
  if (rating >= 1800) return 'master';
  if (rating >= 1550) return 'diamond';
  if (rating >= 1350) return 'platinum';
  if (rating >= 1180) return 'gold';
  if (rating >= 1040) return 'silver';
  return 'bronze';
}

export function getRankTierLabel(tier: RankTier, lang: 'bn' | 'en'): string {
  const map: Record<RankTier, { bn: string; en: string }> = {
    bronze: { bn: 'ব্রোঞ্জ ক্লাব', en: 'Bronze Club' },
    silver: { bn: 'সিলভার স্ট্রাইকার', en: 'Silver Striker' },
    gold: { bn: 'গোল্ড ফ্লাইট', en: 'Gold Flight' },
    platinum: { bn: 'প্ল্যাটিনাম এইস', en: 'Platinum Ace' },
    diamond: { bn: 'ডায়মন্ড লিজেন্ড', en: 'Diamond Legend' },
    master: { bn: 'স্ম্যাশ মাস্টার', en: 'Smash Master' },
  };
  return map[tier][lang];
}

export function calculateEloDelta(
  playerRating: number,
  opponentRating: number,
  won: boolean,
  kFactor = 32
): number {
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const actual = won ? 1 : 0;
  return Math.round(kFactor * (actual - expected));
}

export function calculateLevelFromXp(xp: number): number {
  return Math.max(1, Math.min(500, Math.floor(xp / 180) + 1));
}

export const RANK_TIER_ORDER: RankTier[] = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
  'master',
];

export const RANK_TIER_THRESHOLDS: Record<RankTier, number> = {
  bronze: 0,
  silver: 1040,
  gold: 1180,
  platinum: 1350,
  diamond: 1550,
  master: 1800,
};

export function getRankTierProgress(rating: number): {
  tier: RankTier;
  nextTier: RankTier | null;
  floor: number;
  ceil: number;
  pct: number;
  pointsToNext: number;
} {
  const safe = Math.max(100, Math.round(rating));
  const tier = getRankTier(safe);
  const idx = RANK_TIER_ORDER.indexOf(tier);
  const floor = tier === 'bronze' ? 800 : RANK_TIER_THRESHOLDS[tier];
  if (idx >= RANK_TIER_ORDER.length - 1) {
    return { tier, nextTier: null, floor, ceil: 2200, pct: 100, pointsToNext: 0 };
  }
  const nextTier = RANK_TIER_ORDER[idx + 1];
  const ceil = RANK_TIER_THRESHOLDS[nextTier];
  const pct = Math.max(0, Math.min(100, ((safe - floor) / Math.max(1, ceil - floor)) * 100));
  return {
    tier,
    nextTier,
    floor,
    ceil,
    pct,
    pointsToNext: Math.max(0, ceil - safe),
  };
}

export function getHighestTier(a: RankTier, b: RankTier): RankTier {
  return RANK_TIER_ORDER.indexOf(a) >= RANK_TIER_ORDER.indexOf(b) ? a : b;
}

export function getMilestoneProgress(
  profile: Pick<
    PlayerProfile,
    'matchesPlayed' | 'wins' | 'rankedWins' | 'smashes' | 'bestStreak' | 'level' | 'rating'
  >,
  milestone: VipMilestoneSpec
): { current: number; target: number; pct: number; met: boolean } {
  let current = 0;
  switch (milestone.metric) {
    case 'matchesPlayed':
      current = profile.matchesPlayed ?? 0;
      break;
    case 'wins':
      current = profile.wins ?? 0;
      break;
    case 'rankedWins':
      current = profile.rankedWins ?? profile.wins ?? 0;
      break;
    case 'smashes':
      current = profile.smashes ?? 0;
      break;
    case 'bestStreak':
      current = profile.bestStreak ?? 0;
      break;
    case 'level':
      current = profile.level ?? 1;
      break;
    case 'rating':
      current = profile.rating ?? 1000;
      break;
  }
  const target = Math.max(1, Math.round(milestone.target));
  const met = current >= target;
  const pct = Math.max(0, Math.min(100, (current / target) * 100));
  return { current, target, pct, met };
}

export function getItemMilestone(item: CatalogItem): VipMilestoneSpec | null {
  if (item.milestone && typeof item.milestone.target === 'number') {
    return item.milestone;
  }
  if (DEFAULT_VIP_MILESTONES[item.id]) {
    return DEFAULT_VIP_MILESTONES[item.id];
  }
  if (item.isLimited || item.currency === 'milestone' || item.currency === 'money') {
    return {
      metric: 'wins',
      target: 10,
      label: { bn: '১০টি ম্যাচ জিতুন', en: 'Win 10 Matches' },
    };
  }
  return null;
}

export function isMilestoneClaimable(profile: PlayerProfile, item: CatalogItem): boolean {
  if (profile.ownedItems.includes(item.id)) return false;
  if (item.currency !== 'milestone' && !item.isLimited) return false;
  const m = getItemMilestone(item);
  if (!m) return false;
  return getMilestoneProgress(profile, m).met;
}

export function getSeasonCountdown(
  endAtIso: string,
  nowMs = Date.now()
): { days: number; hours: number; minutes: number; ended: boolean; label: string } {
  const endMs = Date.parse(endAtIso);
  if (!Number.isFinite(endMs) || endMs <= nowMs) {
    return { days: 0, hours: 0, minutes: 0, ended: true, label: 'Ended' };
  }
  const diff = endMs - nowMs;
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return {
    days,
    hours,
    minutes,
    ended: false,
    label: `${days}d ${hours}h`,
  };
}

export function normalizeActiveSeason(raw?: Partial<ActiveSeasonConfig> | null): ActiveSeasonConfig {
  const base = DEFAULT_ACTIVE_SEASON;
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      name: { ...base.name },
      rewards: {
        gold: { ...base.rewards.gold },
        platinum: { ...base.rewards.platinum },
        diamond: { ...base.rewards.diamond },
        master: { ...base.rewards.master },
      },
      archive: [],
    };
  }
  return {
    seasonId:
      typeof raw.seasonId === 'string' && /^[a-zA-Z0-9_\-]{2,48}$/.test(raw.seasonId)
        ? raw.seasonId
        : base.seasonId,
    number:
      typeof raw.number === 'number' && Number.isFinite(raw.number)
        ? Math.max(1, Math.min(999, Math.round(raw.number)))
        : base.number,
    name: {
      bn: typeof raw.name?.bn === 'string' && raw.name.bn.trim() ? raw.name.bn.trim().slice(0, 60) : base.name.bn,
      en: typeof raw.name?.en === 'string' && raw.name.en.trim() ? raw.name.en.trim().slice(0, 60) : base.name.en,
    },
    startAt: typeof raw.startAt === 'string' && raw.startAt ? raw.startAt : base.startAt,
    endAt: typeof raw.endAt === 'string' && raw.endAt ? raw.endAt : base.endAt,
    resetBaseRating:
      typeof raw.resetBaseRating === 'number' && Number.isFinite(raw.resetBaseRating)
        ? Math.max(800, Math.min(1400, Math.round(raw.resetBaseRating)))
        : base.resetBaseRating,
    rewards: {
      gold: {
        coins: Number(raw.rewards?.gold?.coins ?? base.rewards.gold.coins),
        gems: Number(raw.rewards?.gold?.gems ?? base.rewards.gold.gems),
      },
      platinum: {
        coins: Number(raw.rewards?.platinum?.coins ?? base.rewards.platinum.coins),
        gems: Number(raw.rewards?.platinum?.gems ?? base.rewards.platinum.gems),
      },
      diamond: {
        coins: Number(raw.rewards?.diamond?.coins ?? base.rewards.diamond.coins),
        gems: Number(raw.rewards?.diamond?.gems ?? base.rewards.diamond.gems),
      },
      master: {
        coins: Number(raw.rewards?.master?.coins ?? base.rewards.master.coins),
        gems: Number(raw.rewards?.master?.gems ?? base.rewards.master.gems),
      },
    },
    archive: Array.isArray(raw.archive) ? raw.archive.slice(0, 12) : [],
  };
}

export function rollCrateItem(
  crate: CrateDefinition,
  ownedItems: string[],
  randFn: () => number = Math.random,
  items: CatalogItem[] = activeCatalogItems
): { item: CatalogItem; duplicate: boolean; refundCoins: number } {
  const roll = randFn() * 100;
  let rarity: Rarity = 'common';
  const c = crate.odds.common;
  const r = c + crate.odds.rare;
  const e = r + crate.odds.epic;
  if (roll < c) rarity = 'common';
  else if (roll < r) rarity = 'rare';
  else if (roll < e) rarity = 'epic';
  else rarity = 'legendary';

  // Never drop limited VIP milestone exclusives inside coin/gem mystery crates
  const nonMilestonePool = items.filter(
    (item) =>
      !item.starter &&
      item.currency !== 'milestone' &&
      item.currency !== 'money' &&
      !item.isLimited
  );
  const pool = nonMilestonePool.filter((item) => item.rarity === rarity);
  const fallbackPool =
    nonMilestonePool.length > 0 ? nonMilestonePool : items.filter((item) => !item.starter);
  const candidates = pool.length > 0 ? pool : fallbackPool;
  const unowned = candidates.filter((item) => !ownedItems.includes(item.id));
  const chosenList = unowned.length > 0 && randFn() < 0.78 ? unowned : candidates;
  const picked = chosenList[Math.floor(randFn() * chosenList.length)] ?? fallbackPool[0];
  const duplicate = ownedItems.includes(picked.id);
  const refundMap: Record<Rarity, number> = {
    common: 60,
    rare: 120,
    epic: 220,
    legendary: 400,
  };
  return {
    item: picked,
    duplicate,
    refundCoins: duplicate ? refundMap[picked.rarity] : 0,
  };
}

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-. \u0980-\u09FF]/g, '').trim();
  if (cleaned.length < 2) return 'Player';
  return cleaned.slice(0, 24);
}
