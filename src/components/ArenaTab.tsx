import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Swords,
  Crown,
  Trophy,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import type {
  ArenaCoupon,
  ArenaCouponLeg,
  ArenaLeaderboardEntry,
  ArenaPickValue,
  MatchSummaryCard,
  PublicUser,
} from '../types/match';
import { formatOdd } from '../utils/formatters';
import { getFirebaseAuthHeaders } from '../lib/firebase';
import { TeamColorBadge } from './TeamColorBadge';

interface ArenaTabProps {
  matches: MatchSummaryCard[];
  user: PublicUser | null;
  onOpenAuth: () => void;
  onUserStatsUpdate?: (patch: Partial<PublicUser>) => void;
}

const MARKET_GROUPS: Array<{ title: string; picks: ArenaPickValue[]; cols?: string }> = [
  { title: 'Maç Sonucu', picks: ['MS 1', 'MS X', 'MS 2'], cols: 'grid-cols-3' },
  { title: 'Çifte Şans', picks: ['1X', '12', 'X2'], cols: 'grid-cols-3' },
  { title: 'İlk Yarı Sonucu', picks: ['İY 1', 'İY X', 'İY 2'], cols: 'grid-cols-3' },
  {
    title: 'Alt / Üst (1.5 / 2.5 / 3.5)',
    picks: ['1.5 Alt', '1.5 Üst', '2.5 Alt', '2.5 Üst', '3.5 Alt', '3.5 Üst'],
    cols: 'grid-cols-2 sm:grid-cols-3',
  },
  { title: 'Karşılıklı Gol', picks: ['KG Var', 'KG Yok'], cols: 'grid-cols-2' },
  {
    title: 'İlk Yarı / Maç Sonucu (İY/MS)',
    picks: ['1/1', '1/X', '1/2', 'X/1', 'X/X', 'X/2', '2/1', '2/X', '2/2'],
    cols: 'grid-cols-3',
  },
  {
    title: 'Toplam Gol Aralığı',
    picks: ['0-1 Gol', '2-3 Gol', '4-5 Gol', '6+ Gol'],
    cols: 'grid-cols-2 sm:grid-cols-4',
  },
  {
    title: 'Handikap (MS)',
    picks: ['H1 (-1)', 'HX (-1)', 'H2 (+1)'],
    cols: 'grid-cols-3',
  },
];

function clampOdd(n: number): number {
  return Math.round(Math.max(1.05, Math.min(24.0, n)) * 100) / 100;
}

