import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  ButtonLayoutConfig,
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
  normalizeEquipped,
  rollCrateItem,
  sanitizeDisplayName,
} from './src/shared/catalog';
import {
  DynamicShopConfig,
  SiteContentConfig,
  cloneDefaultSiteContent,
  createDefaultShopConfig,
  normalizeShopConfig,
  normalizeSiteContent,
} from './src/shared/siteConfig';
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
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'court-arena-db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_EMAIL = 'mrfay.fahim@gmail.com';

interface StoredUserRecord {
  username: string;
  passwordHash: string;
  passwordSalt: string;
  profile: PlayerProfile;
}

interface AdminAuthRecord {
  passwordHash: string;
  passwordSalt: string;
}

interface ServerDatabase {
  users: Record<string, StoredUserRecord>; // keyed by playerId
  usernameIndex: Record<string, string>; // lowercase username -> playerId
  leaderboard: Record<string, LeaderboardEntry>; // keyed by playerId
  siteContent: SiteContentConfig;
  shopConfig: DynamicShopConfig;
  adminAuth: AdminAuthRecord | null;
}

function loadDatabase(): ServerDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
      return {
        users: parsed.users ?? {},
        usernameIndex: parsed.usernameIndex ?? {},
        leaderboard: parsed.leaderboard ?? {},
        siteContent: normalizeSiteContent(parsed.siteContent),
        shopConfig: normalizeShopConfig(parsed.shopConfig),
        adminAuth:
          parsed.adminAuth &&
          typeof parsed.adminAuth.passwordHash === 'string' &&
          typeof parsed.adminAuth.passwordSalt === 'string'
            ? parsed.adminAuth
            : null,
      };
    }
  } catch (err) {
    console.error('Failed to load server DB, starting clean:', err);
  }
  return {
    users: {},
    usernameIndex: {},
    leaderboard: {},
    siteContent: cloneDefaultSiteContent(),
    shopConfig: createDefaultShopConfig(),
    adminAuth: null,
  };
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

function signAdminSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + 12 * 3600_000 }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`admin:${payload}`)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`admin:${payload}`)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return data.role === 'admin' && typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  if (verifyAdminSessionToken(token)) {
    next();
    return;
  }
  const fb = await verifyFirebaseIdToken(token);
  if (fb && fb.email?.toLowerCase() === ADMIN_EMAIL && fb.emailVerified) {
    next();
    return;
  }
  res.status(403).json({ error: 'Forbidden: admin access denied.' });
}

// ---------- Express API ----------
const app = express();

const jsonSmall = express.json({ limit: '100kb' });
const jsonMedium = express.json({ limit: '1mb' });
const jsonUpload = express.json({ limit: '5mb' });

app.use((req, res, next) => {
  if (req.path === '/api/admin/upload-image') {
    jsonUpload(req, res, next);
  } else if (req.path === '/api/admin/site-content' || req.path === '/api/admin/shop') {
    jsonMedium(req, res, next);
  } else {
    jsonSmall(req, res, next);
  }
});

// Safe confined image serving for admin-uploaded website photos
app.get('/uploads/:filename', (req, res) => {
  const rawName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/i.test(rawName)) {
    res.status(400).end();
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, rawName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.sendFile(resolved);
});

app.get('/api/site-content', (_req, res) => {
  res.json({ siteContent: dbState.siteContent });
});

app.get('/api/shop/catalog', (_req, res) => {
  res.json({ shopConfig: dbState.shopConfig });
});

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
  record.profile.equipped = normalizeEquipped(record.profile.equipped);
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
          equipped: normalizeEquipped(existing.equipped),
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

interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified?: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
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
      email?: string;
      email_verified?: boolean;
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
    return valid
      ? {
          uid: payload.sub,
          email: payload.email,
          emailVerified: payload.email_verified,
        }
      : null;
  } catch {
    return null;
  }
}

