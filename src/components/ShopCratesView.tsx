import React, { useState } from 'react';
import { Check, Coins, Gem, PackageOpen, ShoppingBag, Sparkles, X } from 'lucide-react';
import { Lang } from '../courtRules';
import {
  CATALOG_ITEMS,
  CRATE_DEFINITIONS,
  CatalogItem,
  CrateDefinition,
  EquippedLoadout,
  ItemCategory,
  PlayerProfile,
} from '../shared/catalog';
import { soundFx } from '../game/soundFx';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface ShopCratesViewProps {
  lang: Lang;
  profile: PlayerProfile;
  onBuyItem: (itemId: string, equip: boolean) => Promise<void>;
  onOpenCrate: (crateId: string) => Promise<{ item: CatalogItem; duplicate: boolean; refundCoins: number }>;
  onEquipItem: (item: CatalogItem) => Promise<void>;
}

const SLOT_BY_CAT: Record<ItemCategory, keyof EquippedLoadout> = {
  archetype: 'archetypeId',
  jersey: 'jerseyId',
  headgear: 'headgearId',
  racket: 'racketId',
  shoes: 'shoesId',
  trail: 'trailId',
};

const RARITY_BORDER: Record<string, string> = {
  common: 'border-slate-700 text-slate-300',
  rare: 'border-sky-500/60 text-sky-400',
  epic: 'border-purple-500/60 text-purple-400',
  legendary: 'border-amber-400 text-amber-300',
};

