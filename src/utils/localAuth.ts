import type { LocalUser, PublicUser, UserPreferences } from '../types/match';

const USERS_KEY = 'matchly_local_users_v1';
const SESSION_KEY = 'matchly_session_user_id_v1';
const PREFS_KEY = 'matchly_preferences_v1';
const FAV_PREFIX = 'matchly_favorites_v1_';
const FAV_LEAGUES_PREFIX = 'matchly_fav_leagues_v1_';

export const DEFAULT_PREFS: UserPreferences = {
  theme: 'dark',
  lang: 'tr',
  refreshInterval: 15,
  autoRefresh: true,
  soundEnabled: false,
  showDangerAlerts: true,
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
  // Fallback deterministic mix if SubtleCrypto unavailable in insecure context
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

function toPublicUser(u: LocalUser): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    favoriteColor: u.favoriteColor,
    createdAt: u.createdAt,
  };
}

export function getCurrentUser(): PublicUser | null {
  const userId = safeReadJson<string | null>(SESSION_KEY, null);
  if (!userId) return null;
  const users = safeReadJson<LocalUser[]>(USERS_KEY, []);
  const found = users.find((u) => u.id === userId);
  return found ? toPublicUser(found) : null;
}

export async function registerLocalUser(params: {
  name: string;
  email: string;
  password: string;
  favoriteColor: string;
}): Promise<{ user?: PublicUser; error?: string }> {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (name.length < 2) return { error: 'Ad soyad en az 2 karakter olmalıdır.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Lütfen geçerli bir e-posta adresi girin.' };
  }
  if (password.length < 6) {
    return { error: 'Şifre en az 6 karakter olmalıdır.' };
  }

  const users = safeReadJson<LocalUser[]>(USERS_KEY, []);
  if (users.some((u) => u.email === email)) {
    return { error: 'Bu e-posta adresi ile zaten kayıtlı bir hesap var.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newUser: LocalUser = {
    id: `u_${Date.now().toString(36)}_${generateSalt().slice(0, 6)}`,
    name,
    email,
    passwordHash,
    salt,
    favoriteColor: params.favoriteColor || '#DC2626',
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  safeWriteJson(USERS_KEY, users);
  safeWriteJson(SESSION_KEY, newUser.id);

  // Copy guest favorites into new user account so user loses nothing
  const guestFavs = loadFavorites(null);
  if (guestFavs.length > 0) {
    saveFavorites(newUser.id, guestFavs);
  }

  return { user: toPublicUser(newUser) };
}

export async function loginLocalUser(params: {
  email: string;
  password: string;
}): Promise<{ user?: PublicUser; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const users = safeReadJson<LocalUser[]>(USERS_KEY, []);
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
  } catch {
    // ignore
  }
}

export function updateLocalUserProfile(
  userId: string,
  patch: { name: string; favoriteColor: string }
): PublicUser | null {
  const users = safeReadJson<LocalUser[]>(USERS_KEY, []);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;

  users[idx] = {
    ...users[idx],
    name: patch.name.trim() || users[idx].name,
    favoriteColor: patch.favoriteColor || users[idx].favoriteColor,
  };
  safeWriteJson(USERS_KEY, users);
  return toPublicUser(users[idx]);
}

export function loadFavorites(userId: string | null): string[] {
  return safeReadJson<string[]>(`${FAV_PREFIX}${userId ?? 'guest'}`, []);
}

export function saveFavorites(userId: string | null, ids: string[]): void {
  safeWriteJson(`${FAV_PREFIX}${userId ?? 'guest'}`, Array.from(new Set(ids)));
}

export function loadFavoriteLeagues(userId: string | null): string[] {
  return safeReadJson<string[]>(`${FAV_LEAGUES_PREFIX}${userId ?? 'guest'}`, [
    'soccer:tur.1',
    'soccer:uefa.champions',
    'soccer:eng.1',
  ]);
}

export function saveFavoriteLeagues(userId: string | null, keys: string[]): void {
  safeWriteJson(`${FAV_LEAGUES_PREFIX}${userId ?? 'guest'}`, Array.from(new Set(keys)));
}

export function loadPreferences(): UserPreferences {
  const stored = safeReadJson<Partial<UserPreferences>>(PREFS_KEY, {});
  return {
    theme: stored.theme ?? DEFAULT_PREFS.theme,
    lang: stored.lang === 'en' ? 'en' : 'tr',
    refreshInterval: stored.refreshInterval ?? DEFAULT_PREFS.refreshInterval,
    autoRefresh: stored.autoRefresh ?? DEFAULT_PREFS.autoRefresh,
    soundEnabled: stored.soundEnabled ?? DEFAULT_PREFS.soundEnabled,
    showDangerAlerts: stored.showDangerAlerts ?? DEFAULT_PREFS.showDangerAlerts,
  };
}

export function savePreferences(prefs: UserPreferences): void {
  safeWriteJson(PREFS_KEY, prefs);
}
