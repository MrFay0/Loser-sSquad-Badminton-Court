import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  ButtonLayoutConfig,
  CATALOG_ITEMS,
  CRATE_DEFINITIONS,
  EquippedLoadout,
  GameSettings,
  LeaderboardEntry,
  PlayerProfile,
  calculateEloDelta,
  calculateLevelFromXp,
  createDefaultEquipped,
  createStarterProfile,
  getRankTier,
  normalizeButtonLayout,
  rollCrateItem,
  sanitizeDisplayName,
} from './src/shared/catalog';
import {
  HitIntent,
  MatchSimulation,
  PlayerInputState,
  Side,
  createMatchSimulation,
  stepMatchSimulation,
} from './src/shared/gamePhysics';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'court-arena-db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredUserRecord {
  username: string;
  passwordHash: string;
  passwordSalt: string;
  profile: PlayerProfile;
}

interface ServerDatabase {
  users: Record<string, StoredUserRecord>; // keyed by playerId
  usernameIndex: Record<string, string>; // lowercase username -> playerId
  leaderboard: Record<string, LeaderboardEntry>; // keyed by playerId
}

function loadDatabase(): ServerDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
      return {
        users: parsed.users ?? {},
        usernameIndex: parsed.usernameIndex ?? {},
        leaderboard: parsed.leaderboard ?? {},
      };
    }
  } catch (err) {
    console.error('Failed to load server DB, starting clean:', err);
  }
  return { users: {}, usernameIndex: {}, leaderboard: {} };
}

const dbState: ServerDatabase = loadDatabase();

function persistDatabase(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(dbState, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist server DB:', err);
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signSessionToken(playerId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: playerId, iat: Date.now() }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { uid?: string };
    return typeof data.uid === 'string' ? data.uid : null;
  } catch {
    return null;
  }
}

function upsertLeaderboard(profile: PlayerProfile): void {
  dbState.leaderboard[profile.playerId] = {
    playerId: profile.playerId,
    displayName: profile.displayName,
    rating: Math.round(profile.rating),
    wins: Math.round(profile.wins),
    losses: Math.round(profile.losses),
    matchesPlayed: Math.round(profile.matchesPlayed),
    smashes: Math.round(profile.smashes),
    bestStreak: Math.round(profile.bestStreak),
    level: Math.round(profile.level),
    tier: getRankTier(profile.rating),
    equipped: { ...profile.equipped },
    updatedAt: new Date().toISOString(),
  };
}

interface AuthedRequest extends Request {
  playerId?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const uid = token ? verifySessionToken(token) : null;
  if (!uid || !dbState.users[uid]) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.playerId = uid;
  next();
}

// ---------- Express API ----------
const app = express();
app.use(express.json({ limit: '100kb' }));

app.post('/api/auth/register', (req, res) => {
  const { username, password, displayName, language } = req.body as {
    username?: unknown;
    password?: unknown;
    displayName?: unknown;
    language?: unknown;
  };
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }
  const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (cleanUser.length < 3 || cleanUser.length > 20) {
    res.status(400).json({ error: 'Username must be 3–20 letters or digits.' });
    return;
  }
  if (password.length < 6 || password.length > 64) {
    res.status(400).json({ error: 'Password must be 6–64 characters.' });
    return;
  }
  if (dbState.usernameIndex[cleanUser]) {
    res.status(409).json({ error: 'Username already exists. Please sign in.' });
    return;
  }

  const playerId = `usr_${crypto.randomBytes(8).toString('hex')}`;
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  const shownName = sanitizeDisplayName(typeof displayName === 'string' ? displayName : cleanUser);
  const lang = language === 'en' ? 'en' : 'bn';
  const profile = createStarterProfile(playerId, shownName, 'password', lang);

  dbState.users[playerId] = {
    username: cleanUser,
    passwordSalt: salt,
    passwordHash: hash,
    profile,
  };
  dbState.usernameIndex[cleanUser] = playerId;
  upsertLeaderboard(profile);
  persistDatabase();

  res.json({
    token: signSessionToken(playerId),
    profile,
  });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body as { username?: unknown; password?: unknown };
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }
  const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  const playerId = dbState.usernameIndex[cleanUser];
  const record = playerId ? dbState.users[playerId] : undefined;
  if (!record || !verifyPassword(password, record.passwordSalt, record.passwordHash)) {
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }
  record.profile.buttonLayout = normalizeButtonLayout(record.profile.buttonLayout);
  res.json({
    token: signSessionToken(record.profile.playerId),
    profile: record.profile,
  });
});

