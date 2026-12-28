import type { LocalUser, PublicUser, UserPreferences } from '../types/match';

const USERS_KEY = 'golebak_local_users_v1';
const LEGACY_USERS_KEY = 'matchly_local_users_v1';
const SESSION_KEY = 'golebak_session_user_id_v1';
const LEGACY_SESSION_KEY = 'matchly_session_user_id_v1';
const PREFS_KEY = 'golebak_preferences_v1';
const LEGACY_PREFS_KEY = 'matchly_preferences_v1';
const FAV_PREFIX = 'golebak_favorites_v1_';
const FAV_LEAGUES_PREFIX = 'golebak_fav_leagues_v1_';

// Pre-populated major leagues AND major cups for Favorites
export const DEFAULT_FAVORITE_LEAGUES_AND_CUPS: string[] = [
  'soccer:tur.1',
  'soccer:tur.2',
  'soccer:eng.1',
  'soccer:esp.1',
  'soccer:ita.1',
  'soccer:ger.1',
  'soccer:fra.1',
  'soccer:uefa.champions',
  'soccer:uefa.europa',
  'soccer:uefa.europa.conf',
  'soccer:eng.fa',
  'soccer:esp.copa_del_rey',
];

export const DEFAULT_PREFS: UserPreferences = {
  theme: 'dark',
  lang: 'tr',
  refreshInterval: 15,
  autoRefresh: true,
  soundEnabled: false,
  showDangerAlerts: true,
  fontFamily: 'jakarta',
  oddsCountry: 'tr',
  showBettingBulletin: true,
  brightness: 100,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return toHex(digest);
  }
  let h = 2166136261;
  const input = `${salt}:${password}`;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return toHex(arr.buffer);
  }
  return Math.random().toString(36).slice(2, 14);
}

export function sanitizeUsername(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]/g, '')
    .slice(0, 24);
}

function toPublicUser(u: LocalUser): PublicUser {
  const fallbackUsername =
    sanitizeUsername(u.username || u.name || u.email.split('@')[0] || 'Taraftar') || 'Taraftar';
  return {
    id: u.id,
    name: u.name,
    username: fallbackUsername,
    email: u.email,
    favoriteColor: u.favoriteColor,
    avatarDataUrl: u.avatarDataUrl,
    createdAt: u.createdAt,
  };
}

function readUsers(): LocalUser[] {
  const current = safeReadJson<LocalUser[]>(USERS_KEY, []);
  if (current.length > 0) return current;
  return safeReadJson<LocalUser[]>(LEGACY_USERS_KEY, []);
}

export function getCurrentUser(): PublicUser | null {
  const userId =
    safeReadJson<string | null>(SESSION_KEY, null) ??
    safeReadJson<string | null>(LEGACY_SESSION_KEY, null);
  if (!userId) return null;
  const users = readUsers();
  const found = users.find((u) => u.id === userId);
  return found ? toPublicUser(found) : null;
}

