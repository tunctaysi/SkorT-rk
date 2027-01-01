import type { PublicUser, UserPreferences } from '../types/match';

const LEGACY_USERS_KEY = 'matchly_local_users_v1';
const USERS_KEY = 'golebak_local_users_v1';
const SESSION_KEY = 'golebak_session_user_id_v1';
const LEGACY_SESSION_KEY = 'matchly_session_user_id_v1';
const AVATAR_CACHE_PREFIX = 'golebak_avatar_v1_';
const PREFS_KEY = 'golebak_preferences_v1';
const LEGACY_PREFS_KEY = 'matchly_preferences_v1';
const FAV_PREFIX = 'golebak_favorites_v1_';
const FAV_LEAGUES_PREFIX = 'golebak_fav_leagues_v1_';
const FAV_TEAMS_PREFIX = 'golebak_fav_teams_v1_';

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

/** Purge legacy local password-hash records so credentials never sit in localStorage. */
function purgeLegacyLocalAuthStorage(): void {
  try {
    localStorage.removeItem(USERS_KEY);
    localStorage.removeItem(LEGACY_USERS_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

purgeLegacyLocalAuthStorage();

export function sanitizeUsername(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]/g, '')
    .slice(0, 24);
}

/** Authentication is handled exclusively by Firebase Auth; never trust localStorage sessions. */
export function getCurrentUser(): PublicUser | null {
  purgeLegacyLocalAuthStorage();
  return null;
}

export function logoutLocalUser(): void {
  purgeLegacyLocalAuthStorage();
}

export function loadCachedAvatar(userId: string): string | undefined {
  try {
    const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    if (!safeId) return undefined;
    const raw = localStorage.getItem(`${AVATAR_CACHE_PREFIX}${safeId}`);
    if (
      raw &&
      raw.length <= 250_000 &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw)
    ) {
      return raw;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function saveCachedAvatar(userId: string, dataUrl: string | null): void {
  try {
    const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    if (!safeId) return;
    if (dataUrl === null) {
      localStorage.removeItem(`${AVATAR_CACHE_PREFIX}${safeId}`);
      return;
    }
    if (
      dataUrl.length <= 250_000 &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)
    ) {
      localStorage.setItem(`${AVATAR_CACHE_PREFIX}${safeId}`, dataUrl);
    }
  } catch {
    // ignore quota errors
  }
}

export function updateLocalUserProfile(
  userId: string,
  patch: { name: string; username: string; favoriteColor: string; avatarDataUrl?: string | null }
): { user?: PublicUser; error?: string } {
  if (!userId) return { error: 'Kullanıcı bulunamadı.' };
  const cleanUsername = sanitizeUsername(patch.username || patch.name);
  if (cleanUsername.length < 3) {
    return { error: 'Kullanıcı adı en az 3 karakter olmalıdır.' };
  }
  if (patch.avatarDataUrl !== undefined) {
    saveCachedAvatar(userId, patch.avatarDataUrl);
  }
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(patch.favoriteColor)
    ? patch.favoriteColor
    : '#DC2626';
  return {
    user: {
      id: userId,
      name: patch.name.trim().slice(0, 60) || cleanUsername,
      username: cleanUsername,
      email: '',
      favoriteColor: safeColor,
      avatarDataUrl:
        patch.avatarDataUrl === null
          ? undefined
          : patch.avatarDataUrl ?? loadCachedAvatar(userId),
      createdAt: new Date().toISOString(),
    },
  };
}

export function loadFavorites(userId: string | null): string[] {
  const list = safeReadJson<string[]>(`${FAV_PREFIX}${userId ?? 'guest'}`, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, 100) : [];
}

export function saveFavorites(userId: string | null, ids: string[]): void {
  safeWriteJson(`${FAV_PREFIX}${userId ?? 'guest'}`, Array.from(new Set(ids)).slice(0, 100));
}

export function loadFavoriteLeagues(userId: string | null): string[] {
  const list = safeReadJson<string[]>(
    `${FAV_LEAGUES_PREFIX}${userId ?? 'guest'}`,
    DEFAULT_FAVORITE_LEAGUES_AND_CUPS
  );
  return Array.isArray(list)
    ? list.filter((x): x is string => typeof x === 'string').slice(0, 60)
    : DEFAULT_FAVORITE_LEAGUES_AND_CUPS;
}

export function saveFavoriteLeagues(userId: string | null, keys: string[]): void {
  safeWriteJson(`${FAV_LEAGUES_PREFIX}${userId ?? 'guest'}`, Array.from(new Set(keys)).slice(0, 60));
}

export function loadFavoriteTeams(userId: string | null): import('../types/match').TeamSearchResult[] {
  const list = safeReadJson<import('../types/match').TeamSearchResult[]>(
    `${FAV_TEAMS_PREFIX}${userId ?? 'guest'}`,
    []
  );
  return Array.isArray(list) ? list.slice(0, 40) : [];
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