app.post('/api/auth/guest', (req, res) => {
  const { displayName, language } = req.body as { displayName?: unknown; language?: unknown };
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const playerId = `gst_${crypto.randomBytes(8).toString('hex')}`;
  const cleanName = sanitizeDisplayName(
    typeof displayName === 'string' && displayName.trim().length >= 2
      ? displayName
      : `Guest-${suffix}`
  );
  const lang = language === 'en' ? 'en' : 'bn';
  const profile = createStarterProfile(playerId, cleanName, 'guest', lang);

  dbState.users[playerId] = {
    username: playerId,
    passwordSalt: '',
    passwordHash: '',
    profile,
  };
  upsertLeaderboard(profile);
  persistDatabase();

  res.json({
    token: signSessionToken(playerId),
    profile,
  });
});

app.get('/api/auth/config', (_req, res) => {
  const facebookAppId = (
    process.env.FACEBOOK_APP_ID ||
    process.env.VITE_FACEBOOK_APP_ID ||
    ''
  ).trim();
  res.json({ facebookAppId });
});

app.post('/api/auth/facebook', async (req, res) => {
  const { accessToken, language } = req.body as {
    accessToken?: unknown;
    language?: unknown;
  };
  if (typeof accessToken !== 'string' || accessToken.trim().length < 16 || accessToken.length > 2048) {
    res.status(400).json({ error: 'Valid Facebook access token is required.' });
    return;
  }

  const cleanToken = accessToken.trim();
  const appId = (process.env.FACEBOOK_APP_ID || process.env.VITE_FACEBOOK_APP_ID || '').trim();
  const appSecret = (process.env.FACEBOOK_APP_SECRET || '').trim();

  try {
    // Optional strict token inspection when App ID & App Secret are both configured on server
    if (appId && appSecret) {
      const appAccessToken = `${appId}|${appSecret}`;
      const debugUrl = new URL('https://graph.facebook.com/v21.0/debug_token');
      debugUrl.searchParams.set('input_token', cleanToken);
      debugUrl.searchParams.set('access_token', appAccessToken);
      const debugRes = await fetch(debugUrl.toString());
      if (!debugRes.ok) {
        res.status(401).json({ error: 'Facebook token verification failed.' });
        return;
      }
      const debugData = (await debugRes.json()) as {
        data?: { is_valid?: boolean; app_id?: string };
      };
      if (!debugData.data?.is_valid || debugData.data.app_id !== appId) {
        res.status(401).json({ error: 'Facebook token does not match this app.' });
        return;
      }
    }

    const meUrl = new URL('https://graph.facebook.com/v21.0/me');
    meUrl.searchParams.set('fields', 'id,name');
    meUrl.searchParams.set('access_token', cleanToken);
    if (appSecret) {
      const proof = crypto.createHmac('sha256', appSecret).update(cleanToken).digest('hex');
      meUrl.searchParams.set('appsecret_proof', proof);
    }

    const fbRes = await fetch(meUrl.toString());
    if (!fbRes.ok) {
      res.status(401).json({ error: 'Invalid or expired Facebook access token.' });
      return;
    }
    const fbUser = (await fbRes.json()) as { id?: string; name?: string };
    if (!fbUser.id || !/^[0-9]+$/.test(fbUser.id)) {
      res.status(401).json({ error: 'Could not verify Facebook user profile.' });
      return;
    }

    const playerId = `fb_${fbUser.id}`;
    const lang = language === 'en' ? 'en' : 'bn';
    const existing = dbState.users[playerId]?.profile;
    const cleanName = sanitizeDisplayName(fbUser.name || existing?.displayName || 'FB Player');
    const profile: PlayerProfile = existing
      ? {
          ...existing,
          displayName: existing.displayName || cleanName,
          authProvider: 'facebook',
          buttonLayout: normalizeButtonLayout(existing.buttonLayout),
        }
      : createStarterProfile(playerId, cleanName, 'facebook', lang);

    dbState.users[playerId] = {
      username: playerId,
      passwordSalt: '',
      passwordHash: '',
      profile,
    };
    upsertLeaderboard(profile);
    persistDatabase();

    res.json({
      token: signSessionToken(playerId),
      profile,
    });
  } catch {
    res.status(502).json({ error: 'Unable to reach Facebook Graph API.' });
  }
});

