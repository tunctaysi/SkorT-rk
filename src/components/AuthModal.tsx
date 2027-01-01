import { useEffect, useRef, useState } from 'react';
import { X, LogOut, UserCheck, Star, Palette, AtSign, Crown, Info, Trophy, CheckCircle2, XCircle, Clock, Camera, Trash2 } from 'lucide-react';
import type { ArenaCoupon, ArenaUserStats, PublicUser, ThemeId, UserPreferences } from '../types/match';
import {
  loadFavoriteLeagues,
  loadFavorites,
  logoutLocalUser,
  sanitizeUsername,
  updateLocalUserProfile,
} from '../utils/localAuth';
import { useFirebaseAuth } from '../context/FirebaseContext';
import { ensureAndLoadCloudProfile, saveCloudProfileIdentity } from '../lib/firestoreSync';
import { THEME_OPTIONS } from '../utils/formatters';
import { getFirebaseAuthErrorMessage, getFirebaseAuthHeaders, resendVerificationEmail } from '../lib/firebase';

interface AuthModalProps {
  user: PublicUser | null;
  favoriteCount: number;
  prefs: UserPreferences;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onAuthChange: (user: PublicUser | null) => void;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  '#DC2626',
  '#EAB308',
  '#1D4ED8',
  '#16A34A',
  '#7C3AED',
  '#EA580C',
  '#0F172A',
  '#0891B2',
];

