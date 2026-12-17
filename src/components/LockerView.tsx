import React, { useMemo, useState } from 'react';
import {
  Check,
  FlipHorizontal2,
  Lock,
  Palette,
  Search,
  Shirt,
  Sparkles,
  User,
} from 'lucide-react';
import { Lang } from '../courtRules';
import {
  BODY_BUILD_OPTIONS,
  EYE_COLORS,
  EquippedLoadout,
  FACIAL_HAIR_OPTIONS,
  HAIR_COLORS,
  HAIR_STYLE_OPTIONS,
  ItemCategory,
  PlayerProfile,
  SKIN_TONES,
  SLEEVE_STYLE_OPTIONS,
  getActiveCatalogItems,
  getEquipmentPerks,
  normalizeEquipped,
} from '../shared/catalog';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface LockerViewProps {
  lang: Lang;
  profile: PlayerProfile;
  onUpdateEquipped: (equipped: EquippedLoadout, displayName?: string) => Promise<void>;
  onGoToShop: () => void;
}

const CATEGORIES: Array<{ id: ItemCategory; bn: string; en: string }> = [
  { id: 'racket', bn: 'র‍্যাকেট', en: 'Rackets' },
  { id: 'jersey', bn: 'জার্সি', en: 'Jerseys' },
  { id: 'headgear', bn: 'হেডগিয়ার', en: 'Headgear' },
  { id: 'shoes', bn: 'জুতা', en: 'Shoes' },
  { id: 'trail', bn: 'শাটল ট্রেইল', en: 'Trails' },
  { id: 'archetype', bn: 'ক্যারেক্টার', en: 'Fighters' },
];

const SLOT_BY_CAT: Record<ItemCategory, keyof EquippedLoadout> = {
  archetype: 'archetypeId',
  jersey: 'jerseyId',
  headgear: 'headgearId',
  racket: 'racketId',
  shoes: 'shoesId',
  trail: 'trailId',
};

const RARITY_COLOR: Record<string, string> = {
  common: 'text-slate-300',
  rare: 'text-sky-400',
  epic: 'text-purple-400',
  legendary: 'text-amber-400',
};

