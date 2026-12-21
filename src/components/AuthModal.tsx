import { useState } from 'react';
import { X, LogOut, UserCheck, Star, Palette } from 'lucide-react';
import type { PublicUser, ThemeId, UserPreferences } from '../types/match';
import {
  loginLocalUser,
  logoutLocalUser,
  registerLocalUser,
  updateLocalUserProfile,
} from '../utils/localAuth';
import { THEME_OPTIONS } from '../utils/formatters';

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
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [favoriteColor, setFavoriteColor] = useState(user?.favoriteColor ?? '#DC2626');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await registerLocalUser({ name, email, password, favoriteColor });
        if (res.error || !res.user) {
          setError(res.error ?? 'Kayıt işlemi başarısız oldu.');
          return;
        }
        onAuthChange(res.user);
        onClose();
      } else {
        const res = await loginLocalUser({ email, password });
        if (res.error || !res.user) {
          setError(res.error ?? 'Giriş yapılamadı.');
          return;
        }
        onAuthChange(res.user);
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const updated = updateLocalUserProfile(user.id, { name, favoriteColor });
    if (updated) {
      onAuthChange(updated);
      setSuccessMsg('Profil ayarları kaydedildi.');
    }
  };

  const handleLogout = () => {
    logoutLocalUser();
    onAuthChange(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="SkorTürk Üyelik"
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
            {user ? 'Üyelik & Tercihler' : mode === 'login' ? 'SkorTürk Giriş' : 'Hesap Oluştur'}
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

        <div className="p-5">
          {user ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div
                className="flex items-center justify-between p-3.5 rounded-xl border"
                style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-extrabold text-white shrink-0"
                    style={{ backgroundColor: user.favoriteColor }}
                  >
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      {user.name}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {user.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono-tabular font-bold shrink-0" style={{ color: 'var(--fav-color)' }}>
                  <Star className="w-4 h-4" fill="currentColor" />
                  <span>{favoriteCount}</span>
                </div>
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

              {successMsg && (
                <div className="text-xs font-semibold" style={{ color: 'var(--success-text)' }}>
                  {successMsg}
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-brand)' }}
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
              <div
                className="grid grid-cols-2 p-1 rounded-lg"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="py-2 text-xs font-bold rounded-md cursor-pointer transition-colors"
                  style={{
                    backgroundColor: mode === 'login' ? 'var(--bg-surface)' : 'transparent',
                    color: mode === 'login' ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="py-2 text-xs font-bold rounded-md cursor-pointer transition-colors"
                  style={{
                    backgroundColor: mode === 'register' ? 'var(--bg-surface)' : 'transparent',
                    color: mode === 'register' ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  Kayıt Ol
                </button>
              </div>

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
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Şifre
                </label>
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

              {error && (
                <div className="text-xs font-semibold text-red-500">{error}</div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-lg text-sm font-bold text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent-brand)' }}
              >
                {busy
                  ? 'İşleniyor...'
                  : mode === 'login'
                    ? 'Giriş Yap'
                    : 'Hesap Oluştur ve Devam Et'}
              </button>
            </form>
          )}

          <p
            className="mt-4 pt-3 border-t text-[11px] leading-relaxed"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            Üyelik bilgileri (şifreniz tuzlanmış SHA-256 özeti olarak) ve favori maçlarınız bu cihazın tarayıcısında yerel olarak saklanır.
          </p>
        </div>
      </div>
    </div>
  );
}
