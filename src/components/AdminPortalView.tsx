import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Coins,
  Crown,
  DollarSign,
  Edit3,
  Eye,
  EyeOff,
  Gem,
  ImagePlus,
  KeyRound,
  LayoutTemplate,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import {
  ActiveSeasonConfig,
  CatalogItem,
  CurrencyType,
  DEFAULT_ACTIVE_SEASON,
  FrameShape,
  HeadgearStyle,
  ItemCategory,
  JerseyPattern,
  MilestoneMetric,
  PlayerProfile,
  Rarity,
  getItemMilestone,
  getSeasonCountdown,
  normalizeActiveSeason,
} from '../shared/catalog';
import {
  CoinExchangePack,
  DynamicShopConfig,
  EditableCourtRule,
  SiteContentConfig,
  SiteCopyStrings,
  SiteImageKey,
  cloneDefaultSiteContent,
  createDefaultShopConfig,
} from '../shared/siteConfig';
import { FaqCategory, SectionId } from '../courtRules';
import { parseJsonSafe } from '../shared/safeFetch';
import {
  adminUpdateFirestorePlayer,
  auth,
  fetchFirestorePlayers,
} from '../firebase';

interface AdminAuthStatus {
  configured: boolean;
  isEnvPasscode: boolean;
  adminEmail: string;
}

interface AdminPortalViewProps {
  siteContent: SiteContentConfig;
  shopConfig: DynamicShopConfig;
  activeSeason?: ActiveSeasonConfig;
  onSiteContentUpdated: (next: SiteContentConfig) => void;
  onShopConfigUpdated: (next: DynamicShopConfig) => void;
  onSeasonUpdated?: (next: ActiveSeasonConfig) => void;
  onBackToWebsite: () => void;
  onOpenGame: () => void;
  onAdminGoogleSignIn: () => Promise<string>;
}

const IMAGE_SLOTS: Array<{ key: SiteImageKey; label: string }> = [
  { key: 'brandLogo', label: 'Club Header Logo Icon' },
  { key: 'heroFloodlight', label: 'Hero Floodlight Court Banner' },
  { key: 'equipmentShowcase', label: 'Equipment & Pre-Match Checklist Photo' },
  { key: 'doublesRally', label: 'Doubles Rally / Companion App Photo' },
  { key: 'courtSurface', label: 'Acrylic Court Surface Panorama' },
];