const FIREBASE_PROJECT_ID = 'mystical-yardage-7drm3';
let cachedGoogleCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function verifyFirebaseIdToken(idToken: string): Promise<string | null> {
  try {
    const parts = idToken.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
    };
    if (
      header.alg !== 'RS256' ||
      !header.kid ||
      payload.aud !== FIREBASE_PROJECT_ID ||
      payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp * 1000 <= Date.now()
    ) {
      return null;
    }
    if (Date.now() > certsExpiresAt || !cachedGoogleCerts[header.kid]) {
      const resp = await fetch(
        'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
      );
      if (!resp.ok) return null;
      cachedGoogleCerts = (await resp.json()) as Record<string, string>;
      certsExpiresAt = Date.now() + 3600_000;
    }
    const cert = cachedGoogleCerts[header.kid];
    if (!cert) return null;
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const valid = verifier.verify(cert, Buffer.from(parts[2], 'base64url'));
    return valid ? payload.sub : null;
  } catch {
    return null;
  }
}

app.post('/api/auth/sync-firebase', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verifiedUid = idToken ? await verifyFirebaseIdToken(idToken) : null;
  if (!verifiedUid) {
    res.status(401).json({ error: 'Valid Firebase ID token required.' });
    return;
  }

  const { profile } = req.body as { profile?: Partial<PlayerProfile> };
  const existing = dbState.users[verifiedUid]?.profile;
  const starter = createStarterProfile(
    verifiedUid,
    sanitizeDisplayName(profile?.displayName || existing?.displayName || 'Player'),
    profile?.authProvider ?? existing?.authProvider ?? 'google',
    profile?.settings?.language === 'en' ? 'en' : 'bn'
  );
  const merged: PlayerProfile = existing
    ? {
        ...existing,
        displayName: sanitizeDisplayName(profile?.displayName || existing.displayName),
        equipped: profile?.equipped ? { ...existing.equipped, ...profile.equipped } : existing.equipped,
        settings: profile?.settings ? { ...existing.settings, ...profile.settings } : existing.settings,
        buttonLayout: normalizeButtonLayout(
          profile?.buttonLayout
            ? { ...existing.buttonLayout, ...profile.buttonLayout }
            : existing.buttonLayout
        ),
      }
    : starter;

  dbState.users[verifiedUid] = {
    username: dbState.users[verifiedUid]?.username ?? verifiedUid,
    passwordSalt: dbState.users[verifiedUid]?.passwordSalt ?? '',
    passwordHash: dbState.users[verifiedUid]?.passwordHash ?? '',
    profile: merged,
  };
  upsertLeaderboard(merged);
  persistDatabase();
  res.json({ token: signSessionToken(verifiedUid), profile: merged });
});

app.get('/api/me', requireAuth, (req: AuthedRequest, res) => {
  const record = dbState.users[req.playerId!];
  record.profile.buttonLayout = normalizeButtonLayout(record.profile.buttonLayout);
  res.json({ profile: record.profile });
});

app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const record = dbState.users[req.playerId!];
  const body = req.body as {
    displayName?: string;
    equipped?: EquippedLoadout;
    settings?: GameSettings;
    buttonLayout?: ButtonLayoutConfig;
  };
  const p = record.profile;
  if (typeof body.displayName === 'string') {
    p.displayName = sanitizeDisplayName(body.displayName);
  }
  if (body.equipped && typeof body.equipped === 'object') {
    const allowedSlots: Array<keyof EquippedLoadout> = [
      'archetypeId',
      'skinTone',
      'hairColor',
      'jerseyId',
      'headgearId',
      'racketId',
      'shoesId',
      'trailId',
    ];
    for (const slot of allowedSlots) {
      const val = body.equipped[slot];
      if (typeof val === 'string') {
        if (slot === 'skinTone' || slot === 'hairColor' || p.ownedItems.includes(val)) {
          p.equipped[slot] = val;
        }
      }
    }
  }
  if (body.settings && typeof body.settings === 'object') {
    p.settings = {
      masterVolume: Math.max(0, Math.min(1, Number(body.settings.masterVolume ?? p.settings.masterVolume))),
      sfxEnabled: Boolean(body.settings.sfxEnabled ?? p.settings.sfxEnabled),
      ambienceEnabled: Boolean(body.settings.ambienceEnabled ?? p.settings.ambienceEnabled),
      particles: body.settings.particles === 'low' ? 'low' : 'high',
      screenShake: Boolean(body.settings.screenShake ?? p.settings.screenShake),
      showPerf: Boolean(body.settings.showPerf ?? p.settings.showPerf),
      language: body.settings.language === 'en' ? 'en' : 'bn',
    };
  }
  if (body.buttonLayout && typeof body.buttonLayout === 'object') {
    p.buttonLayout = normalizeButtonLayout({
      ...p.buttonLayout,
      ...body.buttonLayout,
    });
  }
  p.updatedAt = new Date().toISOString();
  upsertLeaderboard(p);
  persistDatabase();
  res.json({ profile: p });
});