export async function registerLocalUser(params: {
  name: string;
  username: string;
  email: string;
  password: string;
  favoriteColor: string;
}): Promise<{ user?: PublicUser; error?: string }> {
  const name = params.name.trim();
  const username = sanitizeUsername(params.username || params.name);
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (name.length < 2) return { error: 'Ad soyad en az 2 karakter olmalıdır.' };
  if (username.length < 3) return { error: 'Kullanıcı adı en az 3 karakter olmalıdır.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Lütfen geçerli bir e-posta adresi girin.' };
  }
  if (password.length < 6) {
    return { error: 'Şifre en az 6 karakter olmalıdır.' };
  }

  const users = readUsers();
  if (users.some((u) => u.email === email)) {
    return { error: 'Bu e-posta adresi ile zaten kayıtlı bir hesap var.' };
  }
  if (users.some((u) => (u.username || '').toLowerCase() === username.toLowerCase())) {
    return { error: 'Bu kullanıcı adı zaten alınmış. Farklı bir kullanıcı adı seçin.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newUser: LocalUser = {
    id: `u_${Date.now().toString(36)}_${generateSalt().slice(0, 6)}`,
    name,
    username,
    email,
    passwordHash,
    salt,
    favoriteColor: params.favoriteColor || '#DC2626',
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  safeWriteJson(USERS_KEY, users);
  safeWriteJson(SESSION_KEY, newUser.id);

  const guestFavs = loadFavorites(null);
  if (guestFavs.length > 0) {
    saveFavorites(newUser.id, guestFavs);
  }

  return { user: toPublicUser(newUser) };
}

export async function quickSignInWithUsername(params: {
  username: string;
  favoriteColor: string;
}): Promise<{ user?: PublicUser; error?: string }> {
  const username = sanitizeUsername(params.username);
  if (username.length < 3) {
    return { error: 'Kullanıcı adı en az 3 karakter olmalıdır.' };
  }
  const users = readUsers();
  const existing = users.find((u) => (u.username || '').toLowerCase() === username.toLowerCase());
  if (existing) {
    safeWriteJson(SESSION_KEY, existing.id);
    return { user: toPublicUser(existing) };
  }
  const newUser: LocalUser = {
    id: `u_${Date.now().toString(36)}_${generateSalt().slice(0, 6)}`,
    name: username,
    username,
    email: `${username.toLowerCase()}@golebak.local`,
    passwordHash: '',
    salt: '',
    favoriteColor: params.favoriteColor || '#DC2626',
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  safeWriteJson(USERS_KEY, users);
  safeWriteJson(SESSION_KEY, newUser.id);
  return { user: toPublicUser(newUser) };
}

export async function loginLocalUser(params: {
  email: string;
  password: string;
}): Promise<{ user?: PublicUser; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const users = readUsers();
  const found = users.find((u) => u.email === email);
  if (!found) {
    return { error: 'Bu e-posta adresiyle kayıtlı hesap bulunamadı.' };
  }

  const attempt = await hashPassword(params.password, found.salt);
  if (attempt !== found.passwordHash) {
    return { error: 'Şifre hatalı. Lütfen tekrar deneyin.' };
  }

  safeWriteJson(SESSION_KEY, found.id);
  return { user: toPublicUser(found) };
}

export function logoutLocalUser(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function updateLocalUserProfile(
  userId: string,
  patch: { name: string; username: string; favoriteColor: string; avatarDataUrl?: string | null }
): { user?: PublicUser; error?: string } {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return { error: 'Kullanıcı bulunamadı.' };

  const cleanUsername = sanitizeUsername(patch.username || users[idx].username || patch.name);
  if (cleanUsername.length < 3) {
    return { error: 'Kullanıcı adı en az 3 karakter olmalıdır.' };
  }
  if (
    users.some(
      (u, i) => i !== idx && (u.username || '').toLowerCase() === cleanUsername.toLowerCase()
    )
  ) {
    return { error: 'Bu kullanıcı adı başka bir üyeye ait.' };
  }

  const nextAvatar =
    patch.avatarDataUrl === null
      ? undefined
      : patch.avatarDataUrl !== undefined
        ? patch.avatarDataUrl
        : users[idx].avatarDataUrl;

  users[idx] = {
    ...users[idx],
    name: patch.name.trim() || users[idx].name,
    username: cleanUsername,
    favoriteColor: patch.favoriteColor || users[idx].favoriteColor,
    avatarDataUrl: nextAvatar,
  };
  safeWriteJson(USERS_KEY, users);
  return { user: toPublicUser(users[idx]) };
}

export function loadFavorites(userId: string | null): string[] {
  return safeReadJson<string[]>(`${FAV_PREFIX}${userId ?? 'guest'}`, []);
}

export function saveFavorites(userId: string | null, ids: string[]): void {
  safeWriteJson(`${FAV_PREFIX}${userId ?? 'guest'}`, Array.from(new Set(ids)));
}

export function loadFavoriteLeagues(userId: string | null): string[] {
  return safeReadJson<string[]>(
    `${FAV_LEAGUES_PREFIX}${userId ?? 'guest'}`,
    DEFAULT_FAVORITE_LEAGUES_AND_CUPS
  );
}

export function saveFavoriteLeagues(userId: string | null, keys: string[]): void {
  safeWriteJson(`${FAV_LEAGUES_PREFIX}${userId ?? 'guest'}`, Array.from(new Set(keys)));
}

const FAV_TEAMS_PREFIX = 'golebak_fav_teams_v1_';

export function loadFavoriteTeams(userId: string | null): import('../types/match').TeamSearchResult[] {
  const list = safeReadJson<import('../types/match').TeamSearchResult[]>(
    `${FAV_TEAMS_PREFIX}${userId ?? 'guest'}`,
    []
  );
  return Array.isArray(list) ? list : [];
}

export function saveFavoriteTeams(
  userId: string | null,
  teams: import('../types/match').TeamSearchResult[]
): void {
  const seen = new Set<string>();
  const unique = teams.filter((t) => {
    const key = `${t.sport}:${t.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  safeWriteJson(`${FAV_TEAMS_PREFIX}${userId ?? 'guest'}`, unique.slice(0, 40));
}

export function loadPreferences(): UserPreferences {
  const stored = safeReadJson<Partial<UserPreferences>>(
    PREFS_KEY,
    safeReadJson<Partial<UserPreferences>>(LEGACY_PREFS_KEY, {})
  );
  const validFonts = new Set(['jakarta', 'barlow', 'system', 'mono']);
  const validOdds = new Set(['tr', 'uk', 'eu', 'us']);
  return {
    theme: stored.theme ?? DEFAULT_PREFS.theme,
    lang: stored.lang === 'en' ? 'en' : 'tr',
    refreshInterval: stored.refreshInterval ?? DEFAULT_PREFS.refreshInterval,
    autoRefresh: stored.autoRefresh ?? DEFAULT_PREFS.autoRefresh,
    soundEnabled: stored.soundEnabled ?? DEFAULT_PREFS.soundEnabled,
    showDangerAlerts: stored.showDangerAlerts ?? DEFAULT_PREFS.showDangerAlerts,
    fontFamily: stored.fontFamily && validFonts.has(stored.fontFamily) ? stored.fontFamily : 'jakarta',
    oddsCountry: stored.oddsCountry && validOdds.has(stored.oddsCountry) ? stored.oddsCountry : 'tr',
    showBettingBulletin: stored.showBettingBulletin !== false,
    brightness:
      typeof stored.brightness === 'number' && Number.isFinite(stored.brightness)
        ? Math.min(120, Math.max(70, Math.round(stored.brightness)))
        : 100,
  };
}

export function savePreferences(prefs: UserPreferences): void {
  safeWriteJson(PREFS_KEY, prefs);
}
