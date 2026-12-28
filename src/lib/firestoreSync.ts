import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { UserPreferences } from '../types/match';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeUsername } from '../utils/localAuth';

export interface CloudUserProfileData {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  favoriteColor: string;
  favoriteMatches: string[];
  favoriteLeagues: string[];
  prefs: Partial<UserPreferences>;
}

const VALID_THEMES = new Set(['dark', 'light', 'pitch', 'slate']);
const VALID_FONTS = new Set(['jakarta', 'barlow', 'system', 'mono']);
const VALID_ODDS = new Set(['tr', 'uk', 'eu', 'us']);

function sanitizePrefsPatch(prefs: Partial<UserPreferences>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (prefs.theme && VALID_THEMES.has(prefs.theme)) out.theme = prefs.theme;
  if (prefs.lang === 'tr' || prefs.lang === 'en') out.lang = prefs.lang;
  if (prefs.fontFamily && VALID_FONTS.has(prefs.fontFamily)) out.fontFamily = prefs.fontFamily;
  if (prefs.oddsCountry && VALID_ODDS.has(prefs.oddsCountry)) out.oddsCountry = prefs.oddsCountry;
  if (typeof prefs.soundEnabled === 'boolean') out.soundEnabled = prefs.soundEnabled;
  if (typeof prefs.showDangerAlerts === 'boolean') out.showDangerAlerts = prefs.showDangerAlerts;
  if (typeof prefs.showBettingBulletin === 'boolean') out.showBettingBulletin = prefs.showBettingBulletin;
  if (typeof prefs.brightness === 'number' && Number.isFinite(prefs.brightness)) {
    out.brightness = Math.min(120, Math.max(70, Math.round(prefs.brightness)));
  }
  return out;
}

function clampStringList(list: string[], maxLen: number): string[] {
  return Array.from(
    new Set(
      list
        .map((x) => String(x || '').trim().slice(0, 128))
        .filter((x) => x.length > 0)
    )
  ).slice(0, maxLen);
}

