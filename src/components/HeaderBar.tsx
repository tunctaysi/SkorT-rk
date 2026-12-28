import { useState, useRef, useEffect } from 'react';
import type { Lang, PublicUser } from '../types/match';
import type { NotificationSupportStatus } from '../utils/notifications';
import { UI_TEXT } from '../utils/i18n';
import {
  User,
  Crown,
  LayoutList,
  Trophy,
  Radio,
  Newspaper,
  Star,
  Users,
  Info,
  Bell,
  BellRing,
  BellOff,
  Settings,
  ThumbsUp,
  FolderTree,
  ChevronDown,
  Download,
} from 'lucide-react';
import { SkorTurkEmblem } from './SkorTurkEmblem';

export type NavTab =
  | 'all'
  | 'cups'
  | 'standings'
  | 'live'
  | 'arena'
  | 'coupon'
  | 'leaderboard'
  | 'news'
  | 'favorites'
  | 'players'
  | 'about';

interface HeaderBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  liveCount: number;
  favoriteCount: number;
  lang: Lang;
  user: PublicUser | null;
  showBettingBulletin?: boolean;
  notifStatus: NotificationSupportStatus;
  onRequestNotifications: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onInstallPwa?: () => void;
  isPwaInstalled?: boolean;
}

export function HeaderBar({
  activeTab,
  onSelectTab,
  liveCount,
  favoriteCount,
  lang,
  user,
  showBettingBulletin = true,
  notifStatus,
  onRequestNotifications,
  onOpenSettings,
  onOpenAuth,
  onInstallPwa,
  isPwaInstalled = false,
}: HeaderBarProps) {
  const t = UI_TEXT[lang];
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isCouponActive = activeTab === 'coupon';

  const folderItems = [
    { id: 'all' as NavTab, label: t.navMatches, Icon: LayoutList },
    { id: 'cups' as NavTab, label: t.navCups, Icon: Trophy, iconClass: 'text-amber-500' },
    { id: 'live' as NavTab, label: t.navLive, Icon: Radio, iconClass: 'text-red-500', suffix: liveCount },
    { id: 'favorites' as NavTab, label: t.navFavorites, Icon: Star, iconClass: 'text-amber-400', suffix: favoriteCount > 0 ? favoriteCount : undefined },
    { id: 'leaderboard' as NavTab, label: t.navLeaderboard, Icon: Crown, iconClass: 'text-amber-500' },
    { id: 'news' as NavTab, label: t.navNews, Icon: Newspaper },
    { id: 'players' as NavTab, label: t.navPlayers, Icon: Users },
    { id: 'about' as NavTab, label: t.navAbout, Icon: Info },
  ];

  const isFolderTabActive = ['all', 'cups', 'live', 'favorites', 'leaderboard', 'news', 'players', 'about'].includes(activeTab);

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 h-13 sm:h-14 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => window.location.reload()}
            title="Sayfayı yenile"
            aria-label="GoleBak - Sayfayı yenile"
            className="inline-flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
            style={{ color: 'var(--text-primary)' }}
          >
            {isCouponActive ? (
              <span>
                Gole<span className="text-red-600 dark:text-red-500">Bak</span> <span className="text-[#84CC16]">İddia</span>
              </span>
            ) : (
              <span>
                Gole<span className="text-red-600 dark:text-red-500">Bak</span>
              </span>
            )}
            <SkorTurkEmblem className="w-10 h-6 shrink-0" />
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
          className="hidden md:flex items-center gap-3 lg:gap-4 text-[12.5px] font-semibold"
          aria-label="Ana menü"
        >
          {/* Futbol Merkezi Folder Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="relative py-1 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded px-3 py-1.5 rounded-xl border"
              style={{
                backgroundColor: isFolderTabActive ? 'var(--bg-elevated)' : 'var(--bg-subtle)',
                borderColor: isFolderTabActive ? 'var(--accent-brand)' : 'var(--border-hairline)',
                color: isFolderTabActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <FolderTree className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
              <span>{lang === 'en' ? 'Football Center' : 'Futbol Merkezi'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            {dropdownOpen && (
              <div
                className="absolute left-0 mt-2 w-56 rounded-2xl border shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                {folderItems.map((item) => {
                  const active = activeTab === item.id;
                  const ItemIcon = item.Icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        setDropdownOpen(false);
                      }}
                      className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer text-left hover:bg-black/5 dark:hover:bg-white/5"
                      style={{
                        color: active ? 'var(--accent-brand)' : 'var(--text-primary)',
                        backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon className={`w-4 h-4 shrink-0 ${item.iconClass ?? ''}`} aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.suffix !== undefined && (
                        <span
                          className={`font-mono-tabular text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                            item.id === 'live' && liveCount > 0
                              ? 'bg-red-600 text-white'
                              : ''
                          }`}
                          style={
                            item.id === 'live' && liveCount > 0
                              ? undefined
                              : { color: 'var(--text-muted)', backgroundColor: 'var(--bg-subtle)' }
                          }
                        >
                          {item.suffix}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* GoleBak İddia Tab */}
          {showBettingBulletin && (
            <button
              type="button"
              onClick={() => onSelectTab('coupon')}
              className="relative py-1.5 px-3 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 font-extrabold"
              style={{
                backgroundColor: isCouponActive ? 'rgba(132, 204, 22, 0.15)' : 'var(--bg-subtle)',
                borderColor: isCouponActive ? '#84CC16' : 'var(--border-hairline)',
                color: isCouponActive ? '#84CC16' : 'var(--text-primary)',
              }}
            >
              <ThumbsUp className="w-4 h-4 shrink-0 text-[#84CC16]" aria-hidden="true" />
              <span>{t.navCoupon}</span>
            </button>
          )}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRequestNotifications}
            title={
              notifStatus === 'granted'
                ? 'Bildirimler açık'
                : notifStatus === 'denied'
                  ? 'Bildirim izni tarayıcıda engellendi'
                  : 'Gol bildirimlerini aç'
            }
            aria-label="Bildirimler"
            className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border cursor-pointer transition-colors"
            style={{
              backgroundColor:
                notifStatus === 'granted' ? 'rgba(22,163,74,0.12)' : 'var(--bg-subtle)',
              borderColor:
                notifStatus === 'granted' ? 'rgba(22,163,74,0.45)' : 'var(--border-hairline)',
              color:
                notifStatus === 'granted'
                  ? '#16A34A'
                  : notifStatus === 'denied'
                    ? '#DC2626'
                    : 'var(--text-secondary)',
            }}
          >
            {notifStatus === 'granted' ? (
              <BellRing className="w-4 h-4" aria-hidden="true" />
            ) : notifStatus === 'denied' ? (
              <BellOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Bell className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {!isPwaInstalled && onInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              title={lang === 'en' ? 'Add to Home Screen' : 'Ana Ekrana İndir (Uygulama)'}
              aria-label={lang === 'en' ? 'Add to Home Screen' : 'Ana Ekrana İndir'}
              className="inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-9 sm:h-9 md:w-auto md:h-auto md:px-2.5 md:py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors shrink-0"
              style={{
                backgroundColor: 'rgba(132, 204, 22, 0.14)',
                borderColor: 'rgba(132, 204, 22, 0.5)',
                color: '#84CC16',
              }}
            >
              <Download className="w-4 h-4 md:w-3.5 md:h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{lang === 'en' ? 'Install App' : 'Ana Ekrana İndir'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            title="Ayarlar"
            aria-label="Ayarlar"
            className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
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
                {user.avatarDataUrl ? (
                  <img
                    src={user.avatarDataUrl}
                    alt={user.username || user.name}
                    className="w-5 h-5 rounded-full object-cover shrink-0 border border-black/10"
                  />
                ) : (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: user.favoriteColor }}
                    aria-hidden="true"
                  />
                )}
                <span className="max-w-[82px] sm:max-w-[110px] truncate">{user.username || user.name}</span>
                {user.isPremium && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />}
              </>
            ) : (
              <>
                <User className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.login}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
