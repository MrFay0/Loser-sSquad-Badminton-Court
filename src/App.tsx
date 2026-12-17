import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gem,
  LogIn,
  LogOut,
  PackageOpen,
  Settings,
  Shirt,
  Swords,
  Trophy,
  User,
} from 'lucide-react';
import { Lang } from './courtRules';
import {
  ButtonLayoutConfig,
  CatalogItem,
  EquippedLoadout,
  GameSettings,
  LeaderboardEntry,
  PlayerProfile,
  createStarterProfile,
  getCatalogItem,
} from './shared/catalog';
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
  loadOrCreateFirestoreProfile,
  registerWithFirebasePassword,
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
import { MatchArena, OnlineMatchResult } from './components/MatchArena';
import { requestFullscreenLandscape } from './game/fullscreen';
import { soundFx } from './game/soundFx';

type ArenaTab = 'lobby' | 'locker' | 'shop' | 'leaderboard' | 'settings';

const ARENA_TABS: readonly ArenaTab[] = ['lobby', 'locker', 'shop', 'leaderboard', 'settings'];

function parseRouteState(hash: string, autostart: boolean): { surface: 'rules' | 'hub'; tab: ArenaTab } {
  if (autostart) return { surface: 'hub', tab: 'lobby' };
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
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
  const [surface, setSurface] = useState<'rules' | 'hub'>(initialRoute.surface);
  const [arenaTab, setArenaTab] = useState<ArenaTab>(initialRoute.tab);
  const [lang, setLang] = useState<Lang>('bn');

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteState(window.location.hash, false);
      setSurface(next.surface);
      if (next.surface === 'hub') {
        setArenaTab(next.tab);
      } else {
        setActiveMatch(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToGame = useCallback((tab: ArenaTab = 'lobby') => {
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
    if (window.location.hash.startsWith('#/game')) {
      window.location.hash = '#/';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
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
      if (res.ok) {
        const data = (await res.json()) as { token?: string };
        if (data.token) serverTokenRef.current = data.token;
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
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            const cfg = (await res.json()) as { facebookAppId?: string };
            if (cfg.facebookAppId) {
              appId = cfg.facebookAppId.trim();
              facebookAppIdRef.current = appId;
            }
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
          const contentType = serverRes.headers.get('content-type') || '';
          if (serverRes.ok && contentType.includes('application/json')) {
            serverData = ((await serverRes.json()) as { entries: LeaderboardEntry[] }).entries;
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
  const ensureServerAccount = useCallback(async (): Promise<{ token: string; profile: PlayerProfile }> => {
    if (serverTokenRef.current) return { token: serverTokenRef.current, profile };
    const res = await fetch('/api/auth/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: profile.displayName, language: lang }),
    });
    if (!res.ok) throw new Error('Unable to initialize player session.');
    const data = (await res.json()) as { token: string; profile: PlayerProfile };
    serverTokenRef.current = data.token;
    setProfile(data.profile);
    setIsSignedIn(true);
    setAuthMode('server');
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'auth',
          playerId: data.profile.playerId,
          displayName: data.profile.displayName,
          rating: data.profile.rating,
          equipped: data.profile.equipped,
        })
      );
    }
    return { token: data.token, profile: data.profile };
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
    const data = (await res.json()) as { token?: string; profile?: PlayerProfile; error?: string };
    if (!res.ok || !data.token || !data.profile) {
      throw new Error(data.error || 'Authentication failed.');
    }
    serverTokenRef.current = data.token;
    setProfile(data.profile);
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
        const ct = cfgRes.headers.get('content-type') || '';
        if (cfgRes.ok && ct.includes('application/json')) {
          const cfg = (await cfgRes.json()) as { facebookAppId?: string };
          if (cfg.facebookAppId) {
            fbAppId = cfg.facebookAppId.trim();
            facebookAppIdRef.current = fbAppId;
          }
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
        const ct = res.headers.get('content-type') || '';
        const data = ct.includes('application/json')
          ? ((await res.json()) as { token?: string; profile?: PlayerProfile; error?: string })
          : {};
        if (!res.ok || !data.token || !data.profile) {
          throw new Error(
            data.error ||
              (lang === 'bn'
                ? 'Firebase-এ Facebook Provider সক্রিয় করুন অথবা অ্যাপটি ফুল-স্ট্যাক সার্ভারে চালান।'
                : 'Enable the Facebook Provider in Firebase Console or run with the backend server.')
          );
        }
        serverTokenRef.current = data.token;
        setProfile(data.profile);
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

    const res = await fetch('/api/auth/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: guestName, language: lang }),
    });
    const data = (await res.json()) as { token?: string; profile?: PlayerProfile; error?: string };
    if (!res.ok || !data.token || !data.profile) {
      throw new Error(data.error || 'Guest login failed.');
    }
    serverTokenRef.current = data.token;
    setProfile(data.profile);
    setIsSignedIn(true);
    setAuthMode('server');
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
    const nextName = displayName ?? profile.displayName;
    try {
      const { token } = await ensureServerAccount();
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ equipped, displayName: nextName }),
      });
      if (res.ok) {
        const data = (await res.json()) as { profile: PlayerProfile };
        setProfile(data.profile);
        if (authMode === 'firebase') {
          await updateFirestoreProfile(data.profile.playerId, {
            equipped: data.profile.equipped,
            displayName: data.profile.displayName,
          });
          await syncFirestoreLeaderboard(data.profile);
        }
        return;
      }
    } catch {
      // Static host fallback below
    }
    const updated = { ...profile, equipped, displayName: nextName };
    setProfile(updated);
    if (authMode === 'firebase') {
      await updateFirestoreProfile(updated.playerId, { equipped, displayName: nextName });
      await syncFirestoreLeaderboard(updated);
    }
  };

  const handleBuyItem = async (itemId: string, equip: boolean) => {
    const { token } = await ensureServerAccount();
    const res = await fetch('/api/shop/buy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ itemId, equip }),
    });
    const data = (await res.json()) as { profile?: PlayerProfile; error?: string };
    if (!res.ok || !data.profile) throw new Error(data.error || 'Purchase failed.');
    setProfile(data.profile);
    if (authMode === 'firebase') {
      await updateFirestoreProfile(data.profile.playerId, {
        coins: data.profile.coins,
        gems: data.profile.gems,
        ownedItems: data.profile.ownedItems,
        equipped: data.profile.equipped,
      });
    }
  };

  const handleOpenCrate = async (
    crateId: string
  ): Promise<{ item: CatalogItem; duplicate: boolean; refundCoins: number }> => {
    const { token } = await ensureServerAccount();
    const res = await fetch('/api/crate/open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ crateId }),
    });
    const data = (await res.json()) as {
      profile?: PlayerProfile;
      reward?: { item: CatalogItem; duplicate: boolean; refundCoins: number };
      error?: string;
    };
    if (!res.ok || !data.profile || !data.reward) {
      throw new Error(data.error || 'Crate open failed.');
    }
    setProfile(data.profile);
    if (authMode === 'firebase') {
      await updateFirestoreProfile(data.profile.playerId, {
        coins: data.profile.coins,
        gems: data.profile.gems,
        ownedItems: data.profile.ownedItems,
        equipped: data.profile.equipped,
      });
    }
    return data.reward;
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
    try {
      const { token } = await ensureServerAccount();
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ settings: newSettings, buttonLayout: newLayout }),
      });
      if (res.ok) {
        const data = (await res.json()) as { profile: PlayerProfile };
        setProfile(data.profile);
        if (authMode === 'firebase') {
          await updateFirestoreProfile(data.profile.playerId, {
            settings: data.profile.settings,
            buttonLayout: data.profile.buttonLayout,
          });
        }
        return;
      }
    } catch {
      // Static host fallback below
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
    async (won: boolean, smashes: number, p1Score: number, p2Score: number) => {
      try {
        const { token } = await ensureServerAccount();
        const res = await fetch('/api/match/solo-result', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ won, smashes, playerScore: p1Score, botScore: p2Score }),
        });
        if (res.ok) {
          const data = (await res.json()) as { profile: PlayerProfile };
          setProfile(data.profile);
          if (authMode === 'firebase') {
            await updateFirestoreProfile(data.profile.playerId, {
              coins: data.profile.coins,
              gems: data.profile.gems,
              rating: data.profile.rating,
              wins: data.profile.wins,
              losses: data.profile.losses,
              matchesPlayed: data.profile.matchesPlayed,
              smashes: data.profile.smashes,
              winStreak: data.profile.winStreak,
              bestStreak: data.profile.bestStreak,
              xp: data.profile.xp,
              level: data.profile.level,
            });
            await syncFirestoreLeaderboard(data.profile);
          }
        }
      } catch {
        // Non-fatal offline practice
      }
    },
    [authMode, ensureServerAccount]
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
      ) : surface === 'rules' ? (
        <div key="surface-website" className="page-transition-enter">
          <CourtRulesView
            lang={lang}
            onChangeLang={(next) => setLang(next)}
            playerName={isSignedIn ? profile.displayName : undefined}
            onOpenArena={(tab) => navigateToGame(tab ?? 'lobby')}
          />
        </div>
      ) : (
        <div key="surface-game-hub" className="page-transition-enter min-h-screen bg-[#071122] text-white flex flex-col">
          {/* Production Game Hub Top Bar */}
          <header className="sticky top-0 z-30 bg-[#091529]/95 border-b border-slate-800 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToWebsite();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'মাঠের ওয়েবসাইট' : 'Club Website'}</span>
                </a>
                <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-white hidden sm:inline">
                  {lang === 'bn' ? 'PlayBadminton গেম' : 'PlayBadminton'}
                </span>
              </div>

              {/* Primary Sub-Navigation */}
              <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
                {(
                  [
                    { id: 'lobby', icon: Swords, bn: 'লবি', en: 'Lobby' },
                    { id: 'locker', icon: Shirt, bn: 'লকার', en: 'Locker' },
                    { id: 'shop', icon: PackageOpen, bn: 'শপ ও ক্রেট', en: 'Shop & Crates' },
                    { id: 'leaderboard', icon: Trophy, bn: 'লিডারবোর্ড', en: 'Leaderboard' },
                    { id: 'settings', icon: Settings, bn: 'সেটিংস', en: 'Settings' },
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
                      className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item[lang]}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Wallet & Account Controls */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden md:flex items-center gap-3 text-xs font-mono-num font-bold bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="w-3.5 h-3.5" /> {profile.coins}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Gem className="w-3.5 h-3.5" /> {profile.gems}
                  </span>
                </div>

                {isSignedIn ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="account-btn"
                      onClick={() => setAuthModalOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span className="max-w-[90px] truncate">{profile.displayName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      aria-label="Sign out"
                      className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="login-open-btn"
                    onClick={() => setAuthModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'অ্যাকাউন্ট লগইন' : 'Sign In'}</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Active Hub Panel */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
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
                onBuyItem={handleBuyItem}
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
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        lang={lang}
        onClose={() => setAuthModalOpen(false)}
        onPasswordAuth={handlePasswordAuth}
        onGoogleLogin={handleGoogleLogin}
        onFacebookLogin={handleFacebookLogin}
        onGuestLogin={handleGuestLogin}
      />
    </ErrorBoundary>
  );
}

export default App;
