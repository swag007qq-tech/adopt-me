import crypto from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CATALOG_SLOTS, RARITY_ORDER } from '../src/data/products.ts';
import type { CatalogSlot, RarityCode } from '../src/data/products.ts';

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  ip?: string;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (payload: unknown) => void;
}

interface ClaimedAuthRecord {
  salt: string;
  hash: string;
}

export interface TokenPayload {
  sub: 'admin';
  jti: string;
  iat: number;
  exp: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface ParsedProductInput {
  name: string;
  price: number;
  stock: number;
  rarities: RarityCode[];
  imageUrl?: string;
}

interface SupabaseProductRow {
  id: number | string;
  data: Record<string, unknown> | null;
}

const SUPABASE_TABLE = 'adopt_me_products';
const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_STORE_PATH = path.resolve(DATA_DIR, 'admin-auth.json');
const PRODUCTS_STORE_PATH = path.resolve(DATA_DIR, 'products.json');
const CART_STATS_STORE_PATH = path.resolve(DATA_DIR, 'cart-stats.json');
const TOKEN_TTL_MS = 4 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 12;
const MAX_JSON_BODY_BYTES = 2 * 1024 * 1024;
const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32).toString('hex');

let inMemoryClaimedAuth: ClaimedAuthRecord | null = null;
let inMemoryProducts: CatalogSlot[] | null = null;
let inMemoryCartStats: Record<string, string[]> | null = null;
let cachedSupabase: { url: string; key: string; client: SupabaseClient } | null = null;
const revokedTokens = new Map<string, number>();
const authAttempts = new Map<string, RateLimitEntry>();

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function getSigningKey(): string {
  const configured = (process.env.SESSION_SECRET ?? '').trim();
  if (configured.length >= 16) return configured;

  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    return crypto.createHmac('sha256', 'adopt-me-admin-token-v1').update(envPass).digest('hex');
  }

  const claimed = readClaimedAuth();
  if (claimed) {
    return crypto.createHmac('sha256', 'adopt-me-admin-token-v1').update(claimed.hash).digest('hex');
  }

  return EPHEMERAL_FALLBACK_KEY;
}

function getSupabaseClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    process.env.SUPABASE_KEY ??
    process.env.VITE_SUPABASE_ANON_KEY ??
    ''
  ).trim();

  if (!url || !key) return null;

  if (cachedSupabase && cachedSupabase.url === url && cachedSupabase.key === key) {
    return cachedSupabase.client;
  }

  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedSupabase = { url, key, client };
  return client;
}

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

function writeClaimedAuth(record: ClaimedAuthRecord): boolean {
  inMemoryClaimedAuth = record;
  try {
    if (ensureDataDir()) {
      fs.writeFileSync(AUTH_STORE_PATH, JSON.stringify(record), {
        encoding: 'utf8',
        mode: 0o600,
      });
      return true;
    }
  } catch {
    // Filesystem may be read-only in serverless environments
  }
  return false;
}

export function sanitizeRarities(raw: unknown): RarityCode[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<RarityCode>();
  for (const entry of raw) {
    if (entry === 'M' || entry === 'N' || entry === 'F' || entry === 'R') {
      validSet.add(entry);
    }
  }
  return RARITY_ORDER.filter((code) => validSet.has(code));
}