export function AuthModal({
  user,
  favoriteCount,
  prefs,
  onUpdatePrefs,
  onAuthChange,
  onClose,
}: AuthModalProps) {
  const {
    firebaseUser,
    signInWithGoogle,
    registerWithEmail,
    signInWithEmail,
    resetPassword,
    signOutGoogle,
  } = useFirebaseAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [favoriteColor, setFavoriteColor] = useState(user?.favoriteColor ?? '#DC2626');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [arenaStats, setArenaStats] = useState<ArenaUserStats | null>(null);
  const [myCoupons, setMyCoupons] = useState<ArenaCoupon[]>([]);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resizeImageToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 256;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.max(1, Math.round((height * maxDim) / width));
              width = maxDim;
            } else {
              width = Math.max(1, Math.round((width * maxDim) / height));
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas hatası'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = () => reject(new Error('Görsel okunamadı'));
        img.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error('Dosya okunamadı'));
      reader.readAsDataURL(file);
    });

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Lütfen JPEG, PNG veya WebP formatında bir fotoğraf seçin.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Profil fotoğrafı en fazla 5 MB olabilir.');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setAvatarBusy(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const authHeaders = await getFirebaseAuthHeaders();
      const res = await fetch('/api/profile/avatar-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ userId: user.id, dataUrl }),
      });
      const data = (await res.json()) as { ok?: boolean; avatarDataUrl?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Bu görsel kullanılamıyor, lütfen başka bir fotoğraf seçin.');
        return;
      }
      const updated = updateLocalUserProfile(user.id, {
        name: user.name,
        username: user.username,
        favoriteColor: user.favoriteColor,
        avatarDataUrl: data.avatarDataUrl ?? dataUrl,
      });
      if (updated.user) {
        onAuthChange({
          ...updated.user,
          loyaltyPoints: user.loyaltyPoints,
          arenaPoints: user.arenaPoints,
          arenaWonCoupons: user.arenaWonCoupons,
          arenaLostCoupons: user.arenaLostCoupons,
          arenaWonMatches: user.arenaWonMatches,
          arenaLostMatches: user.arenaLostMatches,
          isPremium: user.isPremium,
        });
        setSuccessMsg('Profil fotoğrafınız güncellendi.');
      }
    } catch {
      setError('Profil fotoğrafı şu anda yüklenemedi. Lütfen tekrar deneyin.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = () => {
    if (!user) return;
    const updated = updateLocalUserProfile(user.id, {
      name: user.name,
      username: user.username,
      favoriteColor: user.favoriteColor,
      avatarDataUrl: null,
    });
    void getFirebaseAuthHeaders().then((authHeaders) =>
      fetch(`/api/profile/avatar/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: authHeaders,
      }).catch(() => {})
    );
    if (updated.user) {
      onAuthChange({
        ...updated.user,
        loyaltyPoints: user.loyaltyPoints,
        arenaPoints: user.arenaPoints,
        arenaWonCoupons: user.arenaWonCoupons,
        arenaLostCoupons: user.arenaLostCoupons,
        arenaWonMatches: user.arenaWonMatches,
        arenaLostMatches: user.arenaLostMatches,
        isPremium: user.isPremium,
      });
      setSuccessMsg('Profil fotoğrafınız kaldırıldı.');
    }
  };

  useEffect(() => {
    if (!user) {
      setArenaStats(null);
      setMyCoupons([]);
      return;
    }
    let active = true;
    fetch(`/api/arena/profile/${encodeURIComponent(user.id)}`)
      .then((res) => res.json())
      .then((data: { stats?: ArenaUserStats; coupons?: ArenaCoupon[] }) => {
        if (!active) return;
        if (data.stats) setArenaStats(data.stats);
        if (Array.isArray(data.coupons)) setMyCoupons(data.coupons);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const cleanUsername = sanitizeUsername(username);
        if (cleanUsername.length < 3) {
          setError('Kullanıcı adı en az 3 karakter olmalıdır.');
          return;
        }
        const cleanDisplayName = name.trim() || cleanUsername;
        const fbUser = await registerWithEmail(email, password, cleanDisplayName);
        let cloud: Awaited<ReturnType<typeof ensureAndLoadCloudProfile>> = null;
        try {
          cloud = await ensureAndLoadCloudProfile(
            fbUser,
            {
              favoriteMatches: loadFavorites(null),
              favoriteLeagues: loadFavoriteLeagues(null),
              prefs,
            },
            {
              username: cleanUsername,
              displayName: cleanDisplayName,
              favoriteColor,
            }
          );
        } catch {
          // Account is created in Firebase Auth; profile sync will retry on next load
        }
        onAuthChange({
          id: fbUser.uid,
          name: cloud?.displayName || cleanDisplayName,
          username: cloud?.username || cleanUsername,
          email: fbUser.email || email.trim().toLowerCase(),
          favoriteColor: cloud?.favoriteColor || favoriteColor,
          createdAt: new Date().toISOString(),
        });
        onClose();
      } else {
        const fbUser = await signInWithEmail(email, password);
        let cloud: Awaited<ReturnType<typeof ensureAndLoadCloudProfile>> = null;
        try {
          cloud = await ensureAndLoadCloudProfile(fbUser, {
            favoriteMatches: loadFavorites(null),
            favoriteLeagues: loadFavoriteLeagues(null),
            prefs,
          });
        } catch {
          // Cloud sync failed transiently; still let the authenticated user proceed
        }
        const fallbackHandle =
          sanitizeUsername(fbUser.displayName || fbUser.email?.split('@')[0] || 'Taraftar') ||
          'Taraftar';
        onAuthChange({
          id: fbUser.uid,
          name: cloud?.displayName || fbUser.displayName || fallbackHandle,
          username: cloud?.username || fallbackHandle,
          email: fbUser.email || email.trim().toLowerCase(),
          favoriteColor: cloud?.favoriteColor || '#DC2626',
          createdAt: new Date().toISOString(),
        });
        onClose();
      }
    } catch (err) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setError(null);
    setSuccessMsg(null);
    if (!email.trim()) {
      setError('Şifre sıfırlama bağlantısı için önce e-posta adresinizi girin.');
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email);
      setSuccessMsg('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.');
    } catch (err) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await resendVerificationEmail(firebaseUser);
      setSuccessMsg('Doğrulama e-postası tekrar gönderildi.');
    } catch (err) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const fbUser = await signInWithGoogle();
      let cloud: Awaited<ReturnType<typeof ensureAndLoadCloudProfile>> = null;
      try {
        cloud = await ensureAndLoadCloudProfile(fbUser, {
          favoriteMatches: loadFavorites(null),
          favoriteLeagues: loadFavoriteLeagues(null),
          prefs,
        });
      } catch {
        // Cloud sync failed transiently; still let the authenticated Google user proceed
      }
      const fallbackHandle =
        sanitizeUsername(fbUser.displayName || fbUser.email?.split('@')[0] || 'Taraftar') ||
        'Taraftar';
      onAuthChange({
        id: fbUser.uid,
        name: cloud?.displayName || fbUser.displayName || fallbackHandle,
        username: cloud?.username || fallbackHandle,
        email: fbUser.email || '',
        favoriteColor: cloud?.favoriteColor || '#DC2626',
        createdAt: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSuccessMsg(null);
    if (firebaseUser && firebaseUser.uid === user.id) {
      const clean = sanitizeUsername(username || name);
      if (clean.length < 3) {
        setError('Kullanıcı adı en az 3 karakter olmalıdır.');
        return;
      }
      setBusy(true);
      try {
        await saveCloudProfileIdentity(firebaseUser.uid, {
          username: clean,
          displayName: name.trim() || clean,
          favoriteColor,
        });
        onAuthChange({
          ...user,
          name: name.trim() || clean,
          username: clean,
          favoriteColor,
        });
        setSuccessMsg('Profiliniz buluta kaydedildi.');
      } catch {
        setError('Profil şu anda güncellenemedi.');
      } finally {
        setBusy(false);
      }
      return;
    }
    const res = updateLocalUserProfile(user.id, { name, username, favoriteColor });
    if (res.error || !res.user) {
      setError(res.error ?? 'Profil güncellenemedi.');
      return;
    }
    onAuthChange(res.user);
    setSuccessMsg('Profil ve kullanıcı adı kaydedildi.');
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      await signOutGoogle().catch(() => {});
    }
    logoutLocalUser();
    onAuthChange(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pt-safe pb-safe bg-black/65 backdrop-blur-xs overflow-hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="GoleBak Üyelik"
    >
      <div
        className="w-full max-w-md rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            {user ? (
              'Üyelik & Kullanıcı Adı'
            ) : (
              <>
                Gole<span className="text-red-600 dark:text-red-500">Bak</span> Giriş
              </>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[82vh] overflow-y-auto">
          {user ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {(user.isPremium || arenaStats?.isPremium) && (
                <div
                  className="rounded-xl border-2 px-4 py-3 flex items-center gap-3"
                  style={{
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    borderColor: 'rgba(245, 158, 11, 0.65)',
                  }}
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
                    <Crown className="w-5 h-5 text-amber-500" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-amber-500">
                      GoleBak Premium Üyesi
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Sıralama başarınız sayesinde profilinizde ve yorumlarınızda Premium rozetiniz aktiftir.
                    </div>
                  </div>
                </div>
              )}

              <div
                className="flex items-center justify-between p-3.5 rounded-xl border gap-3"
                style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    {user.avatarDataUrl ? (
                      <img
                        src={user.avatarDataUrl}
                        alt={user.username || user.name}
                        className="w-12 h-12 rounded-xl object-cover border"
                        style={{ borderColor: 'var(--border-strong)' }}
                      />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-extrabold text-white"
                        style={{ backgroundColor: user.favoriteColor }}
                      >
                        {(user.username || user.name).slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => fileInputRef.current?.click()}
                      title="Profil fotoğrafı yükle"
                      aria-label="Profil fotoğrafı yükle"
                      className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow cursor-pointer disabled:opacity-50"
                    >
                      <Camera className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarSelected}
                      className="hidden"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                      <span>@{user.username}</span>
                      {(user.isPremium || arenaStats?.isPremium) && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-500">
                          <Crown className="w-3 h-3" />
                          Premium
                        </span>
                      )}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {user.email}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        disabled={avatarBusy}
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[10.5px] font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {avatarBusy ? 'Yükleniyor...' : 'Fotoğraf Seç'}
                      </button>
                      {user.avatarDataUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold hover:underline cursor-pointer"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          Kaldır
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono-tabular font-bold shrink-0" style={{ color: 'var(--fav-color)' }}>
                  <Star className="w-4 h-4" fill="currentColor" />
                  <span>{favoriteCount}</span>
                </div>
              </div>

              {firebaseUser && firebaseUser.uid === user.id && !firebaseUser.emailVerified && (
                <div
                  className="rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px]"
                  style={{
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderColor: 'rgba(245, 158, 11, 0.4)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>E-posta adresiniz henüz doğrulanmadı.</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResendVerification}
                    className="font-extrabold text-amber-600 dark:text-amber-400 hover:underline shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    Tekrar Gönder
                  </button>
                </div>
              )}

              {/* Arena & Coupon Profile Stats */}
              <div
                className="rounded-xl border p-3.5 space-y-2.5"
                style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    <Trophy className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                    Arena &amp; Kupon İstatistiklerim
                  </span>
                  {arenaStats?.isPremium && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-500">
                      <Crown className="w-3 h-3" aria-hidden="true" />
                      GoleBak Premium
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular text-xs">
                  <div className="rounded-lg border p-2" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Arena Puanı</div>
                    <div className="font-extrabold text-sm text-red-600 dark:text-red-400">
                      {arenaStats?.arenaPoints ?? user.arenaPoints ?? 0}
                    </div>
                  </div>
                  <div className="rounded-lg border p-2" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Tutan Kupon</div>
                    <div className="font-extrabold text-sm text-emerald-500">
                      {arenaStats?.wonCoupons ?? user.arenaWonCoupons ?? 0}
                    </div>
                  </div>
                  <div className="rounded-lg border p-2" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Yatan Kupon</div>
                    <div className="font-extrabold text-sm text-red-500">
                      {arenaStats?.lostCoupons ?? user.arenaLostCoupons ?? 0}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  <span>
                    <strong className="text-emerald-500">{arenaStats?.wonMatches ?? user.arenaWonMatches ?? 0} maç tuttu</strong>
                    {' · '}
                    <strong className="text-red-500">{arenaStats?.lostMatches ?? user.arenaLostMatches ?? 0} kaybetti</strong>
                  </span>
                  <span>
                    Sadakat: <strong style={{ color: 'var(--text-primary)' }}>{arenaStats?.loyaltyPoints ?? user.loyaltyPoints ?? 0} P</strong>
                  </span>
                </div>
                {myCoupons.length > 0 && (
                  <div className="pt-2 border-t space-y-1 max-h-32 overflow-y-auto" style={{ borderColor: 'var(--border-hairline)' }}>
                    {myCoupons.slice(0, 5).map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded"
                        style={{ backgroundColor: 'var(--bg-surface)' }}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {c.status === 'won' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : c.status === 'lost' ? (
                            <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                          <span className="truncate font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {c.title || `${c.legs.length} maçlık kupon`}
                          </span>
                        </div>
                        <span className="font-mono-tabular font-bold shrink-0" style={{ color: 'var(--text-secondary)' }}>
                          {c.totalOdds.toFixed(2)}x · +{c.pointsAwarded}P
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <AtSign className="w-3.5 h-3.5" />
                  Kullanıcı Adı (Sohbet & Forum)
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Görünen Ad
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Profil Takım Rengi
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFavoriteColor(c)}
                      className="w-7 h-7 rounded-lg cursor-pointer transition-transform active:scale-90"
                      style={{
                        backgroundColor: c,
                        boxShadow: favoriteColor === c ? `0 0 0 2px var(--bg-surface), 0 0 0 4px ${c}` : undefined,
                      }}
                      aria-label={`Renk seç ${c}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                  <Palette className="w-3.5 h-3.5" />
                  Ekran Rengi (Tema)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_OPTIONS.map((t) => {
                    const active = prefs.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onUpdatePrefs({ theme: t.id as ThemeId })}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--bg-elevated)' : 'var(--bg-subtle)',
                          borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border shrink-0"
                          style={{ backgroundColor: t.swatchBg, borderColor: t.swatchAccent }}
                        />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && <div className="text-xs font-semibold text-red-500">{error}</div>}
              {successMsg && (
                <div className="text-xs font-semibold" style={{ color: 'var(--success-text)' }}>
                  {successMsg}
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white cursor-pointer bg-red-600 hover:bg-red-700"
                >
                  <UserCheck className="w-4 h-4" />
                  Kaydet
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold border cursor-pointer"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <LogOut className="w-4 h-4" />
                  Çıkış
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleLogin}
                className="w-full py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white text-[12px] font-black text-red-600 shadow-xs">
                  G
                </span>
                <span>Google ile Giriş Yap</span>
              </button>

              <div className="flex items-center gap-2 text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                <span className="flex-1 h-px" style={{ backgroundColor: 'var(--border-hairline)' }} />
                <span>veya</span>
                <span className="flex-1 h-px" style={{ backgroundColor: 'var(--border-hairline)' }} />
              </div>

              <div
                className="grid grid-cols-2 p-1 rounded-lg"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                {(
                  [
                    { id: 'login', label: 'Giriş Yap' },
                    { id: 'register', label: 'Kayıt Ol' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMode(item.id);
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className="py-2 text-xs font-bold rounded-md cursor-pointer transition-colors"
                    style={{
                      backgroundColor: mode === item.id ? 'var(--bg-surface)' : 'transparent',
                      color: mode === item.id ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {mode === 'register' && (
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <AtSign className="w-3.5 h-3.5" />
                    Kullanıcı Adı
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Örn: TribünKralı1905"
                    className="w-full px-3 py-2.5 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Ad Soyad
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Ahmet Yılmaz"
                    className="w-full px-3 py-2.5 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  E-posta
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@posta.com"
                  className="w-full px-3 py-2.5 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Şifre
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handlePasswordReset}
                      className="text-[11px] font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Şifremi Unuttum
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="w-full px-3 py-2.5 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Takım Rengin
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setFavoriteColor(c)}
                        className="w-7 h-7 rounded-lg cursor-pointer"
                        style={{
                          backgroundColor: c,
                          boxShadow: favoriteColor === c ? `0 0 0 2px var(--bg-surface), 0 0 0 4px ${c}` : undefined,
                        }}
                        aria-label={`Renk seç ${c}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {error && <div className="text-xs font-semibold text-red-500">{error}</div>}
              {successMsg && (
                <div className="text-xs font-semibold" style={{ color: 'var(--success-text)' }}>
                  {successMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-lg text-sm font-bold text-white cursor-pointer disabled:opacity-60 bg-red-600 hover:bg-red-700"
              >
                {busy
                  ? 'İşleniyor...'
                  : mode === 'login'
                    ? 'Giriş Yap'
                    : 'Hesap Oluştur ve Devam Et'}
              </button>
            </form>
          )}

          <div
            className="mt-4 pt-3 border-t flex items-start gap-2 text-[11px] leading-relaxed"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Google veya E-posta/Şifre ile giriş yaptığınızda profiliniz, favorileriniz, ekran tercihleriniz ve kayıtlı kuponlarınız bulut hesabınızla otomatik eşitlenir.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
