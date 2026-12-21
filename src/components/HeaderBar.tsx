import type { Lang, PublicUser } from '../types/match';
import { UI_TEXT } from '../utils/i18n';
import { User, Ticket } from 'lucide-react';
import { SkorTurkEmblem } from './SkorTurkEmblem';

export type NavTab = 'all' | 'cups' | 'live' | 'coupon' | 'favorites' | 'players' | 'about';

interface HeaderBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  liveCount: number;
  favoriteCount: number;
  lang: Lang;
  user: PublicUser | null;
  onOpenAuth: () => void;
}

export function HeaderBar({
  activeTab,
  onSelectTab,
  liveCount,
  favoriteCount,
  lang,
  user,
  onOpenAuth,
}: HeaderBarProps) {
  const t = UI_TEXT[lang];
  const navItems: Array<{ id: NavTab; label: string; shortLabel?: string; suffix?: number }> = [
    { id: 'all', label: t.navMatches },
    { id: 'cups', label: t.navCups },
    { id: 'live', label: t.navLive, suffix: liveCount },
    { id: 'coupon', label: t.navCoupon, shortLabel: t.navCouponShort },
    { id: 'favorites', label: t.navFavorites, suffix: favoriteCount > 0 ? favoriteCount : undefined },
    { id: 'players', label: t.navPlayers },
    { id: 'about', label: t.navAbout },
  ];

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 h-13 sm:h-14 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('all')}
            className="inline-flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
            style={{ color: 'var(--text-primary)' }}
          >
            <span>
              Skor<span style={{ color: 'var(--accent-brand)' }}>Türk</span>
            </span>
            <SkorTurkEmblem className="w-11 h-6 shrink-0" />
          </button>

          {liveCount > 0 && (
            <button
              type="button"
              onClick={() => onSelectTab('live')}
              className="md:hidden inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-600 text-white text-[11px] font-mono-tabular font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-live-pulse" aria-hidden="true" />
              <span>{liveCount} {t.navLive}</span>
            </button>
          )}
        </div>

        <nav
          className="hidden md:flex items-center gap-3 lg:gap-4 xl:gap-5 text-[13px] xl:text-sm font-semibold overflow-x-auto no-scrollbar"
          aria-label="Ana menü"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const isCoupon = item.id === 'coupon';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className="relative py-1 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
                style={{
                  color: active
                    ? isCoupon
                      ? 'var(--accent-brand)'
                      : 'var(--text-primary)'
                    : isCoupon
                      ? 'var(--accent-brand)'
                      : 'var(--text-muted)',
                }}
              >
                {isCoupon && <Ticket className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                {item.shortLabel ? (
                  <>
                    <span className="hidden xl:inline">{item.label}</span>
                    <span className="xl:hidden">{item.shortLabel}</span>
                  </>
                ) : (
                  <span>{item.label}</span>
                )}
                {item.suffix !== undefined && (
                  <span
                    className={`ml-1 font-mono-tabular text-[11px] font-extrabold ${
                      item.id === 'live' && liveCount > 0
                        ? 'inline-flex items-center justify-center min-w-[19px] h-[19px] px-1 rounded bg-red-600 text-white'
                        : ''
                    }`}
                    style={
                      item.id === 'live' && liveCount > 0
                        ? undefined
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {item.suffix}
                  </span>
                )}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-[15px] h-[2px]"
                    style={{ backgroundColor: 'var(--accent-brand)' }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenAuth}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          style={
            user
              ? {
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }
              : {
                  backgroundColor: 'var(--accent-brand)',
                  borderColor: 'transparent',
                  color: '#FFFFFF',
                }
          }
        >
          {user ? (
            <>
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: user.favoriteColor }}
                aria-hidden="true"
              />
              <span className="max-w-[92px] sm:max-w-[120px] truncate">{user.name}</span>
            </>
          ) : (
            <>
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.login}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
