import { initializeApp } from 'firebase/app';
import {
  Auth,
  FacebookAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Firestore,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ActiveSeasonConfig,
  AuthProviderType,
  LeaderboardEntry,
  OnlinePlayerPresence,
  PendingChallengeInvite,
  PlayerPresenceStatus,
  PlayerProfile,
  createStarterProfile,
  getRankTier,
  normalizeActiveSeason,
  normalizeButtonLayout,
  normalizeEquipped,
  sanitizeDisplayName,
} from './shared/catalog';
import {
  DynamicShopConfig,
  SiteContentConfig,
  normalizeShopConfig,
  normalizeSiteContent,
} from './shared/siteConfig';

const app = initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth: Auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeFirebaseAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithFacebook(): Promise<User> {
  const provider = new FacebookAuthProvider();
  provider.addScope('public_profile');
  provider.addScope('email');
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithFacebookAccessToken(accessToken: string): Promise<User> {
  const credential = FacebookAuthProvider.credential(accessToken);
  const cred = await signInWithCredential(auth, credential);
  return cred.user;
}

function toEmailFormat(usernameOrEmail: string): string {
  const trimmed = usernameOrEmail.trim();
  if (trimmed.includes('@')) return trimmed;
  const safeHandle = trimmed.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${safeHandle || 'player'}@badminton-court.local`;
}

export async function registerWithFirebasePassword(
  usernameOrEmail: string,
  password: string,
  displayName: string
): Promise<User> {
  const email = toEmailFormat(usernameOrEmail);
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: sanitizeDisplayName(displayName) });
  }
  return cred.user;
}

export async function signInWithFirebasePassword(
  usernameOrEmail: string,
  password: string
): Promise<User> {
  const email = toEmailFormat(usernameOrEmail);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signInGuestWithFirebase(): Promise<User> {
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function inferAuthProvider(user: User): AuthProviderType {
  if (user.isAnonymous) return 'guest';
  const pid = user.providerData[0]?.providerId ?? '';
  if (pid.includes('google')) return 'google';
  if (pid.includes('facebook')) return 'facebook';
  return 'password';
}

const inflightProfileLoads = new Map<string, Promise<PlayerProfile>>();

export async function loadOrCreateFirestoreProfile(
  user: User,
  preferredLang: 'bn' | 'en',
  preferredDisplayName?: string
): Promise<PlayerProfile> {
  const playerId = user.uid;
  const existingPromise = inflightProfileLoads.get(playerId);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<PlayerProfile> => {
    const path = `players/${playerId}`;
    const ref = doc(db, 'players', playerId);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (snap.exists()) {
      const data = snap.data() as PlayerProfile;
      const normalizedLayout = normalizeButtonLayout(data.buttonLayout);
      const normalizedEquipped = normalizeEquipped(data.equipped);
      if (
        preferredDisplayName &&
        preferredDisplayName.trim().length >= 2 &&
        data.displayName === 'ShuttlePro'
      ) {
        const cleanName = sanitizeDisplayName(preferredDisplayName);
        try {
          await updateDoc(ref, { displayName: cleanName, updatedAt: serverTimestamp() });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
        const updated = {
          ...data,
          playerId,
          displayName: cleanName,
          equipped: normalizedEquipped,
          buttonLayout: normalizedLayout,
        };
        await syncFirestoreLeaderboard(updated);
        return updated;
      }
      return { ...data, playerId, equipped: normalizedEquipped, buttonLayout: normalizedLayout };
    }

    const baseName = sanitizeDisplayName(
      preferredDisplayName ||
        user.displayName ||
        (user.isAnonymous ? `Guest-${playerId.slice(0, 4)}` : 'ShuttlePro')
    );
    const starter = createStarterProfile(
      playerId,
      baseName,
      inferAuthProvider(user),
      preferredLang
    );
    try {
      await setDoc(ref, {
        ...starter,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    await syncFirestoreLeaderboard(starter);
    return starter;
  })();

  inflightProfileLoads.set(playerId, task);
  try {
    return await task;
  } finally {
    inflightProfileLoads.delete(playerId);
  }
}

export async function updateFirestoreProfile(
  playerId: string,
  patch: Partial<
    Pick<
      PlayerProfile,
      | 'displayName'
      | 'equipped'
      | 'settings'
      | 'buttonLayout'
      | 'coins'
      | 'gems'
      | 'ownedItems'
      | 'rating'
      | 'wins'
      | 'losses'
      | 'matchesPlayed'
      | 'smashes'
      | 'winStreak'
      | 'bestStreak'
      | 'xp'
      | 'level'
      | 'seasonId'
      | 'seasonRating'
      | 'seasonWins'
      | 'seasonLosses'
      | 'seasonPeakTier'
      | 'rankedMatchesPlayed'
      | 'rankedWins'
      | 'claimedMilestones'
    >
  >
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== playerId) return;
  const path = `players/${playerId}`;
  const safePatch = patch.equipped
    ? { ...patch, equipped: normalizeEquipped(patch.equipped) }
    : patch;
  try {
    await updateDoc(doc(db, 'players', playerId), {
      ...safePatch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncFirestoreLeaderboard(profile: PlayerProfile): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== profile.playerId) return;
  const path = `leaderboard/${profile.playerId}`;
  const entry: Record<string, unknown> = {
    playerId: profile.playerId,
    displayName: sanitizeDisplayName(profile.displayName),
    rating: Math.round(profile.rating),
    wins: Math.round(profile.wins),
    losses: Math.round(profile.losses),
    matchesPlayed: Math.round(profile.matchesPlayed),
    smashes: Math.round(profile.smashes),
    bestStreak: Math.round(profile.bestStreak),
    level: Math.round(profile.level),
    tier: getRankTier(profile.rating),
    equipped: normalizeEquipped(profile.equipped),
    updatedAt: serverTimestamp(),
  };
  if (typeof profile.seasonId === 'string' && profile.seasonId.length >= 2) {
    entry.seasonId = profile.seasonId;
  }
  if (typeof profile.seasonRating === 'number' && Number.isFinite(profile.seasonRating)) {
    entry.seasonRating = Math.round(profile.seasonRating);
  }
  if (typeof profile.seasonWins === 'number' && Number.isFinite(profile.seasonWins)) {
    entry.seasonWins = Math.round(profile.seasonWins);
  }
  if (typeof profile.seasonLosses === 'number' && Number.isFinite(profile.seasonLosses)) {
    entry.seasonLosses = Math.round(profile.seasonLosses);
  }
  if (profile.seasonPeakTier) {
    entry.seasonPeakTier = profile.seasonPeakTier;
  }
  try {
    await setDoc(doc(db, 'leaderboard', profile.playerId), entry, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchFirestoreLeaderboard(
  sortBy: 'rating' | 'wins' | 'smashes' = 'rating'
): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('rating', '>=', 100),
      orderBy('rating', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as LeaderboardEntry);
    list.sort((a, b) => {
      if (sortBy === 'wins') return b.wins - a.wins || b.rating - a.rating;
      if (sortBy === 'smashes') return b.smashes - a.smashes || b.rating - a.rating;
      return b.rating - a.rating || b.wins - a.wins;
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getGoogleAdminIdToken(): Promise<string> {
  const user = await signInWithGoogle();
  return user.getIdToken(true);
}

export async function loadSiteContentFromFirestore(): Promise<SiteContentConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'config', 'siteContent'));
    if (!snap.exists()) return null;
    const raw = snap.data() as { payloadJson?: unknown };
    if (typeof raw.payloadJson !== 'string') return null;
    return normalizeSiteContent(JSON.parse(raw.payloadJson));
  } catch {
    return null;
  }
}

export async function saveSiteContentToFirestore(content: SiteContentConfig): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await setDoc(doc(db, 'config', 'siteContent'), {
      payloadJson: JSON.stringify(content),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if user signed in via server passcode instead of Google Admin
  }
}

export async function loadShopConfigFromFirestore(): Promise<DynamicShopConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'config', 'shopCatalog'));
    if (!snap.exists()) return null;
    const raw = snap.data() as { payloadJson?: unknown };
    if (typeof raw.payloadJson !== 'string') return null;
    return normalizeShopConfig(JSON.parse(raw.payloadJson));
  } catch {
    return null;
  }
}

export async function saveShopConfigToFirestore(shop: DynamicShopConfig): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await setDoc(doc(db, 'config', 'shopCatalog'), {
      payloadJson: JSON.stringify(shop),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if user signed in via server passcode instead of Google Admin
  }
}

export async function fetchFirestorePlayers(): Promise<PlayerProfile[]> {
  if (!auth.currentUser) return [];
  const path = 'players';
  try {
    const q = query(collection(db, 'players'), orderBy('rating', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as PlayerProfile;
      return {
        ...data,
        playerId: d.id,
        equipped: normalizeEquipped(data.equipped),
        buttonLayout: normalizeButtonLayout(data.buttonLayout),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateFirestorePlayer(player: PlayerProfile): Promise<PlayerProfile> {
  if (!auth.currentUser) throw new Error('Sign in with Admin Google account to update cloud players.');
  const path = `players/${player.playerId}`;
  const cleanEquipped = normalizeEquipped(player.equipped);
  try {
    await updateDoc(doc(db, 'players', player.playerId), {
      displayName: sanitizeDisplayName(player.displayName),
      coins: Math.max(0, Math.min(1_000_000, Math.round(player.coins))),
      gems: Math.max(0, Math.min(100_000, Math.round(player.gems))),
      rating: Math.max(100, Math.min(5000, Math.round(player.rating))),
      xp: Math.max(0, Math.min(10_000_000, Math.round(player.xp))),
      level: Math.max(1, Math.min(500, Math.round(player.level))),
      wins: Math.max(0, Math.min(100_000, Math.round(player.wins))),
      losses: Math.max(0, Math.min(100_000, Math.round(player.losses))),
      matchesPlayed: Math.max(0, Math.min(200_000, Math.round(player.matchesPlayed))),
      smashes: Math.max(0, Math.min(1_000_000, Math.round(player.smashes))),
      winStreak: Math.max(0, Math.min(10_000, Math.round(player.winStreak))),
      bestStreak: Math.max(0, Math.min(10_000, Math.round(player.bestStreak))),
      ownedItems: Array.from(new Set(player.ownedItems)).slice(0, 250),
      equipped: cleanEquipped,
      updatedAt: serverTimestamp(),
    });
    const entry = {
      playerId: player.playerId,
      displayName: sanitizeDisplayName(player.displayName),
      rating: Math.max(100, Math.min(5000, Math.round(player.rating))),
      wins: Math.max(0, Math.min(100_000, Math.round(player.wins))),
      losses: Math.max(0, Math.min(100_000, Math.round(player.losses))),
      matchesPlayed: Math.max(0, Math.min(200_000, Math.round(player.matchesPlayed))),
      smashes: Math.max(0, Math.min(1_000_000, Math.round(player.smashes))),
      bestStreak: Math.max(0, Math.min(10_000, Math.round(player.bestStreak))),
      level: Math.max(1, Math.min(500, Math.round(player.level))),
      tier: getRankTier(player.rating),
      equipped: cleanEquipped,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'leaderboard', player.playerId), entry, { merge: true });
    return { ...player, equipped: cleanEquipped };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Active Season Config ----------
export async function loadActiveSeasonFromFirestore(): Promise<ActiveSeasonConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'config', 'activeSeason'));
    if (!snap.exists()) return null;
    const raw = snap.data() as { payloadJson?: unknown };
    if (typeof raw.payloadJson !== 'string') return null;
    return normalizeActiveSeason(JSON.parse(raw.payloadJson));
  } catch {
    return null;
  }
}

export async function saveActiveSeasonToFirestore(season: ActiveSeasonConfig): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await setDoc(doc(db, 'config', 'activeSeason'), {
      payloadJson: JSON.stringify(season),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if user signed in via server passcode
  }
}

// ---------- Presence, Public Rooms & Direct Invites ----------
export interface FirestorePublicRoom {
  roomId: string;
  code: string;
  hostPlayerId: string;
  hostName: string;
  hostRating: number;
  isPrivate: boolean;
  status: 'waiting' | 'playing' | 'finished';
  playerCount: number;
}

export async function upsertPresence(
  player: Pick<PlayerProfile, 'playerId' | 'displayName' | 'rating'>,
  status: PlayerPresenceStatus,
  roomCode?: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== player.playerId) return;
  try {
    const payload: Record<string, unknown> = {
      playerId: player.playerId,
      displayName: sanitizeDisplayName(player.displayName),
      rating: Math.max(100, Math.min(5000, Math.round(player.rating))),
      tier: getRankTier(player.rating),
      status,
      updatedAt: serverTimestamp(),
    };
    if (roomCode && roomCode.trim()) {
      payload.roomCode = roomCode.trim().toUpperCase().slice(0, 12);
    }
    await setDoc(doc(db, 'presence', player.playerId), payload);
  } catch {
    // Presence mirror is best-effort alongside WebSocket
  }
}

export async function removePresence(playerId: string): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== playerId) return;
  try {
    await deleteDoc(doc(db, 'presence', playerId));
  } catch {
    // Ignore cleanup errors
  }
}

export function subscribeOnlinePresence(
  onUpdate: (players: OnlinePlayerPresence[]) => void
): () => void {
  const q = query(
    collection(db, 'presence'),
    where('rating', '>=', 100),
    orderBy('rating', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const list: OnlinePlayerPresence[] = [];
      for (const d of snap.docs) {
        const data = d.data() as {
          playerId?: string;
          displayName?: string;
          rating?: number;
          tier?: OnlinePlayerPresence['tier'];
          status?: PlayerPresenceStatus;
          roomCode?: string;
          updatedAt?: { toMillis?: () => number };
        };
        const updatedMs = data.updatedAt?.toMillis?.() ?? now;
        // Skip stale presence entries older than 20 minutes
        if (now - updatedMs > 20 * 60_000) continue;
        if (!data.playerId || !data.displayName) continue;
        list.push({
          playerId: data.playerId,
          displayName: data.displayName,
          rating: data.rating ?? 1000,
          tier: data.tier ?? getRankTier(data.rating ?? 1000),
          status: data.status ?? 'lobby',
          roomCode: data.roomCode,
          source: 'firestore',
          lastSeenAt: updatedMs,
        });
      }
      onUpdate(list);
    },
    () => {
      // Ignore permission/offline listener drops gracefully
    }
  );
}

export async function upsertFirestoreRoom(room: FirestorePublicRoom): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== room.hostPlayerId) return;
  try {
    await setDoc(doc(db, 'rooms', room.roomId), {
      ...room,
      hostName: sanitizeDisplayName(room.hostName),
      hostRating: Math.max(100, Math.min(5000, Math.round(room.hostRating))),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal mirror
  }
}

export async function deleteFirestoreRoom(roomId: string): Promise<void> {
  if (!auth.currentUser || !roomId) return;
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch {
    // Ignore cleanup errors
  }
}

export function subscribePublicRooms(
  onUpdate: (rooms: FirestorePublicRoom[]) => void
): () => void {
  if (!auth.currentUser) return () => {};
  const q = query(
    collection(db, 'rooms'),
    where('status', '==', 'waiting'),
    where('isPrivate', '==', false),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as FirestorePublicRoom);
      onUpdate(list);
    },
    () => {
      // Graceful no-op when offline or missing composite index
    }
  );
}

export async function sendFirestoreInvite(invite: {
  id: string;
  fromPlayerId: string;
  fromName: string;
  fromRating: number;
  toPlayerId: string;
  roomCode: string;
  roomId: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== invite.fromPlayerId) return;
  try {
    await setDoc(doc(db, 'invites', invite.id), {
      ...invite,
      fromName: sanitizeDisplayName(invite.fromName),
      fromRating: Math.max(100, Math.min(5000, Math.round(invite.fromRating))),
      fromTier: getRankTier(invite.fromRating),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal mirror alongside WS
  }
}

export function subscribeIncomingInvites(
  playerId: string,
  onUpdate: (invites: PendingChallengeInvite[]) => void
): () => void {
  if (!auth.currentUser || auth.currentUser.uid !== playerId) return () => {};
  const q = query(
    collection(db, 'invites'),
    where('toPlayerId', '==', playerId),
    limit(10)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: PendingChallengeInvite[] = [];
      for (const d of snap.docs) {
        const data = d.data() as PendingChallengeInvite & { createdAt?: { toMillis?: () => number } };
        if (data.status !== 'pending') continue;
        const createdMs =
          typeof data.createdAt === 'number'
            ? data.createdAt
            : (data.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? Date.now();
        if (Date.now() - createdMs > 5 * 60_000) continue;
        list.push({ ...data, id: d.id, createdAt: createdMs });
      }
      onUpdate(list);
    },
    () => {
      // Ignore listener error gracefully
    }
  );
}

export async function respondFirestoreInvite(
  inviteId: string,
  status: 'accepted' | 'declined' | 'expired'
): Promise<void> {
  if (!auth.currentUser || !inviteId) return;
  try {
    await updateDoc(doc(db, 'invites', inviteId), { status });
  } catch {
    // Ignore errors if expired/deleted
  }
}
