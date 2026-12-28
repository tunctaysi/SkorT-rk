import { Phone } from 'lucide-react';
import type { Lang } from '../types/match';

interface SidebarAdBannerProps {
  lang: Lang;
  onContactClick: (placement: string) => void;
}

export function SidebarAdBanner({ lang, onContactClick }: SidebarAdBannerProps) {
  return (
    <div
      className="mt-3 rounded-xl border p-3 text-center space-y-2.5 shadow-sm transition-colors"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <div className="overflow-hidden rounded-lg border shadow-xs" style={{ borderColor: 'var(--border-hairline)' }}>
        <img
          src="/assets/aistudio/Gayrimenkul_Dan__manl____Kurumsal_Banner__6d0c000e.png"
          alt="Gayrimenkul Danışmanlığı Kurumsal Banner"
          className="w-full h-auto object-cover max-h-48"
        />
      </div>

      <div className="flex items-center gap-2">
        <a
          href="tel:05324675808"
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 shadow cursor-pointer transition-transform active:scale-95"
          title="Arayınız: 0532 467 58 08"
        >
          <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{lang === 'en' ? 'Call Now' : 'Arayınız'}</span>
        </a>

        <button
          type="button"
          onClick={() => onContactClick('Yan Panel Reklam Veriniz')}
          className="px-3 py-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
          }}
          title={lang === 'en' ? 'Advertise Here' : 'Reklam Ver'}
        >
          {lang === 'en' ? 'Advertise' : 'Reklam Ver'}
        </button>
      </div>
    </div>
  );
}