export function sanitizeImageUrl(raw: unknown): string | undefined {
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

function readLocalProducts(): CatalogSlot[] {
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

function writeLocalProducts(products: CatalogSlot[]): void {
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

function readLocalCartStats(): Record<string, string[]> {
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

function writeLocalCartStats(stats: Record<string, string[]>): void {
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

function attachLocalCartCounts(products: CatalogSlot[]): CatalogSlot[] {
  const stats = readLocalCartStats();
  return products.map((item) => ({
    ...item,
    cartUserCount: stats[String(item.id)]?.length ?? 0,
  }));
}

function extractCartSessions(raw: Record<string, unknown>): string[] {
  if (!Array.isArray(raw.cartSessions)) return [];
  return Array.from(
    new Set(
      raw.cartSessions.filter(
        (entry): entry is string => typeof entry === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(entry)
      )
    )
  ).slice(0, 5000);
}

function mapSupabaseRowToSlot(row: SupabaseProductRow): CatalogSlot | null {
  const id = Number(row.id);
  if (!Number.isInteger(id) || id < 1) return null;

  const raw = (row.data && typeof row.data === 'object' ? row.data : {}) as Record<string, unknown>;
  const name = typeof raw.name === 'string' && raw.name.trim().length > 0 ? raw.name.trim() : `Товар #${id}`;
  const rawPrice = typeof raw.price === 'number' ? raw.price : Number(raw.price);
  const price = Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : 1;
  const rawStock = typeof raw.stock === 'number' ? raw.stock : Number(raw.stock);
  const stock = Number.isInteger(rawStock) && rawStock >= 0 ? rawStock : 0;
  const rarities = sanitizeRarities(raw.rarities);
  const imageUrl = sanitizeImageUrl(raw.imageUrl);
  const cartSessions = extractCartSessions(raw);
  const rawCount = typeof raw.cartUserCount === 'number' ? raw.cartUserCount : 0;
  const cartUserCount = cartSessions.length > 0 ? cartSessions.length : Math.max(0, Math.round(rawCount));

  return {
    id,
    name,
    price,
    stock,
    rarities,
    cartUserCount,
    ...(imageUrl ? { imageUrl } : {}),
  };
}

function buildSupabaseDataPayload(
  input: ParsedProductInput,
  cartSessions: string[] = []
): Record<string, unknown> {
  return {
    name: input.name,
    price: input.price,
    stock: input.stock,
    rarities: input.rarities,
    ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
    cartSessions,
  };
}

let seedingPromise: Promise<SupabaseProductRow[]> | null = null;

async function seedSupabaseIfEmpty(client: SupabaseClient): Promise<SupabaseProductRow[]> {
  if (seedingPromise) {
    return seedingPromise;
  }

  seedingPromise = (async () => {
    const check = await client
      .from(SUPABASE_TABLE)
      .select('id, data')
      .order('id', { ascending: true });

    if (check.error) {
      throw new Error(check.error.message);
    }
    if (Array.isArray(check.data) && check.data.length > 0) {
      return check.data as SupabaseProductRow[];
    }

    const seedRows = CATALOG_SLOTS.map((slot) => ({
      data: {
        name: slot.name,
        price: slot.price,
        stock: slot.stock,
        rarities: slot.rarities ?? [],
        cartSessions: [],
      },
    }));

    const firstAttempt = await client.from(SUPABASE_TABLE).insert(seedRows).select('id, data');
    if (!firstAttempt.error && Array.isArray(firstAttempt.data)) {
      return firstAttempt.data as SupabaseProductRow[];
    }

    const msg = firstAttempt.error?.message ?? '';
    if (firstAttempt.error?.code === '23502' || msg.includes('"id"')) {
      const withIds = CATALOG_SLOTS.map((slot, index) => ({
        id: index + 1,
        data: {
          name: slot.name,
          price: slot.price,
          stock: slot.stock,
          rarities: slot.rarities ?? [],
          cartSessions: [],
        },
      }));
      const retry = await client.from(SUPABASE_TABLE).insert(withIds).select('id, data');
      if (!retry.error && Array.isArray(retry.data)) {
        return retry.data as SupabaseProductRow[];
      }
      throw new Error(retry.error?.message ?? 'Failed to seed adopt_me_products with explicit IDs');
    }

    throw new Error(firstAttempt.error?.message ?? 'Failed to seed adopt_me_products');
  })();

  try {
    return await seedingPromise;
  } finally {
    seedingPromise = null;
  }
}

export async function listProducts(allowSeed = true): Promise<CatalogSlot[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return attachLocalCartCounts(readLocalProducts());
  }

  const { data, error } = await supabase
    .from(SUPABASE_TABLE)
    .select('id, data')
    .order('id', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  let rows = (Array.isArray(data) ? data : []) as SupabaseProductRow[];
  if (rows.length === 0 && allowSeed) {
    rows = await seedSupabaseIfEmpty(supabase);
  }

  return rows
    .map(mapSupabaseRowToSlot)
    .filter((slot): slot is CatalogSlot => slot !== null);
}

export async function createProduct(
  input: ParsedProductInput
): Promise<{ product: CatalogSlot; products: CatalogSlot[] }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const products = readLocalProducts();
    const maxId = products.reduce((max, item) => (item.id > max ? item.id : max), 0);
    const created: CatalogSlot = {
      id: maxId + 1,
      name: input.name,
      price: input.price,
      stock: input.stock,
      rarities: input.rarities,
      ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
    };
    const updated = [...products, created];
    writeLocalProducts(updated);
    return {
      product: { ...created, cartUserCount: 0 },
      products: attachLocalCartCounts(updated),
    };
  }

  const dataPayload = buildSupabaseDataPayload(input, []);
  let inserted = await supabase
    .from(SUPABASE_TABLE)
    .insert({ data: dataPayload })
    .select('id, data')
    .single();

  if (inserted.error) {
    const msg = inserted.error.message ?? '';
    if (inserted.error.code === '23502' || msg.includes('"id"')) {
      const existing = await listProducts(false);
      const maxId = existing.reduce((max, item) => (item.id > max ? item.id : max), 0);
      inserted = await supabase
        .from(SUPABASE_TABLE)
        .insert({ id: maxId + 1, data: dataPayload })
        .select('id, data')
        .single();
    }
  }

  if (inserted.error || !inserted.data) {
    throw new Error(inserted.error?.message ?? 'Supabase insert failed');
  }

  const created = mapSupabaseRowToSlot(inserted.data as SupabaseProductRow);
  const products = await listProducts(false);
  return {
    product: created ?? {
      id: Number((inserted.data as SupabaseProductRow).id),
      ...input,
      cartUserCount: 0,
    },
    products,
  };
}

export async function updateProduct(
  id: number,
  input: ParsedProductInput
): Promise<{ product: CatalogSlot; products: CatalogSlot[] } | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const products = readLocalProducts();
    const index = products.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const updatedItem: CatalogSlot = {
      id,
      name: input.name,
      price: input.price,
      stock: input.stock,
      rarities: input.rarities,
      ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
    };
    const updated = products.map((item) => (item.id === id ? updatedItem : item));
    writeLocalProducts(updated);
    const enriched = attachLocalCartCounts(updated);
    return {
      product: enriched.find((item) => item.id === id) ?? updatedItem,
      products: enriched,
    };
  }

  const existing = await supabase
    .from(SUPABASE_TABLE)
    .select('id, data')
    .eq('id', id)
    .maybeSingle();

  if (existing.error) {
    throw new Error(existing.error.message);
  }
  if (!existing.data) return null;

  const existingRaw = (
    existing.data.data && typeof existing.data.data === 'object' ? existing.data.data : {}
  ) as Record<string, unknown>;
  const preservedSessions = extractCartSessions(existingRaw);
  const nextData = buildSupabaseDataPayload(input, preservedSessions);

  const updatedRes = await supabase
    .from(SUPABASE_TABLE)
    .update({ data: nextData })
    .eq('id', id)
    .select('id, data')
    .single();

  if (updatedRes.error || !updatedRes.data) {
    throw new Error(updatedRes.error?.message ?? 'Supabase update failed');
  }

  const updatedSlot = mapSupabaseRowToSlot(updatedRes.data as SupabaseProductRow);
  const products = await listProducts(false);
  return {
    product: updatedSlot ?? {
      id,
      ...input,
      cartUserCount: preservedSessions.length,
    },
    products,
  };
}

export async function deleteProduct(id: number): Promise<CatalogSlot[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const products = readLocalProducts();
    if (!products.some((item) => item.id === id)) return null;
    const updated = products.filter((item) => item.id !== id);
    writeLocalProducts(updated);
    const stats = readLocalCartStats();
    if (stats[String(id)]) {
      delete stats[String(id)];
      writeLocalCartStats(stats);
    }
    return attachLocalCartCounts(updated);
  }

  const deleted = await supabase
    .from(SUPABASE_TABLE)
    .delete()
    .eq('id', id)
    .select('id');

  if (deleted.error) {
    throw new Error(deleted.error.message);
  }
  if (!deleted.data || deleted.data.length === 0) {
    return null;
  }

  return await listProducts(false);
}

