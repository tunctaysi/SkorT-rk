import { Globe, Radio, Trophy, ShieldCheck, Layers, Megaphone, HeartHandshake } from 'lucide-react';
import type { Lang } from '../types/match';
import { GOLEBAK_DESCRIPTION_EN, GOLEBAK_DESCRIPTION_TR } from '../utils/i18n';
import { SkorTurkEmblem } from './SkorTurkEmblem';

interface AboutPanelProps {
  lang?: Lang;
  onBack: () => void;
  onOpenAdContact?: (placement: string) => void;
}

export function AboutPanel({ lang = 'tr', onBack, onOpenAdContact }: AboutPanelProps) {
  const isEn = lang === 'en';

  const stats = isEn
    ? [
        { value: '2026', label: 'Founded', Icon: Globe },
        { value: '125+', label: 'Leagues & Cups', Icon: Trophy },
        { value: '5', label: 'Sports Branches', Icon: Layers },
        { value: '24/7', label: 'Live Tracking', Icon: Radio },
      ]
    : [
        { value: '2026', label: 'Kuruluş Yılı', Icon: Globe },
        { value: '125+', label: 'Lig ve Kupa', Icon: Trophy },
        { value: '5', label: 'Spor Branşı', Icon: Layers },
        { value: '7/24', label: 'Canlı Takip', Icon: Radio },
      ];

  return (
    <section className="max-w-4xl mx-auto">
      <div
        className="rounded-2xl border p-6 sm:p-10 space-y-8"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="space-y-4 text-center">
          <div className="inline-flex items-center justify-center gap-3">
            <h1
              className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Gole<span className="text-red-600 dark:text-red-500">Bak</span>
            </h1>
            <SkorTurkEmblem className="w-14 h-8 shrink-0" />
          </div>

          <p
            className="text-base sm:text-lg leading-relaxed max-w-2xl mx-auto font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            {isEn ? GOLEBAK_DESCRIPTION_EN : GOLEBAK_DESCRIPTION_TR}
          </p>
        </div>

        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 py-6 border-y"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {stats.map(({ value, label, Icon }) => (
            <div
              key={label}
              className="rounded-xl border p-4 text-center space-y-1.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <Icon
                className="w-5 h-5 mx-auto text-red-600 dark:text-red-500"
                aria-hidden="true"
              />
              <div
                className="font-display text-3xl font-extrabold tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {value}
              </div>
              <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {label}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div
            className="inline-flex items-center gap-2 text-xs font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
            <span>
              {isEn
                ? 'Next-generation advanced sports tracking platform · 2026'
                : 'Yeni nesil gelişmiş spor takip platformu · 2026'}
            </span>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer transition-colors"
          >
            {isEn ? 'Back to Scores' : 'Skorlara Dön'}
          </button>
        </div>

        {/* Advertising & Support Section */}
        <div
          className="rounded-xl border p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-red-600 dark:text-red-500">
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Advertise & Support GoleBak' : 'Reklam Verin & Destek Olun'}</span>
            </div>
            <p className="text-xs leading-relaxed max-w-xl" style={{ color: 'var(--text-secondary)' }}>
              {isEn
                ? 'Want to reach thousands of sports fans every day or support our independent platform? Get in touch for sponsorship, banner placement, and collaboration opportunities.'
                : 'Her gün binlerce sporsevere ulaşmak veya bağımsız platformumuza destek olmak ister misiniz? Sponsorluk, reklam alanı ve iş birlikleri için bizimle iletişime geçebilirsiniz.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAdContact?.('Hakkında')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 border cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--accent-brand)',
              color: 'var(--accent-brand)',
            }}
          >
            <HeartHandshake className="w-4 h-4" aria-hidden="true" />
            <span>{isEn ? 'Contact Us' : 'İletişime Geç'}</span>
          </button>
        </div>

        {/* Copyright & Data Source */}
        <div
          className="pt-4 border-t text-center text-[11.5px] leading-relaxed"
          style={{
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          {isEn
            ? '© 2026 GoleBak. All rights reserved. Match scores, fixtures, lineups, standings, and statistics are sourced from ESPN.'
            : '© 2026 GoleBak. Tüm telif hakları saklıdır. Canlı skor, fikstür, kadro, puan durumu ve istatistik verileri ESPN kaynaklıdır.'}
        </div>
      </div>
    </section>
  );
}