export const LockerView: React.FC<LockerViewProps> = ({
  lang,
  profile,
  onUpdateEquipped,
  onGoToShop,
}) => {
  const [lockerTab, setLockerTab] = useState<'appearance' | 'gear'>('appearance');
  const [activeCat, setActiveCat] = useState<ItemCategory>('racket');
  const [searchTerm, setSearchTerm] = useState('');
  const [pose, setPose] = useState<'idle' | 'smash' | 'jump'>('idle');
  const [facing, setFacing] = useState<1 | -1>(1);
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [saving, setSaving] = useState(false);

  const normalizedEq = useMemo(() => normalizeEquipped(profile.equipped), [profile.equipped]);
  const perks = getEquipmentPerks(normalizedEq);
  const slotKey = SLOT_BY_CAT[activeCat];

  const allItems = getActiveCatalogItems();
  const items = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allItems.filter((item) => {
      if (item.category !== activeCat) return false;
      if (!q) return true;
      return (
        item.name.en.toLowerCase().includes(q) ||
        item.name.bn.toLowerCase().includes(q) ||
        item.rarity.includes(q)
      );
    });
  }, [allItems, activeCat, searchTerm]);

  const handleEquip = async (itemId: string) => {
    const next: EquippedLoadout = { ...normalizedEq, [slotKey]: itemId };
    await onUpdateEquipped(next);
  };

  const handleTrait = async <K extends keyof EquippedLoadout>(key: K, value: EquippedLoadout[K]) => {
    const next: EquippedLoadout = { ...normalizedEq, [key]: value };
    await onUpdateEquipped(next);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) return;
    setSaving(true);
    try {
      await onUpdateEquipped(normalizedEq, nameInput.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch overflow-y-auto lg:overflow-hidden">
      {/* LEFT PINNED REALISTIC FIGHTER PODIUM */}
      <aside className="lg:col-span-5 bg-[#0a1324]/85 border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3 backdrop-blur-md min-h-0">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] font-black tracking-widest uppercase text-emerald-400">
            {lang === 'bn' ? 'অপারেটর প্রিভিউ' : 'FIGHTER ARMORY'}
          </span>
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-white/10">
            {(['idle', 'smash', 'jump'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPose(p)}
                className={`px-2 py-1 rounded text-[10px] font-extrabold uppercase cursor-pointer ${
                  pose === p ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFacing((f) => (f === 1 ? -1 : 1))}
              aria-label="Flip preview direction"
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-[210px] flex items-center justify-center">
          <CharacterPreviewCanvas
            equipped={normalizedEq}
            width={300}
            height={255}
            pose={pose}
            facing={facing}
            podium
          />
        </div>

        {/* Name + Stats footer */}
        <div className="space-y-2.5 shrink-0">
          <form onSubmit={handleSaveName} className="flex gap-2">
            <div className="relative flex-1">
              <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                minLength={2}
                maxLength={24}
                aria-label="Fighter display name"
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#070d19] border border-white/12 text-xs font-semibold text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              {lang === 'bn' ? 'সেভ' : 'Save'}
            </button>
          </form>

          <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
            <div className="bg-[#070d19]/80 border border-white/8 rounded-lg py-1.5 px-1">
              <div className="text-slate-400 text-[10px]">SPD</div>
              <div className="font-mono-num font-bold text-emerald-400">
                +{Math.round((perks.speedMul - 1) * 100)}%
              </div>
            </div>
            <div className="bg-[#070d19]/80 border border-white/8 rounded-lg py-1.5 px-1">
              <div className="text-slate-400 text-[10px]">PWR</div>
              <div className="font-mono-num font-bold text-amber-400">
                +{Math.round((perks.powerGainMul - 1) * 100)}%
              </div>
            </div>
            <div className="bg-[#070d19]/80 border border-white/8 rounded-lg py-1.5 px-1">
              <div className="text-slate-400 text-[10px]">REACH</div>
              <div className="font-mono-num font-bold text-sky-400">+{perks.reachBonus}px</div>
            </div>
            <div className="bg-[#070d19]/80 border border-white/8 rounded-lg py-1.5 px-1">
              <div className="text-slate-400 text-[10px]">REGEN</div>
              <div className="font-mono-num font-bold text-emerald-300">
                +{Math.round((perks.staminaRegenMul - 1) * 100)}%
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* RIGHT TACTICAL CUSTOMIZATION & INVENTORY PANE */}
      <section className="lg:col-span-7 bg-[#0a1324]/85 border border-white/10 rounded-xl p-4 flex flex-col gap-3 backdrop-blur-md min-h-0">
        {/* Top Mode Tabs: Appearance & Build vs Gear & Rackets */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="locker-tab-appearance"
              onClick={() => setLockerTab('appearance')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                lockerTab === 'appearance'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#070d19] text-slate-300 border border-white/10 hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'চেহারা ও গড়ন' : 'Appearance & Build'}</span>
            </button>
            <button
              type="button"
              data-testid="locker-tab-gear"
              onClick={() => setLockerTab('gear')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                lockerTab === 'gear'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-[#070d19] text-slate-300 border border-white/10 hover:text-white'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'র‍্যাকেট ও সরঞ্জাম' : 'Gear & Rackets'}</span>
            </button>
          </div>

          <span className="text-[11px] font-mono-num text-slate-400">
            {profile.ownedItems.length} / {getActiveCatalogItems().length}{' '}
            {lang === 'bn' ? 'আনলকড' : 'OWNED'}
          </span>
        </div>

        {lockerTab === 'appearance' ? (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
            {/* Color Swatches Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] font-bold text-slate-300 mb-2">
                  {lang === 'bn' ? 'ত্বকের রঙ' : 'Skin Tone'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      aria-label={`Select skin tone ${tone}`}
                      onClick={() => void handleTrait('skinTone', tone)}
                      className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                        normalizedEq.skinTone === tone
                          ? 'border-emerald-400 scale-110'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: tone }}
                    />
                  ))}
                </div>
              </div>

              <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] font-bold text-slate-300 mb-2">
                  {lang === 'bn' ? 'চুলের রঙ' : 'Hair Color'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc}
                      type="button"
                      aria-label={`Select hair color ${hc}`}
                      onClick={() => void handleTrait('hairColor', hc)}
                      className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                        normalizedEq.hairColor === hc
                          ? 'border-emerald-400 scale-110'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hc }}
                    />
                  ))}
                </div>
              </div>

              <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3">
                <div className="text-[11px] font-bold text-slate-300 mb-2">
                  {lang === 'bn' ? 'চোখের রঙ' : 'Eye Color'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EYE_COLORS.map((ec) => (
                    <button
                      key={ec}
                      type="button"
                      aria-label={`Select eye color ${ec}`}
                      onClick={() => void handleTrait('eyeColor', ec)}
                      className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                        normalizedEq.eyeColor === ec
                          ? 'border-amber-400 scale-110'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: ec }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Hair Style */}
            <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3.5 space-y-2">
              <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                {lang === 'bn' ? 'হেয়ার স্টাইল' : 'Hair Style'}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {HAIR_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`hair-style-${opt.id}`}
                    onClick={() => void handleTrait('hairStyle', opt.id)}
                    className={`py-2 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                      normalizedEq.hairStyle === opt.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {opt[lang]}
                  </button>
                ))}
              </div>
            </div>

            {/* Facial Hair + Body Build */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                  {lang === 'bn' ? 'দাড়ি ও গোঁফ' : 'Facial Hair'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {FACIAL_HAIR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`facial-hair-${opt.id}`}
                      onClick={() => void handleTrait('facialHair', opt.id)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        normalizedEq.facialHair === opt.id
                          ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                  {lang === 'bn' ? 'শারীরিক গড়ন' : 'Athletic Build'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {BODY_BUILD_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`body-build-${opt.id}`}
                      onClick={() => void handleTrait('bodyBuild', opt.id)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        normalizedEq.bodyBuild === opt.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt[lang]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Arm Sleeve / Wrist Gear */}
            <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3.5 space-y-2">
              <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                {lang === 'bn' ? 'আর্ম স্লিভ ও রিস্ট গিয়ার' : 'Arm Sleeve & Wrist Gear'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SLEEVE_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`sleeve-style-${opt.id}`}
                    onClick={() => void handleTrait('sleeveStyle', opt.id)}
                    className={`py-2 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                      normalizedEq.sleeveStyle === opt.id
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                        : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {opt[lang]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col gap-3">
            {/* Category Pills + Search */}
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap gap-1">
                {CATEGORIES.map((cat) => {
                  const count = allItems.filter((i) => i.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCat(cat.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                        activeCat === cat.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-[#070d19] border border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {cat[lang]} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={lang === 'bn' ? 'খুঁজুন...' : 'Filter...'}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#070d19] border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            {/* Scrollable Armory Item Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
              {items.map((item) => {
                const owned = profile.ownedItems.includes(item.id);
                const equipped = normalizedEq[slotKey] === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between transition-colors ${
                      equipped
                        ? 'bg-emerald-500/10 border-emerald-400'
                        : 'bg-[#070d19]/75 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                        <span className={RARITY_COLOR[item.rarity]}>{item.rarity}</span>
                        <div className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/20"
                            style={{ backgroundColor: item.primaryColor }}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/20"
                            style={{ backgroundColor: item.accentColor }}
                          />
                        </div>
                      </div>
                      <h4 className="mt-1 text-sm font-extrabold text-white">{item.name[lang]}</h4>
                      <p className="mt-0.5 text-[11px] text-slate-400">{item.description[lang]}</p>
                      {item.perkLabel ? (
                        <div className="mt-1.5 text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>{item.perkLabel[lang]}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-3">
                      {owned ? (
                        <button
                          type="button"
                          disabled={equipped}
                          onClick={() => void handleEquip(item.id)}
                          className={`w-full py-1.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                            equipped
                              ? 'bg-emerald-500 text-slate-950 cursor-default'
                              : 'bg-slate-800 hover:bg-slate-700 text-white'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {equipped
                              ? lang === 'bn'
                                ? 'সজ্জিত'
                                : 'Equipped'
                              : lang === 'bn'
                                ? 'পরিধান করুন'
                                : 'Equip'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onGoToShop}
                          className="w-full py-1.5 px-3 rounded-lg bg-slate-800/80 hover:bg-amber-400 hover:text-slate-950 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>
                            {item.price} {item.currency === 'coins' ? 'Coins' : 'Gems'} ·{' '}
                            {lang === 'bn' ? 'শপ থেকে কিনুন' : 'Unlock in Shop'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