export async function trackCartInterest(
  id: number,
  sessionId: string
): Promise<{ cartUserCount: number; changed: boolean } | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const products = readLocalProducts();
    if (!products.some((item) => item.id === id)) return null;

    const stats = readLocalCartStats();
    const key = String(id);
    const list = stats[key] ?? [];
    const changed = !list.includes(sessionId);
    if (changed) {
      stats[key] = [...list, sessionId].slice(-5000);
      writeLocalCartStats(stats);
    }
    return { cartUserCount: stats[key].length, changed };
  }

  const existing = await supabase
    .from(SUPABASE_TABLE)
    .select('id, data')
    .eq('id', id)
    .maybeSingle();

  if (existing.error) {
    throw new Error(existing.error.message);
  }
  if (!existing.data) return null;

  const existingRaw = (
    existing.data.data && typeof existing.data.data === 'object' ? existing.data.data : {}
  ) as Record<string, unknown>;
  const currentSessions = extractCartSessions(existingRaw);
  const changed = !currentSessions.includes(sessionId);

  if (changed) {
    const nextSessions = [...currentSessions, sessionId].slice(-5000);
    const updateRes = await supabase
      .from(SUPABASE_TABLE)
      .update({
        data: {
          ...existingRaw,
          cartSessions: nextSessions,
        },
      })
      .eq('id', id);

    if (updateRes.error) {
      throw new Error(updateRes.error.message);
    }
    return { cartUserCount: nextSessions.length, changed: true };
  }

  return { cartUserCount: currentSessions.length, changed: false };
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

