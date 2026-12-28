import { useEffect } from 'react';
import {
  X,
  Download,
  Share,
  PlusSquare,
  CheckCircle2,
  MoreVertical,
  ExternalLink,
  Smartphone,
  Zap,
  Bell,
} from 'lucide-react';
import type { Lang } from '../types/match';

interface PWAInstallModalProps {
  lang: Lang;
  isInstallable: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isIOSChrome: boolean;
  isInAppBrowser: boolean;
  onTriggerNativeInstall: () => Promise<void>;
  onClose: () => void;
}

export function PWAInstallModal({
  lang,
  isInstallable,
  isIOS,
  isAndroid,
  isIOSChrome,
  isInAppBrowser,
  onTriggerNativeInstall,
  onClose,
}: PWAInstallModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isEn = lang === 'en';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Add GoleBak to Home Screen' : 'GoleBak’ı Ana Ekrana Ekle'}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="GoleBak"
              className="w-11 h-11 rounded-xl border border-white/10 shadow-md shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'Install GoleBak' : 'GoleBak’ı Ana Ekrana İndir'}
              </h2>
              <p className="text-[11.5px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                {isEn ? 'Opens fullscreen like a native app' : 'Tam ekran, hızlı ve uygulama gibi çalışır'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border cursor-pointer shrink-0"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label={isEn ? 'Close' : 'Kapat'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Benefits strip */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { Icon: Smartphone, label: isEn ? 'Fullscreen' : 'Tam Ekran' },
              { Icon: Zap, label: isEn ? 'Instant Launch' : 'Hızlı Açılış' },
              { Icon: Bell, label: isEn ? 'Goal Alerts' : 'Gol Bildirimi' },
            ].map(({ Icon, label }) => (
              <div
                key={label}
                className="rounded-xl border px-2 py-2.5 flex flex-col items-center gap-1.5 text-center"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <Icon className="w-4 h-4 text-red-500" aria-hidden="true" />
                <span className="text-[11px] font-bold" style={{ color: 'var(--text-primary)' }}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Native 1-tap install button (Android Chrome / Edge / Desktop Chromium) */}
          {isInstallable && (
            <button
              type="button"
              onClick={onTriggerNativeInstall}
              className="w-full py-3.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Add to Home Screen Now' : 'Tek Dokunuşla Ana Ekrana Ekle'}</span>
            </button>
          )}

          {/* In-app browser warning */}
          {isInAppBrowser && (
            <div
              className="rounded-xl border p-3 flex items-start gap-2.5 text-xs"
              style={{
                backgroundColor: 'rgba(245, 158, 11, 0.12)',
                borderColor: 'rgba(245, 158, 11, 0.4)',
                color: 'var(--text-primary)',
              }}
            >
              <ExternalLink className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                {isEn
                  ? `You're inside an in-app browser. Tap the menu icon and choose "Open in ${isIOS ? 'Safari' : 'Chrome'}" to install.`
                  : `Uygulama içi tarayıcıdasınız. Kısayol eklemek için sağ üst/alt menüden "${isIOS ? 'Safari’de Aç' : 'Chrome’da Aç'}" seçeneğine dokunun.`}
              </p>
            </div>
          )}

          {/* iOS Guide */}
          {isIOS && (
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {isEn ? 'iPhone / iPad Steps' : 'iPhone / iPad Kurulum Adımları'}
              </div>
              <ol className="space-y-2.5">
                <li
                  className="rounded-xl border p-3 flex items-start gap-3"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {isEn ? (
                      <>
                        Tap the <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 text-blue-500" /> Share</strong>{' '}
                        button in {isIOSChrome ? 'the top-right bar' : 'Safari’s bottom bar'}.
                      </>
                    ) : (
                      <>
                        {isIOSChrome ? 'Sağ üst çubuktaki' : 'Safari alt çubuğundaki'}{' '}
                        <strong className="inline-flex items-center gap-1">
                          <Share className="w-3.5 h-3.5 text-blue-500" /> Paylaş
                        </strong>{' '}
                        simgesine dokun.
                      </>
                    )}
                  </div>
                </li>
                <li
                  className="rounded-xl border p-3 flex items-start gap-3"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {isEn ? (
                      <>
                        Scroll down and tap{' '}
                        <strong className="inline-flex items-center gap-1">
                          <PlusSquare className="w-3.5 h-3.5 text-emerald-500" /> Add to Home Screen
                        </strong>
                        .
                      </>
                    ) : (
                      <>
                        Açılan menüyü aşağı kaydırıp{' '}
                        <strong className="inline-flex items-center gap-1">
                          <PlusSquare className="w-3.5 h-3.5 text-emerald-500" /> Ana Ekrana Ekle
                        </strong>{' '}
                        seçeneğine dokun.
                      </>
                    )}
                  </div>
                </li>
                <li
                  className="rounded-xl border p-3 flex items-start gap-3"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {isEn ? (
                      <>
                        Tap <strong className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Add</strong>{' '}
                        in the top-right corner. GoleBak will appear on your home screen!
                      </>
                    ) : (
                      <>
                        Sağ üstteki{' '}
                        <strong className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Ekle
                        </strong>{' '}
                        butonuna dokun. GoleBak ana ekranına uygulama gibi eklenecek!
                      </>
                    )}
                  </div>
                </li>
              </ol>
            </div>
          )}

          {/* Android manual fallback (when native prompt isn't available yet) */}
          {!isInstallable && isAndroid && (
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {isEn ? 'Android Steps' : 'Android Kurulum Adımları'}
              </div>
              <ol className="space-y-2.5">
                <li
                  className="rounded-xl border p-3 flex items-start gap-3"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {isEn ? (
                      <>
                        Tap the browser menu{' '}
                        <strong className="inline-flex items-center gap-0.5">
                          <MoreVertical className="w-3.5 h-3.5" />
                        </strong>{' '}
                        in the top-right corner.
                      </>
                    ) : (
                      <>
                        Tarayıcının sağ üstündeki{' '}
                        <strong className="inline-flex items-center gap-0.5">
                          <MoreVertical className="w-3.5 h-3.5" /> menü
                        </strong>{' '}
                        simgesine dokun.
                      </>
                    )}
                  </div>
                </li>
                <li
                  className="rounded-xl border p-3 flex items-start gap-3"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {isEn ? (
                      <>
                        Select <strong>&ldquo;Install app&rdquo;</strong> or <strong>&ldquo;Add to Home screen&rdquo;</strong>.
                      </>
                    ) : (
                      <>
                        <strong>&ldquo;Uygulamayı yükle&rdquo;</strong> veya <strong>&ldquo;Ana ekrana ekle&rdquo;</strong>{' '}
                        seçeneğine dokun.
                      </>
                    )}
                  </div>
                </li>
                <li
                  className="rounded-xl border p-3 flex items-start gap-3"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {isEn ? (
                      <>Confirm by tapping <strong>&ldquo;Install&rdquo;</strong>. Done!</>
                    ) : (
                      <>Onaylayıp <strong>&ldquo;Yükle&rdquo;</strong> butonuna dokun — kısayol ana ekranına eklensin!</>
                    )}
                  </div>
                </li>
              </ol>
            </div>
          )}

          {/* Desktop fallback */}
          {!isInstallable && !isIOS && !isAndroid && (
            <div
              className="rounded-xl border p-3.5 text-xs leading-relaxed space-y-1.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="font-extrabold">
                {isEn ? 'Desktop Browser Installation' : 'Tarayıcıdan Yükleme'}
              </div>
              <p style={{ color: 'var(--text-secondary)' }}>
                {isEn
                  ? 'Click the install icon in your browser address bar, or open the browser menu and select "Install GoleBak".'
                  : 'Chrome veya Edge adres çubuğunun sağındaki yükle simgesine tıklayarak ya da tarayıcı menüsünden "GoleBak’ı Yükle" seçeneğiyle masaüstüne ekleyebilirsiniz.'}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-5 py-3 border-t flex justify-end shrink-0 pb-safe"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg border text-xs font-extrabold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {isEn ? 'Close' : 'Kapat'}
          </button>
        </div>
      </div>
    </div>
  );
}