app.post('/api/shop/buy', requireAuth, (req: AuthedRequest, res) => {
  const { itemId, equip } = req.body as { itemId?: string; equip?: boolean };
  const item = CATALOG_ITEMS.find((i) => i.id === itemId);
  if (!item) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }
  const p = dbState.users[req.playerId!].profile;
  if (p.ownedItems.includes(item.id)) {
    res.status(400).json({ error: 'You already own this item.' });
    return;
  }
  if (item.currency === 'coins') {
    if (p.coins < item.price) {
      res.status(400).json({ error: 'Not enough coins.' });
      return;
    }
    p.coins -= item.price;
  } else {
    if (p.gems < item.price) {
      res.status(400).json({ error: 'Not enough gems.' });
      return;
    }
    p.gems -= item.price;
  }
  p.ownedItems.push(item.id);
  if (equip) {
    const slotMap: Record<typeof item.category, keyof EquippedLoadout> = {
      archetype: 'archetypeId',
      jersey: 'jerseyId',
      headgear: 'headgearId',
      racket: 'racketId',
      shoes: 'shoesId',
      trail: 'trailId',
    };
    p.equipped[slotMap[item.category]] = item.id;
  }
  p.updatedAt = new Date().toISOString();
  upsertLeaderboard(p);
  persistDatabase();
  res.json({ profile: p, item });
});

app.post('/api/crate/open', requireAuth, (req: AuthedRequest, res) => {
  const { crateId } = req.body as { crateId?: string };
  const crate = CRATE_DEFINITIONS.find((c) => c.id === crateId);
  if (!crate) {
    res.status(404).json({ error: 'Crate not found.' });
    return;
  }
  const p = dbState.users[req.playerId!].profile;
  if (crate.currency === 'coins') {
    if (p.coins < crate.cost) {
      res.status(400).json({ error: 'Not enough coins to open this crate.' });
      return;
    }
    p.coins -= crate.cost;
  } else {
    if (p.gems < crate.cost) {
      res.status(400).json({ error: 'Not enough gems to open this crate.' });
      return;
    }
    p.gems -= crate.cost;
  }

  const outcome = rollCrateItem(crate, p.ownedItems);
  if (outcome.duplicate) {
    p.coins += outcome.refundCoins;
  } else {
    p.ownedItems.push(outcome.item.id);
  }
  p.updatedAt = new Date().toISOString();
  upsertLeaderboard(p);
  persistDatabase();

  res.json({
    profile: p,
    reward: outcome,
  });
});

app.post('/api/match/solo-result', requireAuth, (req: AuthedRequest, res) => {
  const { won, smashes, playerScore, botScore } = req.body as {
    won?: boolean;
    smashes?: number;
    playerScore?: number;
    botScore?: number;
  };
  const p = dbState.users[req.playerId!].profile;
  const didWin = Boolean(won);
  const cleanSmashes = Math.max(0, Math.min(80, Math.round(Number(smashes ?? 0))));
  const coinsEarned = didWin ? 75 : 30;
  const gemsEarned = didWin ? 2 : 0;
  const xpEarned = didWin ? 85 : 35;

  p.coins += coinsEarned;
  p.gems += gemsEarned;
  p.xp += xpEarned;
  p.level = calculateLevelFromXp(p.xp);
  p.matchesPlayed += 1;
  p.smashes += cleanSmashes;
  if (didWin) {
    p.wins += 1;
    p.winStreak += 1;
    p.bestStreak = Math.max(p.bestStreak, p.winStreak);
  } else {
    p.losses += 1;
    p.winStreak = 0;
  }
  p.updatedAt = new Date().toISOString();
  upsertLeaderboard(p);
  persistDatabase();
  res.json({
    profile: p,
    rewards: {
      coins: coinsEarned,
      gems: gemsEarned,
      xp: xpEarned,
      eloDelta: 0,
      scoreLine: `${Math.round(Number(playerScore ?? 0))} - ${Math.round(Number(botScore ?? 0))}`,
    },
  });
});

app.get('/api/leaderboard', (req, res) => {
  const sort = (req.query.sort as string) || 'rating';
  const entries = Object.values(dbState.leaderboard);
  entries.sort((a, b) => {
    if (sort === 'wins') return b.wins - a.wins || b.rating - a.rating;
    if (sort === 'smashes') return b.smashes - a.smashes || b.rating - a.rating;
    return b.rating - a.rating || b.wins - a.wins;
  });
  res.json({ entries: entries.slice(0, 50) });
});