const COPY_KEY_LIST = Object.keys(
  cloneDefaultSiteContent().copy.en
) as Array<keyof SiteCopyStrings>;

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  siteContent,
  shopConfig,
  activeSeason,
  onSiteContentUpdated,
  onShopConfigUpdated,
  onSeasonUpdated,
  onBackToWebsite,
  onOpenGame,
  onAdminGoogleSignIn,
}) => {
  const [adminToken, setAdminToken] = useState<string>('');
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<'website' | 'shop' | 'season' | 'players'>('website');
  const [websiteSubTab, setWebsiteSubTab] = useState<
    'sections' | 'images' | 'copy' | 'rules' | 'faqs' | 'story' | 'checklist'
  >('sections');
  const [shopSubTab, setShopSubTab] = useState<'items' | 'milestones' | 'coinPacks' | 'crates'>(
    'items'
  );

  // Draft States
  const [draftSite, setDraftSite] = useState<SiteContentConfig>(() => siteContent);
  const [draftShop, setDraftShop] = useState<DynamicShopConfig>(() => shopConfig);
  const [draftSeason, setDraftSeason] = useState<ActiveSeasonConfig>(() =>
    normalizeActiveSeason(activeSeason ?? DEFAULT_ACTIVE_SEASON)
  );
  const [confirmRollover, setConfirmRollover] = useState(false);
  const [copyFilter, setCopyFilter] = useState('');
  const [shopSearch, setShopSearch] = useState('');
  const [shopCatFilter, setShopCatFilter] = useState<'all' | ItemCategory>('all');
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);

  // Players State
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [playerSearch, setPlayerSearch] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [playerDraft, setPlayerDraft] = useState<PlayerProfile | null>(null);

  const [savingMsg, setSavingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [serverUnavailable, setServerUnavailable] = useState(false);

  const isFirebaseAdminOnly = adminToken === '__firebase_admin__';

  useEffect(() => {
    setDraftSite(siteContent);
  }, [siteContent]);

  useEffect(() => {
    setDraftShop(shopConfig);
  }, [shopConfig]);

  useEffect(() => {
    if (activeSeason) {
      setDraftSeason(normalizeActiveSeason(activeSeason));
    }
  }, [activeSeason]);

  useEffect(() => {
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/admin/auth/status');
        const parsed = await parseJsonSafe<AdminAuthStatus>(res);
        if (parsed.ok && parsed.data) {
          setAuthStatus(parsed.data);
          setServerUnavailable(false);
        } else {
          if (parsed.isHtml) setServerUnavailable(true);
          setAuthStatus({
            configured: false,
            isEnvPasscode: false,
            adminEmail: 'mrfay.fahim@gmail.com',
          });
        }
      } catch {
        setServerUnavailable(true);
        setAuthStatus({
          configured: false,
          isEnvPasscode: false,
          adminEmail: 'mrfay.fahim@gmail.com',
        });
      }
    };
    void loadStatus();
  }, []);

  const authHeaders = useCallback(
    (): Record<string, string> => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    }),
    [adminToken]
  );

  const fetchPlayers = useCallback(
    async (tok = adminToken) => {
      if (!tok) return;
      if (tok === '__firebase_admin__') {
        try {
          const list = await fetchFirestorePlayers();
          setPlayers(list);
          if (list.length > 0 && !selectedPlayerId) {
            setSelectedPlayerId(list[0].playerId);
            setPlayerDraft(list[0]);
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load cloud players.');
        }
        return;
      }
      try {
        const res = await fetch('/api/admin/players', {
          headers: { Authorization: `Bearer ${tok}` },
        });
        const parsed = await parseJsonSafe<{ players?: PlayerProfile[] }>(res);
        if (parsed.ok && parsed.data?.players) {
          setPlayers(parsed.data.players);
          if (parsed.data.players.length > 0 && !selectedPlayerId) {
            setSelectedPlayerId(parsed.data.players[0].playerId);
            setPlayerDraft(parsed.data.players[0]);
          }
        } else if (
          parsed.isHtml &&
          auth.currentUser?.email?.toLowerCase() === 'mrfay.fahim@gmail.com'
        ) {
          const list = await fetchFirestorePlayers();
          setPlayers(list);
          if (list.length > 0 && !selectedPlayerId) {
            setSelectedPlayerId(list[0].playerId);
            setPlayerDraft(list[0]);
          }
        }
      } catch {
        // Non-fatal
      }
    },
    [adminToken, selectedPlayerId]
  );

  useEffect(() => {
    if (adminToken && activeTab === 'players') {
      void fetchPlayers(adminToken);
    }
  }, [adminToken, activeTab, fetchPlayers]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const isClaim = authStatus && !authStatus.configured;
      if (isClaim) {
        if (passcodeInput.trim().length < 6) {
          throw new Error('Choose an admin passcode with at least 6 characters.');
        }
        if (passcodeInput !== confirmPasscodeInput) {
          throw new Error('Passcodes do not match.');
        }
        const res = await fetch('/api/admin/auth/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: passcodeInput }),
        });
        const parsed = await parseJsonSafe<{ adminToken?: string; error?: string }>(res);
        if (parsed.isHtml) {
          setServerUnavailable(true);
          throw new Error(
            'Passcode setup requires the backend server. Please sign in with Admin Google (mrfay.fahim@gmail.com).'
          );
        }
        if (!parsed.ok || !parsed.data?.adminToken) {
          throw new Error(parsed.errorMessage || parsed.data?.error || 'Setup failed.');
        }
        setAdminToken(parsed.data.adminToken);
        setAuthStatus((prev) => (prev ? { ...prev, configured: true } : prev));
        void fetchPlayers(parsed.data.adminToken);
      } else {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: passcodeInput }),
        });
        const parsed = await parseJsonSafe<{ adminToken?: string; error?: string }>(res);
        if (parsed.isHtml) {
          setServerUnavailable(true);
          throw new Error(
            'Passcode login requires the backend server. Please sign in with Admin Google (mrfay.fahim@gmail.com).'
          );
        }
        if (!parsed.ok || !parsed.data?.adminToken) {
          throw new Error(parsed.errorMessage || parsed.data?.error || 'Invalid passcode.');
        }
        setAdminToken(parsed.data.adminToken);
        void fetchPlayers(parsed.data.adminToken);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleAdmin = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const idToken = await onAdminGoogleSignIn();
      const signedEmail = auth.currentUser?.email?.toLowerCase() ?? '';
      let isStaticFallback = false;
      try {
        const res = await fetch('/api/admin/auth/firebase', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
        });
        const parsed = await parseJsonSafe<{ adminToken?: string; error?: string }>(res);
        if (parsed.ok && parsed.data?.adminToken) {
          setAdminToken(parsed.data.adminToken);
          void fetchPlayers(parsed.data.adminToken);
          return;
        }
        if (parsed.isHtml) {
          setServerUnavailable(true);
          isStaticFallback = true;
        } else {
          throw new Error(
            parsed.errorMessage || parsed.data?.error || 'Google Admin verification failed.'
          );
        }
      } catch (err) {
        if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
          throw err;
        }
        isStaticFallback = true;
      }

      if (isStaticFallback) {
        if (signedEmail === 'mrfay.fahim@gmail.com') {
          setAdminToken('__firebase_admin__');
          void fetchPlayers('__firebase_admin__');
          return;
        }
        throw new Error(
          `Signed in as ${signedEmail || 'unknown'}. Only mrfay.fahim@gmail.com is authorized as Admin.`
        );
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Admin sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const flashSuccess = (msg: string) => {
    setErrorMsg('');
    setSavingMsg(msg);
    setTimeout(() => setSavingMsg(''), 4000);
  };

  const handleSaveSiteContent = async (overrideContent?: SiteContentConfig) => {
    setErrorMsg('');
    setBusyAction(true);
    try {
      const payload = overrideContent ?? draftSite;
      if (isFirebaseAdminOnly) {
        setDraftSite(payload);
        onSiteContentUpdated(payload);
        flashSuccess('Website changes published live to cloud!');
        return;
      }
      const res = await fetch('/api/admin/site-content', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ siteContent: payload }),
      });
      const parsed = await parseJsonSafe<{ siteContent?: SiteContentConfig; error?: string }>(res);
      if (parsed.ok && parsed.data?.siteContent) {
        setDraftSite(parsed.data.siteContent);
        onSiteContentUpdated(parsed.data.siteContent);
        flashSuccess('Website changes saved live!');
        return;
      }
      if (parsed.isHtml && auth.currentUser?.email?.toLowerCase() === 'mrfay.fahim@gmail.com') {
        setDraftSite(payload);
        onSiteContentUpdated(payload);
        flashSuccess('Website changes published live to cloud!');
        return;
      }
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Save failed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save website changes.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleResetSiteContent = async () => {
    setErrorMsg('');
    setBusyAction(true);
    try {
      if (isFirebaseAdminOnly) {
        const defaults = cloneDefaultSiteContent();
        setDraftSite(defaults);
        onSiteContentUpdated(defaults);
        flashSuccess('Website restored to original club defaults.');
        return;
      }
      const res = await fetch('/api/admin/site-content/reset', {
        method: 'POST',
        headers: authHeaders(),
      });
      const parsed = await parseJsonSafe<{ siteContent?: SiteContentConfig; error?: string }>(res);
      if (parsed.ok && parsed.data?.siteContent) {
        setDraftSite(parsed.data.siteContent);
        onSiteContentUpdated(parsed.data.siteContent);
        flashSuccess('Website restored to original club defaults.');
        return;
      }
      if (parsed.isHtml && auth.currentUser?.email?.toLowerCase() === 'mrfay.fahim@gmail.com') {
        const defaults = cloneDefaultSiteContent();
        setDraftSite(defaults);
        onSiteContentUpdated(defaults);
        flashSuccess('Website restored to original club defaults.');
        return;
      }
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Reset failed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUploadImageFile = async (imageKey: SiteImageKey, file: File) => {
    setErrorMsg('');
    setBusyAction(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      let finalUrl = '';
      if (!isFirebaseAdminOnly) {
        const res = await fetch('/api/admin/upload-image', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ dataUrl, filename: file.name }),
        });
        const parsed = await parseJsonSafe<{ url?: string; error?: string }>(res);
        if (parsed.ok && parsed.data?.url) {
          finalUrl = parsed.data.url;
        } else if (!parsed.isHtml) {
          throw new Error(parsed.errorMessage || parsed.data?.error || 'Upload failed.');
        }
      }
      if (!finalUrl) {
        if (dataUrl.length > 420_000) {
          throw new Error(
            'Image exceeds 300KB limit for direct cloud storage; paste an https:// image URL or upload a smaller JPG/WebP.'
          );
        }
        finalUrl = dataUrl;
      }
      const nextSite: SiteContentConfig = {
        ...draftSite,
        images: { ...draftSite.images, [imageKey]: finalUrl },
      };
      setDraftSite(nextSite);
      await handleSaveSiteContent(nextSite);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveShopConfig = async (overrideShop?: DynamicShopConfig) => {
    setErrorMsg('');
    setBusyAction(true);
    try {
      const payload = overrideShop ?? draftShop;
      if (isFirebaseAdminOnly) {
        setDraftShop(payload);
        onShopConfigUpdated(payload);
        flashSuccess('Shop catalog & store packs published live to cloud!');
        return;
      }
      const res = await fetch('/api/admin/shop', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ shopConfig: payload }),
      });
      const parsed = await parseJsonSafe<{ shopConfig?: DynamicShopConfig; error?: string }>(res);
      if (parsed.ok && parsed.data?.shopConfig) {
        setDraftShop(parsed.data.shopConfig);
        onShopConfigUpdated(parsed.data.shopConfig);
        flashSuccess('Shop catalog & store packs published live!');
        return;
      }
      if (parsed.isHtml && auth.currentUser?.email?.toLowerCase() === 'mrfay.fahim@gmail.com') {
        setDraftShop(payload);
        onShopConfigUpdated(payload);
        flashSuccess('Shop catalog & store packs published live to cloud!');
        return;
      }
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Shop save failed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save shop config.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleResetShopConfig = async () => {
    setErrorMsg('');
    setBusyAction(true);
    try {
      if (isFirebaseAdminOnly) {
        const defaults = createDefaultShopConfig();
        setDraftShop(defaults);
        onShopConfigUpdated(defaults);
        flashSuccess('Shop restored to default catalog & store packs.');
        return;
      }
      const res = await fetch('/api/admin/shop/reset', {
        method: 'POST',
        headers: authHeaders(),
      });
      const parsed = await parseJsonSafe<{ shopConfig?: DynamicShopConfig; error?: string }>(res);
      if (parsed.ok && parsed.data?.shopConfig) {
        setDraftShop(parsed.data.shopConfig);
        onShopConfigUpdated(parsed.data.shopConfig);
        flashSuccess('Shop restored to default catalog & store packs.');
        return;
      }
      if (parsed.isHtml && auth.currentUser?.email?.toLowerCase() === 'mrfay.fahim@gmail.com') {
        const defaults = createDefaultShopConfig();
        setDraftShop(defaults);
        onShopConfigUpdated(defaults);
        flashSuccess('Shop restored to default catalog & store packs.');
        return;
      }
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Reset failed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveSeason = async () => {
    setErrorMsg('');
    setBusyAction(true);
    try {
      const normalized = normalizeActiveSeason(draftSeason);
      if (isFirebaseAdminOnly) {
        setDraftSeason(normalized);
        onSeasonUpdated?.(normalized);
        flashSuccess('Season settings published live to cloud!');
        return;
      }
      const res = await fetch('/api/admin/season', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ activeSeason: normalized }),
      });
      const parsed = await parseJsonSafe<{ activeSeason?: ActiveSeasonConfig; error?: string }>(res);
      if (parsed.ok && parsed.data?.activeSeason) {
        setDraftSeason(parsed.data.activeSeason);
        onSeasonUpdated?.(parsed.data.activeSeason);
        flashSuccess('Season settings saved live!');
        return;
      }
      if (parsed.isHtml && auth.currentUser?.email?.toLowerCase() === 'mrfay.fahim@gmail.com') {
        setDraftSeason(normalized);
        onSeasonUpdated?.(normalized);
        flashSuccess('Season settings published live to cloud!');
        return;
      }
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Failed to save season settings.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save season settings.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRolloverSeason = async () => {
    setErrorMsg('');
    setBusyAction(true);
    try {
      if (isFirebaseAdminOnly) {
        const nextNum = (draftSeason.number ?? 1) + 1;
        const now = new Date();
        const end = new Date(now.getTime() + 30 * 86_400_000);
        const archived = [
          {
            seasonId: draftSeason.seasonId,
            name: { ...draftSeason.name },
            endedAt: now.toISOString(),
            championName: players[0]?.displayName ?? 'Club Champion',
            championRating: players[0]?.seasonRating ?? players[0]?.rating ?? draftSeason.resetBaseRating,
            topThree: [...players]
              .sort((a, b) => (b.seasonRating ?? b.rating) - (a.seasonRating ?? a.rating))
              .slice(0, 3)
              .map((p) => ({
                displayName: p.displayName,
                rating: p.seasonRating ?? p.rating,
                tier: p.seasonPeakTier ?? 'bronze',
              })),
          },
          ...(draftSeason.archive ?? []),
        ].slice(0, 12);
        const rolled: ActiveSeasonConfig = {
          ...draftSeason,
          seasonId: `season_${nextNum}`,
          number: nextNum,
          name: { bn: `সিজন ${nextNum}`, en: `Season ${nextNum}` },
          startAt: now.toISOString(),
          endAt: end.toISOString(),
          archive: archived,
        };
        setDraftSeason(rolled);
        onSeasonUpdated?.(rolled);
        setConfirmRollover(false);
        flashSuccess(`Rolled over to Season ${nextNum} in cloud!`);
        return;
      }
      const res = await fetch('/api/admin/season/rollover', {
        method: 'POST',
        headers: authHeaders(),
      });
      const parsed = await parseJsonSafe<{ activeSeason?: ActiveSeasonConfig; error?: string }>(res);
      if (parsed.ok && parsed.data?.activeSeason) {
        setDraftSeason(parsed.data.activeSeason);
        onSeasonUpdated?.(parsed.data.activeSeason);
        setConfirmRollover(false);
        void fetchPlayers(adminToken);
        flashSuccess(`Rolled over to ${parsed.data.activeSeason.name.en}! Players reset to base rating.`);
        return;
      }
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Season rollover failed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Season rollover failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSavePlayer = async () => {
    if (!playerDraft) return;
    setErrorMsg('');
    setBusyAction(true);
    try {
      if (isFirebaseAdminOnly) {
        const updated = await adminUpdateFirestorePlayer(playerDraft);
        setPlayerDraft(updated);
        setPlayers((prev) =>
          prev.map((p) => (p.playerId === updated.playerId ? updated : p))
        );
        flashSuccess(`Updated player ${updated.displayName} in cloud!`);
        return;
      }
      const res = await fetch(`/api/admin/players/${encodeURIComponent(playerDraft.playerId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          displayName: playerDraft.displayName,
          coins: playerDraft.coins,
          gems: playerDraft.gems,
          rating: playerDraft.rating,
          seasonRating: playerDraft.seasonRating ?? playerDraft.rating,
          seasonWins: playerDraft.seasonWins ?? 0,
          seasonLosses: playerDraft.seasonLosses ?? 0,
          rankedWins: playerDraft.rankedWins ?? 0,
          xp: playerDraft.xp,
          level: playerDraft.level,
          wins: playerDraft.wins,
          losses: playerDraft.losses,
          matchesPlayed: playerDraft.matchesPlayed,
          smashes: playerDraft.smashes,
          winStreak: playerDraft.winStreak,
          bestStreak: playerDraft.bestStreak,
          ownedItems: playerDraft.ownedItems,
          equipped: playerDraft.equipped,
        }),
      });
      const parsed = await parseJsonSafe<{ player?: PlayerProfile; error?: string }>(res);
      if (parsed.ok && parsed.data?.player) {
        setPlayerDraft(parsed.data.player);
        setPlayers((prev) =>
          prev.map((p) => (p.playerId === parsed.data!.player!.playerId ? parsed.data!.player! : p))
        );
        flashSuccess(`Updated player ${parsed.data.player.displayName}!`);
        return;
      }
      if (parsed.isHtml && auth.currentUser?.email?.toLowerCase() === 'mrfay.fahim@gmail.com') {
        const updated = await adminUpdateFirestorePlayer(playerDraft);
        setPlayerDraft(updated);
        setPlayers((prev) =>
          prev.map((p) => (p.playerId === updated.playerId ? updated : p))
        );
        flashSuccess(`Updated player ${updated.displayName} in cloud!`);
        return;
      }
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Player update failed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update player.');
    } finally {
      setBusyAction(false);
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draftSite.sections.length) return;
    const copy = [...draftSite.sections];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setDraftSite({ ...draftSite, sections: copy });
  };

  const filteredCopyKeys = useMemo(() => {
    const q = copyFilter.trim().toLowerCase();
    if (!q) return COPY_KEY_LIST;
    return COPY_KEY_LIST.filter(
      (k) =>
        k.toLowerCase().includes(q) ||
        draftSite.copy.en[k]?.toLowerCase().includes(q) ||
        draftSite.copy.bn[k]?.toLowerCase().includes(q)
    );
  }, [copyFilter, draftSite.copy]);

  const filteredShopItems = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    return draftShop.items.filter((item) => {
      if (shopCatFilter !== 'all' && item.category !== shopCatFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.name.en.toLowerCase().includes(q) ||
        item.name.bn.toLowerCase().includes(q) ||
        item.currency.includes(q)
      );
    });
  }, [draftShop.items, shopCatFilter, shopSearch]);

  const filteredPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.playerId.toLowerCase().includes(q)
    );
  }, [players, playerSearch]);

  const startNewShopItem = () => {
    const id = `custom_${Date.now().toString(36)}`;
    setIsNewItem(true);
    setEditingItem({
      id,
      category: 'racket',
      name: { bn: 'নতুন প্রো আইটেম', en: 'New Custom Pro Item' },
      description: { bn: 'অ্যাডমিন কাস্টম তৈরি আইটেম', en: 'Admin custom created store gear' },
      rarity: 'epic',
      price: 500,
      currency: 'coins',
      primaryColor: '#10b981',
      secondaryColor: '#0f172a',
      accentColor: '#fde047',
      frameShape: 'aero',
      isLimited: false,
      perk: { powerGainMul: 1.12, reachBonus: 5 },
      perkLabel: { bn: '+12% পাওয়ার, +5 রিচ', en: '+12% Power, +5 Reach' },
    });
  };

  const commitItemEdit = () => {
    if (!editingItem) return;
    const cleanId = editingItem.id.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanItem: CatalogItem = { ...editingItem, id: cleanId || `item_${Date.now()}` };
    const exists = draftShop.items.some((i) => i.id === cleanItem.id);
    const nextItems = exists
      ? draftShop.items.map((i) => (i.id === cleanItem.id ? cleanItem : i))
      : [cleanItem, ...draftShop.items];
    setDraftShop({ ...draftShop, items: nextItems });
    setEditingItem(null);
    setIsNewItem(false);
  };

  if (!adminToken) {
    const isClaim = Boolean(authStatus && !authStatus.configured);
    return (
      <div className="min-h-screen bg-[#050a14] text-white flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0b1528] border border-white/15 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-300">
              <ShieldCheck className="w-4 h-4" />
              <span>Private Admin Console</span>
            </div>
            <button
              type="button"
              onClick={onBackToWebsite}
              className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Website</span>
            </button>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold font-display text-white">
              {isClaim ? 'Claim Admin Access' : 'Admin Verification Required'}
            </h1>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              {isClaim
                ? 'First-time setup: create your server-hashed Admin Passcode or sign in with the verified Admin Google account.'
                : 'Sign in with your verified Admin Google account or enter the server Admin Passcode.'}
            </p>
          </div>

          {serverUnavailable ? (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200 leading-relaxed">
              Static cloud host detected: passcode login requires the full-stack server. Sign in below with Admin Google ({authStatus?.adminEmail ?? 'mrfay.fahim@gmail.com'}) to manage Website, Shop &amp; Cloud Players.
            </div>
          ) : null}

          {authError ? (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200 font-semibold">
              {authError}
            </div>
          ) : null}

          <form onSubmit={handlePasscodeSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                {isClaim ? 'Create Admin Passcode (min 6 chars)' : 'Admin Passcode'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  data-testid="admin-passcode-input"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter admin passcode..."
                  required
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#060c18] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {isClaim ? (
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Confirm Admin Passcode
                </label>
                <input
                  type="password"
                  data-testid="admin-passcode-confirm-input"
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Repeat passcode..."
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            ) : null}

            <button
              type="submit"
              data-testid="admin-unlock-btn"
              disabled={authBusy}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isClaim ? 'Set Passcode & Enter' : 'Unlock Admin Portal'}</span>
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10" />
            <span className="shrink mx-3 text-[10px] font-bold uppercase text-slate-500">OR</span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleGoogleAdmin()}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Sign in with Admin Google ({authStatus?.adminEmail ?? 'mrfay.fahim@gmail.com'})</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050a14] text-slate-100 flex flex-col">
      {/* Top Admin Command Bar */}
      <header className="sticky top-0 z-30 bg-[#081224]/95 border-b border-white/10 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-amber-400/15 border border-amber-400/35 text-[10px] font-black uppercase tracking-widest text-amber-300">
              ADMIN CMS
            </span>
            <h1 className="text-sm sm:text-base font-extrabold text-white hidden sm:block">
              Site, Shop & Player Command Center
            </h1>
          </div>

          <nav className="flex items-center gap-1.5">
            {(
              [
                { id: 'website', icon: LayoutTemplate, label: 'Website CMS' },
                { id: 'shop', icon: ShoppingBag, label: 'Shop & Store' },
                { id: 'season', icon: Trophy, label: 'Ranked Season' },
                { id: 'players', icon: Users, label: 'Players & Stats' },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`admin-tab-${t.id}`}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToWebsite}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={onOpenGame}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 cursor-pointer hidden md:inline-flex"
            >
              Open Game
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-5">
        {savingMsg ? (
          <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-xl px-4 py-3 text-xs font-bold text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{savingMsg}</span>
          </div>
        ) : null}
        {errorMsg ? (
          <div className="bg-rose-500/15 border border-rose-400/40 rounded-xl px-4 py-3 text-xs font-bold text-rose-200">
            {errorMsg}
          </div>
        ) : null}

        {/* ==================== WEBSITE CMS TAB ==================== */}
        {activeTab === 'website' ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a1324] border border-white/10 rounded-xl p-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'sections', label: 'Sections & Layout' },
                    { id: 'images', label: 'Images & Uploads' },
                    { id: 'copy', label: 'All Text & Headings' },
                    { id: 'rules', label: `Rules (${draftSite.rules.length})` },
                    { id: 'faqs', label: `FAQs (${draftSite.faqs.length})` },
                    { id: 'story', label: `Pillars (${draftSite.storySteps.length})` },
                    { id: 'checklist', label: `Checklist (${draftSite.checklist.length})` },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setWebsiteSubTab(sub.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      websiteSubTab === sub.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#070d19] border border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleResetSiteContent()}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
                <button
                  type="button"
                  data-testid="admin-save-site-btn"
                  disabled={busyAction}
                  onClick={() => void handleSaveSiteContent()}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Publish Website Changes</span>
                </button>
              </div>
            </div>

            {websiteSubTab === 'sections' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-white">
                  Toggle Visibility & Reorder Website Sections
                </h2>
                <div className="space-y-2">
                  {draftSite.sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#070d19] border border-white/10"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono-num text-slate-500 w-6">
                          {idx + 1}.
                        </span>
                        <div>
                          <div className="text-sm font-bold text-white">{sec.label.en}</div>
                          <div className="text-xs text-slate-400">{sec.label.bn}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move up"
                          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === draftSite.sections.length - 1}
                          aria-label="Move down"
                          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`toggle-section-${sec.id}`}
                          onClick={() => {
                            const next = draftSite.sections.map((s) =>
                              s.id === sec.id ? { ...s, enabled: !s.enabled } : s
                            );
                            setDraftSite({ ...draftSite, sections: next });
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                            sec.enabled
                              ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                              : 'bg-rose-500/20 border border-rose-400/40 text-rose-300'
                          }`}
                        >
                          {sec.enabled ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Visible</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : websiteSubTab === 'images' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {IMAGE_SLOTS.map((slot) => {
                  const currentVal = draftSite.images[slot.key] ?? '';
                  return (
                    <div
                      key={slot.key}
                      className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-bold text-white flex items-center gap-2">
                          <ImagePlus className="w-4 h-4 text-emerald-400" />
                          <span>{slot.label}</span>
                        </div>
                        {currentVal ? (
                          <button
                            type="button"
                            onClick={() =>
                              setDraftSite({
                                ...draftSite,
                                images: { ...draftSite.images, [slot.key]: '' },
                              })
                            }
                            className="text-[11px] text-amber-300 hover:underline cursor-pointer"
                          >
                            Use Default
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Default Asset Active</span>
                        )}
                      </div>

                      {currentVal ? (
                        <img
                          src={currentVal}
                          alt={slot.label}
                          className="w-full h-36 object-cover rounded-lg border border-white/10 bg-slate-900"
                        />
                      ) : null}

                      <input
                        type="text"
                        value={currentVal}
                        onChange={(e) =>
                          setDraftSite({
                            ...draftSite,
                            images: { ...draftSite.images, [slot.key]: e.target.value },
                          })
                        }
                        placeholder="Paste custom https:// image URL (leave blank for default)"
                        className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-400"
                      />

                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Upload Image File (PNG / JPG / WebP)</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadImageFile(slot.key, f);
                          }}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            ) : websiteSubTab === 'copy' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-extrabold text-white">
                    Edit Every Text, Title, Label & Button Across Website
                  </h2>
                  <div className="relative w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="search"
                      value={copyFilter}
                      onChange={(e) => setCopyFilter(e.target.value)}
                      placeholder="Filter text keys..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#070d19] border border-white/15 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                  {filteredCopyKeys.map((key) => (
                    <div
                      key={key}
                      className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-xl bg-[#070d19] border border-white/8 items-start"
                    >
                      <div className="md:col-span-2 text-xs font-mono-num font-bold text-emerald-400 pt-2">
                        {key}
                      </div>
                      <div className="md:col-span-5">
                        <label className="block text-[10px] text-slate-400 uppercase mb-1">
                          English
                        </label>
                        <input
                          type="text"
                          data-testid={`copy-en-${key}`}
                          value={draftSite.copy.en[key] ?? ''}
                          onChange={(e) =>
                            setDraftSite({
                              ...draftSite,
                              copy: {
                                ...draftSite.copy,
                                en: { ...draftSite.copy.en, [key]: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                      </div>
                      <div className="md:col-span-5">
                        <label className="block text-[10px] text-slate-400 uppercase mb-1">
                          Bangla
                        </label>
                        <input
                          type="text"
                          data-testid={`copy-bn-${key}`}
                          value={draftSite.copy.bn[key] ?? ''}
                          onChange={(e) =>
                            setDraftSite({
                              ...draftSite,
                              copy: {
                                ...draftSite.copy,
                                bn: { ...draftSite.copy.bn, [key]: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : websiteSubTab === 'rules' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white">Court Rules Editor</h2>
                  <button
                    type="button"
                    onClick={() => {
                      const nextId =
                        draftSite.rules.reduce((m, r) => Math.max(m, r.id), 0) + 1;
                      const newRule: EditableCourtRule = {
                        id: nextId,
                        sectionId: 'conduct',
                        title: { bn: 'নতুন কোর্ট নিয়ম', en: 'New Court Rule' },
                        description: {
                          bn: 'নতুন নিয়মের বিবরণ এখানে লিখুন।',
                          en: 'Write rule description here.',
                        },
                        guidance: { bn: 'বিস্তারিত নির্দেশনা', en: 'Practical guidance note' },
                        keywords: ['rule'],
                      };
                      setDraftSite({ ...draftSite, rules: [...draftSite.rules, newRule] });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Rule</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                  {draftSite.rules.map((rule, idx) => (
                    <div
                      key={rule.id}
                      className="p-4 rounded-xl bg-[#070d19] border border-white/10 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-black text-emerald-400">
                            Rule #{rule.id}
                          </span>
                          <select
                            value={rule.sectionId}
                            onChange={(e) => {
                              const next = [...draftSite.rules];
                              next[idx] = { ...rule, sectionId: e.target.value as SectionId };
                              setDraftSite({ ...draftSite, rules: next });
                            }}
                            className="px-2 py-1 rounded bg-[#0d1628] border border-white/15 text-xs text-white"
                          >
                            <option value="fees">Fees & Match</option>
                            <option value="conduct">Conduct</option>
                            <option value="age-curfew">Age & Curfew</option>
                            <option value="care-belongings">Care & Belongings</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSite({
                              ...draftSite,
                              rules: draftSite.rules.filter((r) => r.id !== rule.id),
                            })
                          }
                          className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                          aria-label="Delete rule"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={rule.title.en}
                          onChange={(e) => {
                            const next = [...draftSite.rules];
                            next[idx] = { ...rule, title: { ...rule.title, en: e.target.value } };
                            setDraftSite({ ...draftSite, rules: next });
                          }}
                          placeholder="English Title"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={rule.title.bn}
                          onChange={(e) => {
                            const next = [...draftSite.rules];
                            next[idx] = { ...rule, title: { ...rule.title, bn: e.target.value } };
                            setDraftSite({ ...draftSite, rules: next });
                          }}
                          placeholder="Bangla Title"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                        <textarea
                          rows={2}
                          value={rule.description.en}
                          onChange={(e) => {
                            const next = [...draftSite.rules];
                            next[idx] = {
                              ...rule,
                              description: { ...rule.description, en: e.target.value },
                            };
                            setDraftSite({ ...draftSite, rules: next });
                          }}
                          placeholder="English Description"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                        <textarea
                          rows={2}
                          value={rule.description.bn}
                          onChange={(e) => {
                            const next = [...draftSite.rules];
                            next[idx] = {
                              ...rule,
                              description: { ...rule.description, bn: e.target.value },
                            };
                            setDraftSite({ ...draftSite, rules: next });
                          }}
                          placeholder="Bangla Description"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={rule.guidance.en}
                          onChange={(e) => {
                            const next = [...draftSite.rules];
                            next[idx] = {
                              ...rule,
                              guidance: { ...rule.guidance, en: e.target.value },
                            };
                            setDraftSite({ ...draftSite, rules: next });
                          }}
                          placeholder="English Guidance Note"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-slate-300"
                        />
                        <input
                          type="text"
                          value={rule.guidance.bn}
                          onChange={(e) => {
                            const next = [...draftSite.rules];
                            next[idx] = {
                              ...rule,
                              guidance: { ...rule.guidance, bn: e.target.value },
                            };
                            setDraftSite({ ...draftSite, rules: next });
                          }}
                          placeholder="Bangla Guidance Note"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-slate-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : websiteSubTab === 'faqs' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white">FAQ Items Editor</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftSite({
                        ...draftSite,
                        faqs: [
                          ...draftSite.faqs,
                          {
                            id: `faq_${Date.now().toString(36)}`,
                            category: 'reservations',
                            tag: { bn: 'কোর্ট তথ্য', en: 'Court Info' },
                            question: { bn: 'নতুন প্রশ্ন?', en: 'New Question?' },
                            answer: { bn: 'বিস্তারিত উত্তর...', en: 'Detailed answer...' },
                          },
                        ],
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add FAQ</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                  {draftSite.faqs.map((faq, idx) => (
                    <div
                      key={faq.id}
                      className="p-4 rounded-xl bg-[#070d19] border border-white/10 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <select
                          value={faq.category}
                          onChange={(e) => {
                            const next = [...draftSite.faqs];
                            next[idx] = { ...faq, category: e.target.value as FaqCategory };
                            setDraftSite({ ...draftSite, faqs: next });
                          }}
                          className="px-2 py-1 rounded bg-[#0d1628] border border-white/15 text-xs text-white"
                        >
                          <option value="reservations">Court Reservations</option>
                          <option value="tournaments">Tournament Schedules</option>
                          <option value="general">Guests & General</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSite({
                              ...draftSite,
                              faqs: draftSite.faqs.filter((f) => f.id !== faq.id),
                            })
                          }
                          className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={faq.question.en}
                          onChange={(e) => {
                            const next = [...draftSite.faqs];
                            next[idx] = { ...faq, question: { ...faq.question, en: e.target.value } };
                            setDraftSite({ ...draftSite, faqs: next });
                          }}
                          placeholder="English Question"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={faq.question.bn}
                          onChange={(e) => {
                            const next = [...draftSite.faqs];
                            next[idx] = { ...faq, question: { ...faq.question, bn: e.target.value } };
                            setDraftSite({ ...draftSite, faqs: next });
                          }}
                          placeholder="Bangla Question"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer.en}
                          onChange={(e) => {
                            const next = [...draftSite.faqs];
                            next[idx] = { ...faq, answer: { ...faq.answer, en: e.target.value } };
                            setDraftSite({ ...draftSite, faqs: next });
                          }}
                          placeholder="English Answer"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-slate-300"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer.bn}
                          onChange={(e) => {
                            const next = [...draftSite.faqs];
                            next[idx] = { ...faq, answer: { ...faq.answer, bn: e.target.value } };
                            setDraftSite({ ...draftSite, faqs: next });
                          }}
                          placeholder="Bangla Answer"
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-slate-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : websiteSubTab === 'story' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-white">Walkthrough Pillars Editor</h2>
                {draftSite.storySteps.map((step, idx) => (
                  <div
                    key={step.step}
                    className="p-4 rounded-xl bg-[#070d19] border border-white/10 space-y-2.5"
                  >
                    <div className="text-xs font-bold text-emerald-400">Chapter {step.step}</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={step.title.en}
                        onChange={(e) => {
                          const next = [...draftSite.storySteps];
                          next[idx] = { ...step, title: { ...step.title, en: e.target.value } };
                          setDraftSite({ ...draftSite, storySteps: next });
                        }}
                        placeholder="English Chapter Title"
                        className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={step.title.bn}
                        onChange={(e) => {
                          const next = [...draftSite.storySteps];
                          next[idx] = { ...step, title: { ...step.title, bn: e.target.value } };
                          setDraftSite({ ...draftSite, storySteps: next });
                        }}
                        placeholder="Bangla Chapter Title"
                        className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                      />
                      <textarea
                        rows={2}
                        value={step.summary.en}
                        onChange={(e) => {
                          const next = [...draftSite.storySteps];
                          next[idx] = { ...step, summary: { ...step.summary, en: e.target.value } };
                          setDraftSite({ ...draftSite, storySteps: next });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-slate-300"
                      />
                      <textarea
                        rows={2}
                        value={step.summary.bn}
                        onChange={(e) => {
                          const next = [...draftSite.storySteps];
                          next[idx] = { ...step, summary: { ...step.summary, bn: e.target.value } };
                          setDraftSite({ ...draftSite, storySteps: next });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-slate-300"
                      />
                    </div>
                    <input
                      type="text"
                      value={step.customImageUrl ?? ''}
                      onChange={(e) => {
                        const next = [...draftSite.storySteps];
                        next[idx] = { ...step, customImageUrl: e.target.value };
                        setDraftSite({ ...draftSite, storySteps: next });
                      }}
                      placeholder="Optional custom chapter image URL (overrides slot default)"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white">Pre-Match Checklist Items</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftSite({
                        ...draftSite,
                        checklist: [
                          ...draftSite.checklist,
                          {
                            id: `chk_${Date.now().toString(36)}`,
                            ruleId: 1,
                            label: { bn: 'নতুন প্রস্তুতি ধাপ', en: 'New Readiness Check' },
                          },
                        ],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Check Item</span>
                  </button>
                </div>
                {draftSite.checklist.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2.5 p-3 rounded-xl bg-[#070d19] border border-white/10 items-center"
                  >
                    <input
                      type="text"
                      value={item.label.en}
                      onChange={(e) => {
                        const next = [...draftSite.checklist];
                        next[idx] = { ...item, label: { ...item.label, en: e.target.value } };
                        setDraftSite({ ...draftSite, checklist: next });
                      }}
                      className="md:col-span-5 px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={item.label.bn}
                      onChange={(e) => {
                        const next = [...draftSite.checklist];
                        next[idx] = { ...item, label: { ...item.label, bn: e.target.value } };
                        setDraftSite({ ...draftSite, checklist: next });
                      }}
                      className="md:col-span-6 px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSite({
                          ...draftSite,
                          checklist: draftSite.checklist.filter((c) => c.id !== item.id),
                        })
                      }
                      className="md:col-span-1 justify-self-end p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'shop' ? (
          /* ==================== SHOP & REAL-MONEY STORE MANAGER ==================== */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a1324] border border-white/10 rounded-xl p-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'items', label: `Items & Rackets (${draftShop.items.length})` },
                    {
                      id: 'milestones',
                      label: `VIP Milestones (${
                        draftShop.items.filter((i) => i.currency === 'milestone' || i.isLimited).length
                      })`,
                    },
                    { id: 'coinPacks', label: `Gem-to-Coin Exchange (${draftShop.coinPacks.length})` },
                    { id: 'crates', label: `Mystery Crates (${draftShop.crates.length})` },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setShopSubTab(sub.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      shopSubTab === sub.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#070d19] border border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleResetShopConfig()}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default Shop</span>
                </button>
                <button
                  type="button"
                  data-testid="admin-save-shop-btn"
                  disabled={busyAction}
                  onClick={() => void handleSaveShopConfig()}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Publish Shop Changes</span>
                </button>
              </div>
            </div>

            {shopSubTab === 'items' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={shopCatFilter}
                      onChange={(e) => setShopCatFilter(e.target.value as 'all' | ItemCategory)}
                      className="px-3 py-1.5 rounded-lg bg-[#070d19] border border-white/15 text-xs font-bold text-white"
                    >
                      <option value="all">All Categories</option>
                      <option value="racket">Rackets</option>
                      <option value="jersey">Jerseys</option>
                      <option value="headgear">Headgear</option>
                      <option value="shoes">Shoes</option>
                      <option value="trail">Trails</option>
                      <option value="archetype">Fighters</option>
                    </select>
                    <input
                      type="search"
                      value={shopSearch}
                      onChange={(e) => setShopSearch(e.target.value)}
                      placeholder="Search shop items..."
                      className="px-3 py-1.5 rounded-lg bg-[#070d19] border border-white/15 text-xs text-white w-56"
                    />
                  </div>
                  <button
                    type="button"
                    data-testid="admin-add-item-btn"
                    onClick={startNewShopItem}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Item</span>
                  </button>
                </div>

                {editingItem ? (
                  <div className="p-4 rounded-xl bg-[#070d19] border border-emerald-400/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-emerald-300">
                        {isNewItem ? 'Create New Store Item' : `Edit Item: ${editingItem.id}`}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingItem(null)}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Item ID</label>
                        <input
                          type="text"
                          value={editingItem.id}
                          disabled={!isNewItem}
                          onChange={(e) => setEditingItem({ ...editingItem, id: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white disabled:opacity-55"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Category</label>
                        <select
                          value={editingItem.category}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              category: e.target.value as ItemCategory,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                        >
                          <option value="racket">racket</option>
                          <option value="jersey">jersey</option>
                          <option value="headgear">headgear</option>
                          <option value="shoes">shoes</option>
                          <option value="trail">trail</option>
                          <option value="archetype">archetype</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Rarity</label>
                        <select
                          value={editingItem.rarity}
                          onChange={(e) =>
                            setEditingItem({ ...editingItem, rarity: e.target.value as Rarity })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                        >
                          <option value="common">common</option>
                          <option value="rare">rare</option>
                          <option value="epic">epic</option>
                          <option value="legendary">legendary</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Name (EN)</label>
                        <input
                          type="text"
                          data-testid="admin-item-name-en"
                          value={editingItem.name.en}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              name: { ...editingItem.name, en: e.target.value },
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Name (BN)</label>
                        <input
                          type="text"
                          value={editingItem.name.bn}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              name: { ...editingItem.name, bn: e.target.value },
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Currency & Price</label>
                        <div className="flex gap-1.5">
                          <select
                            value={editingItem.currency === 'money' ? 'milestone' : editingItem.currency}
                            onChange={(e) => {
                              const nextCurrency = e.target.value as CurrencyType;
                              setEditingItem({
                                ...editingItem,
                                currency: nextCurrency,
                                price: nextCurrency === 'milestone' ? 0 : editingItem.price,
                                isLimited: nextCurrency === 'milestone' ? true : editingItem.isLimited,
                                milestone:
                                  nextCurrency === 'milestone'
                                    ? editingItem.milestone ?? {
                                        metric: 'wins',
                                        target: 10,
                                        label: { bn: '১০টি ম্যাচ জিতুন', en: 'Win 10 Matches' },
                                      }
                                    : editingItem.milestone,
                              });
                            }}
                            className="px-2 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                          >
                            <option value="coins">Coins</option>
                            <option value="gems">Gems</option>
                            <option value="milestone">VIP Milestone (Free)</option>
                          </select>
                          {editingItem.currency === 'milestone' || editingItem.currency === 'money' ? (
                            <span className="flex-1 inline-flex items-center px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold">
                              FREE
                            </span>
                          ) : (
                            <input
                              type="number"
                              step="1"
                              min={0}
                              value={editingItem.price}
                              onChange={(e) =>
                                setEditingItem({ ...editingItem, price: Number(e.target.value) })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                            />
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Description (EN)</label>
                        <input
                          type="text"
                          value={editingItem.description.en}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              description: { ...editingItem.description, en: e.target.value },
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Colors (Primary / Secondary / Accent)</label>
                        <div className="flex gap-2 items-center">
                          <input
                            type="color"
                            value={editingItem.primaryColor}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, primaryColor: e.target.value })
                            }
                            className="w-9 h-8 rounded bg-transparent border-0"
                          />
                          <input
                            type="color"
                            value={editingItem.secondaryColor}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, secondaryColor: e.target.value })
                            }
                            className="w-9 h-8 rounded bg-transparent border-0"
                          />
                          <input
                            type="color"
                            value={editingItem.accentColor}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, accentColor: e.target.value })
                            }
                            className="w-9 h-8 rounded bg-transparent border-0"
                          />
                        </div>
                      </div>
                      <div className="flex items-end gap-3 pb-1">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(editingItem.isLimited)}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                isLimited: e.target.checked,
                                limitedTag: e.target.checked
                                  ? editingItem.limitedTag ?? { bn: 'লিমিটেড', en: 'LIMITED DROP' }
                                  : undefined,
                              })
                            }
                          />
                          <span className="font-bold text-amber-300">Limited Edition Flag</span>
                        </label>
                      </div>
                    </div>

                    {editingItem.category === 'racket' && (
                      <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-white/10">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Frame Shape</label>
                          <select
                            value={editingItem.frameShape ?? 'aero'}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                frameShape: e.target.value as FrameShape,
                              })
                            }
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                          >
                            <option value="isometric">isometric</option>
                            <option value="aero">aero</option>
                            <option value="teardrop">teardrop</option>
                            <option value="box">box</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Power Multiplier</label>
                          <input
                            type="number"
                            step="0.01"
                            min={1}
                            max={1.6}
                            value={editingItem.perk?.powerGainMul ?? 1}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                perk: { ...editingItem.perk, powerGainMul: Number(e.target.value) },
                              })
                            }
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Reach Bonus (px)</label>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={editingItem.perk?.reachBonus ?? 0}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                perk: { ...editingItem.perk, reachBonus: Number(e.target.value) },
                              })
                            }
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                          />
                        </div>
                      </div>
                    )}

                    {editingItem.category === 'jersey' && (
                      <div className="text-xs">
                        <label className="block text-[10px] text-slate-400 mb-1">Jersey Pattern</label>
                        <select
                          value={editingItem.jerseyPattern ?? 'chevron'}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              jerseyPattern: e.target.value as JerseyPattern,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                        >
                          <option value="chevron">chevron</option>
                          <option value="tiger">tiger</option>
                          <option value="sash">sash</option>
                          <option value="halves">halves</option>
                          <option value="stripe">stripe</option>
                          <option value="gradient">gradient</option>
                        </select>
                      </div>
                    )}

                    {editingItem.category === 'headgear' && (
                      <div className="text-xs">
                        <label className="block text-[10px] text-slate-400 mb-1">Headgear Style</label>
                        <select
                          value={editingItem.headgearStyle ?? 'sweatband'}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              headgearStyle: e.target.value as HeadgearStyle,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                        >
                          <option value="sweatband">sweatband</option>
                          <option value="ninja">ninja</option>
                          <option value="visor">visor</option>
                          <option value="shades">shades</option>
                          <option value="cap">cap</option>
                          <option value="headset">headset</option>
                          <option value="crown">crown</option>
                        </select>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        data-testid="admin-commit-item-btn"
                        onClick={commitItemEdit}
                        className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        Apply Item to Draft
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[55vh] overflow-y-auto pr-1">
                  {filteredShopItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-[#070d19] border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold">
                          <span className="text-emerald-400">{item.category}</span>
                          <span className="text-slate-500">·</span>
                          <span className={item.currency === 'milestone' || item.currency === 'money' ? 'text-emerald-300' : 'text-amber-300'}>
                            {item.currency === 'milestone' || item.currency === 'money'
                              ? 'FREE MILESTONE'
                              : `${item.price} ${item.currency}`}
                          </span>
                          {item.isLimited ? (
                            <Crown className="w-3 h-3 text-amber-400" />
                          ) : null}
                        </div>
                        <div className="text-xs font-extrabold text-white truncate mt-0.5">
                          {item.name.en}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{item.id}</div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewItem(false);
                            setEditingItem({ ...item });
                          }}
                          aria-label="Edit item"
                          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {!item.starter && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraftShop({
                                ...draftShop,
                                items: draftShop.items.filter((i) => i.id !== item.id),
                              })
                            }
                            aria-label="Delete item"
                            className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : shopSubTab === 'milestones' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-white">
                      Free VIP Milestone Unlock Requirements
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      All VIP and limited items are earned for free by hitting gameplay milestones — zero real-money checkout.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {draftShop.items
                    .filter((item) => item.currency === 'milestone' || item.isLimited)
                    .map((item) => {
                      const milestone = getItemMilestone(item) ?? {
                        metric: 'wins' as MilestoneMetric,
                        target: 10,
                        label: { bn: '১০টি ম্যাচ জিতুন', en: 'Win 10 Matches' },
                      };
                      const updateMilestone = (patch: Partial<typeof milestone>) => {
                        const nextMilestone = { ...milestone, ...patch };
                        setDraftShop({
                          ...draftShop,
                          items: draftShop.items.map((it) =>
                            it.id === item.id
                              ? { ...it, currency: 'milestone', price: 0, isLimited: true, milestone: nextMilestone }
                              : it
                          ),
                        });
                      };
                      return (
                        <div
                          key={item.id}
                          className="p-4 rounded-xl bg-[#070d19] border border-emerald-400/20 space-y-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-white truncate">{item.name.en}</span>
                            <span className="text-[10px] font-bold uppercase text-emerald-300 shrink-0">
                              {item.category}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">Metric</label>
                              <select
                                value={milestone.metric}
                                onChange={(e) =>
                                  updateMilestone({ metric: e.target.value as MilestoneMetric })
                                }
                                className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                              >
                                <option value="matchesPlayed">Matches Played</option>
                                <option value="wins">Total Wins</option>
                                <option value="rankedWins">Ranked PvP Wins</option>
                                <option value="smashes">Total Smashes</option>
                                <option value="bestStreak">Best Win Streak</option>
                                <option value="level">Player Level</option>
                                <option value="rating">ELO Rating</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">Target</label>
                              <input
                                type="number"
                                min={1}
                                value={milestone.target}
                                onChange={(e) =>
                                  updateMilestone({
                                    target: Math.max(1, Math.round(Number(e.target.value))),
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white font-mono-num"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">Label (EN)</label>
                              <input
                                type="text"
                                value={milestone.label.en}
                                onChange={(e) =>
                                  updateMilestone({
                                    label: { ...milestone.label, en: e.target.value },
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">Label (BN)</label>
                              <input
                                type="text"
                                value={milestone.label.bn}
                                onChange={(e) =>
                                  updateMilestone({
                                    label: { ...milestone.label, bn: e.target.value },
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            ) : shopSubTab === 'coinPacks' ? (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white">Coin-for-Gem Exchange Bundles</h2>
                  <button
                    type="button"
                    onClick={() => {
                      const newPack: CoinExchangePack = {
                        id: `coin_ex_${Date.now().toString(36)}`,
                        name: { bn: 'নতুন কয়েন প্যাক', en: 'New Coin Bundle' },
                        description: { bn: 'জেমস দিয়ে কয়েন নিন', en: 'Convert Gems into Coins' },
                        coins: 800,
                        bonusCoins: 100,
                        gemCost: 35,
                        accentColor: '#d97706',
                      };
                      setDraftShop({ ...draftShop, coinPacks: [...draftShop.coinPacks, newPack] });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Coin Bundle</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {draftShop.coinPacks.map((pack, idx) => (
                    <div
                      key={pack.id}
                      className="p-4 rounded-xl bg-[#070d19] border border-white/10 space-y-2.5 text-xs"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-amber-300">{pack.id}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftShop({
                              ...draftShop,
                              coinPacks: draftShop.coinPacks.filter((c) => c.id !== pack.id),
                            })
                          }
                          className="p-1 rounded bg-rose-500/15 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={pack.name.en}
                          onChange={(e) => {
                            const next = [...draftShop.coinPacks];
                            next[idx] = { ...pack, name: { ...pack.name, en: e.target.value } };
                            setDraftShop({ ...draftShop, coinPacks: next });
                          }}
                          placeholder="Name EN"
                          className="px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                        />
                        <input
                          type="text"
                          value={pack.name.bn}
                          onChange={(e) => {
                            const next = [...draftShop.coinPacks];
                            next[idx] = { ...pack, name: { ...pack.name, bn: e.target.value } };
                            setDraftShop({ ...draftShop, coinPacks: next });
                          }}
                          placeholder="Name BN"
                          className="px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                        />
                        <div>
                          <label className="block text-[10px] text-slate-400">Coins</label>
                          <input
                            type="number"
                            value={pack.coins}
                            onChange={(e) => {
                              const next = [...draftShop.coinPacks];
                              next[idx] = { ...pack, coins: Number(e.target.value) };
                              setDraftShop({ ...draftShop, coinPacks: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400">Bonus Coins</label>
                          <input
                            type="number"
                            value={pack.bonusCoins}
                            onChange={(e) => {
                              const next = [...draftShop.coinPacks];
                              next[idx] = { ...pack, bonusCoins: Number(e.target.value) };
                              setDraftShop({ ...draftShop, coinPacks: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400">Gem Cost</label>
                          <input
                            type="number"
                            value={pack.gemCost}
                            onChange={(e) => {
                              const next = [...draftShop.coinPacks];
                              next[idx] = { ...pack, gemCost: Number(e.target.value) };
                              setDraftShop({ ...draftShop, coinPacks: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {draftShop.crates.map((crate, idx) => (
                  <div
                    key={crate.id}
                    className="p-4 rounded-xl bg-[#070d19] border border-white/10 space-y-2.5"
                  >
                    <div className="font-bold text-white">{crate.name.en}</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400">Cost</label>
                        <input
                          type="number"
                          value={crate.cost}
                          onChange={(e) => {
                            const next = [...draftShop.crates];
                            next[idx] = { ...crate, cost: Number(e.target.value) };
                            setDraftShop({ ...draftShop, crates: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400">Currency</label>
                        <select
                          value={crate.currency}
                          onChange={(e) => {
                            const next = [...draftShop.crates];
                            next[idx] = {
                              ...crate,
                              currency: e.target.value as 'coins' | 'gems',
                            };
                            setDraftShop({ ...draftShop, crates: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded bg-[#0d1628] border border-white/15 text-white"
                        >
                          <option value="coins">coins</option>
                          <option value="gems">gems</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'season' ? (
          /* ==================== RANKED SEASON MANAGER ==================== */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a1324] border border-white/10 rounded-xl p-4">
              <div>
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>
                    {draftSeason.name.en} (ID: {draftSeason.seasonId})
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Countdown: {getSeasonCountdown(draftSeason.endAt).label} · Reset Base Rating:{' '}
                  {draftSeason.resetBaseRating}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!confirmRollover ? (
                  <button
                    type="button"
                    data-testid="admin-rollover-open-btn"
                    disabled={busyAction}
                    onClick={() => setConfirmRollover(true)}
                    className="px-3.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Roll Over to Season {(draftSeason.number ?? 1) + 1}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-rose-500/15 border border-rose-400/40 px-3 py-1.5 rounded-lg">
                    <span className="text-[11px] font-bold text-rose-200">
                      Archive top 3 &amp; reset ratings?
                    </span>
                    <button
                      type="button"
                      data-testid="admin-rollover-confirm-btn"
                      disabled={busyAction}
                      onClick={() => void handleRolloverSeason()}
                      className="px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-black cursor-pointer"
                    >
                      Confirm Rollover
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRollover(false)}
                      className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px] font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  data-testid="admin-save-season-btn"
                  disabled={busyAction}
                  onClick={() => void handleSaveSeason()}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Season</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-4 text-xs">
                <h3 className="text-sm font-extrabold text-white">Active Season Configuration</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">
                      Season Name (EN)
                    </label>
                    <input
                      type="text"
                      value={draftSeason.name.en}
                      onChange={(e) =>
                        setDraftSeason({
                          ...draftSeason,
                          name: { ...draftSeason.name, en: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">
                      Season Name (BN)
                    </label>
                    <input
                      type="text"
                      value={draftSeason.name.bn}
                      onChange={(e) =>
                        setDraftSeason({
                          ...draftSeason,
                          name: { ...draftSeason.name, bn: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">
                      End Date (ISO / YYYY-MM-DD)
                    </label>
                    <input
                      type="date"
                      value={draftSeason.endAt.slice(0, 10)}
                      onChange={(e) => {
                        const dt = e.target.value ? new Date(`${e.target.value}T23:59:59Z`) : null;
                        if (dt && !Number.isNaN(dt.getTime())) {
                          setDraftSeason({ ...draftSeason, endAt: dt.toISOString() });
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">
                      Reset Base Rating
                    </label>
                    <input
                      type="number"
                      min={600}
                      max={1500}
                      value={draftSeason.resetBaseRating}
                      onChange={(e) =>
                        setDraftSeason({
                          ...draftSeason,
                          resetBaseRating: Math.max(600, Math.round(Number(e.target.value))),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    End-of-Season Tier Rewards
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['gold', 'platinum', 'diamond', 'master'] as const).map((tier) => (
                      <div
                        key={tier}
                        className="p-3 rounded-lg bg-[#070d19] border border-white/10 space-y-2"
                      >
                        <div className="text-[11px] font-extrabold uppercase text-white">{tier}</div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] text-slate-400">Coins</label>
                            <input
                              type="number"
                              min={0}
                              value={draftSeason.rewards[tier].coins}
                              onChange={(e) =>
                                setDraftSeason({
                                  ...draftSeason,
                                  rewards: {
                                    ...draftSeason.rewards,
                                    [tier]: {
                                      ...draftSeason.rewards[tier],
                                      coins: Math.max(0, Math.round(Number(e.target.value))),
                                    },
                                  },
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#0d1628] border border-white/15 text-amber-300 font-mono-num"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400">Gems</label>
                            <input
                              type="number"
                              min={0}
                              value={draftSeason.rewards[tier].gems}
                              onChange={(e) =>
                                setDraftSeason({
                                  ...draftSeason,
                                  rewards: {
                                    ...draftSeason.rewards,
                                    [tier]: {
                                      ...draftSeason.rewards[tier],
                                      gems: Math.max(0, Math.round(Number(e.target.value))),
                                    },
                                  },
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#0d1628] border border-white/15 text-sky-300 font-mono-num"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-3 text-xs">
                <h3 className="text-sm font-extrabold text-white">Past Seasons Archive</h3>
                {draftSeason.archive && draftSeason.archive.length > 0 ? (
                  <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                    {draftSeason.archive.map((entry) => (
                      <div
                        key={entry.seasonId + entry.endedAt}
                        className="p-3.5 rounded-xl bg-[#070d19] border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-amber-300">{entry.name.en}</span>
                          <span className="text-[10px] text-slate-400 font-mono-num">
                            {entry.endedAt.slice(0, 10)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300">
                          Champion: <span className="font-bold text-white">{entry.championName}</span>{' '}
                          ({entry.championRating} PTS)
                        </div>
                        {entry.topThree?.length ? (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {entry.topThree.map((p, i) => (
                              <span
                                key={`${entry.seasonId}-${p.displayName}-${i}`}
                                className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-slate-200"
                              >
                                #{i + 1} {p.displayName} · {p.rating}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    No archived seasons yet. When you roll over Season {draftSeason.number ?? 1}, the top 3 players will be saved here.
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ==================== PLAYERS & ECONOMY MANAGER ==================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <aside className="lg:col-span-4 bg-[#0a1324] border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-white">
                  Registered Players ({players.length})
                </h2>
                <button
                  type="button"
                  onClick={() => void fetchPlayers()}
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  aria-label="Refresh players"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="search"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="Search player name or ID..."
                className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-xs text-white"
              />
              <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
                {filteredPlayers.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No players found yet. Join the game lobby once as a guest or signed-in player.
                  </p>
                ) : (
                  filteredPlayers.map((p) => (
                    <button
                      key={p.playerId}
                      type="button"
                      data-testid={`admin-player-row-${p.playerId}`}
                      onClick={() => {
                        setSelectedPlayerId(p.playerId);
                        setPlayerDraft({ ...p });
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        playerDraft?.playerId === p.playerId
                          ? 'bg-emerald-500/15 border-emerald-400'
                          : 'bg-[#070d19] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-white truncate">
                          {p.displayName}
                        </span>
                        <span className="text-[11px] font-mono-num text-emerald-400">
                          {p.rating} ELO
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-[11px] font-mono-num text-slate-400">
                        <span className="text-amber-300">{p.coins}c</span>
                        <span className="text-sky-300">{p.gems}g</span>
                        <span>Lv.{p.level}</span>
                        <span className="truncate text-slate-500">{p.playerId}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </aside>

            <section className="lg:col-span-8 bg-[#0a1324] border border-white/10 rounded-xl p-5 space-y-5">
              {playerDraft ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div>
                      <div className="text-[10px] font-mono-num text-slate-400">
                        ID: {playerDraft.playerId} ({playerDraft.authProvider})
                      </div>
                      <h2 className="text-lg font-extrabold text-white">
                        {playerDraft.displayName}
                      </h2>
                    </div>
                    <button
                      type="button"
                      data-testid="admin-save-player-btn"
                      disabled={busyAction}
                      onClick={() => void handleSavePlayer()}
                      className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Player Profile & Stats</span>
                    </button>
                  </div>

                  {/* Quick Grant Buttons */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid="grant-500-coins"
                      onClick={() =>
                        setPlayerDraft({ ...playerDraft, coins: playerDraft.coins + 500 })
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold cursor-pointer hover:bg-amber-500/25"
                    >
                      +500 Coins
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerDraft({ ...playerDraft, coins: playerDraft.coins + 5000 })
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold cursor-pointer hover:bg-amber-500/25"
                    >
                      +5,000 Coins
                    </button>
                    <button
                      type="button"
                      data-testid="grant-100-gems"
                      onClick={() =>
                        setPlayerDraft({ ...playerDraft, gems: playerDraft.gems + 100 })
                      }
                      className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-300 text-xs font-bold cursor-pointer hover:bg-sky-500/25"
                    >
                      +100 Gems
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerDraft({ ...playerDraft, gems: playerDraft.gems + 1000 })
                      }
                      className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-300 text-xs font-bold cursor-pointer hover:bg-sky-500/25"
                    >
                      +1,000 Gems
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerDraft({ ...playerDraft, rating: playerDraft.rating + 100 })
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-bold cursor-pointer hover:bg-emerald-500/25"
                    >
                      +100 ELO Points
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerDraft({
                          ...playerDraft,
                          ownedItems: Array.from(
                            new Set([
                              ...playerDraft.ownedItems,
                              ...draftShop.items.map((i) => i.id),
                            ])
                          ),
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-purple-500/15 border border-purple-400/40 text-purple-300 text-xs font-bold cursor-pointer hover:bg-purple-500/25 inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Unlock All Store Items</span>
                    </button>
                  </div>

                  {/* Numeric Stats & Currency Inputs */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-400 uppercase mb-1">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={playerDraft.displayName}
                        onChange={(e) =>
                          setPlayerDraft({ ...playerDraft, displayName: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-white"
                      />
                    </div>
                    {(
                      [
                        { key: 'coins', label: 'Coins' },
                        { key: 'gems', label: 'Gems' },
                        { key: 'rating', label: 'ELO Points' },
                        { key: 'seasonRating', label: 'Season Rating' },
                        { key: 'rankedWins', label: 'Ranked Wins' },
                        { key: 'seasonWins', label: 'Season Wins' },
                        { key: 'seasonLosses', label: 'Season Losses' },
                        { key: 'xp', label: 'XP Points' },
                        { key: 'level', label: 'Level' },
                        { key: 'wins', label: 'Wins' },
                        { key: 'losses', label: 'Losses' },
                        { key: 'matchesPlayed', label: 'Matches' },
                        { key: 'smashes', label: 'Smashes' },
                        { key: 'bestStreak', label: 'Best Streak' },
                      ] as const
                    ).map((field) => (
                      <div key={field.key}>
                        <label className="block text-[10px] text-slate-400 uppercase mb-1">
                          {field.label}
                        </label>
                        <input
                          type="number"
                          data-testid={`player-input-${field.key}`}
                          value={playerDraft[field.key] ?? 0}
                          onChange={(e) =>
                            setPlayerDraft({
                              ...playerDraft,
                              [field.key]: Math.max(0, Math.round(Number(e.target.value))),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#070d19] border border-white/15 text-white font-mono-num"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Equipped Loadout Selector */}
                  <div className="bg-[#070d19] border border-white/10 rounded-xl p-4 space-y-3 text-xs">
                    <div className="font-bold text-emerald-400 uppercase tracking-wider">
                      Equipped Items ({playerDraft.ownedItems.length} Owned)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(
                        [
                          { slot: 'racketId', cat: 'racket', label: 'Racket' },
                          { slot: 'jerseyId', cat: 'jersey', label: 'Jersey' },
                          { slot: 'headgearId', cat: 'headgear', label: 'Headgear' },
                          { slot: 'shoesId', cat: 'shoes', label: 'Shoes' },
                          { slot: 'trailId', cat: 'trail', label: 'Trail' },
                          { slot: 'archetypeId', cat: 'archetype', label: 'Fighter' },
                        ] as const
                      ).map((entry) => {
                        const catItems = draftShop.items.filter((i) => i.category === entry.cat);
                        return (
                          <div key={entry.slot}>
                            <label className="block text-[10px] text-slate-400 uppercase mb-1">
                              {entry.label}
                            </label>
                            <select
                              value={playerDraft.equipped[entry.slot]}
                              onChange={(e) => {
                                const val = e.target.value;
                                const owned = playerDraft.ownedItems.includes(val)
                                  ? playerDraft.ownedItems
                                  : [...playerDraft.ownedItems, val];
                                setPlayerDraft({
                                  ...playerDraft,
                                  ownedItems: owned,
                                  equipped: { ...playerDraft.equipped, [entry.slot]: val },
                                });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d1628] border border-white/15 text-white"
                            >
                              {catItems.map((it) => (
                                <option key={it.id} value={it.id}>
                                  {it.name.en}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-sm text-slate-400">
                  Select a player from the left list to inspect and edit their profile, wallet, stats, and gear.
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
