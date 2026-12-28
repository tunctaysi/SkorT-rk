import { useEffect } from 'react';
import {
  X,
  Settings,
  Globe,
  Type,
  Palette,
  Volume2,
  VolumeX,
  Bell,
  BellRing,
  BellOff,
  Languages,
  Sun,
  Ticket,
  Download,
} from 'lucide-react';
import type { FontFamilyId, OddsCountryCode, ThemeId, UserPreferences } from '../types/match';
import { FONT_OPTIONS, ODDS_COUNTRY_OPTIONS, THEME_OPTIONS } from '../utils/formatters';
import type { NotificationSupportStatus } from '../utils/notifications';

interface SettingsModalProps {
  prefs: UserPreferences;
  notifStatus: NotificationSupportStatus;
  isPwaInstalled?: boolean;
  onInstallPwa?: () => void;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onRequestNotifications: () => void;
  onClose: () => void;
}

export function SettingsModal({
  prefs,
  notifStatus,
  isPwaInstalled = false,
  onInstallPwa,
  onUpdatePrefs,
  onRequestNotifications,
  onClose,
}: SettingsModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeOddsCountry: OddsCountryCode = prefs.oddsCountry ?? 'tr';
  const activeFont: FontFamilyId = prefs.fontFamily ?? 'jakarta';
  const bulletinEnabled = prefs.showBettingBulletin !== false;
  const brightness = prefs.brightness ?? 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pt-safe pb-safe bg-black/65 backdrop-blur-xs overflow-hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ayarlar"
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between shrink-0"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-red-600 dark:text-red-500" aria-hidden="true" />
            <h2 className="text-base font-extrabold" style={{ color: 'var(--text-primary)' }}>
              Ayarlar
            </h2>
          </div>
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

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Betting Bulletin On/Off Switch */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onUpdatePrefs({ showBettingBulletin: !bulletinEnabled })}
              className="w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left cursor-pointer transition-colors"
              style={{
                backgroundColor: bulletinEnabled ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                borderColor: bulletinEnabled ? 'var(--accent-brand)' : 'var(--border-hairline)',
              }}
              role="switch"
              aria-checked={bulletinEnabled}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Ticket
                  className="w-4 h-4 shrink-0"
                  style={{ color: bulletinEnabled ? 'var(--accent-brand)' : 'var(--text-muted)' }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    İddia Bülteni
                  </div>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    Kapatıldığında oranlar, tahminler, Arena ve Bana Kupon Yap bölümü gizlenir.
                  </div>
                </div>
              </div>
              <span
                className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
                style={{
                  backgroundColor: bulletinEnabled ? 'var(--accent-brand)' : 'var(--border-strong)',
                }}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    bulletinEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Odds Country Selection (only when bulletin is ON) */}
          {bulletinEnabled && (
            <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    İddia oranları hangi ülkeye göre belirlensin?
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Seçtiğiniz ülkenin oran gösterim biçimi tüm maçlarda ve Arena&apos;da uygulanır.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ODDS_COUNTRY_OPTIONS.map((opt) => {
                  const active = activeOddsCountry === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onUpdatePrefs({ oddsCountry: opt.code })}
                      className="rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                        borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate" style={{ color: 'var(--text-primary)' }}>
                          {opt.country}
                        </div>
                        <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                          {opt.formatLabel}
                        </div>
                      </div>
                      <span
                        className="font-mono-tabular text-xs font-extrabold shrink-0"
                        style={{ color: active ? 'var(--accent-brand)' : 'var(--text-secondary)' }}
                      >
                        {opt.example}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen Brightness Control */}
          <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Ekran Parlaklığı
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Göz yorgunluğunu azaltmak için ekran parlaklığını ayarlayın.
                  </p>
                </div>
              </div>
              <span className="font-mono-tabular text-xs font-extrabold text-red-600 dark:text-red-400">
                %{brightness}
              </span>
            </div>
            <input
              type="range"
              min={70}
              max={120}
              step={5}
              value={brightness}
              onChange={(e) => onUpdatePrefs({ brightness: Number(e.target.value) })}
              className="w-full accent-red-600 cursor-pointer"
              aria-label="Ekran parlaklığı"
            />
            <div className="flex items-center gap-2">
              {[
                { val: 80, label: 'Gece (%80)' },
                { val: 100, label: 'Normal (%100)' },
                { val: 115, label: 'Parlak (%115)' },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => onUpdatePrefs({ brightness: preset.val })}
                  className="flex-1 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: brightness === preset.val ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                    borderColor: brightness === preset.val ? 'var(--accent-brand)' : 'var(--border-hairline)',
                    color: brightness === preset.val ? 'var(--accent-brand)' : 'var(--text-secondary)',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Selection */}
          <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  Yazı fontu nasıl olsun?
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Tercih ettiğiniz yazı tipi tüm platform genelinde anında güncellenir.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {FONT_OPTIONS.map((f) => {
                const active = activeFont === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ fontFamily: f.id })}
                    className="rounded-xl border px-3.5 py-2.5 text-left cursor-pointer transition-colors space-y-1"
                    style={{
                      backgroundColor: active ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                      borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                    }}
                  >
                    <div
                      className="text-xs font-extrabold"
                      style={{ color: 'var(--text-primary)', fontFamily: f.familyCss }}
                    >
                      {f.label}
                    </div>
                    <div
                      className="text-sm font-bold opacity-85"
                      style={{
                        color: active ? 'var(--accent-brand)' : 'var(--text-secondary)',
                        fontFamily: f.familyCss,
                      }}
                    >
                      {f.sample}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Selection */}
          <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
              <h3 className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Ekran Teması
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((th) => {
                const active = prefs.theme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ theme: th.id as ThemeId })}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--bg-elevated)' : 'var(--bg-subtle)',
                      borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border shrink-0"
                      style={{ backgroundColor: th.swatchBg, borderColor: th.swatchAccent }}
                    />
                    <span>{th.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language, Sound & Notifications */}
          <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                <Languages className="w-4 h-4 text-red-500" aria-hidden="true" />
                <span>Dil</span>
              </div>
              <div className="inline-flex rounded-lg border p-0.5 text-[11px] font-bold" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}>
                {(['tr', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onUpdatePrefs({ lang: code })}
                    className="px-2.5 py-1 rounded-md cursor-pointer uppercase"
                    style={{
                      backgroundColor: prefs.lang === code ? 'var(--accent-brand)' : 'transparent',
                      color: prefs.lang === code ? '#FFFFFF' : 'var(--text-muted)',
                    }}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ soundEnabled: !prefs.soundEnabled })}
              className="w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                {prefs.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                )}
                <span>Gol &amp; Tehlike Sesi</span>
              </div>
              <span
                className="text-xs font-extrabold"
                style={{ color: prefs.soundEnabled ? '#16A34A' : 'var(--text-muted)' }}
              >
                {prefs.soundEnabled ? 'Açık' : 'Kapalı'}
              </span>
            </button>

            <button
              type="button"
              onClick={onRequestNotifications}
              className="w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-left" style={{ color: 'var(--text-primary)' }}>
                {notifStatus === 'granted' ? (
                  <BellRing className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                ) : notifStatus === 'denied' ? (
                  <BellOff className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                ) : (
                  <Bell className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <div>Favori Maç Gol Bildirimleri</div>
                  <div className="text-[10.5px] font-normal" style={{ color: 'var(--text-muted)' }}>
                    Yalnızca favoriye eklediğiniz maçlarda gol olunca bildirim gelir.
                  </div>
                </div>
              </div>
              <span
                className="text-xs font-extrabold shrink-0"
                style={{
                  color:
                    notifStatus === 'granted'
                      ? '#16A34A'
                      : notifStatus === 'denied'
                        ? '#DC2626'
                        : 'var(--accent-brand)',
                }}
              >
                {notifStatus === 'granted' ? 'Açık' : notifStatus === 'denied' ? 'Engelli' : 'İzin Ver'}
              </span>
            </button>

            {!isPwaInstalled && onInstallPwa && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInstallPwa();
                }}
                className="w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer"
                style={{
                  backgroundColor: 'rgba(132, 204, 22, 0.1)',
                  borderColor: 'rgba(132, 204, 22, 0.45)',
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-left" style={{ color: 'var(--text-primary)' }}>
                  <Download className="w-4 h-4 text-[#84CC16] shrink-0" aria-hidden="true" />
                  <div>
                    <div>Ana Ekrana İndir (iOS / Android)</div>
                    <div className="text-[10.5px] font-normal" style={{ color: 'var(--text-muted)' }}>
                      Telefonuna uygulama kısayolu ekle, tam ekran kullan.
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold shrink-0 text-[#84CC16]">
                  Ekle
                </span>
              </button>
            )}
          </div>
        </div>

        <div
          className="px-5 py-3 border-t flex justify-end shrink-0"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}
