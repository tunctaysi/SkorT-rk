import { useState } from 'react';
import { Megaphone, X, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../types/match';
import { UI_TEXT } from '../utils/i18n';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface AdSlotCardProps {
  variant: 'sidebar' | 'banner' | 'top';
  lang: Lang;
  onContact: (placement: string) => void;
}

export function AdSlotCard({ variant, lang, onContact }: AdSlotCardProps) {
  const t = UI_TEXT[lang];
  const placement =
    variant === 'sidebar'
      ? 'Yan Panel (Sidebar)'
      : variant === 'top'
        ? 'Üst Vitrin Banner'
        : 'Maç Akışı Banner';

  if (variant === 'sidebar') {
    return (
      <div
        className="mt-3 rounded-xl border-2 border-dashed p-4 text-center space-y-2.5 cursor-pointer transition-opacity hover:opacity-95"
        style={{
          backgroundColor: 'var(--accent-brand-soft)',
          borderColor: 'var(--accent-brand)',
        }}
        onClick={() => onContact(placement)}
      >
        <div
          className="text-[10px] font-extrabold tracking-wider uppercase"
          style={{ color: 'var(--accent-brand)' }}
        >
          {t.adSlotLabel}
        </div>
        <div className="flex justify-center">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--accent-brand)' }}
          >
            <Megaphone className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="text-xs font-extrabold leading-snug" style={{ color: 'var(--text-primary)' }}>
          {t.adTitle}
        </div>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {t.adSubtitle}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onContact(placement);
          }}
          className="w-full py-2.5 px-3 rounded-lg text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--accent-brand)' }}
        >
          {t.adCta}
        </button>
      </div>
    );
  }

  const isTop = variant === 'top';
  return (
    <div
      className={`rounded-xl border-2 border-dashed px-4 ${
        isTop ? 'py-4' : 'py-3.5'
      } flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-opacity hover:opacity-95`}
      style={{
        backgroundColor: isTop ? 'var(--accent-brand-soft)' : 'var(--bg-surface)',
        borderColor: isTop ? 'var(--accent-brand)' : 'var(--border-strong)',
      }}
      onClick={() => onContact(placement)}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            backgroundColor: isTop ? 'var(--bg-surface)' : 'var(--bg-elevated)',
            color: 'var(--accent-brand)',
          }}
        >
          <Megaphone className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
            {t.adTitle}
          </div>
          <div className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t.adSlotLabel} · {t.adSubtitle}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onContact(placement);
        }}
        className="w-full sm:w-auto px-4 py-2.5 rounded-lg text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
        style={{ backgroundColor: 'var(--accent-brand)' }}
      >
        {t.adCta}
      </button>
    </div>
  );
}

interface AdContactModalProps {
  defaultPlacement: string;
  lang: Lang;
  onClose: () => void;
}

export function AdContactModal({ defaultPlacement, lang, onClose }: AdContactModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [placement, setPlacement] = useState(defaultPlacement);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/ad-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, placement, message }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? (lang === 'en' ? 'Could not send request.' : 'Talep gönderilemedi.'));
        return;
      }

      await addDoc(collection(db, 'adInquiries'), {
        name,
        email,
        placement,
        message,
        createdAt: serverTimestamp(),
      }).catch(() => {});

      setSubmitted(true);
    } catch {
      setError(lang === 'en' ? 'Connection error.' : 'Bağlantı hatası oluştu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Advertising Inquiry' : 'Reklam ve İletişim'}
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
            {lang === 'en' ? 'Advertise on GoleBak' : 'GoleBak Reklam & İletişim'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {submitted ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500" />
              <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {lang === 'en' ? 'Request Received' : 'Talebiniz Alındı'}
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {lang === 'en'
                  ? 'Thank you for reaching out. We will get back to you via email shortly.'
                  : 'İletişime geçtiğiniz için teşekkürler. En kısa sürede e-posta adresinizden dönüş yapacağız.'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-brand)' }}
              >
                {lang === 'en' ? 'Close' : 'Kapat'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'en' ? 'Name / Company' : 'Ad Soyad / Firma'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'en' ? 'Email' : 'E-posta'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'en' ? 'Ad Placement' : 'Reklam Alanı'}
                </label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="Yan Panel (Sidebar)">{lang === 'en' ? 'Sidebar' : 'Yan Panel (Sidebar)'}</option>
                  <option value="Maç Akışı Banner">{lang === 'en' ? 'Match Feed Banner' : 'Maç Akışı Banner'}</option>
                  <option value="Maç Detay İçi">{lang === 'en' ? 'Inside Match Detail' : 'Maç Detay İçi'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'en' ? 'Message' : 'Mesajınız'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={lang === 'en' ? 'Tell us about your campaign...' : 'Kampanya veya iş birliği detaylarınızı yazın...'}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {error && <div className="text-xs font-semibold text-red-500">{error}</div>}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-lg text-sm font-bold text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent-brand)' }}
              >
                {busy ? '...' : lang === 'en' ? 'Send Inquiry' : 'Mesajı Gönder'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