export const ShopCratesView: React.FC<ShopCratesViewProps> = ({
  lang,
  profile,
  onBuyItem,
  onOpenCrate,
  onEquipItem,
}) => {
  const [section, setSection] = useState<'shop' | 'crates'>('shop');
  const [catFilter, setCatFilter] = useState<'all' | ItemCategory>('all');
  const [previewItem, setPreviewItem] = useState<CatalogItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [openingCrate, setOpeningCrate] = useState<CrateDefinition | null>(null);
  const [cratePhase, setCratePhase] = useState<'shaking' | 'revealed'>('shaking');
  const [crateResult, setCrateResult] = useState<{
    item: CatalogItem;
    duplicate: boolean;
    refundCoins: number;
  } | null>(null);

  const shopItems = CATALOG_ITEMS.filter(
    (item) => !item.starter && (catFilter === 'all' || item.category === catFilter)
  );

  const previewLoadout: EquippedLoadout = previewItem
    ? { ...profile.equipped, [SLOT_BY_CAT[previewItem.category]]: previewItem.id }
    : profile.equipped;

  const handleBuy = async (item: CatalogItem) => {
    setErrorMsg('');
    setBusyId(item.id);
    try {
      await onBuyItem(item.id, true);
      soundFx.playScore(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Purchase failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenCrate = async (crate: CrateDefinition) => {
    setErrorMsg('');
    setBusyId(crate.id);
    try {
      setOpeningCrate(crate);
      setCratePhase('shaking');
      setCrateResult(null);
      for (let i = 0; i < 4; i++) {
        setTimeout(() => soundFx.playCrateTick(i), i * 160);
      }
      const res = await onOpenCrate(crate.id);
      setTimeout(() => {
        setCrateResult(res);
        setCratePhase('revealed');
        soundFx.playCrateOpen(res.item.rarity === 'epic' || res.item.rarity === 'legendary');
      }, 700);
    } catch (err) {
      setOpeningCrate(null);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to open crate.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation between Shop & Mystery Crates */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-4">
        <div className="flex gap-2">
          <button
            type="button"
            data-testid="tab-pro-shop"
            onClick={() => setSection('shop')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer ${
              section === 'shop' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{lang === 'bn' ? 'প্রো শপ' : 'Pro Shop'}</span>
          </button>
          <button
            type="button"
            data-testid="tab-crates"
            onClick={() => setSection('crates')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer ${
              section === 'crates' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <PackageOpen className="w-4 h-4" />
            <span>{lang === 'bn' ? 'মিস্ট্রি ক্রেট' : 'Mystery Crates'}</span>
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono-num font-bold">
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <Coins className="w-4 h-4" />
            <span>{profile.coins}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-300">
            <Gem className="w-4 h-4" />
            <span>{profile.gems}</span>
          </span>
        </div>
      </div>

      {errorMsg ? (
        <div className="bg-rose-500/15 border border-rose-400/40 rounded-xl px-4 py-3 text-xs font-semibold text-rose-200">
          {errorMsg}
        </div>
      ) : null}

      {section === 'shop' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Try-On Stage */}
          <div className="lg:col-span-4 bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 text-center">
            <div className="text-xs font-bold text-emerald-400">
              {previewItem ? previewItem.name[lang] : lang === 'bn' ? 'লাইভ প্রিভিউ' : 'Try-On Preview'}
            </div>
            <CharacterPreviewCanvas equipped={previewLoadout} width={230} height={220} pose="smash" />
            <p className="text-xs text-slate-400">
              {previewItem
                ? previewItem.description[lang]
                : lang === 'bn'
                  ? 'যেকোনো আইটেমে ক্লিক করে আগে গায়ে পরে দেখুন'
                  : 'Click any item card to preview it live on your fighter'}
            </p>
          </div>

          {/* Shop Catalog */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'archetype', 'jersey', 'headgear', 'racket', 'shoes', 'trail'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    catFilter === c
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-[#0f1d36] text-slate-300 border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {shopItems.map((item) => {
                const owned = profile.ownedItems.includes(item.id);
                const canAfford =
                  item.currency === 'coins' ? profile.coins >= item.price : profile.gems >= item.price;
                return (
                  <div
                    key={item.id}
                    onClick={() => setPreviewItem(item)}
                    className={`bg-[#0f1d36] border rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-colors ${
                      previewItem?.id === item.id ? 'border-emerald-400' : 'border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase">
                        <span className={RARITY_BORDER[item.rarity]}>{item.rarity}</span>
                        <span className="text-slate-400">{item.category}</span>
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
                          onClick={(e) => {
                            e.stopPropagation();
                            void onEquipItem(item);
                          }}
                          className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-emerald-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'bn' ? 'মালিকানাধীন · পরুন' : 'Owned · Equip'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford || busyId === item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleBuy(item);
                          }}
                          className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {item.currency === 'coins' ? <Coins className="w-3.5 h-3.5" /> : <Gem className="w-3.5 h-3.5" />}
                          <span>
                            {item.price} {item.currency === 'coins' ? 'Coins' : 'Gems'}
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CRATE_DEFINITIONS.map((crate) => {
            const canAfford =
              crate.currency === 'coins' ? profile.coins >= crate.cost : profile.gems >= crate.cost;
            return (
              <div
                key={crate.id}
                className="bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 border border-white/15"
                    style={{ backgroundColor: crate.accentColor }}
                  >
                    <PackageOpen className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-lg font-extrabold text-white">{crate.name[lang]}</h3>
                  <p className="mt-1 text-xs text-slate-300">{crate.description[lang]}</p>

                  <div className="mt-4 pt-3 border-t border-slate-800 space-y-1 text-[11px] font-mono-num text-slate-400">
                    <div className="flex justify-between">
                      <span>Common</span>
                      <span>{crate.odds.common}%</span>
                    </div>
                    <div className="flex justify-between text-sky-400">
                      <span>Rare</span>
                      <span>{crate.odds.rare}%</span>
                    </div>
                    <div className="flex justify-between text-purple-400">
                      <span>Epic</span>
                      <span>{crate.odds.epic}%</span>
                    </div>
                    <div className="flex justify-between text-amber-300 font-bold">
                      <span>Legendary</span>
                      <span>{crate.odds.legendary}%</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford || busyId === crate.id}
                  data-testid={`open-${crate.id}`}
                  onClick={() => handleOpenCrate(crate)}
                  className="mt-5 w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {crate.currency === 'coins' ? <Coins className="w-4 h-4" /> : <Gem className="w-4 h-4" />}
                  <span>
                    {lang === 'bn' ? 'ক্রেট খুলুন' : 'Open Crate'} · {crate.cost}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Animated Crate Opening Reveal Modal */}
      {openingCrate ? (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full bg-[#0f1d36] border border-slate-600 rounded-2xl p-6 text-center space-y-4">
            {cratePhase === 'shaking' ? (
              <div className="py-8 space-y-4">
                <div
                  className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center animate-bounce border border-white/20"
                  style={{ backgroundColor: openingCrate.accentColor }}
                >
                  <PackageOpen className="w-10 h-10 text-white" />
                </div>
                <div className="text-lg font-extrabold text-white">
                  {lang === 'bn' ? 'ক্রেট খোলা হচ্ছে...' : 'Unlocking Vault...'}
                </div>
              </div>
            ) : crateResult ? (
              <>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setOpeningCrate(null)}
                    aria-label="Close crate reward"
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className={`text-xs font-extrabold uppercase tracking-wider ${RARITY_BORDER[crateResult.item.rarity]}`}>
                  {crateResult.item.rarity} Drop
                </div>
                <h3 className="text-2xl font-extrabold text-white">{crateResult.item.name[lang]}</h3>
                <p className="text-xs text-slate-300">{crateResult.item.description[lang]}</p>

                {crateResult.duplicate ? (
                  <div className="bg-amber-500/15 border border-amber-400/40 rounded-xl p-3 text-xs font-bold text-amber-300">
                    {lang === 'bn'
                      ? `ডুপ্লিকেট আইটেম — +${crateResult.refundCoins} কয়েন রিফান্ড!`
                      : `Duplicate item converted to +${crateResult.refundCoins} Coins!`}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await onEquipItem(crateResult.item);
                      setOpeningCrate(null);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                  >
                    {lang === 'bn' ? 'এখনই পরিধান করুন' : 'Equip Now'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setOpeningCrate(null)}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  {lang === 'bn' ? 'বন্ধ করুন' : 'Continue'}
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};
