import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  Coins,
  Crown,
  Gem,
  Lock,
  PackageOpen,
  Search,
  ShoppingBag,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { Lang } from '../courtRules';
import {
  CatalogItem,
  CrateDefinition,
  EquippedLoadout,
  ItemCategory,
  PlayerProfile,
  Rarity,
  getItemMilestone,
  getMilestoneProgress,
} from '../shared/catalog';
import {
  CoinExchangePack,
  DynamicShopConfig,
  createDefaultShopConfig,
} from '../shared/siteConfig';
import { soundFx } from '../game/soundFx';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { ItemPreviewGraphic } from './ItemPreviewGraphic';

interface ShopCratesViewProps {
  lang: Lang;
  profile: PlayerProfile;
  shopConfig?: DynamicShopConfig;
  onBuyItem: (itemId: string, equip: boolean) => Promise<void>;
  onClaimMilestone: (itemId: string, equip: boolean) => Promise<void>;
  onExchangeCoins: (packId: string) => Promise<void>;
  onOpenCrate: (
    crateId: string
  ) => Promise<{ item: CatalogItem; duplicate: boolean; refundCoins: number }>;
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
  shopConfig,
  onBuyItem,
  onClaimMilestone,
  onExchangeCoins,
  onOpenCrate,
  onEquipItem,
}) => {
  const activeShop = useMemo(
    () => shopConfig ?? createDefaultShopConfig(),
    [shopConfig]
  );

  const [section, setSection] = useState<'shop' | 'milestones' | 'exchange' | 'crates'>('shop');
  const [catFilter, setCatFilter] = useState<'all' | ItemCategory>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity | 'milestone'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<CatalogItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Crate Opening State
  const [openingCrate, setOpeningCrate] = useState<CrateDefinition | null>(null);
  const [cratePhase, setCratePhase] = useState<'shaking' | 'revealed'>('shaking');
  const [crateResult, setCrateResult] = useState<{
    item: CatalogItem;
    duplicate: boolean;
    refundCoins: number;
  } | null>(null);

  const nonStarterItems = useMemo(
    () => activeShop.items.filter((item) => !item.starter),
    [activeShop.items]
  );

  const isMilestoneItem = (item: CatalogItem) =>
    item.currency === 'milestone' || item.currency === 'money' || Boolean(item.isLimited);

  const milestoneItems = useMemo(
    () => nonStarterItems.filter(isMilestoneItem),
    [nonStarterItems]
  );

  const claimableCount = useMemo(
    () =>
      milestoneItems.filter((item) => {
        if (profile.ownedItems.includes(item.id)) return false;
        const spec = getItemMilestone(item);
        return spec ? getMilestoneProgress(profile, spec).met : false;
      }).length,
    [milestoneItems, profile]
  );

  const shopItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nonStarterItems.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (rarityFilter === 'milestone') {
        if (!isMilestoneItem(item)) return false;
      } else if (rarityFilter !== 'all' && item.rarity !== rarityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.en.toLowerCase().includes(q) ||
        item.name.bn.toLowerCase().includes(q) ||
        item.description.en.toLowerCase().includes(q) ||
        item.category.includes(q)
      );
    });
  }, [nonStarterItems, catFilter, rarityFilter, searchQuery]);

  const previewLoadout: EquippedLoadout = previewItem
    ? { ...profile.equipped, [SLOT_BY_CAT[previewItem.category]]: previewItem.id }
    : profile.equipped;

  const handleBuy = async (item: CatalogItem) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (isMilestoneItem(item)) {
      await handleClaim(item);
      return;
    }
    setBusyId(item.id);
    try {
      await onBuyItem(item.id, true);
      soundFx.playScore(true);
      setSuccessMsg(
        lang === 'bn'
          ? `${item.name.bn} কেনা ও সজ্জিত সম্পন্ন হয়েছে!`
          : `Purchased & equipped ${item.name.en}!`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Purchase failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClaim = async (item: CatalogItem) => {
    setErrorMsg('');
    setSuccessMsg('');
    setBusyId(item.id);
    try {
      await onClaimMilestone(item.id, true);
      soundFx.playCrateOpen(true);
      setSuccessMsg(
        lang === 'bn'
          ? `${item.name.bn} বিনামূল্যে আনলক ও সজ্জিত করা হয়েছে!`
          : `Unlocked & equipped ${item.name.en} for free!`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Milestone not reached yet.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExchange = async (pack: CoinExchangePack) => {
    setErrorMsg('');
    setSuccessMsg('');
    setBusyId(pack.id);
    try {
      await onExchangeCoins(pack.id);
      soundFx.playScore(true);
      setSuccessMsg(
        lang === 'bn'
          ? `+${pack.coins + pack.bonusCoins} কয়েন পাওয়া গেছে!`
          : `Converted ${pack.gemCost} Gems → +${pack.coins + pack.bonusCoins} Coins!`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Exchange failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenCrate = async (crate: CrateDefinition) => {
    setErrorMsg('');
    setSuccessMsg('');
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
    <div className="h-full min-h-0 flex flex-col gap-1.5 @4xl:gap-3 overflow-y-auto @xl:overflow-hidden">
      {/* Store Mode Switch + Wallet */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 bg-[#0a1324]/85 border border-white/10 rounded-xl px-2.5 @4xl:px-4 py-1.5 @4xl:py-2.5 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-1 @4xl:gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            data-testid="tab-pro-shop"
            onClick={() => setSection('shop')}
            className={`px-2.5 @4xl:px-3.5 py-1 @4xl:py-1.5 rounded-lg text-[11px] @4xl:text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'shop'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-[#070d19] border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>
              {lang === 'bn' ? 'প্রো শপ' : 'PRO SHOP'} ({nonStarterItems.length})
            </span>
          </button>

          <button
            type="button"
            data-testid="tab-vip-milestones"
            onClick={() => setSection('milestones')}
            className={`px-2.5 @4xl:px-3.5 py-1 @4xl:py-1.5 rounded-lg text-[11px] @4xl:text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'milestones'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                : 'bg-[#070d19] border border-amber-400/25 text-amber-300 hover:text-amber-200'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>
              {lang === 'bn' ? 'VIP মাইলস্টোন' : 'VIP MILESTONES'} ({milestoneItems.length})
            </span>
            {claimableCount > 0 ? (
              <span className="px-1.5 py-0.2 rounded bg-emerald-500 text-slate-950 text-[10px] font-black">
                {claimableCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            data-testid="tab-gem-exchange"
            onClick={() => setSection('exchange')}
            className={`px-2.5 @4xl:px-3.5 py-1 @4xl:py-1.5 rounded-lg text-[11px] @4xl:text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'exchange'
                ? 'bg-sky-400 text-slate-950'
                : 'bg-[#070d19] border border-sky-400/25 text-sky-300 hover:text-sky-200'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'জেম এক্সচেঞ্জ' : 'GEM EXCHANGE'}</span>
          </button>

          <button
            type="button"
            data-testid="tab-crates"
            onClick={() => setSection('crates')}
            className={`px-2.5 @4xl:px-3.5 py-1 @4xl:py-1.5 rounded-lg text-[11px] @4xl:text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'crates'
                ? 'bg-purple-500 text-white'
                : 'bg-[#070d19] border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <PackageOpen className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'মিস্ট্রি ক্রেট' : 'CRATES'}</span>
          </button>
        </div>

        <div className="hidden @4xl:flex items-center gap-3 text-xs font-mono-num font-bold">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070d19] border border-white/10 text-amber-300">
            <Coins className="w-3.5 h-3.5" />
            <span>{profile.coins}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070d19] border border-white/10 text-sky-300">
            <Gem className="w-3.5 h-3.5" />
            <span>{profile.gems}</span>
          </div>
        </div>
      </div>

      {errorMsg ? (
        <div className="bg-rose-500/15 border border-rose-400/40 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-200 shrink-0 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="text-rose-200 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {successMsg ? (
        <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-200 shrink-0 flex items-center justify-between">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-200 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {section === 'shop' ? (
        <div className="flex-1 min-h-0 grid grid-cols-1 @xl:grid-cols-12 gap-2 @4xl:gap-4 items-stretch">
          {/* LEFT PINNED TRY-ON STAGE */}
          <aside className="@xl:col-span-4 bg-[#0a1324]/85 border border-white/10 rounded-xl p-2 @4xl:p-4 flex flex-col justify-between text-center backdrop-blur-md min-h-0">
            <div className="shrink-0">
              <div className="text-[10px] font-black tracking-widest uppercase text-emerald-400">
                {lang === 'bn' ? 'লাইভ ট্রাই-অন' : 'LIVE TRY-ON'}
              </div>
              <div className="text-xs @4xl:text-base font-extrabold text-white mt-0.5 truncate">
                {previewItem ? previewItem.name[lang] : lang === 'bn' ? 'কোনো আইটেম বাছাই করুন' : 'Select Any Item'}
              </div>
            </div>

            <div className="flex-1 min-h-0 flex items-center justify-center py-0.5 @4xl:py-1">
              <CharacterPreviewCanvas equipped={previewLoadout} width={270} height={240} pose="smash" podium />
            </div>

            <div className="space-y-1 shrink-0">
              <p className="text-[10px] @4xl:text-[11px] text-slate-300 line-clamp-2">
                {previewItem
                  ? previewItem.description[lang]
                  : lang === 'bn'
                    ? 'ডানদিকের যেকোনো র‍্যাকেট বা কিটে ক্লিক করে প্রিভিউ দেখুন'
                    : 'Click any racket, jersey, or gear card to inspect it live on your fighter'}
              </p>
              {previewItem?.perkLabel ? (
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300">
                  <Sparkles className="w-3 h-3" />
                  <span>{previewItem.perkLabel[lang]}</span>
                </div>
              ) : null}
            </div>
          </aside>

          {/* RIGHT FILTERABLE SCROLLABLE STORE GRID */}
          <section className="@xl:col-span-8 bg-[#0a1324]/85 border border-white/10 rounded-xl p-2 @4xl:p-4 flex flex-col gap-1.5 @4xl:gap-3 backdrop-blur-md min-h-0">
            <div className="flex flex-wrap @4xl:flex-nowrap items-center justify-between gap-1.5 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
                {(['all', 'racket', 'jersey', 'headgear', 'shoes', 'trail', 'archetype'] as const).map((c) => {
                  const count =
                    c === 'all'
                      ? nonStarterItems.length
                      : nonStarterItems.filter((i) => i.category === c).length;
                  return (
                    <button
                      key={c}
                      type="button"
                      data-testid={`shop-cat-${c}`}
                      onClick={() => setCatFilter(c)}
                      className={`px-2 py-0.5 @4xl:py-1 rounded-lg text-[10px] @4xl:text-[11px] font-bold capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                        catFilter === c
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-[#070d19] text-slate-300 border border-white/10 hover:border-white/25'
                      }`}
                    >
                      {c} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <select
                  aria-label="Filter by rarity"
                  value={rarityFilter}
                  onChange={(e) => setRarityFilter(e.target.value as 'all' | Rarity | 'milestone')}
                  className="px-2 py-0.5 @4xl:py-1 rounded-lg bg-[#070d19] border border-white/10 text-[10px] @4xl:text-[11px] font-bold text-slate-200 focus:outline-none focus:border-emerald-400"
                >
                  <option value="all">All Rarities</option>
                  <option value="milestone">Free Milestones</option>
                  <option value="common">Common</option>
                  <option value="rare">Rare</option>
                  <option value="epic">Epic</option>
                  <option value="legendary">Legendary</option>
                </select>
                <div className="relative w-28 @4xl:w-40">
                  <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1.5 @4xl:top-2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === 'bn' ? 'খুঁজুন...' : 'Search...'}
                    className="w-full pl-7 pr-2 py-0.5 @4xl:py-1 rounded-lg bg-[#070d19] border border-white/10 text-[11px] @4xl:text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-2 @4xl:grid-cols-3 gap-2 @4xl:gap-3 content-start">
              {shopItems.map((item) => {
                const owned = profile.ownedItems.includes(item.id);
                const isMs = isMilestoneItem(item);
                const ms = isMs ? getItemMilestone(item) : null;
                const msProg = ms ? getMilestoneProgress(profile, ms) : null;
                const canAfford = isMs
                  ? Boolean(msProg?.met)
                  : item.currency === 'coins'
                    ? profile.coins >= item.price
                    : profile.gems >= item.price;

                return (
                  <div
                    key={item.id}
                    data-testid={`shop-card-${item.id}`}
                    onClick={() => setPreviewItem(item)}
                    className={`bg-[#070d19]/85 border rounded-xl p-2 @4xl:p-3 flex flex-col justify-between cursor-pointer transition-colors ${
                      previewItem?.id === item.id
                        ? 'border-emerald-400 bg-emerald-500/5'
                        : isMs
                          ? 'border-amber-400/35 hover:border-amber-300'
                          : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[9px] @4xl:text-[10px] font-bold uppercase mb-1 @4xl:mb-1.5">
                        <span className={RARITY_BORDER[item.rarity]}>{item.rarity}</span>
                        <div className="flex items-center gap-1">
                          {isMs ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[9px]">
                              {lang === 'bn' ? 'ফ্রি VIP' : 'FREE VIP'}
                            </span>
                          ) : null}
                          <span className="text-slate-500">{item.category}</span>
                        </div>
                      </div>

                      <ItemPreviewGraphic item={item} size="md" className="mb-1.5 @4xl:mb-2" />

                      <h4 className="text-xs @4xl:text-sm font-extrabold text-white leading-snug line-clamp-1">
                        {item.name[lang]}
                      </h4>
                      <p className="mt-0.5 text-[10px] @4xl:text-[11px] text-slate-400 line-clamp-1 @4xl:line-clamp-2">
                        {item.description[lang]}
                      </p>
                      {item.perkLabel ? (
                        <div className="mt-1 @4xl:mt-1.5 text-[10px] font-semibold text-emerald-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.perkLabel[lang]}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-1.5 @4xl:mt-2.5">
                      {owned ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void onEquipItem(item);
                          }}
                          className="w-full py-1 @4xl:py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-emerald-300 text-[11px] @4xl:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'bn' ? 'মালিকানাধীন · পরুন' : 'Owned · Equip'}</span>
                        </button>
                      ) : isMs && msProg ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (msProg.met) {
                              void handleClaim(item);
                            } else {
                              setSection('milestones');
                            }
                          }}
                          className={`w-full py-1 @4xl:py-1.5 px-2.5 rounded-lg text-[11px] @4xl:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            msProg.met
                              ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                              : 'bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300'
                          }`}
                        >
                          {msProg.met ? (
                            <>
                              <Trophy className="w-3.5 h-3.5" />
                              <span>{lang === 'bn' ? 'ফ্রি ক্লেইম' : 'CLAIM FREE'}</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              <span className="font-mono-num">
                                {msProg.current}/{msProg.target}
                              </span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford || busyId === item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleBuy(item);
                          }}
                          className="w-full py-1 @4xl:py-1.5 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-[11px] @4xl:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {item.currency === 'coins' ? (
                            <Coins className="w-3.5 h-3.5" />
                          ) : (
                            <Gem className="w-3.5 h-3.5" />
                          )}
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
          </section>
        </div>
      ) : section === 'milestones' ? (
        <div className="flex-1 min-h-0 grid grid-cols-1 @xl:grid-cols-12 gap-2 @4xl:gap-4 items-stretch">
          <aside className="@xl:col-span-4 bg-gradient-to-b from-[#161229] via-[#0a1324] to-[#081020] border border-amber-400/30 rounded-xl p-2.5 @4xl:p-4 flex flex-col justify-between text-center min-h-0">
            <div className="shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-black uppercase tracking-widest text-emerald-300">
                <Crown className="w-3 h-3" />
                {lang === 'bn' ? '১০০% ফ্রি আনলক' : '100% FREE TO EARN'}
              </span>
              <h3 className="mt-1 text-xs @4xl:text-lg font-extrabold text-white truncate">
                {previewItem ? previewItem.name[lang] : lang === 'bn' ? 'VIP মাইলস্টোন রিওয়ার্ড' : 'VIP Milestone Rewards'}
              </h3>
            </div>
            <div className="flex-1 min-h-0 flex items-center justify-center py-0.5 @4xl:py-1">
              <CharacterPreviewCanvas equipped={previewLoadout} width={270} height={240} pose="smash" podium />
            </div>
            <p className="text-[10px] @4xl:text-[11px] text-slate-300 line-clamp-2 shrink-0">
              {previewItem
                ? previewItem.description[lang]
                : lang === 'bn'
                  ? 'ম্যাচ খেলুন, স্ম্যাশ করুন এবং র‍্যাঙ্ক বাড়ান — সব VIP আইটেম সম্পূর্ণ বিনামূল্যে আনলক করুন।'
                  : 'Play matches, land power smashes, and climb ranked tiers to unlock every VIP exclusive for free.'}
            </p>
          </aside>

          <section className="@xl:col-span-8 bg-[#0a1324]/85 border border-white/10 rounded-xl p-2.5 @4xl:p-4 flex flex-col gap-2 min-h-0">
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-xs @4xl:text-sm font-black uppercase tracking-wider text-amber-300">
                  {lang === 'bn' ? 'ফ্রি VIP মাইলস্টোন গিয়ার' : 'Free VIP Milestone Gear'}
                </h3>
                <p className="text-[10px] @4xl:text-[11px] text-slate-400">
                  {lang === 'bn'
                    ? 'কোনো পেমেন্ট নেই — লক্ষ্য পূরণ করলেই সাথে সাথে ক্লেইম করুন।'
                    : 'No real money required — hit the target stat and claim instantly.'}
                </p>
              </div>
              <span className="text-xs font-mono-num font-bold text-emerald-300 bg-[#070d19] border border-emerald-400/30 px-2.5 py-1 rounded-lg">
                {milestoneItems.filter((i) => profile.ownedItems.includes(i.id)).length} / {milestoneItems.length}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-3 gap-2.5 content-start">
              {milestoneItems.map((item) => {
                const owned = profile.ownedItems.includes(item.id);
                const spec = getItemMilestone(item)!;
                const progress = getMilestoneProgress(profile, spec);
                return (
                  <div
                    key={item.id}
                    data-testid={`milestone-card-${item.id}`}
                    onClick={() => setPreviewItem(item)}
                    className={`rounded-xl p-2.5 border bg-[#070d19]/90 flex flex-col justify-between cursor-pointer transition-all ${
                      previewItem?.id === item.id
                        ? 'border-amber-300 bg-amber-400/10'
                        : progress.met && !owned
                          ? 'border-emerald-400/70 bg-emerald-500/5'
                          : 'border-amber-400/25 hover:border-amber-300/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[9px] @4xl:text-[10px] font-black uppercase mb-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40">
                          {lang === 'bn' ? 'ফ্রি মাইলস্টোন' : 'FREE MILESTONE'}
                        </span>
                        <span className="text-slate-400">{item.category}</span>
                      </div>
                      <ItemPreviewGraphic item={item} size="md" className="mb-1.5" />
                      <h4 className="text-xs @4xl:text-sm font-extrabold text-white line-clamp-1">
                        {item.name[lang]}
                      </h4>
                      <p className="mt-0.5 text-[10px] text-slate-300 line-clamp-1">
                        {spec.label[lang]}
                      </p>

                      {/* Milestone Progress Bar */}
                      <div className="mt-2 space-y-1">
                        <div className="flex justify-between text-[10px] font-mono-num">
                          <span className={progress.met ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                            {progress.current} / {progress.target}
                          </span>
                          <span className="text-slate-400">{Math.round(progress.pct)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              owned || progress.met
                                ? 'bg-emerald-400'
                                : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                            }`}
                            style={{ width: `${Math.round(progress.pct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5">
                      {owned ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void onEquipItem(item);
                          }}
                          className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-emerald-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'bn' ? 'মালিকানাধীন · পরুন' : 'Owned · Equip'}</span>
                        </button>
                      ) : progress.met ? (
                        <button
                          type="button"
                          data-testid={`claim-milestone-${item.id}`}
                          disabled={busyId === item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleClaim(item);
                          }}
                          className="w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          <span>{lang === 'bn' ? 'ফ্রি ক্লেইম করুন' : 'CLAIM FREE'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="w-full py-1.5 px-3 rounded-lg bg-slate-800/80 text-slate-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>
                            {Math.max(0, progress.target - progress.current)}{' '}
                            {lang === 'bn' ? 'বাকি' : 'more to go'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : section === 'exchange' ? (
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 @xl:grid-cols-12 gap-3 items-start">
          {/* Earn Gems Info Card */}
          <section className="@xl:col-span-5 bg-[#0a1324]/85 border border-sky-400/25 rounded-xl p-4 space-y-3 backdrop-blur-md">
            <h3 className="text-sm font-black uppercase tracking-wider text-sky-300 flex items-center gap-2">
              <Gem className="w-4 h-4" />
              <span>{lang === 'bn' ? 'ফ্রি জেমস অর্জনের উপায়' : 'HOW TO EARN FREE GEMS'}</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {lang === 'bn'
                ? 'এই গেমে কোনো রিয়েল-মানি পেমেন্ট নেই। ম্যাচ খেলে, অনলাইন PvP জিতে এবং সিজন র‍্যাঙ্ক বাড়িয়ে আপনি জেমস ও কয়েন অর্জন করতে পারবেন।'
                : 'There are zero real-money charges in this game. Earn Gems and Coins free through matches, online PvP victories, and seasonal rank prizes.'}
            </p>
            <div className="space-y-2 text-xs font-mono-num">
              <div className="flex justify-between bg-[#070d19] border border-white/10 rounded-lg px-3 py-2">
                <span className="text-slate-300 font-sans">Solo Match Win</span>
                <span className="text-sky-300 font-bold">+2 Gems · +75 Coins</span>
              </div>
              <div className="flex justify-between bg-[#070d19] border border-white/10 rounded-lg px-3 py-2">
                <span className="text-slate-300 font-sans">Online Ranked 1v1 Win</span>
                <span className="text-emerald-300 font-bold">+5 Gems · +140 Coins</span>
              </div>
              <div className="flex justify-between bg-[#070d19] border border-white/10 rounded-lg px-3 py-2">
                <span className="text-slate-300 font-sans">Season Gold → Master</span>
                <span className="text-amber-300 font-bold">+25 to +180 Gems</span>
              </div>
            </div>
          </section>

          {/* Convert Earned Gems -> Coins */}
          <section className="@xl:col-span-7 bg-[#0a1324]/85 border border-white/10 rounded-xl p-4 space-y-3 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'জেমস দিয়ে কয়েন এক্সচেঞ্জ' : 'EXCHANGE GEMS FOR COINS'}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {lang === 'bn'
                    ? 'অর্জিত জেমস দিয়ে কোর্ট কয়েন নিন'
                    : 'Convert your earned Gems into Coins for rackets, outfits & crates'}
                </p>
              </div>
              <span className="text-xs font-mono-num font-bold text-sky-300 bg-[#070d19] border border-sky-400/30 px-2.5 py-1 rounded-lg">
                {profile.gems} Gems
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeShop.coinPacks.map((pack) => {
                const canAfford = profile.gems >= pack.gemCost;
                return (
                  <div
                    key={pack.id}
                    className="bg-[#070d19]/90 border border-amber-500/25 rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-extrabold text-white truncate">{pack.name[lang]}</h4>
                        {pack.badge ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 text-[10px] font-black shrink-0">
                            {pack.badge[lang]}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 font-mono-num text-lg font-black text-amber-300">
                        {pack.coins.toLocaleString()}{' '}
                        {pack.bonusCoins > 0 ? (
                          <span className="text-xs text-emerald-400">+{pack.bonusCoins}</span>
                        ) : null}{' '}
                        Coins
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{pack.description[lang]}</p>
                    </div>

                    <button
                      type="button"
                      data-testid={`exchange-${pack.id}`}
                      disabled={!canAfford || busyId === pack.id}
                      onClick={() => void handleExchange(pack)}
                      className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Gem className="w-3.5 h-3.5" />
                      <span>{pack.gemCost} Gems</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {activeShop.crates.map((crate) => {
            const canAfford =
              crate.currency === 'coins' ? profile.coins >= crate.cost : profile.gems >= crate.cost;
            return (
              <div
                key={crate.id}
                className="bg-[#0a1324]/85 border border-white/10 rounded-xl p-5 flex flex-col justify-between backdrop-blur-md"
              >
                <div>
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center mb-4 border border-white/15"
                    style={{ backgroundColor: crate.accentColor }}
                  >
                    <PackageOpen className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-lg font-extrabold text-white">{crate.name[lang]}</h3>
                  <p className="mt-1 text-xs text-slate-300">{crate.description[lang]}</p>

                  <div className="mt-4 pt-3 border-t border-white/10 space-y-1.5 text-xs font-mono-num text-slate-400">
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
                    {lang === 'bn' ? 'ক্রেট খুলুন' : 'OPEN CRATE'} · {crate.cost}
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
                  {lang === 'bn' ? 'ক্রেট খোলা হচ্ছে...' : 'Unlocking Supply Crate...'}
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
                <div
                  className={`text-xs font-extrabold uppercase tracking-wider ${
                    RARITY_BORDER[crateResult.item.rarity]
                  }`}
                >
                  {crateResult.item.rarity} Drop
                </div>
                <ItemPreviewGraphic item={crateResult.item} size="lg" />
                <h3 className="text-xl font-extrabold text-white">{crateResult.item.name[lang]}</h3>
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
