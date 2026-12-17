import React, { useState } from 'react';
import { Check, Lock, Sparkles, User } from 'lucide-react';
import { Lang } from '../courtRules';
import {
  CATALOG_ITEMS,
  EquippedLoadout,
  HAIR_COLORS,
  ItemCategory,
  PlayerProfile,
  SKIN_TONES,
  getEquipmentPerks,
} from '../shared/catalog';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface LockerViewProps {
  lang: Lang;
  profile: PlayerProfile;
  onUpdateEquipped: (equipped: EquippedLoadout, displayName?: string) => Promise<void>;
  onGoToShop: () => void;
}

const CATEGORIES: Array<{ id: ItemCategory; bn: string; en: string }> = [
  { id: 'archetype', bn: 'ক্যারেক্টার', en: 'Archetype' },
  { id: 'jersey', bn: 'জার্সি', en: 'Jersey' },
  { id: 'headgear', bn: 'হেডগিয়ার', en: 'Headgear' },
  { id: 'racket', bn: 'র‍্যাকেট', en: 'Racket' },
  { id: 'shoes', bn: 'জুতা', en: 'Shoes' },
  { id: 'trail', bn: 'শাটল ট্রেইল', en: 'Shuttle Trail' },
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
  const [activeCat, setActiveCat] = useState<ItemCategory>('archetype');
  const [pose, setPose] = useState<'idle' | 'smash' | 'jump'>('idle');
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [saving, setSaving] = useState(false);

  const perks = getEquipmentPerks(profile.equipped);
  const items = CATALOG_ITEMS.filter((item) => item.category === activeCat);
  const slotKey = SLOT_BY_CAT[activeCat];

  const handleEquip = async (itemId: string) => {
    const next: EquippedLoadout = { ...profile.equipped, [slotKey]: itemId };
    await onUpdateEquipped(next);
  };

  const handleSwatch = async (key: 'skinTone' | 'hairColor', color: string) => {
    const next: EquippedLoadout = { ...profile.equipped, [key]: color };
    await onUpdateEquipped(next);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) return;
    setSaving(true);
    try {
      await onUpdateEquipped(profile.equipped, nameInput.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Character Stage */}
      <div className="lg:col-span-5 bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-emerald-400">
            {lang === 'bn' ? 'লাইভ প্রিভিউ' : 'Live Fighter Stage'}
          </span>
          <div className="inline-flex bg-slate-900 p-1 rounded-lg border border-slate-800 gap-1">
            {(['idle', 'smash', 'jump'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPose(p)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize cursor-pointer ${
                  pose === p ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <CharacterPreviewCanvas equipped={profile.equipped} width={280} height={240} pose={pose} />

        {/* Display Name Update */}
        <form onSubmit={handleSaveName} className="flex gap-2">
          <div className="relative flex-1">
            <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              minLength={2}
              maxLength={24}
              aria-label="Fighter display name"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-emerald-400"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            {lang === 'bn' ? 'নাম সেভ' : 'Save Name'}
          </button>
        </form>

        {/* Skin Tone & Hair Color Swatches */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
          <div>
            <div className="text-[11px] font-semibold text-slate-400 mb-2">
              {lang === 'bn' ? 'ত্বকের রঙ' : 'Skin Tone'}
            </div>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  aria-label={`Select skin tone ${tone}`}
                  onClick={() => handleSwatch('skinTone', tone)}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                    profile.equipped.skinTone === tone ? 'border-emerald-400 scale-110' : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: tone }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-400 mb-2">
              {lang === 'bn' ? 'চুলের রঙ' : 'Hair Color'}
            </div>
            <div className="flex flex-wrap gap-2">
              {HAIR_COLORS.map((hc) => (
                <button
                  key={hc}
                  type="button"
                  aria-label={`Select hair color ${hc}`}
                  onClick={() => handleSwatch('hairColor', hc)}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                    profile.equipped.hairColor === hc ? 'border-emerald-400 scale-110' : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: hc }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Live Equipped Stats */}
        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-800 text-xs">
          <div className="bg-slate-900/70 rounded-xl p-2.5">
            <div className="text-slate-400 text-[11px]">{lang === 'bn' ? 'মুভমেন্ট স্পিড' : 'Court Speed'}</div>
            <div className="font-mono-num font-bold text-emerald-400 mt-0.5">
              +{Math.round((perks.speedMul - 1) * 100)}%
            </div>
          </div>
          <div className="bg-slate-900/70 rounded-xl p-2.5">
            <div className="text-slate-400 text-[11px]">{lang === 'bn' ? 'পাওয়ার চার্জ' : 'Power Charge'}</div>
            <div className="font-mono-num font-bold text-amber-400 mt-0.5">
              +{Math.round((perks.powerGainMul - 1) * 100)}%
            </div>
          </div>
          <div className="bg-slate-900/70 rounded-xl p-2.5">
            <div className="text-slate-400 text-[11px]">{lang === 'bn' ? 'র‍্যাকেট রিচ' : 'Hit Reach'}</div>
            <div className="font-mono-num font-bold text-sky-400 mt-0.5">+{perks.reachBonus}px</div>
          </div>
          <div className="bg-slate-900/70 rounded-xl p-2.5">
            <div className="text-slate-400 text-[11px]">{lang === 'bn' ? 'স্ট্যামিনা রিকভারি' : 'Stamina Regen'}</div>
            <div className="font-mono-num font-bold text-emerald-300 mt-0.5">
              +{Math.round((perks.staminaRegenMul - 1) * 100)}%
            </div>
          </div>
        </div>
      </div>

      {/* Right Category Selector + Gear Cards */}
      <div className="lg:col-span-7 bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap gap-1.5 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                activeCat === cat.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {cat[lang]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {items.map((item) => {
            const owned = profile.ownedItems.includes(item.id);
            const equipped = profile.equipped[slotKey] === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 flex flex-col justify-between transition-colors ${
                  equipped
                    ? 'bg-emerald-500/10 border-emerald-400'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase">
                    <span className={RARITY_COLOR[item.rarity]}>{item.rarity}</span>
                    <div className="flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-full border border-white/20"
                        style={{ backgroundColor: item.primaryColor }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-white/20"
                        style={{ backgroundColor: item.accentColor }}
                      />
                    </div>
                  </div>
                  <h4 className="mt-1.5 text-sm font-extrabold text-white">{item.name[lang]}</h4>
                  <p className="mt-1 text-xs text-slate-400">{item.description[lang]}</p>
                  {item.perkLabel ? (
                    <div className="mt-2 text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>{item.perkLabel[lang]}</span>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4">
                  {owned ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => handleEquip(item.id)}
                      className={`w-full py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                        equipped
                          ? 'bg-emerald-500 text-slate-950 cursor-default'
                          : 'bg-slate-800 hover:bg-slate-700 text-white'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{equipped ? (lang === 'bn' ? 'সজ্জিত' : 'Equipped') : lang === 'bn' ? 'পরিধান করুন' : 'Equip'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToShop}
                      className="w-full py-2 px-3 rounded-lg bg-slate-800/80 hover:bg-amber-500 hover:text-slate-950 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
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
    </div>
  );
};
