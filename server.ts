import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { CATALOG_SLOTS, RARITY_ORDER } from './src/data/products.ts';
import type { CatalogSlot, RarityCode } from './src/data/products.ts';

dotenv.config();

interface ClaimedAuthRecord {
  salt: string;
  hash: string;
}

interface TokenPayload {
  sub: 'admin';
  jti: string;
  iat: number;
  exp: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_STORE_PATH = path.resolve(DATA_DIR, 'admin-auth.json');
const PRODUCTS_STORE_PATH = path.resolve(DATA_DIR, 'products.json');
const CART_STATS_STORE_PATH = path.resolve(DATA_DIR, 'cart-stats.json');
const TOKEN_TTL_MS = 4 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 12;

const SESSION_SIGNING_KEY = (() => {
  const configured = (process.env.SESSION_SECRET ?? '').trim();
  return configured.length >= 16 ? configured : crypto.randomBytes(32).toString('hex');
})();

let inMemoryClaimedAuth: ClaimedAuthRecord | null = null;
let inMemoryProducts: CatalogSlot[] | null = null;
let inMemoryCartStats: Record<string, string[]> | null = null;
const revokedTokens = new Map<string, number>();
const authAttempts = new Map<string, RateLimitEntry>();

function ensureDataDir(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    return true;
  } catch {
    return false;
  }
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function readClaimedAuth(): ClaimedAuthRecord | null {
  if (inMemoryClaimedAuth) return inMemoryClaimedAuth;
  try {
    if (!fs.existsSync(AUTH_STORE_PATH)) return null;
    const raw = fs.readFileSync(AUTH_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ClaimedAuthRecord>;
    if (
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      parsed.salt.length > 0 &&
      parsed.hash.length > 0
    ) {
      inMemoryClaimedAuth = { salt: parsed.salt, hash: parsed.hash };
      return inMemoryClaimedAuth;
    }
    return null;
  } catch {
    return null;
  }
}

function writeClaimedAuth(record: ClaimedAuthRecord): void {
  inMemoryClaimedAuth = record;
  try {
    if (ensureDataDir()) {
      fs.writeFileSync(AUTH_STORE_PATH, JSON.stringify(record), {
        encoding: 'utf8',
        mode: 0o600,
      });
    }
  } catch {
    // Keep in-memory hash if filesystem is read-only
  }
}

function sanitizeRarities(raw: unknown): RarityCode[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<RarityCode>();
  for (const entry of raw) {
    if (entry === 'M' || entry === 'N' || entry === 'F' || entry === 'R') {
      validSet.add(entry);
    }
  }
  return RARITY_ORDER.filter((code) => validSet.has(code));
}

function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 1_600_000) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\/assets\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return trimmed;
  }
  if (/^https:\/\/[^\s<>"']+$/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function readProducts(): CatalogSlot[] {
  if (inMemoryProducts) return inMemoryProducts;
  try {
    if (fs.existsSync(PRODUCTS_STORE_PATH)) {
      const raw = fs.readFileSync(PRODUCTS_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const valid = parsed
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as Record<string, unknown>).id === 'number' &&
              Number.isInteger((item as Record<string, unknown>).id) &&
              typeof (item as Record<string, unknown>).name === 'string' &&
              typeof (item as Record<string, unknown>).price === 'number' &&
              Number.isFinite((item as Record<string, unknown>).price)
          )
          .map((item) => {
            const rawStock = item.stock;
            const stock =
              typeof rawStock === 'number' && Number.isInteger(rawStock) && rawStock >= 0
                ? rawStock
                : 3;
            const rarities = sanitizeRarities(item.rarities);
            const imageUrl = sanitizeImageUrl(item.imageUrl);
            const slot: CatalogSlot = {
              id: item.id as number,
              name: item.name as string,
              price: item.price as number,
              stock,
              rarities,
            };
            if (imageUrl) slot.imageUrl = imageUrl;
            return slot;
          });
        if (valid.length > 0 || parsed.length === 0) {
          inMemoryProducts = valid;
          return inMemoryProducts;
        }
      }
    }
  } catch {
    // Fall back to default catalog seed
  }
  inMemoryProducts = CATALOG_SLOTS.map((item) => ({
    ...item,
    rarities: item.rarities ? [...item.rarities] : [],
  }));
  return inMemoryProducts;
}

function writeProducts(products: CatalogSlot[]): void {
  inMemoryProducts = products;
  try {
    if (ensureDataDir()) {
      fs.writeFileSync(PRODUCTS_STORE_PATH, JSON.stringify(products, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
    }
  } catch {
    // Keep in-memory state if filesystem is read-only
  }
}

function readCartStats(): Record<string, string[]> {
  if (inMemoryCartStats) return inMemoryCartStats;
  try {
    if (fs.existsSync(CART_STATS_STORE_PATH)) {
      const raw = fs.readFileSync(CART_STATS_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const clean: Record<string, string[]> = {};
        for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
          if (/^\d+$/.test(key) && Array.isArray(val)) {
            clean[key] = Array.from(
              new Set(val.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0))
            );
          }
        }
        inMemoryCartStats = clean;
        return inMemoryCartStats;
      }
    }
  } catch {
    // Ignore corrupt cache
  }
  inMemoryCartStats = {};
  return inMemoryCartStats;
}