function safeHex(raw?: string): string {
  if (raw && /^#[0-9A-Fa-f]{6}$/.test(raw)) return raw;
  return '#DC2626';
}

export async function ensureAndLoadCloudProfile(
  fbUser: User,
  defaults: {
    favoriteMatches: string[];
    favoriteLeagues: string[];
    prefs: UserPreferences;
  },
  profileOverrides?: {
    username?: string;
    displayName?: string;
    favoriteColor?: string;
  }
): Promise<CloudUserProfileData | null> {
  if (!fbUser.email) return null;
  const uid = fbUser.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data() as Record<string, unknown>;
      return {
        uid,
        email: String(d.email ?? fbUser.email),
        username: String(d.username ?? sanitizeUsername(fbUser.displayName || 'Taraftar')),
        displayName: String(d.displayName ?? fbUser.displayName ?? 'Taraftar'),
        favoriteColor: safeHex(typeof d.favoriteColor === 'string' ? d.favoriteColor : undefined),
        favoriteMatches: Array.isArray(d.favoriteMatches)
          ? (d.favoriteMatches as unknown[]).filter((x): x is string => typeof x === 'string')
          : [],
        favoriteLeagues: Array.isArray(d.favoriteLeagues)
          ? (d.favoriteLeagues as unknown[]).filter((x): x is string => typeof x === 'string')
          : defaults.favoriteLeagues,
        prefs: sanitizePrefsPatch({
          theme: d.theme as UserPreferences['theme'],
          lang: d.lang as UserPreferences['lang'],
          fontFamily: d.fontFamily as UserPreferences['fontFamily'],
          oddsCountry: d.oddsCountry as UserPreferences['oddsCountry'],
          soundEnabled: typeof d.soundEnabled === 'boolean' ? d.soundEnabled : undefined,
          showDangerAlerts: typeof d.showDangerAlerts === 'boolean' ? d.showDangerAlerts : undefined,
          showBettingBulletin:
            typeof d.showBettingBulletin === 'boolean' ? d.showBettingBulletin : undefined,
          brightness: typeof d.brightness === 'number' ? d.brightness : undefined,
        }),
      };
    }

    const baseHandle = sanitizeUsername(
      profileOverrides?.username || fbUser.displayName || fbUser.email.split('@')[0] || 'Taraftar'
    );
    const username = (baseHandle.length >= 3 ? baseHandle : `GoleBak_${uid.slice(0, 5)}`).slice(0, 24);
    const displayName =
      (profileOverrides?.displayName || fbUser.displayName || username).trim().slice(0, 60) || 'Taraftar';
    const favoriteColor = safeHex(profileOverrides?.favoriteColor);
    const favMatches = clampStringList(defaults.favoriteMatches, 50);
    const favLeagues = clampStringList(defaults.favoriteLeagues, 30);
    const prefFields = sanitizePrefsPatch(defaults.prefs);

    await setDoc(ref, {
      uid,
      email: fbUser.email.slice(0, 254),
      username,
      displayName,
      favoriteColor,
      favoriteMatches: favMatches,
      favoriteLeagues: favLeagues,
      ...prefFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid,
      email: fbUser.email,
      username,
      displayName,
      favoriteColor,
      favoriteMatches: favMatches,
      favoriteLeagues: favLeagues,
      prefs: defaults.prefs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudProfileIdentity(
  uid: string,
  patch: { username: string; displayName: string; favoriteColor: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const cleanUsername = sanitizeUsername(patch.username);
    const safeUsername = cleanUsername.length >= 3 ? cleanUsername : 'Taraftar';
    await updateDoc(doc(db, 'users', uid), {
      username: safeUsername.slice(0, 24),
      displayName: (patch.displayName.trim() || safeUsername).slice(0, 60),
      favoriteColor: safeHex(patch.favoriteColor),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudFavorites(
  uid: string,
  favoriteMatches: string[],
  favoriteLeagues: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      favoriteMatches: clampStringList(favoriteMatches, 50),
      favoriteLeagues: clampStringList(favoriteLeagues, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudPreferences(
  uid: string,
  prefs: Partial<UserPreferences>
): Promise<void> {
  const fields = sanitizePrefsPatch(prefs);
  if (Object.keys(fields).length === 0) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CloudSavedCouponInput {
  id: string;
  dateStr: string;
  riskMode: 'banko' | 'riskli' | 'surpriz' | 'bonus';
  stake: number;
  totalOdds: number;
  avgConfidence: number;
  itemCount: number;
  summary: string;
}

export async function saveCloudCoupon(uid: string, coupon: CloudSavedCouponInput): Promise<void> {
  const safeId = coupon.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `users/${uid}/savedCoupons/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedCoupons', safeId), {
      ownerId: uid,
      dateStr: /^[0-9]{8}$/.test(coupon.dateStr) ? coupon.dateStr : '20261222',
      riskMode: coupon.riskMode,
      stake: Math.max(0, Math.min(1_000_000, Number(coupon.stake) || 0)),
      totalOdds: Math.max(1, Math.min(10_000_000, Number(coupon.totalOdds) || 1)),
      avgConfidence: Math.max(0, Math.min(100, Math.round(Number(coupon.avgConfidence) || 0))),
      itemCount: Math.max(1, Math.min(30, Math.round(Number(coupon.itemCount) || 1))),
      summary: String(coupon.summary || 'Kupon').trim().slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudCoupon(uid: string, couponId: string): Promise<void> {
  const safeId = couponId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `users/${uid}/savedCoupons/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedCoupons', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCloudCoupons(uid: string): Promise<CloudSavedCouponInput[]> {
  const path = `users/${uid}/savedCoupons`;
  try {
    const q = query(
      collection(db, 'users', uid, 'savedCoupons'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        dateStr: String(data.dateStr ?? ''),
        riskMode: (data.riskMode as CloudSavedCouponInput['riskMode']) ?? 'banko',
        stake: Number(data.stake ?? 100),
        totalOdds: Number(data.totalOdds ?? 1),
        avgConfidence: Number(data.avgConfidence ?? 0),
        itemCount: Number(data.itemCount ?? 1),
        summary: String(data.summary ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