// ---------- WebSocket Online PvP Server ----------
interface ConnectedClient {
  connId: string;
  ws: WebSocket;
  playerId: string;
  displayName: string;
  rating: number;
  equipped: EquippedLoadout;
  roomId: string | null;
}

interface RoomSlot {
  connId: string;
  playerId: string;
  displayName: string;
  rating: number;
  equipped: EquippedLoadout;
  ready: boolean;
  rematchVote: boolean;
  input: PlayerInputState;
}

interface OnlineRoom {
  id: string;
  code: string;
  isPrivate: boolean;
  status: 'waiting' | 'playing' | 'finished';
  p1: RoomSlot;
  p2: RoomSlot | null;
  sim: MatchSimulation | null;
  loopTimer: ReturnType<typeof setInterval> | null;
  tickCounter: number;
  createdAt: number;
}

const clients = new Map<string, ConnectedClient>();
const rooms = new Map<string, OnlineRoom>();
const matchmakingQueue: string[] = []; // connIds

function sendWs(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getClientByConnId(connId: string | undefined): ConnectedClient | undefined {
  return connId ? clients.get(connId) : undefined;
}

function serializeRoomSummary(room: OnlineRoom) {
  return {
    id: room.id,
    code: room.code,
    isPrivate: room.isPrivate,
    status: room.status,
    hostName: room.p1.displayName,
    hostRating: room.p1.rating,
    hostEquipped: room.p1.equipped,
    playerCount: room.p2 ? 2 : 1,
  };
}

function broadcastLobbyState(): void {
  const openRooms = Array.from(rooms.values())
    .filter((r) => r.status === 'waiting' && !r.isPrivate && !r.p2)
    .map(serializeRoomSummary);
  const payload = {
    type: 'lobby:update',
    onlineCount: clients.size,
    queueCount: matchmakingQueue.length,
    rooms: openRooms,
  };
  for (const c of clients.values()) {
    if (!c.roomId) {
      sendWs(c.ws, payload);
    }
  }
}

function sendRoomState(room: OnlineRoom): void {
  const payload = {
    type: 'room:state',
    room: {
      id: room.id,
      code: room.code,
      isPrivate: room.isPrivate,
      status: room.status,
      p1: {
        connId: room.p1.connId,
        playerId: room.p1.playerId,
        displayName: room.p1.displayName,
        rating: room.p1.rating,
        equipped: room.p1.equipped,
        ready: room.p1.ready,
        rematchVote: room.p1.rematchVote,
      },
      p2: room.p2
        ? {
            connId: room.p2.connId,
            playerId: room.p2.playerId,
            displayName: room.p2.displayName,
            rating: room.p2.rating,
            equipped: room.p2.equipped,
            ready: room.p2.ready,
            rematchVote: room.p2.rematchVote,
          }
        : null,
    },
  };
  const c1 = getClientByConnId(room.p1.connId);
  const c2 = getClientByConnId(room.p2?.connId);
  if (c1) sendWs(c1.ws, payload);
  if (c2) sendWs(c2.ws, payload);
}

function finishOnlineMatch(room: OnlineRoom, winner: Side, forfeit = false): void {
  if (room.loopTimer) {
    clearInterval(room.loopTimer);
    room.loopTimer = null;
  }
  room.status = 'finished';
  const sim = room.sim;
  const p1Won = winner === 'p1';
  const p1Rating = room.p1.rating;
  const p2Rating = room.p2?.rating ?? 1000;
  const p1Delta = calculateEloDelta(p1Rating, p2Rating, p1Won);
  const p2Delta = calculateEloDelta(p2Rating, p1Rating, !p1Won);

  const applyPlayerRecord = (
    slot: RoomSlot,
    won: boolean,
    eloDelta: number,
    smashes: number
  ) => {
    const coins = won ? 140 : 55;
    const gems = won ? 5 : 1;
    const xp = won ? 130 : 55;
    const rec = dbState.users[slot.playerId];
    let updatedProfile: PlayerProfile | undefined;
    if (rec) {
      const p = rec.profile;
      p.coins += coins;
      p.gems += gems;
      p.xp += xp;
      p.level = calculateLevelFromXp(p.xp);
      p.rating = Math.max(100, Math.min(5000, p.rating + eloDelta));
      p.matchesPlayed += 1;
      p.smashes += smashes;
      if (won) {
        p.wins += 1;
        p.winStreak += 1;
        p.bestStreak = Math.max(p.bestStreak, p.winStreak);
      } else {
        p.losses += 1;
        p.winStreak = 0;
      }
      p.updatedAt = new Date().toISOString();
      upsertLeaderboard(p);
      updatedProfile = p;
      slot.rating = p.rating;
      const client = getClientByConnId(slot.connId);
      if (client) client.rating = p.rating;
    }
    return { coins, gems, xp, eloDelta, profile: updatedProfile };
  };

  const p1Rewards = applyPlayerRecord(room.p1, p1Won, p1Delta, sim?.p1.smashes ?? 0);
  const p2Rewards = room.p2
    ? applyPlayerRecord(room.p2, !p1Won, p2Delta, sim?.p2.smashes ?? 0)
    : null;
  persistDatabase();

  const c1 = getClientByConnId(room.p1.connId);
  const c2 = getClientByConnId(room.p2?.connId);
  if (c1) {
    sendWs(c1.ws, {
      type: 'match:end',
      winner,
      forfeit,
      p1Score: sim?.p1Score ?? 0,
      p2Score: sim?.p2Score ?? 0,
      bestRally: sim?.bestRally ?? 0,
      rewards: p1Rewards,
    });
  }
  if (c2 && p2Rewards) {
    sendWs(c2.ws, {
      type: 'match:end',
      winner,
      forfeit,
      p1Score: sim?.p1Score ?? 0,
      p2Score: sim?.p2Score ?? 0,
      bestRally: sim?.bestRally ?? 0,
      rewards: p2Rewards,
    });
  }
  sendRoomState(room);
}

function startOnlineMatch(room: OnlineRoom): void {
  if (!room.p2) return;
  if (room.loopTimer) clearInterval(room.loopTimer);

  room.status = 'playing';
  room.p1.ready = false;
  room.p2.ready = false;
  room.p1.rematchVote = false;
  room.p2.rematchVote = false;
  room.tickCounter = 0;

  room.sim = createMatchSimulation({
    mode: 'pvp',
    p1: {
      playerId: room.p1.playerId,
      name: room.p1.displayName,
      equipped: room.p1.equipped,
    },
    p2: {
      playerId: room.p2.playerId,
      name: room.p2.displayName,
      equipped: room.p2.equipped,
    },
  });

  const c1 = getClientByConnId(room.p1.connId);
  const c2 = getClientByConnId(room.p2.connId);
  if (c1) sendWs(c1.ws, { type: 'match:start', yourSide: 'p1', state: room.sim });
  if (c2) sendWs(c2.ws, { type: 'match:start', yourSide: 'p2', state: room.sim });
  broadcastLobbyState();

  const dt = 1 / 60;
  room.loopTimer = setInterval(() => {
    if (!room.sim || room.status !== 'playing') return;
    const events = stepMatchSimulation(room.sim, room.p1.input, room.p2?.input ?? null, dt);
    // Clear single-frame edge triggers after physics step consumes them
    room.p1.input.hitJustPressed = false;
    room.p1.input.hitType = undefined;
    room.p1.input.dashJustPressed = false;
    if (room.p2) {
      room.p2.input.hitJustPressed = false;
      room.p2.input.hitType = undefined;
      room.p2.input.dashJustPressed = false;
    }

    room.tickCounter += 1;
    if (events.length > 0) {
      const evMsg = { type: 'match:events', events };
      if (c1) sendWs(c1.ws, evMsg);
      if (c2) sendWs(c2.ws, evMsg);
    }

    if (room.sim.phase === 'over' && room.sim.winner) {
      finishOnlineMatch(room, room.sim.winner, false);
      return;
    }

    // Broadcast authoritative snapshot at 30Hz (or immediately when event occurs)
    if (room.tickCounter % 2 === 0 || events.length > 0) {
      const snap = { type: 'match:state', state: room.sim };
      if (c1) sendWs(c1.ws, snap);
      if (c2) sendWs(c2.ws, snap);
    }
  }, 1000 / 60);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function createRoomForClient(client: ConnectedClient, isPrivate: boolean): OnlineRoom {
  const room: OnlineRoom = {
    id: `rm_${crypto.randomBytes(5).toString('hex')}`,
    code: generateRoomCode(),
    isPrivate,
    status: 'waiting',
    p1: {
      connId: client.connId,
      playerId: client.playerId,
      displayName: client.displayName,
      rating: client.rating,
      equipped: { ...client.equipped },
      ready: false,
      rematchVote: false,
      input: { left: false, right: false, up: false, down: false, hitJustPressed: false, dashJustPressed: false },
    },
    p2: null,
    sim: null,
    loopTimer: null,
    tickCounter: 0,
    createdAt: Date.now(),
  };
  rooms.set(room.id, room);
  client.roomId = room.id;
  return room;
}

function removeFromQueue(connId: string): void {
  const idx = matchmakingQueue.indexOf(connId);
  if (idx >= 0) matchmakingQueue.splice(idx, 1);
}

function leaveCurrentRoom(client: ConnectedClient): void {
  removeFromQueue(client.connId);
  if (!client.roomId) return;
  const room = rooms.get(client.roomId);
  client.roomId = null;
  if (!room) return;

  if (room.status === 'playing') {
    const winner: Side = room.p1.connId === client.connId ? 'p2' : 'p1';
    finishOnlineMatch(room, winner, true);
  }

  if (room.p1.connId === client.connId) {
    if (room.p2) {
      room.p1 = room.p2;
      room.p2 = null;
      room.status = 'waiting';
      room.p1.ready = false;
      sendRoomState(room);
    } else {
      if (room.loopTimer) clearInterval(room.loopTimer);
      rooms.delete(room.id);
    }
  } else if (room.p2?.connId === client.connId) {
    room.p2 = null;
    room.status = 'waiting';
    room.p1.ready = false;
    sendRoomState(room);
  }
  broadcastLobbyState();
}

function tryMatchmake(): void {
  while (matchmakingQueue.length >= 2) {
    const id1 = matchmakingQueue.shift()!;
    const id2 = matchmakingQueue.shift()!;
    const c1 = clients.get(id1);
    const c2 = clients.get(id2);
    if (!c1 || !c2) {
      if (c1) matchmakingQueue.unshift(id1);
      if (c2) matchmakingQueue.unshift(id2);
      continue;
    }
    const room = createRoomForClient(c1, true);
    room.p2 = {
      connId: c2.connId,
      playerId: c2.playerId,
      displayName: c2.displayName,
      rating: c2.rating,
      equipped: { ...c2.equipped },
      ready: true,
      rematchVote: false,
      input: { left: false, right: false, up: false, down: false, hitJustPressed: false, dashJustPressed: false },
    };
    room.p1.ready = true;
    c2.roomId = room.id;
    sendRoomState(room);
    startOnlineMatch(room);
  }
}

async function startServer(): Promise<void> {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const connId = `c_${crypto.randomBytes(6).toString('hex')}`;
    const client: ConnectedClient = {
      connId,
      ws,
      playerId: `anon_${connId}`,
      displayName: 'Player',
      rating: 1000,
      equipped: createDefaultEquipped(),
      roomId: null,
    };
    clients.set(connId, client);
    broadcastLobbyState();

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          playerId?: string;
          displayName?: string;
          rating?: number;
          equipped?: EquippedLoadout;
          isPrivate?: boolean;
          code?: string;
          roomId?: string;
          ready?: boolean;
          input?: Partial<PlayerInputState>;
          emote?: string;
          ts?: number;
        };

        switch (msg.type) {
          case 'ping':
            sendWs(ws, { type: 'pong', ts: msg.ts ?? Date.now() });
            break;

          case 'auth': {
            if (typeof msg.playerId === 'string' && msg.playerId.length > 0) {
              client.playerId = msg.playerId;
            }
            if (typeof msg.displayName === 'string') {
              client.displayName = sanitizeDisplayName(msg.displayName);
            }
            if (typeof msg.rating === 'number' && Number.isFinite(msg.rating)) {
              client.rating = Math.max(100, Math.min(5000, Math.round(msg.rating)));
            }
            if (msg.equipped && typeof msg.equipped === 'object') {
              client.equipped = { ...client.equipped, ...msg.equipped };
            }
            sendWs(ws, {
              type: 'auth:ok',
              connId,
              onlineCount: clients.size,
              rooms: Array.from(rooms.values())
                .filter((r) => r.status === 'waiting' && !r.isPrivate && !r.p2)
                .map(serializeRoomSummary),
            });
            broadcastLobbyState();
            break;
          }

          case 'lobby:list': {
            sendWs(ws, {
              type: 'lobby:update',
              onlineCount: clients.size,
              queueCount: matchmakingQueue.length,
              rooms: Array.from(rooms.values())
                .filter((r) => r.status === 'waiting' && !r.isPrivate && !r.p2)
                .map(serializeRoomSummary),
            });
            break;
          }

          case 'queue:join': {
            leaveCurrentRoom(client);
            if (!matchmakingQueue.includes(connId)) {
              matchmakingQueue.push(connId);
            }
            sendWs(ws, { type: 'queue:status', searching: true, position: matchmakingQueue.length });
            tryMatchmake();
            broadcastLobbyState();
            break;
          }

          case 'queue:leave': {
            removeFromQueue(connId);
            sendWs(ws, { type: 'queue:status', searching: false });
            broadcastLobbyState();
            break;
          }

          case 'room:create': {
            leaveCurrentRoom(client);
            const room = createRoomForClient(client, Boolean(msg.isPrivate));
            sendRoomState(room);
            broadcastLobbyState();
            break;
          }

          case 'room:join': {
            leaveCurrentRoom(client);
            const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
            const target = Array.from(rooms.values()).find(
              (r) => (r.id === msg.roomId || (code && r.code === code)) && r.status === 'waiting' && !r.p2
            );
            if (!target) {
              sendWs(ws, { type: 'room:error', error: 'Room not found or already full.' });
              return;
            }
            target.p2 = {
              connId: client.connId,
              playerId: client.playerId,
              displayName: client.displayName,
              rating: client.rating,
              equipped: { ...client.equipped },
              ready: false,
              rematchVote: false,
              input: { left: false, right: false, up: false, down: false, hitJustPressed: false, dashJustPressed: false },
            };
            client.roomId = target.id;
            sendRoomState(target);
            broadcastLobbyState();
            break;
          }

          case 'room:leave': {
            leaveCurrentRoom(client);
            sendWs(ws, { type: 'room:left' });
            break;
          }

          case 'room:ready': {
            if (!client.roomId) return;
            const room = rooms.get(client.roomId);
            if (!room || room.status !== 'waiting') return;
            if (room.p1.connId === connId) room.p1.ready = Boolean(msg.ready ?? !room.p1.ready);
            else if (room.p2?.connId === connId) room.p2.ready = Boolean(msg.ready ?? !room.p2.ready);
            sendRoomState(room);
            if (room.p1.ready && room.p2?.ready) {
              startOnlineMatch(room);
            }
            break;
          }

          case 'match:input': {
            if (!client.roomId || !msg.input) return;
            const room = rooms.get(client.roomId);
            if (!room || room.status !== 'playing') return;
            const slot = room.p1.connId === connId ? room.p1 : room.p2?.connId === connId ? room.p2 : null;
            if (!slot) return;
            slot.input.left = Boolean(msg.input.left);
            slot.input.right = Boolean(msg.input.right);
            slot.input.up = Boolean(msg.input.up);
            slot.input.down = Boolean(msg.input.down);
            slot.input.moveX =
              typeof msg.input.moveX === 'number' && Number.isFinite(msg.input.moveX)
                ? Math.max(-1, Math.min(1, msg.input.moveX))
                : undefined;
            if (msg.input.hitJustPressed) {
              slot.input.hitJustPressed = true;
              const allowedHits: HitIntent[] = ['auto', 'clear', 'drop', 'drive', 'smash'];
              slot.input.hitType = allowedHits.includes(msg.input.hitType as HitIntent)
                ? (msg.input.hitType as HitIntent)
                : 'auto';
            }
            if (msg.input.dashJustPressed) slot.input.dashJustPressed = true;
            break;
          }

          case 'match:emote': {
            if (!client.roomId || typeof msg.emote !== 'string') return;
            const room = rooms.get(client.roomId);
            if (!room) return;
            const side: Side = room.p1.connId === connId ? 'p1' : 'p2';
            const cleanEmote = msg.emote.slice(0, 24);
            const c1 = getClientByConnId(room.p1.connId);
            const c2 = getClientByConnId(room.p2?.connId);
            if (c1) sendWs(c1.ws, { type: 'match:emote', side, emote: cleanEmote });
            if (c2) sendWs(c2.ws, { type: 'match:emote', side, emote: cleanEmote });
            break;
          }

          case 'match:rematch': {
            if (!client.roomId) return;
            const room = rooms.get(client.roomId);
            if (!room || room.status !== 'finished' || !room.p2) return;
            if (room.p1.connId === connId) room.p1.rematchVote = true;
            else if (room.p2.connId === connId) room.p2.rematchVote = true;
            sendRoomState(room);
            if (room.p1.rematchVote && room.p2.rematchVote) {
              startOnlineMatch(room);
            }
            break;
          }
        }
      } catch (err) {
        console.error('WS message parse error:', err);
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
      clients.delete(connId);
      broadcastLobbyState();
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Badminton Arena server listening on http://localhost:${PORT}`);
  });
}

void startServer();
