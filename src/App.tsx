import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gem,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  PackageOpen,
  RotateCw,
  Settings,
  Shirt,
  Swords,
  Trophy,
  User,
} from 'lucide-react';
import { Lang } from './courtRules';
import { parseJsonSafe } from './shared/safeFetch';
import {
  ButtonLayoutConfig,
  CatalogItem,
  EquippedLoadout,
  GameSettings,
  LeaderboardEntry,
  PlayerProfile,
  calculateLevelFromXp,
  createStarterProfile,
  getCatalogItem,
  normalizeEquipped,
  rollCrateItem,
  sanitizeDisplayName,
  setDynamicCatalogItems,
} from './shared/catalog';
import {
  DynamicShopConfig,
  SiteContentConfig,
  cloneDefaultSiteContent,
  createDefaultShopConfig,
  normalizeShopConfig,
  normalizeSiteContent,
} from './shared/siteConfig';
import {
  BotDifficulty,
  MatchSimulation,
  MatchWorldEvent,
  PlayerInputState,
  Side,
} from './shared/gamePhysics';
import {
  auth,
  fetchFirestoreLeaderboard,
  getGoogleAdminIdToken,
  loadOrCreateFirestoreProfile,
  loadShopConfigFromFirestore,
  loadSiteContentFromFirestore,
  registerWithFirebasePassword,
  saveShopConfigToFirestore,
  saveSiteContentToFirestore,
  signInGuestWithFirebase,
  signInWithFacebook,
  signInWithFacebookAccessToken,
  signInWithFirebasePassword,
  signInWithGoogle,
  signOutFirebase,
  subscribeFirebaseAuth,
  syncFirestoreLeaderboard,
  updateFirestoreProfile,
} from './firebase';
import { initFacebookSdk, loginWithFacebookSdk } from './game/facebookSdk';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CourtRulesView } from './components/CourtRulesView';
import { AuthModal } from './components/AuthModal';
import { ActiveRoomState, LobbyView, OpenRoomSummary } from './components/LobbyView';
import { LockerView } from './components/LockerView';
import { ShopCratesView } from './components/ShopCratesView';
import { LeaderboardView } from './components/LeaderboardView';
import { SettingsLayoutView } from './components/SettingsLayoutView';
import { AdminPortalView } from './components/AdminPortalView';
import { MatchArena, OnlineMatchResult } from './components/MatchArena';
import {
  computeLandscapeShellGeometry,
  exitFullscreenSafe,
  isFullscreenActive,
  requestFullscreenLandscape,
} from './game/fullscreen';
import { soundFx } from './game/soundFx';

type ArenaTab = 'lobby' | 'locker' | 'shop' | 'leaderboard' | 'settings';

const ARENA_TABS: readonly ArenaTab[] = ['lobby', 'locker', 'shop', 'leaderboard', 'settings'];

function parseRouteState(
  hash: string,
  autostart: boolean
): { surface: 'rules' | 'hub' | 'admin'; tab: ArenaTab } {
  if (autostart) return { surface: 'hub', tab: 'lobby' };
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
  if (clean === 'admin' || clean.startsWith('admin/')) {
    return { surface: 'admin', tab: 'lobby' };
  }
  if (clean === 'game' || clean.startsWith('game/')) {
    const maybeTab = clean.split('/')[1] as ArenaTab | undefined;
    const tab = maybeTab && ARENA_TABS.includes(maybeTab) ? maybeTab : 'lobby';
    return { surface: 'hub', tab };
  }
  return { surface: 'rules', tab: 'lobby' };
}