export function getAdminConfiguredStatus(): boolean {
  return getEnvAdminPassword().length > 0 || readClaimedAuth() !== null;
}

export function signSessionToken(): string {
  const now = Date.now();
  const payload: TokenPayload = {
    sub: 'admin',
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningKey())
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

export function verifySessionToken(token: string): TokenPayload | null {
  pruneExpiredMaps();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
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

export function revokeSessionToken(payload: TokenPayload): void {
  revokedTokens.set(payload.jti, payload.exp);
}

export function getClientIp(req: ApiRequest): string {
  const forwarded = getHeaderValue(req, 'x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(req: ApiRequest): boolean {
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

export function clearRateLimit(req: ApiRequest): void {
  authAttempts.delete(getClientIp(req));
}

export function getHeaderValue(req: IncomingMessage, name: string): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] ?? '';
  return typeof val === 'string' ? val : '';
}

export function extractBearerToken(req: IncomingMessage): string | null {
  const header = getHeaderValue(req, 'authorization');
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function authenticateAdminRequest(
  req: ApiRequest
): { payload: TokenPayload } | { status: number; error: string } {
  const token = extractBearerToken(req);
  if (!token) {
    return { status: 401, error: 'Требуется авторизация администратора' };
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return { status: 401, error: 'Сессия недействительна или истекла' };
  }
  return { payload };
}

export function attemptAdminLogin(
  req: ApiRequest,
  body: unknown
): { status: number; payload: Record<string, unknown> } {
  if (!checkRateLimit(req)) {
    return { status: 429, payload: { error: 'Слишком много попыток. Попробуйте позже.' } };
  }

  if (!getAdminConfiguredStatus()) {
    return { status: 409, payload: { error: 'Пароль администратора ещё не настроен' } };
  }

  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : undefined;
  const password = typeof record?.password === 'string' ? record.password : '';
  if (password.length < 1 || password.length > 128) {
    return { status: 400, payload: { error: 'Введите пароль администратора' } };
  }

  if (!verifySubmittedPassword(password)) {
    return { status: 401, payload: { error: 'Неверный пароль администратора' } };
  }

  clearRateLimit(req);
  return { status: 200, payload: { token: signSessionToken() } };
}

export function attemptAdminSetup(
  req: ApiRequest,
  body: unknown
): { status: number; payload: Record<string, unknown> } {
  if (!checkRateLimit(req)) {
    return { status: 429, payload: { error: 'Слишком много попыток. Попробуйте позже.' } };
  }

  if (getAdminConfiguredStatus()) {
    return { status: 409, payload: { error: 'Пароль администратора уже задан' } };
  }

  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : undefined;
  const password = typeof record?.password === 'string' ? record.password.trim() : '';
  if (password.length < 4 || password.length > 128) {
    return { status: 400, payload: { error: 'Пароль должен содержать от 4 до 128 символов' } };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  const persisted = writeClaimedAuth({ salt, hash });

  if (!persisted && Boolean(process.env.VERCEL)) {
    return {
      status: 500,
      payload: {
        error: 'Задайте переменную окружения ADMIN_PASSWORD в настройках проекта Vercel',
      },
    };
  }

  clearRateLimit(req);
  return { status: 201, payload: { token: signSessionToken() } };
}

export function parseProductInput(
  body: unknown
): ParsedProductInput | { error: string } {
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

export async function readJsonBody(req: ApiRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        return undefined;
      }
    }
    return req.body;
  }

  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer | string) => {
      if (aborted) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        aborted = true;
        resolve(undefined);
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (aborted) return;
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        resolve(undefined);
      }
    });

    req.on('error', () => {
      if (!aborted) resolve(undefined);
    });
  });
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  const statusFn = res.status;
  const jsonFn = res.json;
  if (typeof statusFn === 'function' && typeof jsonFn === 'function') {
    const nextRes = statusFn.call(res, statusCode);
    if (typeof nextRes.json === 'function') {
      nextRes.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function getQueryId(req: ApiRequest): number {
  const rawQuery = req.query?.id;
  const fromQuery = Array.isArray(rawQuery) ? rawQuery[0] : rawQuery;
  if (typeof fromQuery === 'number' && Number.isSafeInteger(fromQuery)) {
    return fromQuery;
  }
  if (typeof fromQuery === 'string' && /^\d+$/.test(fromQuery)) {
    const parsed = Number(fromQuery);
    return Number.isSafeInteger(parsed) ? parsed : NaN;
  }
  const url = req.url ?? '';
  const match = url.match(/\/(\d+)(?:\/cart-track)?\/?(?:\?|$)/);
  if (match && match[1]) {
    const parsed = Number(match[1]);
    return Number.isSafeInteger(parsed) ? parsed : NaN;
  }
  return NaN;
}
