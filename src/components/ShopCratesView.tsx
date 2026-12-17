import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  Coins,
  CreditCard,
  Crown,
  DollarSign,
  Gem,
  PackageOpen,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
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
} from '../shared/catalog';
import {
  CoinExchangePack,
  DynamicShopConfig,
  GemMoneyPack,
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
  onBuyMoneyOffer: (
    kind: 'gem_pack' | 'limited_item',
    offerId: string,
    equip?: boolean
  ) => Promise<void>;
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
  onBuyMoneyOffer,
  onExchangeCoins,
  onOpenCrate,
  onEquipItem,
}) => {
  const activeShop = useMemo(
    () => shopConfig ?? createDefaultShopConfig(),
    [shopConfig]
  );

  const [section, setSection] = useState<'shop' | 'limited' | 'exchange' | 'crates'>('shop');
  const [catFilter, setCatFilter] = useState<'all' | ItemCategory>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity | 'limited'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<CatalogItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Checkout Modal State (for Real Money $ Top-Ups & Limited Special Items)
  const [checkoutTarget, setCheckoutTarget] = useState<
    | { kind: 'gem_pack'; pack: GemMoneyPack }
    | { kind: 'limited_item'; item: CatalogItem }
    | null
  >(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bkash' | 'gpay'>('card');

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
  const limitedMoneyItems = useMemo(
    () => nonStarterItems.filter((item) => item.currency === 'money' || item.isLimited),
    [nonStarterItems]
  );

  const shopItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nonStarterItems.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (rarityFilter === 'limited') {
        if (!item.isLimited && item.currency !== 'money') return false;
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
    if (item.currency === 'money') {
      setCheckoutTarget({ kind: 'limited_item', item });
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

  const handleConfirmMoneyCheckout = async () => {
    if (!checkoutTarget) return;
    setErrorMsg('');
    setSuccessMsg('');
    const id = checkoutTarget.kind === 'gem_pack' ? checkoutTarget.pack.id : checkoutTarget.item.id;
    setBusyId(id);
    try {
      await onBuyMoneyOffer(
        checkoutTarget.kind,
        id,
        checkoutTarget.kind === 'limited_item'
      );
      soundFx.playCrateOpen(true);
      setSuccessMsg(
        checkoutTarget.kind === 'gem_pack'
          ? lang === 'bn'
            ? `+${checkoutTarget.pack.gems + checkoutTarget.pack.bonusGems} জেমস যোগ হয়েছে!`
            : `+${checkoutTarget.pack.gems + checkoutTarget.pack.bonusGems} Gems credited to your wallet!`
          : lang === 'bn'
            ? `${checkoutTarget.item.name.bn} আনলক ও সজ্জিত করা হয়েছে!`
            : `Unlocked & equipped ${checkoutTarget.item.name.en}!`
      );
      setCheckoutTarget(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment confirmation failed.');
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
          : `Converted ${pack.gemCost} Gems -> +${pack.coins + pack.bonusCoins} Coins!`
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

  const formatMoney = (val: number) => `$${Number(val).toFixed(2)}`;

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
            data-testid="tab-limited-vip"
            onClick={() => setSection('limited')}
            className={`px-2.5 @4xl:px-3.5 py-1 @4xl:py-1.5 rounded-lg text-[11px] @4xl:text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'limited'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                : 'bg-[#070d19] border border-amber-400/25 text-amber-300 hover:text-amber-200'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>
              {lang === 'bn' ? 'লিমিটেড VIP ($)' : 'LIMITED $'} ({limitedMoneyItems.length})
            </span>
          </button>

          <button
            type="button"
            data-testid="tab-coins-gems"
            onClick={() => setSection('exchange')}
            className={`px-2.5 @4xl:px-3.5 py-1 @4xl:py-1.5 rounded-lg text-[11px] @4xl:text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              section === 'exchange'
                ? 'bg-sky-400 text-slate-950'
                : 'bg-[#070d19] border border-sky-400/25 text-sky-300 hover:text-sky-200'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'কয়েন ও জেমস' : 'COINS & GEMS $'}</span>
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
          <button
            type="button"
            onClick={() => setSection('exchange')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070d19] border border-white/10 text-amber-300 hover:border-amber-400/40 cursor-pointer"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{profile.coins}</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('exchange')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070d19] border border-white/10 text-sky-300 hover:border-sky-400/40 cursor-pointer"
          >
            <Gem className="w-3.5 h-3.5" />
            <span>{profile.gems}</span>
            <span className="ml-0.5 px-1 rounded bg-sky-500/20 text-[10px]">+</span>
          </button>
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
                  onChange={(e) => setRarityFilter(e.target.value as 'all' | Rarity | 'limited')}
                  className="px-2 py-0.5 @4xl:py-1 rounded-lg bg-[#070d19] border border-white/10 text-[10px] @4xl:text-[11px] font-bold text-slate-200 focus:outline-none focus:border-emerald-400"
                >
                  <option value="all">All Rarities</option>
                  <option value="limited">Limited ($) Only</option>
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
                const canAfford =
                  item.currency === 'money'
                    ? true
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
                        : item.isLimited
                          ? 'border-amber-400/35 hover:border-amber-300'
                          : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[9px] @4xl:text-[10px] font-bold uppercase mb-1 @4xl:mb-1.5">
                        <span className={RARITY_BORDER[item.rarity]}>{item.rarity}</span>
                        <div className="flex items-center gap-1">
                          {item.isLimited ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[9px]">
                              {item.limitedTag?.[lang] ?? 'LIMITED'}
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
                          className="w-full py-1 @4xl:py-1.5 px-2.5 @4xl:px-3 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-emerald-300 text-[11px] @4xl:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
                          className={`w-full py-1 @4xl:py-1.5 px-2.5 @4xl:px-3 rounded-lg disabled:opacity-45 text-[11px] @4xl:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            item.currency === 'money'
                              ? 'bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950'
                              : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          }`}
                        >
                          {item.currency === 'money' ? (
                            <CreditCard className="w-3.5 h-3.5" />
                          ) : item.currency === 'coins' ? (
                            <Coins className="w-3.5 h-3.5" />
                          ) : (
                            <Gem className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {item.currency === 'money'
                              ? `${formatMoney(item.price)}`
                              : `${item.price} ${item.currency === 'coins' ? 'Coins' : 'Gems'}`}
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
      ) : section === 'limited' ? (
        <div className="flex-1 min-h-0 grid grid-cols-1 @xl:grid-cols-12 gap-2 @4xl:gap-4 items-stretch">
          <aside className="@xl:col-span-4 bg-gradient-to-b from-[#161229] via-[#0a1324] to-[#081020] border border-amber-400/30 rounded-xl p-2 @4xl:p-4 flex flex-col justify-between text-center min-h-0">
            <div className="shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-[10px] font-black uppercase tracking-widest text-amber-300">
                <Crown className="w-3 h-3" />
                {lang === 'bn' ? 'সিজন ১ এক্সক্লুসিভ' : 'SEASON 1 EXCLUSIVE DROP'}
              </span>
              <h3 className="mt-1 text-xs @4xl:text-lg font-extrabold text-white truncate">
                {previewItem ? previewItem.name[lang] : lang === 'bn' ? 'লিমিটেড ভিআইপি কালেকশন' : 'Limited VIP Collection'}
              </h3>
            </div>
            <div className="flex-1 min-h-0 flex items-center justify-center py-0.5 @4xl:py-1">
              <CharacterPreviewCanvas equipped={previewLoadout} width={270} height={240} pose="smash" podium />
            </div>
            <p className="text-[10px] @4xl:text-[11px] text-slate-300 line-clamp-2 shrink-0">
              {previewItem
                ? previewItem.description[lang]
                : lang === 'bn'
                  ? 'বিশেষ গোল্ড-প্লেটেড ও টুর্নামেন্ট এক্সক্লুসিভ গিয়ার সরাসরি রিয়েল মানিতে আনলক করুন।'
                  : 'Exclusive limited-edition tour gear unlocked directly with real money.'}
            </p>
          </aside>

          <section className="@xl:col-span-8 bg-[#0a1324]/85 border border-white/10 rounded-xl p-2 @4xl:p-4 flex flex-col gap-1.5 @4xl:gap-2 min-h-0">
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-xs @4xl:text-sm font-black uppercase tracking-wider text-amber-300">
                  {lang === 'bn' ? 'সীমিত সময়ের বিশেষ রিয়েল-মানি আইটেম' : 'Limited Special Real-Money Exclusives'}
                </h3>
                <p className="text-[10px] @4xl:text-[11px] text-slate-400">
                  {lang === 'bn' ? 'ট্রাই-অন করতে কার্ডে ক্লিক করুন' : 'Click any item to inspect on the podium'}
                </p>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-2 @4xl:grid-cols-3 gap-2 @4xl:gap-3 content-start">
              {limitedMoneyItems.map((item) => {
                const owned = profile.ownedItems.includes(item.id);
                return (
                  <div
                    key={item.id}
                    data-testid={`vip-card-${item.id}`}
                    onClick={() => setPreviewItem(item)}
                    className={`rounded-xl p-2 @4xl:p-3 border bg-[#070d19]/90 flex flex-col justify-between cursor-pointer transition-all ${
                      previewItem?.id === item.id
                        ? 'border-amber-300 bg-amber-400/10'
                        : 'border-amber-400/30 hover:border-amber-300/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[9px] @4xl:text-[10px] font-black uppercase mb-1 @4xl:mb-1.5">
                        <span className="px-1.5 @4xl:px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40">
                          {item.limitedTag?.[lang] ?? 'LIMITED'}
                        </span>
                        <span className="text-slate-400">{item.category}</span>
                      </div>
                      <ItemPreviewGraphic item={item} size="md" className="mb-1.5 @4xl:mb-2" />
                      <h4 className="text-xs @4xl:text-sm font-extrabold text-white line-clamp-1">{item.name[lang]}</h4>
                      <p className="mt-0.5 text-[10px] @4xl:text-[11px] text-slate-400 line-clamp-1 @4xl:line-clamp-2">{item.description[lang]}</p>
                      {item.perkLabel ? (
                        <div className="mt-1 @4xl:mt-1.5 text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.perkLabel[lang]}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-1.5 @4xl:mt-3">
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
                      ) : (
                        <button
                          type="button"
                          data-testid={`buy-money-item-${item.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCheckoutTarget({ kind: 'limited_item', item });
                          }}
                          className="w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>
                            {item.currency === 'money'
                              ? formatMoney(item.price)
                              : `${item.price} ${item.currency}`}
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
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 @xl:grid-cols-12 gap-3 @3xl:gap-4 items-start">
          {/* LEFT: BUY GEMS WITH REAL MONEY ($) */}
          <section className="@xl:col-span-7 bg-[#0a1324]/85 border border-white/10 rounded-xl p-3 @3xl:p-4 space-y-3 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-sky-300 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'টাকা দিয়ে জেমস টপ-আপ' : 'TOP UP GEMS WITH REAL MONEY'}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {lang === 'bn'
                    ? 'তাৎক্ষণিক জেম ডেলিভারি ও বোনাস জেমস'
                    : 'Instant gem top-ups with bonus tournament gems'}
                </p>
              </div>
              <span className="text-xs font-mono-num font-bold text-sky-300 bg-[#070d19] border border-sky-400/30 px-2.5 py-1 rounded-lg">
                {profile.gems} Gems
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeShop.gemPacks.map((pack) => (
                <div
                  key={pack.id}
                  className="bg-[#070d19]/90 border border-sky-500/25 hover:border-sky-400/60 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="w-9 h-9 rounded-lg flex items-center justify-center border border-white/15"
                        style={{ backgroundColor: pack.accentColor }}
                      >
                        <Gem className="w-5 h-5 text-white" />
                      </span>
                      {pack.badge ? (
                        <span className="px-2 py-0.5 rounded bg-sky-400/15 border border-sky-400/30 text-[10px] font-black text-sky-300">
                          {pack.badge[lang]}
                        </span>
                      ) : null}
                    </div>
                    <h4 className="mt-2.5 text-sm font-extrabold text-white">{pack.name[lang]}</h4>
                    <div className="mt-1 flex items-baseline gap-2 font-mono-num">
                      <span className="text-xl font-black text-sky-300">{pack.gems}</span>
                      {pack.bonusGems > 0 ? (
                        <span className="text-xs font-bold text-emerald-400">+{pack.bonusGems} Bonus</span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{pack.description[lang]}</p>
                  </div>

                  <button
                    type="button"
                    data-testid={`buy-${pack.id}`}
                    disabled={busyId === pack.id}
                    onClick={() => setCheckoutTarget({ kind: 'gem_pack', pack })}
                    className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-emerald-400 to-sky-400 hover:from-emerald-300 hover:to-sky-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>{formatMoney(pack.moneyPriceUsd)}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* RIGHT: BUY COINS WITH GEMS */}
          <section className="@xl:col-span-5 bg-[#0a1324]/85 border border-white/10 rounded-xl p-3 @3xl:p-4 space-y-3 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'জেমস দিয়ে কয়েন এক্সচেঞ্জ' : 'BUY COINS WITH GEMS'}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {lang === 'bn'
                    ? 'আপনার জেমস দিয়ে কোর্ট কয়েন কিনুন'
                    : 'Convert Gems into Coins for rackets, outfits & crates'}
                </p>
              </div>
              <span className="text-xs font-mono-num font-bold text-amber-300 bg-[#070d19] border border-amber-400/30 px-2.5 py-1 rounded-lg">
                {profile.coins} Coins
              </span>
            </div>

            <div className="space-y-3">
              {activeShop.coinPacks.map((pack) => {
                const canAfford = profile.gems >= pack.gemCost;
                return (
                  <div
                    key={pack.id}
                    className="bg-[#070d19]/90 border border-amber-500/25 rounded-xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-extrabold text-white truncate">{pack.name[lang]}</h4>
                        {pack.badge ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 text-[10px] font-black">
                            {pack.badge[lang]}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 font-mono-num text-base font-black text-amber-300">
                        {pack.coins.toLocaleString()}{' '}
                        {pack.bonusCoins > 0 ? (
                          <span className="text-xs text-emerald-400">+{pack.bonusCoins}</span>
                        ) : null}{' '}
                        Coins
                      </div>
                      <p className="text-[11px] text-slate-400">{pack.description[lang]}</p>
                    </div>

                    <button
                      type="button"
                      data-testid={`exchange-${pack.id}`}
                      disabled={!canAfford || busyId === pack.id}
                      onClick={() => void handleExchange(pack)}
                      className="shrink-0 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Gem className="w-3.5 h-3.5" />
                      <span>{pack.gemCost}</span>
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

      {/* Express Real-Money Checkout Confirmation Modal */}
      {checkoutTarget ? (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-md w-full bg-[#0f1d36] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-emerald-400 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'নিরাপদ স্টোর চেকআউট' : 'STORE CHECKOUT'}</span>
                </div>
                <h3 className="text-lg font-extrabold text-white mt-1">
                  {checkoutTarget.kind === 'gem_pack'
                    ? checkoutTarget.pack.name[lang]
                    : checkoutTarget.item.name[lang]}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutTarget(null)}
                aria-label="Close checkout"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutTarget.kind === 'limited_item' ? (
              <ItemPreviewGraphic item={checkoutTarget.item} size="lg" />
            ) : null}

            <div className="bg-[#070d19] border border-white/10 rounded-xl p-3.5 flex items-center justify-between text-xs">
              <div className="text-slate-300">
                {checkoutTarget.kind === 'gem_pack'
                  ? `${checkoutTarget.pack.gems} + ${checkoutTarget.pack.bonusGems} Bonus Gems`
                  : checkoutTarget.item.description[lang]}
              </div>
              <div className="text-lg font-black font-mono-num text-emerald-400 shrink-0 ml-3">
                {formatMoney(
                  checkoutTarget.kind === 'gem_pack'
                    ? checkoutTarget.pack.moneyPriceUsd
                    : checkoutTarget.item.price
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase text-slate-400">
                {lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'card', label: 'Card' },
                    { id: 'bkash', label: 'bKash / Nagad' },
                    { id: 'gpay', label: 'Google Pay' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`py-2 px-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      paymentMethod === m.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 border-white/10 text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCheckoutTarget(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="confirm-money-checkout-btn"
                disabled={busyId !== null}
                onClick={() => void handleConfirmMoneyCheckout()}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{lang === 'bn' ? 'পেমেন্ট নিশ্চিত করুন' : 'Complete Purchase'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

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