export function App() {
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';

  const initialRoute = parseRouteState(window.location.hash, autostart);
  const [surface, setSurface] = useState<'rules' | 'hub' | 'admin'>(initialRoute.surface);
  const [arenaTab, setArenaTab] = useState<ArenaTab>(initialRoute.tab);
  const [lang, setLang] = useState<Lang>('bn');
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(() => cloneDefaultSiteContent());
  const [shopConfig, setShopConfig] = useState<DynamicShopConfig>(() => createDefaultShopConfig());

  useEffect(() => {
    setDynamicCatalogItems(shopConfig.items);
  }, [shopConfig.items]);

  const loadDynamicConfigs = useCallback(async () => {
    let loadedSite = false;
    let loadedShop = false;
    try {
      const [siteRes, shopRes] = await Promise.all([
        fetch('/api/site-content'),
        fetch('/api/shop/catalog'),
      ]);
      if (siteRes.ok && (siteRes.headers.get('content-type') || '').includes('application/json')) {
        const data = (await siteRes.json()) as { siteContent?: unknown };
        if (data.siteContent) {
          setSiteContent(normalizeSiteContent(data.siteContent));
          loadedSite = true;
        }
      }
      if (shopRes.ok && (shopRes.headers.get('content-type') || '').includes('application/json')) {
        const data = (await shopRes.json()) as { shopConfig?: unknown };
        if (data.shopConfig) {
          const normShop = normalizeShopConfig(data.shopConfig);
          setShopConfig(normShop);
          setDynamicCatalogItems(normShop.items);
          loadedShop = true;
        }
      }
    } catch {
      // Static host fallback below
    }

    if (!loadedSite) {
      const fsSite = await loadSiteContentFromFirestore();
      if (fsSite) setSiteContent(fsSite);
    }
    if (!loadedShop) {
      const fsShop = await loadShopConfigFromFirestore();
      if (fsShop) {
        setShopConfig(fsShop);
        setDynamicCatalogItems(fsShop.items);
      }
    }
  }, []);

  useEffect(() => {
    void loadDynamicConfigs();
  }, [loadDynamicConfigs]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteState(window.location.hash, false);
      setSurface(next.surface);
      if (next.surface === 'hub') {
        setArenaTab(next.tab);
      } else {
        setActiveMatch(null);
        setAuthModalOpen(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToGame = useCallback((tab: ArenaTab = 'lobby') => {
    setHubOrientationPref('landscape');
    setArenaTab(tab);
    setSurface('hub');
    const targetHash = `#/game/${tab}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToWebsite = useCallback(() => {
    setActiveMatch(null);
    setSurface('rules');
    if (isFullscreenActive()) {
      void exitFullscreenSafe();
    }
    if (window.location.hash.startsWith('#/game') || window.location.hash.startsWith('#/admin')) {
      window.location.hash = '#/';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());
  const [hubOrientationPref, setHubOrientationPref] = useState<'landscape' | 'portrait'>('landscape');
  const [hubViewport, setHubViewport] = useState<{ w: number; h: number; left: number; top: number }>(() => {
    if (typeof window === 'undefined') return { w: 1280, h: 720, left: 0, top: 0 };
    const vv = window.visualViewport;
    return {
      w: Math.round(vv?.width ?? window.innerWidth),
      h: Math.round(vv?.height ?? window.innerHeight),
      left: Math.round(vv?.offsetLeft ?? 0),
      top: Math.round(vv?.offsetTop ?? 0),
    };
  });

  useEffect(() => {
    const syncFs = () => setIsFullscreen(isFullscreenActive());
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const toggleGameFullscreen = useCallback(async () => {
    if (isFullscreenActive()) {
      await exitFullscreenSafe();
      setIsFullscreen(false);
    } else {
      await requestFullscreenLandscape(document.documentElement);
      setIsFullscreen(isFullscreenActive());
    }
  }, []);

  const [profile, setProfile] = useState<PlayerProfile>(() =>
    createStarterProfile('guest_local', 'Guest Player', 'guest', 'bn')
  );
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [authMode, setAuthMode] = useState<'none' | 'firebase' | 'server'>('none');
  const serverTokenRef = useRef<string>('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const facebookAppIdRef = useRef<string>(
    (import.meta.env.VITE_FACEBOOK_APP_ID as string | undefined)?.trim() || ''
  );

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardSort, setLeaderboardSort] = useState<'rating' | 'wins' | 'smashes'>('rating');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // WebSocket Multiplayer state
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [myConnId, setMyConnId] = useState<string | null>(null);
  const [onlineCount, setOnlineCount] = useState(1);
  const [queueSearching, setQueueSearching] = useState(false);
  const [openRooms, setOpenRooms] = useState<OpenRoomSummary[]>([]);
  const [currentRoom, setCurrentRoom] = useState<ActiveRoomState | null>(null);
  const [roomError, setRoomError] = useState('');
  const [pingMs, setPingMs] = useState(24);

  // Active Match state
  const [activeMatch, setActiveMatch] = useState<{
    mode: 'solo' | 'pvp';
    botDifficulty: BotDifficulty;
    yourSide: Side;
    initialSim: MatchSimulation | null;
  } | null>(
    autostart
      ? { mode: 'solo', botDifficulty: 'medium', yourSide: 'p1', initialSim: null }
      : null
  );

  useEffect(() => {
    if (surface !== 'hub' || activeMatch) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    window.scrollTo(0, 0);

    const syncViewport = () => {
      const vv = window.visualViewport;
      const w = Math.round(vv?.width ?? window.innerWidth);
      const h = Math.round(vv?.height ?? window.innerHeight);
      const left = Math.round(vv?.offsetLeft ?? 0);
      const top = Math.round(vv?.offsetTop ?? 0);
      setHubViewport((prev) =>
        prev.w === w && prev.h === h && prev.left === left && prev.top === top
          ? prev
          : { w, h, left, top }
      );
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
    };
  }, [surface, activeMatch]);

  const hubShell = computeLandscapeShellGeometry(
    hubViewport.w,
    hubViewport.h,
    hubViewport.left,
    hubViewport.top,
    hubOrientationPref
  );

  const onlineSimRef = useRef<MatchSimulation | null>(null);
  const onlineEventsRef = useRef<MatchWorldEvent[]>([]);
  const [onlineResult, setOnlineResult] = useState<OnlineMatchResult | null>(null);
  const [remoteEmote, setRemoteEmote] = useState<{ side: Side; text: string; key: number } | null>(null);

  const syncProfileToServer = useCallback(async (p: PlayerProfile) => {
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) return;
      const res = await fetch('/api/auth/sync-firebase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ profile: p }),
      });
      const parsed = await parseJsonSafe<{ token?: string }>(res);
      if (parsed.ok && parsed.data?.token) {
        serverTokenRef.current = parsed.data.token;
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const registeringNameRef = useRef<string>('');

  useEffect(() => {
    soundFx.volume = profile.settings.masterVolume;
    soundFx.enabled = profile.settings.sfxEnabled;
    soundFx.ambienceEnabled = profile.settings.ambienceEnabled;
  }, [profile.settings]);

  // Pre-initialize Meta Facebook JS SDK when a public App ID is configured
  useEffect(() => {
    let cancelled = false;
    const bootstrapFacebookSdk = async () => {
      let appId = facebookAppIdRef.current;
      if (!appId) {
        try {
          const res = await fetch('/api/auth/config');
          const parsed = await parseJsonSafe<{ facebookAppId?: string }>(res);
          if (parsed.ok && parsed.data?.facebookAppId) {
            appId = parsed.data.facebookAppId.trim();
            facebookAppIdRef.current = appId;
          }
        } catch {
          // Non-fatal on static hosts without Express backend
        }
      }
      if (!cancelled && appId) {
        void initFacebookSdk(appId).catch(() => {
          // Handled explicitly if user initiates Facebook login
        });
      }
    };
    void bootstrapFacebookSdk();
    return () => {
      cancelled = true;
    };
  }, []);

  // Subscribe to Firebase auth changes
  useEffect(() => {
    const unsub = subscribeFirebaseAuth(async (user) => {
      if (!user) return;
      try {
        const pendingName = registeringNameRef.current || undefined;
        const loaded = await loadOrCreateFirestoreProfile(user, lang, pendingName);
        if (pendingName) registeringNameRef.current = '';
        setProfile(loaded);
        setIsSignedIn(true);
        setAuthMode('firebase');
        if (loaded.settings?.language) setLang(loaded.settings.language);
        await syncProfileToServer(loaded);
      } catch (err) {
        console.error('Firebase profile sync failed:', err);
      }
    });
    return unsub;
  }, [lang, syncProfileToServer]);

  // Load leaderboard
  const refreshLeaderboard = useCallback(
    async (sort = leaderboardSort) => {
      setLeaderboardLoading(true);
      try {
        let serverData: LeaderboardEntry[] = [];
        try {
          const serverRes = await fetch(`/api/leaderboard?sort=${sort}`);
          const parsed = await parseJsonSafe<{ entries?: LeaderboardEntry[] }>(serverRes);
          if (parsed.ok && Array.isArray(parsed.data?.entries)) {
            serverData = parsed.data.entries;
          }
        } catch {
          // Static host fallback: continue with Firestore leaderboard
        }

        let fireEntries: LeaderboardEntry[] = [];
        try {
          fireEntries = await fetchFirestoreLeaderboard(sort);
        } catch {
          // Ignore if offline or empty
        }

        const merged = new Map<string, LeaderboardEntry>();
        for (const e of [...fireEntries, ...serverData]) {
          const prev = merged.get(e.playerId);
          if (!prev || e.matchesPlayed >= prev.matchesPlayed) {
            merged.set(e.playerId, e);
          }
        }
        const sorted = Array.from(merged.values()).sort((a, b) => {
          if (sort === 'wins') return b.wins - a.wins || b.rating - a.rating;
          if (sort === 'smashes') return b.smashes - a.smashes || b.rating - a.rating;
          return b.rating - a.rating || b.wins - a.wins;
        });
        setLeaderboard(sorted);
      } finally {
        setLeaderboardLoading(false);
      }
    },
    [leaderboardSort]
  );

  useEffect(() => {
    if (surface === 'hub' && arenaTab === 'leaderboard') {
      void refreshLeaderboard(leaderboardSort);
    }
  }, [surface, arenaTab, leaderboardSort, refreshLeaderboard]);

  // WebSocket Connection (active only inside the standalone #/game portal)
  useEffect(() => {
    if (surface !== 'hub') return;
    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const wsBase = (import.meta.env.VITE_WS_URL as string | undefined)?.trim();
    const isStaticPages =
      typeof window !== 'undefined' &&
      window.location.hostname.endsWith('.github.io') &&
      !wsBase;
    if (isStaticPages) {
      return;
    }

    const connect = () => {
      if (closed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(wsBase || `${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'auth',
            playerId: profile.playerId,
            displayName: profile.displayName,
            rating: profile.rating,
            equipped: profile.equipped,
          })
        );
        pingTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
          }
        }, 4000);
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as {
            type?: string;
            connId?: string;
            onlineCount?: number;
            rooms?: OpenRoomSummary[];
            searching?: boolean;
            room?: ActiveRoomState;
            error?: string;
            yourSide?: Side;
            state?: MatchSimulation;
            events?: MatchWorldEvent[];
            winner?: Side;
            forfeit?: boolean;
            p1Score?: number;
            p2Score?: number;
            bestRally?: number;
            rewards?: { coins: number; gems: number; xp: number; eloDelta: number; profile?: PlayerProfile };
            side?: Side;
            emote?: string;
            ts?: number;
          };

          switch (msg.type) {
            case 'pong':
              if (typeof msg.ts === 'number') setPingMs(Math.max(4, Date.now() - msg.ts));
              break;
            case 'auth:ok':
              if (msg.connId) setMyConnId(msg.connId);
              if (typeof msg.onlineCount === 'number') setOnlineCount(msg.onlineCount);
              if (msg.rooms) setOpenRooms(msg.rooms);
              break;
            case 'lobby:update':
              if (typeof msg.onlineCount === 'number') setOnlineCount(msg.onlineCount);
              if (msg.rooms) setOpenRooms(msg.rooms);
              break;
            case 'queue:status':
              setQueueSearching(Boolean(msg.searching));
              break;
            case 'room:state':
              if (msg.room) {
                setCurrentRoom(msg.room);
                setRoomError('');
              }
              break;
            case 'room:left':
              setCurrentRoom(null);
              break;
            case 'room:error':
              setRoomError(msg.error || 'Room error.');
              break;
            case 'match:start':
              if (msg.state && msg.yourSide) {
                setQueueSearching(false);
                setOnlineResult(null);
                onlineSimRef.current = msg.state;
                onlineEventsRef.current = [];
                setActiveMatch({
                  mode: 'pvp',
                  botDifficulty: 'medium',
                  yourSide: msg.yourSide,
                  initialSim: msg.state,
                });
              }
              break;
            case 'match:state':
              if (msg.state) onlineSimRef.current = msg.state;
              break;
            case 'match:events':
              if (msg.events) onlineEventsRef.current.push(...msg.events);
              break;
            case 'match:emote':
              if (msg.side && msg.emote) {
                setRemoteEmote({ side: msg.side, text: msg.emote, key: Date.now() });
              }
              break;
            case 'match:end':
              if (msg.winner && msg.rewards) {
                setOnlineResult({
                  winner: msg.winner,
                  forfeit: Boolean(msg.forfeit),
                  p1Score: msg.p1Score ?? 0,
                  p2Score: msg.p2Score ?? 0,
                  bestRally: msg.bestRally ?? 0,
                  rewards: msg.rewards,
                });
                if (msg.rewards.profile) {
                  setProfile(msg.rewards.profile);
                  if (authMode === 'firebase') {
                    void updateFirestoreProfile(msg.rewards.profile.playerId, {
                      coins: msg.rewards.profile.coins,
                      gems: msg.rewards.profile.gems,
                      rating: msg.rewards.profile.rating,
                      wins: msg.rewards.profile.wins,
                      losses: msg.rewards.profile.losses,
                      matchesPlayed: msg.rewards.profile.matchesPlayed,
                      smashes: msg.rewards.profile.smashes,
                      winStreak: msg.rewards.profile.winStreak,
                      bestStreak: msg.rewards.profile.bestStreak,
                      xp: msg.rewards.profile.xp,
                      level: msg.rewards.profile.level,
                    }).then(() => syncFirestoreLeaderboard(msg.rewards!.profile!));
                  }
                }
              }
              break;
          }
        } catch {
          // Ignore malformed ws message
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (pingTimer) clearInterval(pingTimer);
        if (!closed) reconnectTimer = setTimeout(connect, 2000);
      };
    };

    connect();
    return () => {
      closed = true;
      if (pingTimer) clearInterval(pingTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
    // Connect/disconnect when entering or leaving the #/game portal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface]);

  // Refresh latest player wallet & stats from server when entering Game Hub
  useEffect(() => {
    if (surface !== 'hub' || !serverTokenRef.current) return;
    let cancelled = false;
    void fetch('/api/me', {
      headers: { Authorization: `Bearer ${serverTokenRef.current}` },
    })
      .then((res) => parseJsonSafe<{ profile?: PlayerProfile }>(res))
      .then((parsed) => {
        if (!cancelled && parsed.ok && parsed.data?.profile) {
          setProfile(parsed.data.profile);
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, [surface]);

  // Re-sync identity over live WS when profile changes
  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'auth',
          playerId: profile.playerId,
          displayName: profile.displayName,
          rating: profile.rating,
          equipped: profile.equipped,
        })
      );
    }
  }, [profile.playerId, profile.displayName, profile.rating, profile.equipped]);

  const sendWs = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  // Ensure guest session on server if playing anonymously without explicit sign-in
  const ensureServerAccount = useCallback(async (): Promise<{
    token: string;
    profile: PlayerProfile;
  } | null> => {
    if (serverTokenRef.current) return { token: serverTokenRef.current, profile };
    try {
      const res = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: profile.displayName, language: lang }),
      });
      const parsed = await parseJsonSafe<{ token?: string; profile?: PlayerProfile }>(res);
      if (!parsed.ok || !parsed.data?.token || !parsed.data?.profile) {
        return null;
      }
      serverTokenRef.current = parsed.data.token;
      setProfile(parsed.data.profile);
      setIsSignedIn(true);
      setAuthMode('server');
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'auth',
            playerId: parsed.data.profile.playerId,
            displayName: parsed.data.profile.displayName,
            rating: parsed.data.profile.rating,
            equipped: parsed.data.profile.equipped,
          })
        );
      }
      return { token: parsed.data.token, profile: parsed.data.profile };
    } catch {
      return null;
    }
  }, [profile, lang]);

  // Auth handlers
  const handlePasswordAuth = async (
    mode: 'login' | 'register',
    username: string,
    password: string,
    displayName: string
  ) => {
    // Try Firebase Email/Password first if enabled; fall back to Server Scrypt Auth if Email provider isn't enabled
    try {
      if (mode === 'register' && displayName.trim()) {
        registeringNameRef.current = displayName.trim();
      }
      const user =
        mode === 'register'
          ? await registerWithFirebasePassword(username, password, displayName)
          : await signInWithFirebasePassword(username, password);
      const loaded = await loadOrCreateFirestoreProfile(
        user,
        lang,
        mode === 'register' ? displayName : undefined
      );
      registeringNameRef.current = '';
      setProfile(loaded);
      setIsSignedIn(true);
      setAuthMode('firebase');
      await syncProfileToServer(loaded);
      return;
    } catch (fbErr) {
      registeringNameRef.current = '';
      const code = (fbErr as { code?: string })?.code ?? '';
      if (
        code !== 'auth/operation-not-allowed' &&
        code !== 'auth/admin-restricted-operation' &&
        code !== 'auth/user-not-found' &&
        code !== 'auth/invalid-credential'
      ) {
        if (code === 'auth/wrong-password' || code === 'auth/email-already-in-use') {
          throw fbErr;
        }
      }
    }

    const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, displayName, language: lang }),
    });
    const parsed = await parseJsonSafe<{ token?: string; profile?: PlayerProfile; error?: string }>(
      res
    );
    if (parsed.isHtml) {
      throw new Error(
        lang === 'bn'
          ? 'এই হোস্টে সার্ভার-ভিত্তিক পাসওয়ার্ড লগইন সক্রিয় নয়; অনুগ্রহ করে Google বা Guest দিয়ে প্রবেশ করুন।'
          : 'Server password auth is unavailable on static hosting; please sign in with Google or Guest.'
      );
    }
    if (!parsed.ok || !parsed.data?.token || !parsed.data?.profile) {
      throw new Error(parsed.errorMessage || parsed.data?.error || 'Authentication failed.');
    }
    serverTokenRef.current = parsed.data.token;
    setProfile(parsed.data.profile);
    setIsSignedIn(true);
    setAuthMode('server');
  };

  const handleGoogleLogin = async () => {
    const user = await signInWithGoogle();
    const loaded = await loadOrCreateFirestoreProfile(user, lang);
    setProfile(loaded);
    setIsSignedIn(true);
    setAuthMode('firebase');
    await syncProfileToServer(loaded);
  };

  const handleFacebookLogin = async () => {
    let fbAppId = facebookAppIdRef.current;
    if (!fbAppId) {
      try {
        const cfgRes = await fetch('/api/auth/config');
        const cfgParsed = await parseJsonSafe<{ facebookAppId?: string }>(cfgRes);
        if (cfgParsed.ok && cfgParsed.data?.facebookAppId) {
          fbAppId = cfgParsed.data.facebookAppId.trim();
          facebookAppIdRef.current = fbAppId;
        }
      } catch {
        // Ignore
      }
    }

    if (fbAppId) {
      const authResp = await loginWithFacebookSdk(fbAppId);
      try {
        const user = await signInWithFacebookAccessToken(authResp.accessToken);
        const loaded = await loadOrCreateFirestoreProfile(user, lang);
        setProfile(loaded);
        setIsSignedIn(true);
        setAuthMode('firebase');
        await syncProfileToServer(loaded);
        return;
      } catch {
        // If Firebase Facebook provider isn't enabled yet, authenticate cleanly via server Graph API check
        const res = await fetch('/api/auth/facebook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: authResp.accessToken, language: lang }),
        });
        const parsed = await parseJsonSafe<{
          token?: string;
          profile?: PlayerProfile;
          error?: string;
        }>(res);
        if (!parsed.ok || !parsed.data?.token || !parsed.data?.profile) {
          throw new Error(
            parsed.errorMessage ||
              parsed.data?.error ||
              (lang === 'bn'
                ? 'Firebase-এ Facebook Provider সক্রিয় করুন অথবা অ্যাপটি ফুল-স্ট্যাক সার্ভারে চালান।'
                : 'Enable the Facebook Provider in Firebase Console or run with the backend server.')
          );
        }
        serverTokenRef.current = parsed.data.token;
        setProfile(parsed.data.profile);
        setIsSignedIn(true);
        setAuthMode('server');
        return;
      }
    }

    try {
      const user = await signInWithFacebook();
      const loaded = await loadOrCreateFirestoreProfile(user, lang);
      setProfile(loaded);
      setIsSignedIn(true);
      setAuthMode('firebase');
      await syncProfileToServer(loaded);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
        throw new Error(
          lang === 'bn'
            ? 'Facebook লগইন চালু করতে AI Studio Secrets-এ FACEBOOK_APP_ID দিন অথবা Firebase Console থেকে Facebook Provider সক্রিয় করুন।'
            : 'To enable Facebook Login, add FACEBOOK_APP_ID in Secrets or enable Facebook Provider in Firebase Console.'
        );
      }
      throw err;
    }
  };

  const handleGuestLogin = async (guestName: string) => {
    try {
      const user = await signInGuestWithFirebase();
      const loaded = await loadOrCreateFirestoreProfile(user, lang);
      if (guestName.trim().length >= 2) {
        loaded.displayName = guestName.trim().slice(0, 24);
        await updateFirestoreProfile(loaded.playerId, { displayName: loaded.displayName });
      }
      setProfile(loaded);
      setIsSignedIn(true);
      setAuthMode('firebase');
      await syncProfileToServer(loaded);
      return;
    } catch {
      // If Anonymous Auth isn't enabled in Firebase Console, fall back seamlessly to server guest session
    }

    try {
      const res = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: guestName, language: lang }),
      });
      const parsed = await parseJsonSafe<{
        token?: string;
        profile?: PlayerProfile;
        error?: string;
      }>(res);
      if (parsed.ok && parsed.data?.token && parsed.data?.profile) {
        serverTokenRef.current = parsed.data.token;
        setProfile(parsed.data.profile);
        setIsSignedIn(true);
        setAuthMode('server');
        return;
      }
      if (!parsed.isHtml && parsed.errorMessage) {
        throw new Error(parsed.errorMessage);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
        throw err;
      }
    }

    // Seamless local guest fallback when backend server isn't attached
    const cleanGuest = sanitizeDisplayName(guestName || 'Guest Player');
    setProfile(createStarterProfile('guest_local', cleanGuest, 'guest', lang));
    setIsSignedIn(true);
    setAuthMode('none');
  };

  const handleSignOut = async () => {
    if (authMode === 'firebase') {
      await signOutFirebase();
    }
    serverTokenRef.current = '';
    setIsSignedIn(false);
    setAuthMode('none');
    setProfile(createStarterProfile('guest_local', 'Guest Player', 'guest', lang));
  };

  // Profile / Locker / Shop / Settings mutations
  const handleUpdateEquipped = async (equipped: EquippedLoadout, displayName?: string) => {
    const cleanEquipped = normalizeEquipped(equipped);
    const nextName = displayName ?? profile.displayName;
    const session = await ensureServerAccount();
    if (session) {
      try {
        const res = await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ equipped: cleanEquipped, displayName: nextName }),
        });
        const parsed = await parseJsonSafe<{ profile?: PlayerProfile }>(res);
        if (parsed.ok && parsed.data?.profile) {
          const syncedProfile = {
            ...parsed.data.profile,
            equipped: normalizeEquipped(parsed.data.profile.equipped),
          };
          setProfile(syncedProfile);
          if (authMode === 'firebase') {
            await updateFirestoreProfile(syncedProfile.playerId, {
              equipped: syncedProfile.equipped,
              displayName: syncedProfile.displayName,
            });
            await syncFirestoreLeaderboard(syncedProfile);
          }
          return;
        }
      } catch {
        // Static host fallback below
      }
    }
    const updated = { ...profile, equipped: cleanEquipped, displayName: nextName };
    setProfile(updated);
    if (authMode === 'firebase') {
      await updateFirestoreProfile(updated.playerId, {
        equipped: cleanEquipped,
        displayName: nextName,
      });
      await syncFirestoreLeaderboard(updated);
    }
  };

  const handleBuyItem = async (itemId: string, equip: boolean) => {
    const session = await ensureServerAccount();
    let useLocalFallback = !session;
    if (session) {
      try {
        const res = await fetch('/api/shop/buy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ itemId, equip }),
        });
        const parsed = await parseJsonSafe<{ profile?: PlayerProfile; error?: string }>(res);
        if (parsed.ok && parsed.data?.profile) {
          setProfile(parsed.data.profile);
          if (authMode === 'firebase') {
            await updateFirestoreProfile(parsed.data.profile.playerId, {
              coins: parsed.data.profile.coins,
              gems: parsed.data.profile.gems,
              ownedItems: parsed.data.profile.ownedItems,
              equipped: parsed.data.profile.equipped,
            });
          }
          return;
        }
        if (parsed.isHtml) {
          useLocalFallback = true;
        } else {
          throw new Error(parsed.errorMessage || parsed.data?.error || 'Purchase failed.');
        }
      } catch (err) {
        if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
          throw err;
        }
        useLocalFallback = true;
      }
    }

    if (useLocalFallback) {
      const item =
        shopConfig.items.find((i) => i.id === itemId) ??
        getCatalogItem(itemId, shopConfig.items);
      if (!item || item.id !== itemId) {
        throw new Error('Item not found.');
      }
      if (item.currency === 'money') {
        throw new Error('Limited real-money items require checkout.');
      }
      if (profile.ownedItems.includes(item.id)) {
        throw new Error('You already own this item.');
      }
      let nextCoins = profile.coins;
      let nextGems = profile.gems;
      if (item.currency === 'coins') {
        if (nextCoins < item.price) throw new Error('Not enough coins.');
        nextCoins -= item.price;
      } else {
        if (nextGems < item.price) throw new Error('Not enough gems.');
        nextGems -= item.price;
      }
      const nextOwned = [...profile.ownedItems, item.id];
      const slotMap: Record<typeof item.category, keyof EquippedLoadout> = {
        archetype: 'archetypeId',
        jersey: 'jerseyId',
        headgear: 'headgearId',
        racket: 'racketId',
        shoes: 'shoesId',
        trail: 'trailId',
      };
      const nextEquipped = equip
        ? { ...profile.equipped, [slotMap[item.category]]: item.id }
        : profile.equipped;
      const updated: PlayerProfile = {
        ...profile,
        coins: nextCoins,
        gems: nextGems,
        ownedItems: nextOwned,
        equipped: nextEquipped,
      };
      setProfile(updated);
      if (authMode === 'firebase') {
        await updateFirestoreProfile(updated.playerId, {
          coins: updated.coins,
          gems: updated.gems,
          ownedItems: updated.ownedItems,
          equipped: updated.equipped,
        });
      }
    }
  };

  const handleBuyMoneyOffer = async (
    kind: 'gem_pack' | 'limited_item',
    offerId: string,
    equip = true
  ) => {
    const session = await ensureServerAccount();
    let useLocalFallback = !session;
    if (session) {
      try {
        const res = await fetch('/api/shop/purchase-money', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ kind, offerId, equip }),
        });
        const parsed = await parseJsonSafe<{ profile?: PlayerProfile; error?: string }>(res);
        if (parsed.ok && parsed.data?.profile) {
          setProfile(parsed.data.profile);
          if (authMode === 'firebase') {
            await updateFirestoreProfile(parsed.data.profile.playerId, {
              coins: parsed.data.profile.coins,
              gems: parsed.data.profile.gems,
              ownedItems: parsed.data.profile.ownedItems,
              equipped: parsed.data.profile.equipped,
            });
          }
          return;
        }
        if (parsed.isHtml) {
          useLocalFallback = true;
        } else {
          throw new Error(parsed.errorMessage || parsed.data?.error || 'Order failed.');
        }
      } catch (err) {
        if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
          throw err;
        }
        useLocalFallback = true;
      }
    }

    if (useLocalFallback) {
      let updated: PlayerProfile | null = null;
      if (kind === 'gem_pack') {
        const pack = shopConfig.gemPacks.find((g) => g.id === offerId);
        if (!pack) throw new Error('Gem top-up pack not found.');
        updated = {
          ...profile,
          gems: profile.gems + pack.gems + (pack.bonusGems ?? 0),
        };
      } else {
        const item = shopConfig.items.find(
          (i) => i.id === offerId && (i.currency === 'money' || i.isLimited)
        );
        if (!item) throw new Error('Limited item not found.');
        const nextOwned = profile.ownedItems.includes(item.id)
          ? profile.ownedItems
          : [...profile.ownedItems, item.id];
        const slotMap: Record<typeof item.category, keyof EquippedLoadout> = {
          archetype: 'archetypeId',
          jersey: 'jerseyId',
          headgear: 'headgearId',
          racket: 'racketId',
          shoes: 'shoesId',
          trail: 'trailId',
        };
        const nextEquipped = equip
          ? { ...profile.equipped, [slotMap[item.category]]: item.id }
          : profile.equipped;
        updated = { ...profile, ownedItems: nextOwned, equipped: nextEquipped };
      }
      setProfile(updated);
      if (authMode === 'firebase') {
        await updateFirestoreProfile(updated.playerId, {
          coins: updated.coins,
          gems: updated.gems,
          ownedItems: updated.ownedItems,
          equipped: updated.equipped,
        });
      }
    }
  };

  const handleExchangeCoins = async (packId: string) => {
    const session = await ensureServerAccount();
    let useLocalFallback = !session;
    if (session) {
      try {
        const res = await fetch('/api/shop/exchange-coins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ packId }),
        });
        const parsed = await parseJsonSafe<{ profile?: PlayerProfile; error?: string }>(res);
        if (parsed.ok && parsed.data?.profile) {
          setProfile(parsed.data.profile);
          if (authMode === 'firebase') {
            await updateFirestoreProfile(parsed.data.profile.playerId, {
              coins: parsed.data.profile.coins,
              gems: parsed.data.profile.gems,
            });
          }
          return;
        }
        if (parsed.isHtml) {
          useLocalFallback = true;
        } else {
          throw new Error(parsed.errorMessage || parsed.data?.error || 'Exchange failed.');
        }
      } catch (err) {
        if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
          throw err;
        }
        useLocalFallback = true;
      }
    }

    if (useLocalFallback) {
      const pack = shopConfig.coinPacks.find((c) => c.id === packId);
      if (!pack) throw new Error('Coin bundle not found.');
      if (profile.gems < pack.gemCost) {
        throw new Error('Not enough gems for this exchange.');
      }
      const updated: PlayerProfile = {
        ...profile,
        gems: profile.gems - pack.gemCost,
        coins: profile.coins + pack.coins,
      };
      setProfile(updated);
      if (authMode === 'firebase') {
        await updateFirestoreProfile(updated.playerId, {
          coins: updated.coins,
          gems: updated.gems,
        });
      }
    }
  };

  const handleOpenCrate = async (
    crateId: string
  ): Promise<{ item: CatalogItem; duplicate: boolean; refundCoins: number }> => {
    const session = await ensureServerAccount();
    let useLocalFallback = !session;
    if (session) {
      try {
        const res = await fetch('/api/crate/open', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ crateId }),
        });
        const parsed = await parseJsonSafe<{
          profile?: PlayerProfile;
          reward?: { item: CatalogItem; duplicate: boolean; refundCoins: number };
          error?: string;
        }>(res);
        if (parsed.ok && parsed.data?.profile && parsed.data?.reward) {
          setProfile(parsed.data.profile);
          if (authMode === 'firebase') {
            await updateFirestoreProfile(parsed.data.profile.playerId, {
              coins: parsed.data.profile.coins,
              gems: parsed.data.profile.gems,
              ownedItems: parsed.data.profile.ownedItems,
              equipped: parsed.data.profile.equipped,
            });
          }
          return parsed.data.reward;
        }
        if (parsed.isHtml) {
          useLocalFallback = true;
        } else {
          throw new Error(parsed.errorMessage || parsed.data?.error || 'Crate open failed.');
        }
      } catch (err) {
        if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
          throw err;
        }
        useLocalFallback = true;
      }
    }

    if (useLocalFallback) {
      const crate = shopConfig.crates.find((c) => c.id === crateId);
      if (!crate) throw new Error('Crate not found.');
      let nextCoins = profile.coins;
      let nextGems = profile.gems;
      if (crate.currency === 'coins') {
        if (nextCoins < crate.cost) throw new Error('Not enough coins to open this crate.');
        nextCoins -= crate.cost;
      } else {
        if (nextGems < crate.cost) throw new Error('Not enough gems to open this crate.');
        nextGems -= crate.cost;
      }
      const outcome = rollCrateItem(crate, profile.ownedItems, Math.random, shopConfig.items);
      const nextOwned = outcome.duplicate
        ? profile.ownedItems
        : [...profile.ownedItems, outcome.item.id];
      if (outcome.duplicate) {
        nextCoins += outcome.refundCoins;
      }
      const updated: PlayerProfile = {
        ...profile,
        coins: nextCoins,
        gems: nextGems,
        ownedItems: nextOwned,
      };
      setProfile(updated);
      if (authMode === 'firebase') {
        await updateFirestoreProfile(updated.playerId, {
          coins: updated.coins,
          gems: updated.gems,
          ownedItems: updated.ownedItems,
          equipped: updated.equipped,
        });
      }
      return outcome;
    }
    throw new Error('Crate open failed.');
  };

  const handleEquipItem = async (item: CatalogItem) => {
    const slotMap: Record<typeof item.category, keyof EquippedLoadout> = {
      archetype: 'archetypeId',
      jersey: 'jerseyId',
      headgear: 'headgearId',
      racket: 'racketId',
      shoes: 'shoesId',
      trail: 'trailId',
    };
    await handleUpdateEquipped({ ...profile.equipped, [slotMap[item.category]]: item.id });
  };

  const handleSaveSettings = async (
    newSettings: GameSettings,
    newLayout: ButtonLayoutConfig
  ) => {
    setLang(newSettings.language);
    const session = await ensureServerAccount();
    if (session) {
      try {
        const res = await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ settings: newSettings, buttonLayout: newLayout }),
        });
        const parsed = await parseJsonSafe<{ profile?: PlayerProfile }>(res);
        if (parsed.ok && parsed.data?.profile) {
          setProfile(parsed.data.profile);
          if (authMode === 'firebase') {
            await updateFirestoreProfile(parsed.data.profile.playerId, {
              settings: parsed.data.profile.settings,
              buttonLayout: parsed.data.profile.buttonLayout,
            });
          }
          return;
        }
      } catch {
        // Static host fallback below
      }
    }
    const updated = { ...profile, settings: newSettings, buttonLayout: newLayout };
    setProfile(updated);
    if (authMode === 'firebase') {
      await updateFirestoreProfile(updated.playerId, {
        settings: newSettings,
        buttonLayout: newLayout,
      });
    }
  };

  const handleSoloMatchEnd = useCallback(
    async (won: boolean, smashes: number, _p1Score: number, _p2Score: number) => {
      const session = await ensureServerAccount();
      if (session) {
        try {
          const res = await fetch('/api/match/solo-result', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.token}`,
            },
            body: JSON.stringify({ won, smashes, playerScore: _p1Score, botScore: _p2Score }),
          });
          const parsed = await parseJsonSafe<{ profile?: PlayerProfile }>(res);
          if (parsed.ok && parsed.data?.profile) {
            setProfile(parsed.data.profile);
            if (authMode === 'firebase') {
              await updateFirestoreProfile(parsed.data.profile.playerId, {
                coins: parsed.data.profile.coins,
                gems: parsed.data.profile.gems,
                rating: parsed.data.profile.rating,
                wins: parsed.data.profile.wins,
                losses: parsed.data.profile.losses,
                matchesPlayed: parsed.data.profile.matchesPlayed,
                smashes: parsed.data.profile.smashes,
                winStreak: parsed.data.profile.winStreak,
                bestStreak: parsed.data.profile.bestStreak,
                xp: parsed.data.profile.xp,
                level: parsed.data.profile.level,
              });
              await syncFirestoreLeaderboard(parsed.data.profile);
            }
            return;
          }
        } catch {
          // Offline / static host fallback below
        }
      }

      const cleanSmashes = Math.max(0, Math.min(80, Math.round(Number(smashes || 0))));
      const coinsEarned = won ? 75 : 30;
      const gemsEarned = won ? 2 : 0;
      const xpEarned = won ? 85 : 35;
      const nextXp = profile.xp + xpEarned;
      const nextStreak = won ? profile.winStreak + 1 : 0;
      const updated: PlayerProfile = {
        ...profile,
        coins: profile.coins + coinsEarned,
        gems: profile.gems + gemsEarned,
        xp: nextXp,
        level: calculateLevelFromXp(nextXp),
        matchesPlayed: profile.matchesPlayed + 1,
        smashes: profile.smashes + cleanSmashes,
        wins: won ? profile.wins + 1 : profile.wins,
        losses: won ? profile.losses : profile.losses + 1,
        winStreak: nextStreak,
        bestStreak: Math.max(profile.bestStreak, nextStreak),
      };
      setProfile(updated);
      if (authMode === 'firebase') {
        await updateFirestoreProfile(updated.playerId, {
          coins: updated.coins,
          gems: updated.gems,
          rating: updated.rating,
          wins: updated.wins,
          losses: updated.losses,
          matchesPlayed: updated.matchesPlayed,
          smashes: updated.smashes,
          winStreak: updated.winStreak,
          bestStreak: updated.bestStreak,
          xp: updated.xp,
          level: updated.level,
        });
        await syncFirestoreLeaderboard(updated);
      }
    },
    [authMode, ensureServerAccount, profile]
  );

  const handleSendOnlineInput = useCallback(
    (input: PlayerInputState) => {
      sendWs({ type: 'match:input', input });
    },
    [sendWs]
  );

  return (
    <ErrorBoundary>
      {activeMatch ? (
        <MatchArena
          mode={activeMatch.mode}
          botDifficulty={activeMatch.botDifficulty}
          yourSide={activeMatch.yourSide}
          lang={lang}
          profile={profile}
          settings={profile.settings}
          buttonLayout={profile.buttonLayout}
          initialOnlineSim={activeMatch.initialSim}
          onlineSimRef={onlineSimRef}
          onlineEventsRef={onlineEventsRef}
          onlineResult={onlineResult}
          remoteEmote={remoteEmote}
          pingMs={pingMs}
          onSendOnlineInput={handleSendOnlineInput}
          onSendEmote={(emote) => sendWs({ type: 'match:emote', emote })}
          onVoteRematch={() => sendWs({ type: 'match:rematch' })}
          onSoloMatchEnd={handleSoloMatchEnd}
          onExitArena={() => {
            if (activeMatch.mode === 'pvp') {
              sendWs({ type: 'room:leave' });
            }
            setActiveMatch(null);
            setOnlineResult(null);
            navigateToGame(arenaTab);
          }}
        />
      ) : surface === 'admin' ? (
        <div key="surface-admin" className="page-transition-enter">
          <AdminPortalView
            siteContent={siteContent}
            shopConfig={shopConfig}
            onSiteContentUpdated={(next) => {
              setSiteContent(next);
              void saveSiteContentToFirestore(next);
            }}
            onShopConfigUpdated={(next) => {
              setShopConfig(next);
              setDynamicCatalogItems(next.items);
              void saveShopConfigToFirestore(next);
            }}
            onBackToWebsite={navigateToWebsite}
            onOpenGame={() => navigateToGame('lobby')}
            onAdminGoogleSignIn={getGoogleAdminIdToken}
          />
        </div>
      ) : surface === 'rules' ? (
        <div key="surface-website" className="page-transition-enter">
          <CourtRulesView
            lang={lang}
            siteContent={siteContent}
            onChangeLang={(next) => setLang(next)}
            playerName={isSignedIn ? profile.displayName : undefined}
            onOpenArena={(tab) => {
              void requestFullscreenLandscape(document.documentElement);
              navigateToGame(tab ?? 'lobby');
            }}
          />
        </div>
      ) : (
        <div
          key="surface-game-hub"
          data-testid="game-hub-shell"
          data-rotated={hubShell.isPortraitRotated ? 'true' : 'false'}
          style={hubShell.style}
          className="@container fixed overflow-hidden bg-[#050b16] text-white flex flex-col select-none z-20"
        >
          {/* PUBG-style Floodlit Stadium & Tactical Ambient Backdrop */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(16,185,129,0.12),transparent_58%),radial-gradient(ellipse_at_15%_85%,rgba(245,158,11,0.09),transparent_50%),radial-gradient(ellipse_at_85%_85%,rgba(56,189,248,0.08),transparent_50%)]" />
            <div
              className="absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)',
                backgroundSize: '44px 44px',
              }}
            />
          </div>

          {/* PUBG-style Tactical Top Navigation Bar */}
          <header
            className={`relative z-30 shrink-0 ${
              hubShell.heightPx < 520 ? 'h-10' : 'h-12 @3xl:h-14'
            } bg-[#071020]/95 border-b border-white/10 backdrop-blur-md`}
          >
            <div className="max-w-[1600px] mx-auto px-2 @3xl:px-3 @4xl:px-5 h-full flex items-center justify-between gap-1.5 @3xl:gap-2 @4xl:gap-4">
              {/* Left: Exit to Club Website + Brand Tag */}
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToWebsite();
                  }}
                  className="px-2 py-1 @4xl:px-2.5 @4xl:py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden @5xl:inline">
                    {lang === 'bn' ? 'মাঠের ওয়েবসাইট' : 'Club Website'}
                  </span>
                </a>
                <div className="hidden @4xl:flex items-center gap-1.5 pl-2 border-l border-white/10">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.9)]" />
                  <span className="font-display font-extrabold text-xs @5xl:text-sm tracking-[0.12em] uppercase text-white whitespace-nowrap">
                    PLAY<span className="text-amber-400">BADMINTON</span>
                  </span>
                </div>
              </div>

              {/* Center: Tactical Uppercase Mode Tabs */}
              <nav className="flex items-center gap-0.5 @4xl:gap-1 h-full overflow-x-auto no-scrollbar min-w-0">
                {(
                  [
                    { id: 'lobby', icon: Swords, bn: 'লবি', en: 'PLAY' },
                    { id: 'locker', icon: Shirt, bn: 'লকার', en: 'LOADOUT' },
                    { id: 'shop', icon: PackageOpen, bn: 'শপ ও ক্রেট', en: 'SHOP & CRATES' },
                    { id: 'leaderboard', icon: Trophy, bn: 'লিডারবোর্ড', en: 'RANKINGS' },
                    { id: 'settings', icon: Settings, bn: 'সেটিংস', en: 'SETTINGS' },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = arenaTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`nav-${item.id}`}
                      onClick={() => navigateToGame(item.id)}
                      className={`relative h-full px-1.5 @3xl:px-2 @4xl:px-4 text-[10px] @4xl:text-xs font-black uppercase tracking-[0.04em] @4xl:tracking-[0.06em] inline-flex items-center gap-1 @4xl:gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                        active
                          ? 'bg-gradient-to-t from-amber-400/20 via-amber-400/5 to-transparent text-amber-300 border-b-2 border-amber-400'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.04] border-b-2 border-transparent'
                      }`}
                    >
                      <Icon className={`w-3 h-3 @4xl:w-3.5 @4xl:h-3.5 ${active ? 'text-amber-300' : 'text-slate-400'}`} />
                      <span>{item[lang]}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Right: Wallet + Orientation/Fullscreen Toggle + Player Account */}
              <div className="flex items-center gap-1 @4xl:gap-1.5 shrink-0">
                <div className="hidden @3xl:flex items-center gap-1.5 @4xl:gap-2 text-[10px] @4xl:text-[11px] font-mono-num font-bold bg-[#0c162b] border border-white/10 px-1.5 @4xl:px-2 py-1 rounded-lg">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="w-3 h-3" /> {profile.coins}
                  </span>
                  <span className="w-px h-3 bg-white/10" />
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Gem className="w-3 h-3" /> {profile.gems}
                  </span>
                </div>

                {hubShell.isPortraitViewport ? (
                  <button
                    type="button"
                    data-testid="hub-rotate-toggle-btn"
                    onClick={() =>
                      setHubOrientationPref((p) => (p === 'landscape' ? 'portrait' : 'landscape'))
                    }
                    title={
                      hubOrientationPref === 'landscape'
                        ? lang === 'bn'
                          ? 'পোর্ট্রেট দেখুন'
                          : 'Switch Orientation'
                        : lang === 'bn'
                          ? 'ল্যান্ডস্কেপ মোড'
                          : 'Lock Landscape'
                    }
                    aria-label="Toggle orientation"
                    className="p-1.5 rounded-lg bg-[#0c162b] hover:bg-slate-800 border border-amber-400/30 text-amber-300 cursor-pointer transition-colors"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                ) : null}

                <button
                  type="button"
                  data-testid="fullscreen-toggle-btn"
                  onClick={() => void toggleGameFullscreen()}
                  title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Landscape'}
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Landscape'}
                  className="p-1.5 @3xl:p-2 rounded-lg bg-[#0c162b] hover:bg-slate-800 border border-white/10 text-slate-200 hover:text-amber-300 cursor-pointer transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>

                {isSignedIn ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="account-btn"
                      onClick={() => setAuthModalOpen(true)}
                      className="px-2 py-1 @3xl:px-2.5 @3xl:py-1.5 rounded-lg bg-[#0c162b] hover:bg-slate-800 border border-emerald-400/25 text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span className="max-w-[68px] truncate">{profile.displayName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      aria-label="Sign out"
                      className="p-1.5 rounded-lg bg-[#0c162b] hover:bg-rose-600/80 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="login-open-btn"
                    onClick={() => setAuthModalOpen(true)}
                    className="px-2.5 py-1 @3xl:px-3 @3xl:py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-[0_0_16px_rgba(245,158,11,0.3)]"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'লগইন' : 'Sign In'}</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Fullscreen Landscape Tactical Workspace */}
          <main className="@container relative z-10 flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-2 @3xl:px-5 py-1.5 @3xl:py-3 overflow-hidden">
            {arenaTab === 'lobby' ? (
              <LobbyView
                lang={lang}
                profile={profile}
                wsConnected={wsConnected}
                onlineCount={onlineCount}
                queueSearching={queueSearching}
                openRooms={openRooms}
                currentRoom={currentRoom}
                roomError={roomError}
                myConnId={myConnId}
                onJoinQueue={() => {
                  void ensureServerAccount().then(() => sendWs({ type: 'queue:join' }));
                }}
                onLeaveQueue={() => sendWs({ type: 'queue:leave' })}
                onCreateRoom={(isPrivate) => {
                  void ensureServerAccount().then(() => sendWs({ type: 'room:create', isPrivate }));
                }}
                onJoinRoomByCode={(code) => {
                  void ensureServerAccount().then(() => sendWs({ type: 'room:join', code }));
                }}
                onJoinRoomById={(roomId) => {
                  void ensureServerAccount().then(() => sendWs({ type: 'room:join', roomId }));
                }}
                onLeaveRoom={() => sendWs({ type: 'room:leave' })}
                onToggleReady={() => {
                  void requestFullscreenLandscape(document.documentElement);
                  sendWs({ type: 'room:ready' });
                }}
                onStartSolo={(difficulty) => {
                  void requestFullscreenLandscape(document.documentElement);
                  setActiveMatch({
                    mode: 'solo',
                    botDifficulty: difficulty,
                    yourSide: 'p1',
                    initialSim: null,
                  });
                }}
                onOpenLocker={() => setArenaTab('locker')}
              />
            ) : arenaTab === 'locker' ? (
              <LockerView
                lang={lang}
                profile={profile}
                onUpdateEquipped={handleUpdateEquipped}
                onGoToShop={() => setArenaTab('shop')}
              />
            ) : arenaTab === 'shop' ? (
              <ShopCratesView
                lang={lang}
                profile={profile}
                shopConfig={shopConfig}
                onBuyItem={handleBuyItem}
                onBuyMoneyOffer={handleBuyMoneyOffer}
                onExchangeCoins={handleExchangeCoins}
                onOpenCrate={handleOpenCrate}
                onEquipItem={handleEquipItem}
              />
            ) : arenaTab === 'leaderboard' ? (
              <LeaderboardView
                lang={lang}
                entries={leaderboard}
                loading={leaderboardLoading}
                sortBy={leaderboardSort}
                currentPlayerId={profile.playerId}
                onChangeSort={(s) => setLeaderboardSort(s)}
                onRefresh={() => void refreshLeaderboard(leaderboardSort)}
              />
            ) : (
              <SettingsLayoutView
                lang={lang}
                profile={profile}
                onSave={handleSaveSettings}
              />
            )}
          </main>

          <AuthModal
            open={authModalOpen}
            lang={lang}
            onClose={() => setAuthModalOpen(false)}
            onPasswordAuth={handlePasswordAuth}
            onGoogleLogin={handleGoogleLogin}
            onFacebookLogin={handleFacebookLogin}
            onGuestLogin={handleGuestLogin}
          />
        </div>
      )}
    </ErrorBoundary>
  );
}

export default App;