app.post('/api/auth/sync-firebase', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verifiedUser = idToken ? await verifyFirebaseIdToken(idToken) : null;
  const verifiedUid = verifiedUser?.uid ?? null;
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
        equipped: normalizeEquipped(
          profile?.equipped ? { ...existing.equipped, ...profile.equipped } : existing.equipped
        ),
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
  record.profile.equipped = normalizeEquipped(record.profile.equipped);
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
    const ownedSlots: Array<
      'archetypeId' | 'jerseyId' | 'headgearId' | 'racketId' | 'shoesId' | 'trailId'
    > = ['archetypeId', 'jerseyId', 'headgearId', 'racketId', 'shoesId', 'trailId'];
    const colorSlots: Array<'skinTone' | 'hairColor' | 'eyeColor'> = [
      'skinTone',
      'hairColor',
      'eyeColor',
    ];
    const nextEquipped: EquippedLoadout = { ...normalizeEquipped(p.equipped) };

    for (const slot of ownedSlots) {
      const val = body.equipped[slot];
      if (typeof val === 'string' && p.ownedItems.includes(val)) {
        nextEquipped[slot] = val;
      }
    }
    for (const slot of colorSlots) {
      const val = body.equipped[slot];
      if (typeof val === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(val.trim())) {
        nextEquipped[slot] = val.trim();
      }
    }
    const normalizedTraits = normalizeEquipped({
      ...nextEquipped,
      hairStyle: body.equipped.hairStyle ?? nextEquipped.hairStyle,
      facialHair: body.equipped.facialHair ?? nextEquipped.facialHair,
      bodyBuild: body.equipped.bodyBuild ?? nextEquipped.bodyBuild,
      sleeveStyle: body.equipped.sleeveStyle ?? nextEquipped.sleeveStyle,
    });
    p.equipped = normalizedTraits;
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
  const item = dbState.shopConfig.items.find((i) => i.id === itemId);
  if (!item) {
    res.status(404).json({ error: 'Item not found.' });
    return;
  }
  if (item.currency === 'money') {
    res.status(400).json({ error: 'Limited real-money items require checkout.' });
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
    const slotMap: Record<
      typeof item.category,
      'archetypeId' | 'jerseyId' | 'headgearId' | 'racketId' | 'shoesId' | 'trailId'
    > = {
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

app.post('/api/shop/exchange-coins', requireAuth, (req: AuthedRequest, res) => {
  const { packId } = req.body as { packId?: unknown };
  if (typeof packId !== 'string') {
    res.status(400).json({ error: 'Invalid coin bundle ID.' });
    return;
  }
  const pack = dbState.shopConfig.coinPacks.find((c) => c.id === packId);
  if (!pack) {
    res.status(404).json({ error: 'Coin bundle not found.' });
    return;
  }
  const p = dbState.users[req.playerId!].profile;
  if (p.gems < pack.gemCost) {
    res.status(400).json({ error: 'Not enough gems for this exchange.' });
    return;
  }
  p.gems -= pack.gemCost;
  p.coins += pack.coins + (pack.bonusCoins ?? 0);
  p.updatedAt = new Date().toISOString();
  upsertLeaderboard(p);
  persistDatabase();
  res.json({ profile: p, pack });
});

app.post('/api/shop/purchase-money', requireAuth, (req: AuthedRequest, res) => {
  const { kind, offerId, equip } = req.body as {
    kind?: unknown;
    offerId?: unknown;
    equip?: unknown;
  };
  if (typeof offerId !== 'string') {
    res.status(400).json({ error: 'Valid offerId required.' });
    return;
  }
  const p = dbState.users[req.playerId!].profile;
  if (kind === 'gem_pack') {
    const pack = dbState.shopConfig.gemPacks.find((g) => g.id === offerId);
    if (!pack) {
      res.status(404).json({ error: 'Gem top-up pack not found.' });
      return;
    }
    p.gems += pack.gems + (pack.bonusGems ?? 0);
    p.updatedAt = new Date().toISOString();
    upsertLeaderboard(p);
    persistDatabase();
    res.json({ profile: p, pack });
    return;
  }
  if (kind === 'limited_item') {
    const item = dbState.shopConfig.items.find(
      (i) => i.id === offerId && (i.currency === 'money' || i.isLimited)
    );
    if (!item) {
      res.status(404).json({ error: 'Limited item not found.' });
      return;
    }
    if (!p.ownedItems.includes(item.id)) {
      p.ownedItems.push(item.id);
    }
    if (equip) {
      const slotMap: Record<
        typeof item.category,
        'archetypeId' | 'jerseyId' | 'headgearId' | 'racketId' | 'shoesId' | 'trailId'
      > = {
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
    return;
  }
  res.status(400).json({ error: 'Invalid purchase kind.' });
});

app.post('/api/crate/open', requireAuth, (req: AuthedRequest, res) => {
  const { crateId } = req.body as { crateId?: string };
  const crate = dbState.shopConfig.crates.find((c) => c.id === crateId);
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

  const outcome = rollCrateItem(crate, p.ownedItems, Math.random, dbState.shopConfig.items);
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

// ---------- Hidden Admin Control Center Routes ----------
app.get('/api/admin/auth/status', (_req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  res.json({
    configured: Boolean(envPasscode || dbState.adminAuth),
    isEnvPasscode: Boolean(envPasscode),
    adminEmail: ADMIN_EMAIL,
  });
});

app.post('/api/admin/auth/claim', (req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode || dbState.adminAuth) {
    res.status(409).json({ error: 'Admin passcode is already configured.' });
    return;
  }
  const { passcode } = req.body as { passcode?: unknown };
  if (typeof passcode !== 'string' || passcode.trim().length < 6 || passcode.length > 128) {
    res.status(400).json({ error: 'Passcode must be 6–128 characters.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(passcode.trim(), salt);
  dbState.adminAuth = { passwordSalt: salt, passwordHash: hash };
  persistDatabase();
  res.json({ adminToken: signAdminSessionToken() });
});

app.post('/api/admin/auth/login', (req, res) => {
  const { passcode } = req.body as { passcode?: unknown };
  if (typeof passcode !== 'string' || passcode.trim().length < 1) {
    res.status(400).json({ error: 'Passcode is required.' });
    return;
  }
  const clean = passcode.trim();
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode) {
    const a = Buffer.from(clean);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    res.json({ adminToken: signAdminSessionToken() });
    return;
  }
  if (!dbState.adminAuth) {
    res.status(400).json({ error: 'Admin passcode not set yet. Refresh to claim setup.' });
    return;
  }
  if (!verifyPassword(clean, dbState.adminAuth.passwordSalt, dbState.adminAuth.passwordHash)) {
    res.status(401).json({ error: 'Invalid admin passcode.' });
    return;
  }
  res.json({ adminToken: signAdminSessionToken() });
});

app.post('/api/admin/auth/firebase', async (req, res) => {
  const header = req.headers.authorization || '';
  const idToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const fb = idToken ? await verifyFirebaseIdToken(idToken) : null;
  if (!fb || fb.email?.toLowerCase() !== ADMIN_EMAIL || !fb.emailVerified) {
    res.status(403).json({ error: `Sign in with verified ${ADMIN_EMAIL} to unlock admin access.` });
    return;
  }
  res.json({ adminToken: signAdminSessionToken() });
});

app.put('/api/admin/site-content', requireAdmin, (req, res) => {
  const { siteContent } = req.body as { siteContent?: unknown };
  if (!siteContent || typeof siteContent !== 'object') {
    res.status(400).json({ error: 'Valid siteContent payload required.' });
    return;
  }
  dbState.siteContent = normalizeSiteContent(siteContent);
  persistDatabase();
  res.json({ siteContent: dbState.siteContent });
});

app.post('/api/admin/site-content/reset', requireAdmin, (_req, res) => {
  dbState.siteContent = cloneDefaultSiteContent();
  persistDatabase();
  res.json({ siteContent: dbState.siteContent });
});

app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  const { dataUrl } = req.body as { dataUrl?: unknown; filename?: unknown };
  if (typeof dataUrl !== 'string') {
    res.status(400).json({ error: 'Image dataUrl is required.' });
    return;
  }
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
    return;
  }
  const extRaw = match[1].toLowerCase();
  const ext = extRaw === 'jpeg' ? 'jpg' : extRaw;
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 3 * 1024 * 1024) {
    res.status(400).json({ error: 'Image file must be under 3 MB.' });
    return;
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  const safeFile = `img_${crypto.randomBytes(10).toString('hex')}.${ext}`;
  const dest = path.resolve(UPLOAD_DIR, safeFile);
  if (!dest.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }
  fs.writeFileSync(dest, buf);
  res.json({ url: `/uploads/${safeFile}` });
});

app.put('/api/admin/shop', requireAdmin, (req, res) => {
  const { shopConfig } = req.body as { shopConfig?: unknown };
  if (!shopConfig || typeof shopConfig !== 'object') {
    res.status(400).json({ error: 'Valid shopConfig payload required.' });
    return;
  }
  dbState.shopConfig = normalizeShopConfig(shopConfig);
  persistDatabase();
  res.json({ shopConfig: dbState.shopConfig });
});

app.post('/api/admin/shop/reset', requireAdmin, (_req, res) => {
  dbState.shopConfig = createDefaultShopConfig();
  persistDatabase();
  res.json({ shopConfig: dbState.shopConfig });
});

app.get('/api/admin/players', requireAdmin, (_req, res) => {
  const players = Object.values(dbState.users)
    .map((u) => ({
      ...u.profile,
      equipped: normalizeEquipped(u.profile.equipped),
      buttonLayout: normalizeButtonLayout(u.profile.buttonLayout),
    }))
    .sort((a, b) => b.rating - a.rating || b.wins - a.wins);
  res.json({ players });
});

app.patch('/api/admin/players/:playerId', requireAdmin, (req, res) => {
  const playerId = String(req.params.playerId || '');
  const record = dbState.users[playerId];
  if (!record) {
    res.status(404).json({ error: 'Player not found.' });
    return;
  }
  const body = req.body as Partial<PlayerProfile>;
  const p = record.profile;

  if (typeof body.displayName === 'string') {
    p.displayName = sanitizeDisplayName(body.displayName);
  }
  const clampInt = (val: unknown, min: number, max: number, fallback: number) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.max(min, Math.min(max, Math.round(val)))
      : fallback;

  p.coins = clampInt(body.coins, 0, 1_000_000, p.coins);
  p.gems = clampInt(body.gems, 0, 100_000, p.gems);
  p.rating = clampInt(body.rating, 100, 5000, p.rating);
  p.xp = clampInt(body.xp, 0, 10_000_000, p.xp);
  p.level = clampInt(body.level, 1, 500, p.level);
  p.wins = clampInt(body.wins, 0, 100_000, p.wins);
  p.losses = clampInt(body.losses, 0, 100_000, p.losses);
  p.matchesPlayed = clampInt(body.matchesPlayed, 0, 200_000, p.matchesPlayed);
  p.smashes = clampInt(body.smashes, 0, 1_000_000, p.smashes);
  p.winStreak = clampInt(body.winStreak, 0, 10_000, p.winStreak);
  p.bestStreak = clampInt(body.bestStreak, 0, 10_000, p.bestStreak);

  if (Array.isArray(body.ownedItems)) {
    const cleaned = body.ownedItems
      .filter((id): id is string => typeof id === 'string' && id.trim().length > 0 && id.length <= 48)
      .slice(0, 250);
    if (cleaned.length > 0) p.ownedItems = Array.from(new Set(cleaned));
  }
  if (body.equipped && typeof body.equipped === 'object') {
    p.equipped = normalizeEquipped(body.equipped);
  }
  p.updatedAt = new Date().toISOString();
  upsertLeaderboard(p);
  persistDatabase();
  res.json({ player: p });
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

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof (err as { status?: unknown })?.status === 'number'
        ? ((err as { status: number }).status)
        : 500;
    const msg = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(status).json({ error: msg });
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