function writeCartStats(stats: Record<string, string[]>): void {
  inMemoryCartStats = stats;
  try {
    if (ensureDataDir()) {
      fs.writeFileSync(CART_STATS_STORE_PATH, JSON.stringify(stats), {
        encoding: 'utf8',
        mode: 0o600,
      });
    }
  } catch {
    // Keep in-memory state if filesystem is read-only
  }
}

function attachCartCounts(products: CatalogSlot[]): CatalogSlot[] {
  const stats = readCartStats();
  return products.map((item) => ({
    ...item,
    cartUserCount: stats[String(item.id)]?.length ?? 0,
  }));
}

function constantTimeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifySubmittedPassword(submitted: string): boolean {
  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    return constantTimeCompareStrings(submitted, envPass);
  }
  const claimed = readClaimedAuth();
  if (!claimed) return false;
  const derived = crypto.scryptSync(submitted, claimed.salt, 64);
  const expected = Buffer.from(claimed.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(): string {
  const now = Date.now();
  const payload: TokenPayload = {
    sub: 'admin',
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function pruneExpiredMaps(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) revokedTokens.delete(jti);
  }
  for (const [ip, entry] of authAttempts.entries()) {
    if (entry.resetAt <= now) authAttempts.delete(ip);
  }
}

function verifySessionToken(token: string): TokenPayload | null {
  pruneExpiredMaps();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as Partial<TokenPayload>;
    if (
      parsed.sub !== 'admin' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    if (revokedTokens.has(parsed.jti)) return null;
    return parsed as TokenPayload;
  } catch {
    return null;
  }
}

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(req: Request): boolean {
  pruneExpiredMaps();
  const ip = getClientIp(req);
  const now = Date.now();
  const existing = authAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= MAX_AUTH_ATTEMPTS) {
    return false;
  }
  existing.count += 1;
  return true;
}

function clearRateLimit(req: Request): void {
  authAttempts.delete(getClientIp(req));
}

function extractBearerToken(req: Request): string | null {
  const header = req.header('authorization') ?? '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

interface AuthenticatedRequest extends Request {
  adminTokenPayload?: TokenPayload;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Требуется авторизация администратора' });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Сессия недействительна или истекла' });
    return;
  }
  req.adminTokenPayload = payload;
  next();
}

