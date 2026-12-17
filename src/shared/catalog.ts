export type ItemCategory = 'archetype' | 'jersey' | 'headgear' | 'racket' | 'shoes' | 'trail';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type CurrencyType = 'coins' | 'gems';
export type RankTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';
export type AuthProviderType = 'google' | 'password' | 'facebook' | 'guest';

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
  currency: CurrencyType;
  accentColor: string;
  odds: Record<Rarity, number>;
}

export interface EquippedLoadout {
  archetypeId: string;
  skinTone: string;
  hairColor: string;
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
  x: number; // percentage 0..100
  y: number; // percentage 0..100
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
  equipped: EquippedLoadout;
  updatedAt?: string;
}

export const SKIN_TONES = [
  '#f6d1b8',
  '#e8b490',
  '#cc8e63',
  '#a56943',
  '#754427',
];

export const HAIR_COLORS = [
  '#111827',
  '#3f2314',
  '#7c2d12',
  '#d97706',
  '#0f766e',
  '#e2e8f0',
];

export const STARTER_ITEMS: string[] = [
  'arch_rafi',
  'jersey_emerald',
  'head_none',
  'racket_club',
  'shoes_court',
  'trail_classic',
];

export const CATALOG_ITEMS: CatalogItem[] = [
  // Archetypes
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

  // Jerseys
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
    starter: true,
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
  },

  // Headgear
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
  },

  // Rackets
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
    starter: true,
    perkLabel: { bn: 'ব্যালান্সড স্ট্যাটস', en: 'Balanced Control' },
  },
  {
    id: 'racket_carbon',
    category: 'racket',
    name: { bn: 'কার্বন স্ট্রাইকার ৩০০', en: 'Carbon Striker 300' },
    description: { bn: 'দ্রুত সুইং ও বাড়তি সুইট-স্পট রেঞ্জ', en: 'Crisp carbon weave with +4px hit reach' },
    rarity: 'rare',
    price: 320,
    currency: 'coins',
    primaryColor: '#1e293b',
    secondaryColor: '#38bdf8',
    accentColor: '#e0f2fe',
    perk: { reachBonus: 4, powerGainMul: 1.05 },
    perkLabel: { bn: '+৪px রিচ · +৫% পাওয়ার', en: '+4px Reach · +5% Power' },
  },
  {
    id: 'racket_venom',
    category: 'racket',
    name: { bn: 'ভেনম ফ্যাং প্রো', en: 'Venom Fang Pro' },
    description: { bn: 'হাই-টেনশন স্ট্রিং ও দ্রুত পাওয়ার চার্জ', en: 'High-tension neon strings · +12% Power gain' },
    rarity: 'epic',
    price: 580,
    currency: 'coins',
    primaryColor: '#064e3b',
    secondaryColor: '#10b981',
    accentColor: '#a3e635',
    perk: { reachBonus: 5, powerGainMul: 1.12 },
    perkLabel: { bn: '+৫px রিচ · +১২% পাওয়ার', en: '+5px Reach · +12% Power' },
  },
  {
    id: 'racket_thunder',
    category: 'racket',
    name: { bn: 'থান্ডারবোল্ট এক্স', en: 'Thunderbolt X' },
    description: { bn: 'অতি দ্রুত স্ম্যাশ চার্জ ও বড় রিচ', en: 'Twin-carbon frame · +7px Reach · +16% Power' },
    rarity: 'legendary',
    price: 85,
    currency: 'gems',
    primaryColor: '#b45309',
    secondaryColor: '#fbbf24',
    accentColor: '#fef08a',
    perk: { reachBonus: 7, powerGainMul: 1.16 },
    perkLabel: { bn: '+৭px রিচ · +১৬% পাওয়ার', en: '+7px Reach · +16% Power' },
  },

  // Shoes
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

  // Trails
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
];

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
    jerseyId: 'jersey_emerald',
    headgearId: 'head_none',
    racketId: 'racket_club',
    shoesId: 'shoes_court',
    trailId: 'trail_classic',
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
    equipped: createDefaultEquipped(),
    ownedItems: [...STARTER_ITEMS],
    settings: createDefaultSettings(language),
    buttonLayout: createDefaultButtonLayout(),
  };
}

export function getCatalogItem(id: string): CatalogItem {
  return CATALOG_ITEMS.find((i) => i.id === id) ?? CATALOG_ITEMS[0];
}

export function getEquipmentPerks(equipped: EquippedLoadout): {
  speedMul: number;
  powerGainMul: number;
  reachBonus: number;
  staminaRegenMul: number;
} {
  const racket = getCatalogItem(equipped.racketId);
  const shoes = getCatalogItem(equipped.shoesId);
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

export function rollCrateItem(
  crate: CrateDefinition,
  ownedItems: string[],
  randFn: () => number = Math.random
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

  const pool = CATALOG_ITEMS.filter((item) => !item.starter && item.rarity === rarity);
  const fallbackPool = CATALOG_ITEMS.filter((item) => !item.starter);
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