function getPickOdd(match: MatchSummaryCard, pick: ArenaPickValue): number {
  const o = match.odds;
  const ms1 = o?.ms1 && o.ms1 > 1 ? o.ms1 : 1.85;
  const msX = o?.msX && o.msX > 1 ? o.msX : 3.25;
  const ms2 = o?.ms2 && o.ms2 > 1 ? o.ms2 : 2.75;
  const o25 = o?.over && o.over > 1 ? o.over : 1.85;
  const u25 = o?.under && o.under > 1 ? o.under : 1.92;
  const bttsY = o?.bttsYes && o.bttsYes > 1 ? o.bttsYes : 1.72;
  const bttsN = o?.bttsNo && o.bttsNo > 1 ? o.bttsNo : 2.02;

  switch (pick) {
    case 'MS 1':
      return clampOdd(ms1);
    case 'MS X':
      return clampOdd(msX);
    case 'MS 2':
      return clampOdd(ms2);
    case '1X':
      return clampOdd(1 / (1 / ms1 + 1 / msX));
    case '12':
      return clampOdd(1 / (1 / ms1 + 1 / ms2));
    case 'X2':
      return clampOdd(1 / (1 / msX + 1 / ms2));
    case 'İY 1':
      return clampOdd(ms1 * 1.28);
    case 'İY X':
      return clampOdd(2.15);
    case 'İY 2':
      return clampOdd(ms2 * 1.32);
    case '1.5 Alt':
      return clampOdd(u25 * 1.65);
    case '1.5 Üst':
      return clampOdd(Math.max(1.18, o25 * 0.72));
    case '2.5 Alt':
      return clampOdd(u25);
    case '2.5 Üst':
      return clampOdd(o25);
    case '3.5 Alt':
      return clampOdd(Math.max(1.22, u25 * 0.7));
    case '3.5 Üst':
      return clampOdd(o25 * 1.58);
    case 'KG Var':
      return clampOdd(bttsY);
    case 'KG Yok':
      return clampOdd(bttsN);
    case '1/1':
      return clampOdd(ms1 * 1.55);
    case '1/X':
      return clampOdd(13.5);
    case '1/2':
      return clampOdd(22.0);
    case 'X/1':
      return clampOdd(ms1 * 2.45);
    case 'X/X':
      return clampOdd(msX * 1.55);
    case 'X/2':
      return clampOdd(ms2 * 2.35);
    case '2/1':
      return clampOdd(21.0);
    case '2/X':
      return clampOdd(13.5);
    case '2/2':
      return clampOdd(ms2 * 1.62);
    case '0-1 Gol':
      return clampOdd(u25 * 1.62);
    case '2-3 Gol':
      return clampOdd(1.95);
    case '4-5 Gol':
      return clampOdd(o25 * 1.9);
    case '6+ Gol':
      return clampOdd(o25 * 4.6);
    case 'H1 (-1)':
      return clampOdd(ms1 * 1.72);
    case 'HX (-1)':
      return clampOdd(3.65);
    case 'H2 (+1)':
      return clampOdd(1 / (1 / msX + 1 / ms2));
  }
}

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ArenaTab({
  matches,
  user,
  onOpenAuth,
  onUserStatsUpdate,
}: ArenaTabProps) {
  const [subTab, setSubTab] = useState<'feed' | 'build' | 'ranking'>('feed');
  const [coupons, setCoupons] = useState<ArenaCoupon[]>([]);
  const [leaderboard, setLeaderboard] = useState<ArenaLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [settling, setSettling] = useState(false);

  // Coupon builder state
  const [matchSearch, setMatchSearch] = useState('');
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [draftLegs, setDraftLegs] = useState<ArenaCouponLeg[]>([]);
  const [couponTitle, setCouponTitle] = useState('');
  const [couponNote, setCouponNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const settleWithCurrentMatches = useCallback(
    async (silent = true) => {
      if (!silent) setSettling(true);
      try {
        const compact = matches
          .filter((m) => m.state === 'post' && m.home.scoreNum !== null && m.away.scoreNum !== null)
          .map((m) => ({
            id: m.id,
            state: m.state,
            homeScore: m.home.scoreNum,
            awayScore: m.away.scoreNum,
          }));

        if (compact.length > 0) {
          const res = await fetch('/api/arena/settle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              coupons?: ArenaCoupon[];
              leaderboard?: ArenaLeaderboardEntry[];
            };
            if (Array.isArray(data.coupons)) setCoupons(data.coupons);
            if (Array.isArray(data.leaderboard)) {
              setLeaderboard(data.leaderboard);
              if (user && onUserStatsUpdate) {
                const mine = data.leaderboard.find((e) => e.userId === user.id);
                if (mine) {
                  onUserStatsUpdate({
                    arenaPoints: mine.arenaPoints,
                    arenaWonCoupons: mine.wonCoupons,
                    arenaLostCoupons: mine.lostCoupons,
                    arenaWonMatches: mine.wonMatches,
                    arenaLostMatches: mine.lostMatches,
                    isPremium: mine.isPremium || user.isPremium,
                  });
                }
              }
            }
            return;
          }
        }

        const res = await fetch('/api/arena/coupons');
        if (res.ok) {
          const data = (await res.json()) as {
            coupons?: ArenaCoupon[];
            leaderboard?: ArenaLeaderboardEntry[];
          };
          if (Array.isArray(data.coupons)) setCoupons(data.coupons);
          if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
        }
      } catch {
        // leave current state
      } finally {
        setLoading(false);
        if (!silent) setSettling(false);
      }
    },
    [matches, user, onUserStatsUpdate]
  );

  useEffect(() => {
    settleWithCurrentMatches(true);
  }, [settleWithCurrentMatches]);

  const selectableMatches = useMemo(() => {
    const q = matchSearch.trim().toLowerCase();
    return matches
      .filter((m) => m.state !== 'post')
      .filter((m) => {
        if (!q) return true;
        return (
          m.home.name.toLowerCase().includes(q) ||
          m.away.name.toLowerCase().includes(q) ||
          m.leagueName.toLowerCase().includes(q)
        );
      })
      .slice(0, 45);
  }, [matches, matchSearch]);

  const toggleLeg = (match: MatchSummaryCard, pick: ArenaPickValue) => {
    setFeedback(null);
    setDraftLegs((prev) => {
      const existing = prev.find((l) => l.matchId === match.id);
      if (existing && existing.pick === pick) {
        return prev.filter((l) => l.matchId !== match.id);
      }
      const nextLeg: ArenaCouponLeg = {
        matchId: match.id,
        leagueName: match.leagueName,
        homeName: match.home.shortName || match.home.name,
        awayName: match.away.shortName || match.away.name,
        pick,
        odds: getPickOdd(match, pick),
        status: 'pending',
      };
      if (existing) {
        return prev.map((l) => (l.matchId === match.id ? nextLeg : l));
      }
      if (prev.length >= 12) return prev;
      return [...prev, nextLeg];
    });
  };

  const draftTotalOdds = useMemo(() => {
    if (draftLegs.length === 0) return 0;
    return draftLegs.reduce((acc, l) => acc * l.odds, 1);
  }, [draftLegs]);

  const handlePublishCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (draftLegs.length === 0) {
      setFeedback({ type: 'err', text: 'Lütfen bültenden en az 1 maç ve tahmin seçin.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const authHeaders = await getFirebaseAuthHeaders();
      const res = await fetch('/api/arena/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          userId: user.id,
          username: user.username || user.name,
          color: user.favoriteColor,
          title: couponTitle.trim(),
          note: couponNote.trim(),
          legs: draftLegs,
        }),
      });
      const data = (await res.json()) as {
        coupon?: ArenaCoupon;
        leaderboard?: ArenaLeaderboardEntry[];
        error?: string;
      };
      if (!res.ok || !data.coupon) {
        setFeedback({ type: 'err', text: data.error ?? 'Kupon paylaşılamadı.' });
        return;
      }

      setCoupons((prev) => [data.coupon!, ...prev]);
      if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
      setDraftLegs([]);
      setCouponTitle('');
      setCouponNote('');
      setFeedback({
        type: 'ok',
        text: 'Kuponun Arena’da herkese açık paylaşıldı! +1 Arena puanı kazandın (kupon tutarsa +3 puan daha!).',
      });
      if (onUserStatsUpdate) {
        onUserStatsUpdate({
          arenaPoints: (user.arenaPoints ?? 0) + 1,
          isPremium: data.coupon.isPremium || user.isPremium,
        });
      }
      setSubTab('feed');
    } catch {
      setFeedback({ type: 'err', text: 'Sunucuya bağlanılamadı.' });
    } finally {
      setSubmitting(false);
    }
  };

  const topThree = leaderboard.slice(0, 3);
  const myArena = user ? leaderboard.find((e) => e.userId === user.id) : null;

  return (
    <section className="max-w-6xl mx-auto space-y-4">
      {/* Header Banner */}
      <div
        className="rounded-2xl border p-5 sm:p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-red-600 dark:text-red-500">
              <Swords className="w-4 h-4" aria-hidden="true" />
              <span>GoleBak Arena · Açık Kupon Yarışması</span>
            </div>
            <h1
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Tahmin Kralları Arenası
            </h1>
            <p className="text-xs sm:text-sm max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
              Günün bülteninden kendi kuponunu kur, isabet oranını herkese kanıtla! Paylaştığın her
              kupon <strong className="text-red-600 dark:text-red-400">+1 puan</strong>, tutan her
              kupon ise ekstra <strong className="text-emerald-500">+3 puan</strong> kazandırır;
              yatan kuponlara puan eklenmez. Sezonun en yüksek isabetiyle{' '}
              <strong className="text-amber-500">ilk 3</strong> sıraya yerleşen Tahmin Kralları{' '}
              <strong className="text-amber-500">GoleBak Premium</strong> ayrıcalığı kazanır.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            {!user ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2.5 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer whitespace-nowrap"
              >
                Kupon Paylaş
              </button>
            ) : (
              <div
                className="rounded-xl border px-4 py-2.5 text-right"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  @{user.username || user.name}
                  {myArena ? ` · #${myArena.rank}` : ''}
                </div>
                <div className="font-display text-xl font-extrabold tabular-nums text-red-600 dark:text-red-400">
                  {myArena?.arenaPoints ?? 0} Arena Puanı
                </div>
                <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {myArena ? (
                    <>
                      <span className="text-emerald-500">{myArena.wonMatches} maç tuttu</span>
                      {' · '}
                      <span className="text-red-500">{myArena.lostMatches} kaybetti</span>
                    </>
                  ) : (
                    'Henüz kupon paylaşmadın'
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Disclaimer Notice */}
        <div
          className="flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[11.5px] font-medium"
          style={{
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            borderColor: 'rgba(245, 158, 11, 0.35)',
            color: 'var(--text-secondary)',
          }}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Bilgilendirme:</strong> Arena&apos;da paylaşılan kuponlar ve tahminler tamamen
            kullanıcı görüşüdür; <strong>yatırım tavsiyesi değildir, tahmini amaçlıdır.</strong>
          </span>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div
            className="inline-flex p-1 rounded-xl border gap-1"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {(
              [
                { id: 'feed', label: `Paylaşılan Kuponlar (${coupons.length})`, Icon: Swords },
                { id: 'build', label: `Kupon Oluştur${draftLegs.length > 0 ? ` (${draftLegs.length})` : ''}`, Icon: Plus },
                { id: 'ranking', label: 'Tahmin Kralları Sıralaması', Icon: Trophy },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = subTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubTab(id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-brand)' : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => settleWithCurrentMatches(false)}
            disabled={settling}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${settling ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Sonuçları Güncelle</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className="rounded-xl border px-4 py-3 text-xs font-bold"
          style={{
            backgroundColor:
              feedback.type === 'ok' ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)',
            borderColor:
              feedback.type === 'ok' ? 'rgba(22,163,74,0.4)' : 'rgba(220,38,38,0.4)',
            color: feedback.type === 'ok' ? '#16A34A' : '#DC2626',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* SUB-TAB: FEED */}
      {subTab === 'feed' && (
        <div className="space-y-3">
          {loading ? (
            <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Arena kuponları yükleniyor...
            </div>
          ) : coupons.length === 0 ? (
            <div
              className="rounded-2xl border p-8 text-center space-y-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <Swords className="w-8 h-8 mx-auto text-red-500" aria-hidden="true" />
              <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Arena&apos;da henüz paylaşılan kupon yok.
              </div>
              <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
                Bültendeki maçlardan ilk kuponunu oluştur, +1 Arena puanıyla Tahmin Kralları
                sıralamasında yerini al!
              </p>
              <button
                type="button"
                onClick={() => setSubTab('build')}
                className="px-4 py-2 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
              >
                İlk Kuponu Oluştur
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {coupons.map((coupon) => {
                const wonLegs = coupon.legs.filter((l) => l.status === 'won').length;
                const lostLegs = coupon.legs.filter((l) => l.status === 'lost').length;
                const statusStyle =
                  coupon.status === 'won'
                    ? { label: 'Kazanan Kupon (+4 P)', bg: 'rgba(22,163,74,0.14)', color: '#16A34A' }
                    : coupon.status === 'lost'
                      ? { label: 'Yatan Kupon (+1 P)', bg: 'rgba(220,38,38,0.14)', color: '#DC2626' }
                      : { label: 'Bekliyor (+1 P)', bg: 'rgba(245,158,11,0.14)', color: '#D97706' };

                return (
                  <article
                    key={coupon.id}
                    className="rounded-2xl border p-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {coupon.avatarDataUrl ? (
                          <img
                            src={coupon.avatarDataUrl}
                            alt={coupon.username}
                            className="w-9 h-9 rounded-xl object-cover shrink-0 border"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          />
                        ) : (
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center font-display text-sm font-extrabold text-white shrink-0"
                            style={{ backgroundColor: coupon.color }}
                          >
                            {coupon.username.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="text-sm font-extrabold truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              @{coupon.username}
                            </span>
                            {coupon.isPremium && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-500 shrink-0">
                                <Crown className="w-3 h-3" aria-hidden="true" />
                                GoleBak Premium
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-semibold flex flex-wrap items-center gap-x-1.5" style={{ color: 'var(--text-muted)' }}>
                            <span className="text-emerald-500">
                              {coupon.authorWonMatches ?? 0} maç tuttu
                            </span>
                            <span>·</span>
                            <span className="text-red-500">
                              {coupon.authorLostMatches ?? 0} kaybetti
                            </span>
                            <span>·</span>
                            <span>{formatShortTime(coupon.createdAt)}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        className="px-2.5 py-1 rounded-md text-[10.5px] font-extrabold whitespace-nowrap shrink-0"
                        style={{ backgroundColor: statusStyle.bg, color: statusStyle.color }}
                      >
                        {statusStyle.label}
                      </span>
                    </div>

                    {(coupon.title || coupon.note) && (
                      <div className="space-y-0.5">
                        {coupon.title && (
                          <div className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                            {coupon.title}
                          </div>
                        )}
                        {coupon.note && (
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {coupon.note}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {coupon.legs.map((leg, i) => (
                        <div
                          key={`${coupon.id}-${leg.matchId}-${i}`}
                          className="rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-hairline)',
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {leg.status === 'won' ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-label="Tuttu" />
                            ) : leg.status === 'lost' ? (
                              <XCircle className="w-4 h-4 text-red-500 shrink-0" aria-label="Yattı" />
                            ) : (
                              <Clock className="w-4 h-4 text-amber-500 shrink-0" aria-label="Bekliyor" />
                            )}
                            <div className="min-w-0">
                              <div className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                                {leg.homeName} - {leg.awayName}
                              </div>
                              <div className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                                {leg.leagueName}
                                {leg.finalScore ? ` · Skor: ${leg.finalScore}` : ''}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono-tabular">
                            <span
                              className="text-[11px] font-extrabold"
                              style={{ color: 'var(--accent-brand)' }}
                            >
                              {leg.pick}
                            </span>
                            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                              {formatOdd(leg.odds)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div
                      className="pt-2 border-t flex items-center justify-between text-xs"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <span style={{ color: 'var(--text-muted)' }}>
                        Bu kupon: <strong className="text-emerald-500">{wonLegs} tuttu</strong> ·{' '}
                        <strong className="text-red-500">{lostLegs} yattı</strong> ({coupon.legs.length} maç)
                      </span>
                      <span className="font-mono-tabular font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>
                        Toplam Oran: <span className="text-red-600 dark:text-red-400">{formatOdd(coupon.totalOdds)}</span>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB: BUILD (Click match to expand ALL betting markets) */}
      {subTab === 'build' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <div
            className="lg:col-span-2 rounded-2xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  Bültenden Maç Seç
                </h2>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Tüm iddia tercihlerini görmek için maçın üzerine tıklayın.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={matchSearch}
                  onChange={(e) => setMatchSearch(e.target.value)}
                  placeholder="Takım veya lig ara..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            {selectableMatches.length === 0 ? (
              <div className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Bu günde kupona eklenebilecek uygun maç bulunamadı.
              </div>
            ) : (
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {selectableMatches.map((m) => {
                  const chosen = draftLegs.find((l) => l.matchId === m.id);
                  const isExpanded = expandedMatchId === m.id;
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border overflow-hidden transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: chosen || isExpanded ? 'var(--accent-brand)' : 'var(--border-hairline)',
                      }}
                    >
                      {/* Clickable Match Header */}
                      <button
                        type="button"
                        onClick={() => setExpandedMatchId(isExpanded ? null : m.id)}
                        className="w-full p-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                        aria-expanded={isExpanded}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-extrabold text-xs sm:text-sm flex items-center gap-1.5 min-w-0" style={{ color: 'var(--text-primary)' }}>
                            <TeamColorBadge
                              name={m.home.name}
                              abbreviation={m.home.abbreviation}
                              primaryColor={m.home.primaryColor}
                              secondaryColor={m.home.secondaryColor}
                              logo={m.home.logo}
                              size="xs"
                            />
                            <span className="truncate">{m.home.name}</span>
                            <span className="opacity-50 shrink-0">-</span>
                            <TeamColorBadge
                              name={m.away.name}
                              abbreviation={m.away.abbreviation}
                              primaryColor={m.away.primaryColor}
                              secondaryColor={m.away.secondaryColor}
                              logo={m.away.logo}
                              size="xs"
                            />
                            <span className="truncate">{m.away.name}</span>
                          </div>
                          <div className="text-[11px] flex flex-wrap items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                            <span>{m.leagueName}</span>
                            <span>·</span>
                            <span>{m.state === 'in' ? 'Canlı' : m.shortDetail || 'Başlamadı'}</span>
                            {chosen && (
                              <>
                                <span>·</span>
                                <span className="font-extrabold text-red-600 dark:text-red-400">
                                  Seçili: {chosen.pick} ({formatOdd(chosen.odds)})
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-bold text-red-600 dark:text-red-400 hidden sm:inline">
                            {isExpanded ? 'Gizle' : 'Tüm İddia Tercihleri'}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                            style={{ color: 'var(--text-muted)' }}
                            aria-hidden="true"
                          />
                        </div>
                      </button>

                      {/* Expanded ALL Betting Markets */}
                      {isExpanded && (
                        <div
                          className="p-3 pt-2.5 border-t space-y-3"
                          style={{
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-surface)',
                          }}
                        >
                          {MARKET_GROUPS.map((group) => (
                            <div key={group.title} className="space-y-1.5">
                              <div
                                className="text-[11px] font-extrabold"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {group.title}
                              </div>
                              <div className={`grid gap-1.5 ${group.cols ?? 'grid-cols-3'}`}>
                                {group.picks.map((opt) => {
                                  const active = chosen?.pick === opt;
                                  const odd = getPickOdd(m, opt);
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => toggleLeg(m, opt)}
                                      className="px-2.5 py-2 rounded-lg border flex items-center justify-between gap-1.5 cursor-pointer transition-colors"
                                      style={{
                                        backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                                        borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                                        color: active ? '#FFFFFF' : 'var(--text-primary)',
                                      }}
                                    >
                                      <span className="text-[11px] font-bold">{opt}</span>
                                      <span
                                        className="text-[11px] font-mono-tabular font-extrabold"
                                        style={{ color: active ? '#FFFFFF' : 'var(--text-muted)' }}
                                      >
                                        {formatOdd(odd)}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sticky Coupon Slip */}
          <form
            onSubmit={handlePublishCoupon}
            className="rounded-2xl border p-4 space-y-3 lg:sticky lg:top-20"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Arena Kuponum ({draftLegs.length})
              </h2>
              {draftLegs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDraftLegs([])}
                  className="text-[11px] font-bold text-red-500 cursor-pointer"
                >
                  Temizle
                </button>
              )}
            </div>

            {draftLegs.length === 0 ? (
              <div className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Soldaki maçlardan birinin üzerine tıklayıp tüm iddia tercihlerinden seçim yap.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {draftLegs.map((leg) => (
                  <div
                    key={leg.matchId}
                    className="rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {leg.homeName} - {leg.awayName}
                      </div>
                      <div className="text-[10.5px] font-extrabold text-red-600 dark:text-red-400">
                        {leg.pick} · {formatOdd(leg.odds)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraftLegs((prev) => prev.filter((x) => x.matchId !== leg.matchId))}
                      className="p-1 text-red-500 cursor-pointer shrink-0"
                      aria-label="Kaldır"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <input
              type="text"
              maxLength={60}
              value={couponTitle}
              onChange={(e) => setCouponTitle(e.target.value)}
              placeholder="Kupon başlığı (opsiyonel)"
              className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />

            <textarea
              rows={2}
              maxLength={240}
              value={couponNote}
              onChange={(e) => setCouponNote(e.target.value)}
              placeholder="Kısa analiz / not (opsiyonel)"
              className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />

            <div
              className="pt-2 border-t flex items-center justify-between text-xs"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <span style={{ color: 'var(--text-muted)' }}>Toplam Oran</span>
              <span className="font-mono-tabular text-lg font-extrabold text-red-600 dark:text-red-400">
                {draftTotalOdds > 0 ? formatOdd(draftTotalOdds) : '—'}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || (Boolean(user) && draftLegs.length === 0)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {user
                  ? submitting
                    ? 'Paylaşılıyor...'
                    : 'Kupon Paylaş (+1 Puan)'
                  : 'Kupon Paylaş'}
              </span>
            </button>
            <div className="text-[10.5px] text-center" style={{ color: 'var(--text-muted)' }}>
              Yatırım tavsiyesi değildir, tahmini amaçlıdır.
            </div>
          </form>
        </div>
      )}

      {/* SUB-TAB: RANKING */}
      {subTab === 'ranking' && (
        <div className="space-y-4">
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {topThree.map((entry) => {
                const ringColor =
                  entry.rank === 1
                    ? 'rgba(245, 158, 11, 0.75)'
                    : entry.rank === 2
                      ? 'rgba(148, 163, 184, 0.75)'
                      : 'rgba(180, 83, 9, 0.75)';
                const labelColor =
                  entry.rank === 1 ? '#F59E0B' : entry.rank === 2 ? '#94A3B8' : '#D97706';
                return (
                  <div
                    key={entry.userId}
                    className="rounded-2xl border-2 p-5 text-center space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: ringColor,
                    }}
                  >
                    <div
                      className="inline-flex items-center gap-1 text-xs font-extrabold"
                      style={{ color: labelColor }}
                    >
                      <Crown className="w-4 h-4" aria-hidden="true" />
                      <span>#{entry.rank} · GoleBak Premium</span>
                    </div>
                    {entry.avatarDataUrl ? (
                      <img
                        src={entry.avatarDataUrl}
                        alt={entry.username}
                        className="w-12 h-12 rounded-2xl mx-auto object-cover border"
                        style={{ borderColor: ringColor }}
                      />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center font-display text-xl font-extrabold text-white"
                        style={{ backgroundColor: entry.color }}
                      >
                        {entry.username.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div
                        className="font-extrabold text-base truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        @{entry.username}
                      </div>
                      <div className="text-[11px] font-semibold mt-0.5">
                        <span className="text-emerald-500">{entry.wonMatches} maç tuttu</span>
                        <span style={{ color: 'var(--text-muted)' }}> · </span>
                        <span className="text-red-500">{entry.lostMatches} kaybetti</span>
                      </div>
                    </div>
                    <div className="font-display text-3xl font-extrabold tabular-nums text-amber-500">
                      {entry.arenaPoints} P
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {entry.wonCoupons} kupon tuttu · {entry.lostCoupons} yattı
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div
            className="rounded-2xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div
              className="px-4 py-3 border-b flex items-center justify-between text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
                Tahmin Kralları — Arena Puanı Sıralaması
              </span>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                İlk 3: GoleBak Premium
              </span>
            </div>

            {leaderboard.length === 0 ? (
              <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Arena sıralamasında henüz kullanıcı yok. İlk kuponu sen paylaşarak zirveye otur!
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                {leaderboard.map((entry) => (
                  <div
                    key={entry.userId}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                    style={{
                      backgroundColor:
                        user && entry.userId === user.id ? 'var(--accent-brand-soft)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 text-center font-mono-tabular text-sm font-extrabold shrink-0 ${
                          entry.rank <= 3 ? 'text-amber-500' : ''
                        }`}
                        style={entry.rank <= 3 ? undefined : { color: 'var(--text-muted)' }}
                      >
                        {entry.rank}.
                      </span>
                      {entry.avatarDataUrl ? (
                        <img
                          src={entry.avatarDataUrl}
                          alt={entry.username}
                          className="w-8 h-8 rounded-lg object-cover shrink-0 border"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        />
                      ) : (
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center font-display text-sm font-extrabold text-white shrink-0"
                          style={{ backgroundColor: entry.color }}
                        >
                          {entry.username.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="font-bold text-sm truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            @{entry.username}
                          </span>
                          {entry.isPremium && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-500 shrink-0">
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                              GoleBak Premium
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold flex flex-wrap items-center gap-x-1.5" style={{ color: 'var(--text-muted)' }}>
                          <span className="text-emerald-500">{entry.wonMatches} maç tuttu</span>
                          <span>·</span>
                          <span className="text-red-500">{entry.lostMatches} kaybetti</span>
                          <span>·</span>
                          <span>
                            {entry.wonCoupons} kupon tuttu / {entry.lostCoupons} yattı
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className="font-display text-xl font-extrabold tabular-nums shrink-0"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {entry.arenaPoints}{' '}
                      <span className="text-xs font-sans font-semibold" style={{ color: 'var(--text-muted)' }}>
                        P
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