function parseProductInput(
  body: unknown
): { name: string; price: number; stock: number; rarities: RarityCode[]; imageUrl?: string } | { error: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Некорректные данные товара' };
  }
  const record = body as Record<string, unknown>;
  if (typeof record.name !== 'string') {
    return { error: 'Укажите название товара' };
  }
  const name = record.name.trim();
  if (name.length < 1 || name.length > 80) {
    return { error: 'Название товара должно быть от 1 до 80 символов' };
  }

  const price = typeof record.price === 'number' ? record.price : Number(record.price);
  if (!Number.isFinite(price) || !Number.isInteger(price) || price < 1 || price > 1000000) {
    return { error: 'Укажите корректную целую цену товара' };
  }

  if (record.stock === undefined || record.stock === null || record.stock === '') {
    return { error: 'Обязательно укажите количество штук в наличии' };
  }
  const stock = typeof record.stock === 'number' ? record.stock : Number(record.stock);
  if (!Number.isFinite(stock) || !Number.isInteger(stock) || stock < 0 || stock > 9999) {
    return { error: 'Количество в наличии должно быть целым числом от 0 до 9999' };
  }

  const rarities = sanitizeRarities(record.rarities);

  let imageUrl: string | undefined;
  if (typeof record.imageUrl === 'string' && record.imageUrl.trim().length > 0) {
    imageUrl = sanitizeImageUrl(record.imageUrl);
    if (!imageUrl) {
      return { error: 'Неподдерживаемый формат фото (используйте PNG, JPG, WEBP или GIF)' };
    }
  }

  return { name, price, stock, rarities, imageUrl };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  let wss: WebSocketServer | null = null;

  const buildSyncPayload = (productsOverride?: CatalogSlot[]): string =>
    JSON.stringify({
      type: 'products:sync',
      products: attachCartCounts(productsOverride ?? readProducts()),
    });

  const broadcastProductsSync = (productsOverride?: CatalogSlot[]): void => {
    if (!wss || wss.clients.size === 0) return;
    const payload = buildSyncPayload(productsOverride);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
        } catch {
          // Ignore individual socket send errors
        }
      }
    }
  };

  app.get('/api/products', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ products: attachCartCounts(readProducts()) });
  });

  app.post('/api/products/:id/cart-track', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: 'Некорректный товар' });
      return;
    }
    const products = readProducts();
    const product = products.find((item) => item.id === id);
    if (!product) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(sessionId)) {
      res.status(400).json({ error: 'Некорректная сессия' });
      return;
    }

    const stats = readCartStats();
    const key = String(id);
    const list = stats[key] ?? [];
    if (!list.includes(sessionId)) {
      stats[key] = [...list, sessionId];
      writeCartStats(stats);
      broadcastProductsSync(products);
    }

    res.json({ cartUserCount: stats[key].length });
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const configured = getEnvAdminPassword().length > 0 || readClaimedAuth() !== null;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ configured });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: 'Слишком много попыток. Попробуйте позже.' });
      return;
    }

    if (getEnvAdminPassword().length > 0 || readClaimedAuth() !== null) {
      res.status(409).json({ error: 'Пароль администратора уже задан' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Пароль должен содержать от 4 до 128 символов' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    writeClaimedAuth({ salt, hash });
    clearRateLimit(req);

    res.status(201).json({ token: signSessionToken() });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: 'Слишком много попыток. Попробуйте позже.' });
      return;
    }

    const configured = getEnvAdminPassword().length > 0 || readClaimedAuth() !== null;
    if (!configured) {
      res.status(409).json({ error: 'Пароль администратора ещё не настроен' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const password = typeof body?.password === 'string' ? body.password : '';
    if (password.length < 1 || password.length > 128) {
      res.status(400).json({ error: 'Введите пароль администратора' });
      return;
    }

    if (!verifySubmittedPassword(password)) {
      res.status(401).json({ error: 'Неверный пароль администратора' });
      return;
    }

    clearRateLimit(req);
    res.json({ token: signSessionToken() });
  });

  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ authenticated: true });
  });

  app.post('/api/admin/logout', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    if (req.adminTokenPayload) {
      revokedTokens.set(req.adminTokenPayload.jti, req.adminTokenPayload.exp);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/products', requireAdmin, (req: Request, res: Response) => {
    const parsed = parseProductInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const products = readProducts();
    const maxId = products.reduce((max, item) => (item.id > max ? item.id : max), 0);
    const created: CatalogSlot = {
      id: maxId + 1,
      name: parsed.name,
      price: parsed.price,
      stock: parsed.stock,
      rarities: parsed.rarities,
      ...(parsed.imageUrl ? { imageUrl: parsed.imageUrl } : {}),
    };
    const updated = [...products, created];
    writeProducts(updated);
    broadcastProductsSync(updated);
    res.status(201).json({
      product: { ...created, cartUserCount: 0 },
      products: attachCartCounts(updated),
    });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: 'Некорректный идентификатор товара' });
      return;
    }
    const parsed = parseProductInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const products = readProducts();
    const index = products.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }
    const updatedItem: CatalogSlot = {
      id,
      name: parsed.name,
      price: parsed.price,
      stock: parsed.stock,
      rarities: parsed.rarities,
      ...(parsed.imageUrl ? { imageUrl: parsed.imageUrl } : {}),
    };
    const updated = products.map((item) => (item.id === id ? updatedItem : item));
    writeProducts(updated);
    broadcastProductsSync(updated);
    const enriched = attachCartCounts(updated);
    res.json({
      product: enriched.find((item) => item.id === id) ?? updatedItem,
      products: enriched,
    });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: 'Некорректный идентификатор товара' });
      return;
    }
    const products = readProducts();
    if (!products.some((item) => item.id === id)) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }
    const updated = products.filter((item) => item.id !== id);
    writeProducts(updated);
    const stats = readCartStats();
    if (stats[String(id)]) {
      delete stats[String(id)];
      writeCartStats(stats);
    }
    broadcastProductsSync(updated);
    res.json({ products: attachCartCounts(updated) });
  });

  const server = http.createServer(app);
  const aliveClients = new WeakSet<WebSocket>();
  wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

  wss.on('connection', (socket: WebSocket) => {
    aliveClients.add(socket);
    try {
      socket.send(buildSyncPayload());
    } catch {
      // Ignore immediate send error
    }

    socket.on('pong', () => {
      aliveClients.add(socket);
    });

    socket.on('message', (rawData) => {
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        if (text.length > 2048) return;
        const msg = JSON.parse(text) as { type?: unknown };
        if (msg.type === 'sync:request' && socket.readyState === WebSocket.OPEN) {
          socket.send(buildSyncPayload());
        } else if (msg.type === 'ping' && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'pong' }));
        }
      } catch {
        // Ignore malformed socket frames
      }
    });
  });

  const heartbeatInterval = setInterval(() => {
    if (!wss) return;
    for (const client of wss.clients) {
      if (!aliveClients.has(client)) {
        client.terminate();
        continue;
      }
      aliveClients.delete(client);
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
