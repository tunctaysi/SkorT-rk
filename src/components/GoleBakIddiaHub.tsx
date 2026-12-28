import { useState } from 'react';
import { Ticket, Swords, ArrowRight } from 'lucide-react';
import type { Lang, MatchSummaryCard, PublicUser, SportKey } from '../types/match';
import { SmartCouponPanel } from './SmartCouponPanel';
import { ArenaTab } from './ArenaTab';

interface GoleBakIddiaHubProps {
  matches: MatchSummaryCard[];
  sport: SportKey;
  date: string;
  lang: Lang;
  loading: boolean;
  user: PublicUser | null;
  onChangeDate: (dateStr: string) => void;
  onSwitchToSoccerToday: () => void;
  onSelectMatch: (matchId: string) => void;
  onOpenAuth: () => void;
  onUserStatsUpdate: (patch: Partial<PublicUser>) => void;
}

export function GoleBakIddiaHub({
  matches,
  sport,
  date,
  lang,
  loading,
  user,
  onChangeDate,
  onSwitchToSoccerToday,
  onSelectMatch,
  onOpenAuth,
  onUserStatsUpdate,
}: GoleBakIddiaHubProps) {
  const [subTab, setSubTab] = useState<'bulletin' | 'arena'>('bulletin');
  const isEn = lang === 'en';

  return (
    <div className="space-y-4">
      {/* İddia Sub-Navigation Tabs: Only Kupon Yap & Arena */}
      <div
        className="rounded-2xl border p-2 flex flex-wrap items-center gap-2 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <button
          type="button"
          onClick={() => setSubTab('bulletin')}
          className="flex-1 min-w-[140px] px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          style={{
            backgroundColor: subTab === 'bulletin' ? 'var(--accent-brand)' : 'var(--bg-subtle)',
            color: subTab === 'bulletin' ? '#FFFFFF' : 'var(--text-secondary)',
          }}
        >
          <Ticket className="w-4 h-4 shrink-0 text-white" aria-hidden="true" />
          <span>{isEn ? 'Coupon' : 'Kupon Yap'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-white opacity-85 ml-1" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setSubTab('arena')}
          className="flex-1 min-w-[140px] px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          style={{
            backgroundColor: subTab === 'arena' ? 'var(--accent-brand)' : 'var(--bg-subtle)',
            color: subTab === 'arena' ? '#FFFFFF' : 'var(--text-secondary)',
          }}
        >
          <Swords className="w-4 h-4 shrink-0 text-white" aria-hidden="true" />
          <span>{isEn ? 'Arena' : 'Arena'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-white opacity-85 ml-1" aria-hidden="true" />
        </button>
      </div>

      {/* Sub-Tab Content */}
      {subTab === 'bulletin' ? (
        <SmartCouponPanel
          matches={matches}
          sport={sport}
          date={date}
          lang={lang}
          loading={loading}
          onChangeDate={onChangeDate}
          onSwitchToSoccerToday={onSwitchToSoccerToday}
          onSelectMatch={onSelectMatch}
        />
      ) : (
        <ArenaTab
          matches={matches}
          user={user}
          onOpenAuth={onOpenAuth}
          onUserStatsUpdate={onUserStatsUpdate}
        />
      )}
    </div>
  );
}
