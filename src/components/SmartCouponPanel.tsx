import { useEffect, useMemo, useState } from 'react';
import {
  Ticket,
  ShieldAlert,
  RefreshCw,
  Copy,
  Check,
  Bookmark,
  Trash2,
  Plus,
  Repeat,
  ExternalLink,
  Calendar,
  TrendingUp,
  Flame,
  ShieldCheck,
  Zap,
  Sparkles,
  Bot,
  Send,
} from 'lucide-react';
import type { Lang, MatchSummaryCard, SportKey } from '../types/match';
import { formatDateParam, shiftDate } from '../utils/formatters';
import { getSportLabel } from '../utils/i18n';
import {
  COUPON_MODE_META,
  buildDailyCoupon,
  formatCouponShareText,
  loadSavedCoupons,
  saveCouponList,
  type CouponPickCandidate,
  type CouponRiskMode,
  type SavedCoupon,
} from '../utils/couponEngine';
import { TeamColorBadge } from './TeamColorBadge';
import { CountryFlag } from './CountryFlag';
import { useFirebaseAuth } from '../context/FirebaseContext';
import { deleteCloudCoupon, saveCloudCoupon } from '../lib/firestoreSync';

interface SmartCouponPanelProps {
  matches: MatchSummaryCard[];
  sport: SportKey;
  date: string;
  lang: Lang;
  loading: boolean;
  onChangeDate: (dateStr: string) => void;
  onSwitchToSoccerToday: () => void;
  onSelectMatch: (matchId: string) => void;
}

const MODE_ORDER: CouponRiskMode[] = ['banko', 'riskli', 'surpriz', 'bonus'];

function getModeIcon(mode: CouponRiskMode) {
  switch (mode) {
    case 'banko':
      return ShieldCheck;
    case 'riskli':
      return Zap;
    case 'surpriz':
      return Flame;
    case 'bonus':
      return Sparkles;
  }
}

function getDayLabelParts(dateStr: string, lang: Lang): { top: string; sub: string } {
  const y = parseInt(dateStr.slice(0, 4), 10);
  const m = parseInt(dateStr.slice(4, 6), 10) - 1;
  const d = parseInt(dateStr.slice(6, 8), 10);
  const dt = new Date(y, m, d);
  const top = dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR', {
    day: 'numeric',
    month: 'short',
  });
  const sub = `${String(d).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}`;
  return { top, sub };
}

interface AiCouponResponse {
  answer: string;
  picks: Array<{
    matchId: string;
    market: string;
    pick: string;
    odds: number;
    confidence: number;
    reasonTr: string;
  }>;
}

function cleanTeam(name: string): string {
  return name.replace(/^[@\s]+/, '').trim();
}

export function SmartCouponPanel({
  matches,
  sport,
  date,
  lang,
  loading,
  onChangeDate,
  onSwitchToSoccerToday,
  onSelectMatch,
}: SmartCouponPanelProps) {
  const { firebaseUser } = useFirebaseAuth();
  const isEn = lang === 'en';
  const [riskMode, setRiskMode] = useState<CouponRiskMode>('banko');
  const [targetCount, setTargetCount] = useState<number>(COUPON_MODE_META.banko.defaultCount);
  const [onlyUpcoming, setOnlyUpcoming] = useState<boolean>(true);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [stake, setStake] = useState<number>(100);
  const [manualItems, setManualItems] = useState<CouponPickCandidate[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [savedCoupons, setSavedCoupons] = useState<SavedCoupon[]>(() => loadSavedCoupons());
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiCouponResponse | null>(null);

  const activeMeta = COUPON_MODE_META[riskMode];
  const todayStr = formatDateParam(new Date());
  const dayOptions = useMemo(
    () => [-1, 0, 1, 2].map((off) => shiftDate(todayStr, off)),
    [todayStr]
  );

  const handleAskAi = async (customPrompt?: string) => {
    const q = (customPrompt ?? aiQuestion).trim();
    if (q.length < 3 || aiBusy) return;
    setAiQuestion(q);
    setAiBusy(true);
    setAiError(null);
    try {
      const compactMatches = matches.slice(0, 24).map((m) => ({
        id: m.id,
        home: cleanTeam(m.home.name),
        away: cleanTeam(m.away.name),
        league: m.leagueName,
        state: m.state,
        odds: m.odds,
        winProb: m.winProb,
      }));
      const res = await fetch('/api/ai-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, riskMode, matches: compactMatches }),
      });
      const data = (await res.json()) as AiCouponResponse & { error?: string };
      if (!res.ok || data.error) {
        setAiError(data.error ?? 'Yapay zeka yanıtı alınamadı.');
        return;
      }
      setAiResult(data);
    } catch {
      setAiError('Yapay zeka servisine şu anda ulaşılamıyor.');
    } finally {
      setAiBusy(false);
    }
  };

  const applyAiPicksToCoupon = () => {
    if (!aiResult || !aiResult.picks.length) return;
    const mapped: CouponPickCandidate[] = [];
    for (const p of aiResult.picks) {
      const match = matches.find((m) => m.id === p.matchId);
      if (!match) continue;
      mapped.push({
        id: `ai:${match.id}:${p.pick}`,
        matchId: match.id,
        match,
        market: p.market || 'MS',
        pick: p.pick,
        odds: Number(p.odds) > 1 ? Number(p.odds) : 1.45,
        oddsEstimated: false,
        confidence: Math.min(92, Math.max(15, Number(p.confidence) || 65)),
        scoreValue: 100,
        reasonTr: p.reasonTr || 'Yapay zeka istatistik analizi.',
        reasonEn: p.reasonTr || 'AI statistical analysis.',
      });
    }
    if (mapped.length > 0) {
      setManualItems(mapped);
    }
  };

  useEffect(() => {
    setManualItems(null);
  }, [riskMode, targetCount, onlyUpcoming, shuffleSeed, date, sport]);

  const built = useMemo(
    () =>
      buildDailyCoupon({
        matches,
        riskMode,
        targetCount,
        onlyUpcomingOrLive: onlyUpcoming,
        shuffleSeed,
      }),
    [matches, riskMode, targetCount, onlyUpcoming, shuffleSeed]
  );

  const activeItems = manualItems ?? built.selected;

  const totalOdds = useMemo(() => {
    if (activeItems.length === 0) return 0;
    return activeItems.reduce((acc, item) => acc * item.odds, 1);
  }, [activeItems]);

  const avgConfidence = useMemo(() => {
    if (activeItems.length === 0) return 0;
    const sum = activeItems.reduce((acc, item) => acc + item.confidence, 0);
    return Math.round(sum / activeItems.length);
  }, [activeItems]);

  const estimatedReturn = totalOdds * Math.max(0, stake);

  const handleSelectRisk = (next: CouponRiskMode) => {
    setRiskMode(next);
    setTargetCount(COUPON_MODE_META[next].defaultCount);
  };

  const handleSwapPick = (matchId: string) => {
    const analysis = built.analyses.find((a) => a.match.id === matchId);
    if (!analysis || analysis.candidates.length <= 1) return;
    const currentList = manualItems ?? built.selected;
    const nextList = currentList.map((item) => {
      if (item.matchId !== matchId) return item;
      const idx = analysis.candidates.findIndex((c) => c.id === item.id);
      return analysis.candidates[(idx + 1) % analysis.candidates.length];
    });
    setManualItems(nextList);
  };

  const handleRemoveItem = (matchId: string) => {
    const currentList = manualItems ?? built.selected;
    setManualItems(currentList.filter((item) => item.matchId !== matchId));
  };

  const handleTogglePoolMatch = (matchId: string) => {
    const currentList = manualItems ?? built.selected;
    if (currentList.some((x) => x.matchId === matchId)) {
      setManualItems(currentList.filter((x) => x.matchId !== matchId));
      return;
    }
    const analysis = built.analyses.find((a) => a.match.id === matchId);
    if (!analysis) return;
    const pick = analysis.bestByMode[riskMode] ?? analysis.candidates[0];
    if (pick) setManualItems([...currentList, pick]);
  };

  const handleCopy = async () => {
    if (activeItems.length === 0) return;
    const text = formatCouponShareText({
      lang,
      riskMode,
      items: activeItems,
      stake: Math.max(0, stake),
      totalOdds,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSave = () => {
    if (activeItems.length === 0) return;
    const newCoupon: SavedCoupon = {
      id: `cpn-${Date.now()}`,
      createdAt: new Date().toISOString(),
      dateStr: date,
      riskMode,
      stake: Math.max(0, stake),
      totalOdds: Math.round(totalOdds * 100) / 100,
      avgConfidence,
      items: activeItems.map((it) => ({
        matchId: it.matchId,
        homeName: cleanTeam(it.match.home.name),
        awayName: cleanTeam(it.match.away.name),
        leagueName: it.match.leagueName,
        market: it.market,
        pick: it.pick,
        odds: it.odds,
        confidence: it.confidence,
      })),
    };
    const next = [newCoupon, ...savedCoupons].slice(0, 15);
    setSavedCoupons(next);
    saveCouponList(next);
    if (firebaseUser && firebaseUser.emailVerified) {
      saveCloudCoupon(firebaseUser.uid, {
        id: newCoupon.id,
        dateStr: newCoupon.dateStr,
        riskMode: newCoupon.riskMode,
        stake: newCoupon.stake,
        totalOdds: newCoupon.totalOdds,
        avgConfidence: newCoupon.avgConfidence,
        itemCount: newCoupon.items.length,
        summary: newCoupon.items.map((it) => `${it.homeName} (${it.pick})`).join(' · '),
      }).catch(() => {});
    }
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedCoupons.filter((c) => c.id !== id);
    setSavedCoupons(next);
    saveCouponList(next);
    if (firebaseUser && firebaseUser.emailVerified) {
      deleteCloudCoupon(firebaseUser.uid, id).catch(() => {});
    }
  };

  const getConfidenceColor = (pct: number) => {
    if (pct >= 68) return { bg: 'rgba(22, 163, 74, 0.14)', text: '#16A34A' };
    if (pct >= 42) return { bg: 'rgba(217, 119, 6, 0.14)', text: '#D97706' };
    return { bg: 'rgba(220, 38, 38, 0.14)', text: '#DC2626' };
  };

  const formatOddsDisplay = (val: number) => {
    if (val >= 100) {
      return val.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
    }
    return val.toFixed(2);
  };

  return (
    <section className="space-y-4">
      {/* Header & Mandatory Disclaimer */}
      <div
        className="rounded-2xl border p-4 sm:p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div
              className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide"
              style={{ color: 'var(--accent-brand)' }}
            >
              <Ticket className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Daily Statistical Coupon Builder' : 'Günlük İstatistiksel Kupon Asistanı'}</span>
            </div>
            <h1
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {isEn ? 'Play Coupon For Me' : 'Benim İçin İddia Oyna'}
            </h1>
            <p className="text-xs sm:text-sm max-w-2xl leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {isEn
                ? 'Choose between Banker, Risky, Surprise (75+ odds), and Bonus mega-odds coupons built from live odds and statistical analysis.'
                : 'Banko, Riskli, 75+ oran hedefli Sürpriz ve çok büyük oranlı Bonus Kupon seçeneklerinden birini seçin; günün maçlarından otomatik kuponunuz hazırlansın.'}
            </p>
          </div>

          {sport !== 'soccer' && (
            <button
              type="button"
              onClick={onSwitchToSoccerToday}
              className="px-3.5 py-2 rounded-lg text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--accent-brand)' }}
            >
              {isEn ? 'Switch to Today · Football' : 'Bugün · Futbol Maçlarına Geç'}
            </button>
          )}
        </div>

        {/* Clear "Not Investment Advice" Banner */}
        <div
          className="rounded-xl border p-3.5 flex items-start gap-2.5 text-xs leading-relaxed"
          style={{
            backgroundColor: 'rgba(217, 119, 6, 0.10)',
            borderColor: 'rgba(217, 119, 6, 0.42)',
            color: 'var(--text-primary)',
          }}
          role="note"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div>
            <strong className="font-extrabold">
              {isEn
                ? 'Not investment advice · Informational only: '
                : 'Yatırım tavsiyesi değildir · Bilgilendirme amaçlıdır: '}
            </strong>
            <span style={{ color: 'var(--text-secondary)' }}>
              {isEn
                ? 'Selections are statistically estimated predictions. Higher odds mean lower probability. Outcomes are never guaranteed and no real-money wager is placed. 18+.'
                : 'Oluşturulan kuponlar yatırım tavsiyesi değildir; oran ve istatistik verilerine göre hazırlanmış tahmini maçlardan oluşur. Oran büyüdükçe gerçekleşme ihtimali düşer ve kesin kazanç garantisi vermez. Gerçek para ile bahis oynanmaz. 18+.'}
            </span>
          </div>
        </div>

        {/* Interactive AI Coupon Assistant (Gemini server-side) */}
        <div
          className="rounded-xl border p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
              <Bot className="w-4 h-4 text-red-600 dark:text-red-500" aria-hidden="true" />
              <span>{isEn ? 'Ask AI for a Custom Coupon' : 'Yapay Zekaya Soru Sor, Kupon Hazırlat'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                '1.60 - 1.95 arası banko kupon öner',
                'Bugünün en mantıklı KG Var maçları',
                'Sürpriz oranı yüksek 3 maç seç',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAskAi(preset)}
                  disabled={aiBusy || matches.length === 0}
                  className="px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAi();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder={
                isEn
                  ? 'e.g. Build a safe 1.75 odds double from today’s matches...'
                  : 'Örn: Bugünün maçlarından 1.80 oranlı güvenli 2 maçlık kupon yap...'
              }
              className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="submit"
              disabled={aiBusy || aiQuestion.trim().length < 3 || matches.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{aiBusy ? 'Hazırlanıyor...' : 'Sor & Oluştur'}</span>
            </button>
          </form>

          {aiError && (
            <div className="text-xs font-semibold text-red-500">{aiError}</div>
          )}

          {aiResult && (
            <div
              className="rounded-lg border p-3.5 space-y-2.5"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
            >
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                {aiResult.answer}
              </p>
              {aiResult.picks.length > 0 && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {aiResult.picks.map((p, i) => (
                      <div
                        key={`${p.matchId}-${i}`}
                        className="px-2.5 py-2 rounded-lg border text-[11px] flex items-center justify-between gap-2"
                        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                            {p.pick}
                          </div>
                          <div className="truncate" style={{ color: 'var(--text-muted)' }}>
                            {p.reasonTr}
                          </div>
                        </div>
                        <span className="font-mono-tabular font-extrabold text-emerald-500 shrink-0">
                          {Number(p.odds).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={applyAiPicksToCoupon}
                    className="px-3.5 py-2 rounded-lg text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                  >
                    Önerilen Maçları Kuponuma Aktar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 4 Coupon Type Cards: Banko / Riskli / Sürpriz (75+) / Bonus (Çok Büyük Oran) */}
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {MODE_ORDER.map((modeId) => {
              const meta = COUPON_MODE_META[modeId];
              const active = riskMode === modeId;
              const Icon = getModeIcon(modeId);
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => handleSelectRisk(modeId)}
                  className="text-left p-3.5 rounded-xl border-2 cursor-pointer transition-all space-y-1.5"
                  style={{
                    backgroundColor: active ? meta.softBg : 'var(--bg-subtle)',
                    borderColor: active ? meta.accentColor : 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold"
                      style={{ color: active ? meta.accentColor : 'var(--text-primary)' }}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{isEn ? meta.labelEn : meta.labelTr}</span>
                    </span>
                    {meta.targetMinOdds !== null && (
                      <span
                        className="font-mono-tabular text-[10px] font-extrabold px-1.5 py-0.5 rounded text-white shrink-0"
                        style={{ backgroundColor: meta.accentColor }}
                      >
                        {modeId === 'banko' ? '1.50-2.00' : modeId === 'surpriz' ? '75+ ORAN' : 'DEV ORAN'}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {isEn ? meta.descEn : meta.descTr}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Day + Match Count + Upcoming Toggle + Regenerate */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold mr-1" style={{ color: 'var(--text-muted)' }}>
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {getSportLabel(sport, lang)}:
              </span>
              {dayOptions.map((d) => {
                const active = d === date;
                const parts = getDayLabelParts(d, lang);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeDate(d)}
                    className="px-2.5 py-1.5 rounded-lg border cursor-pointer whitespace-nowrap flex flex-col items-center leading-tight min-w-[58px]"
                    style={{
                      backgroundColor: active ? activeMeta.accentColor : 'var(--bg-subtle)',
                      borderColor: active ? activeMeta.accentColor : 'var(--border-hairline)',
                      color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    <span className="text-[11px] font-extrabold">{parts.top}</span>
                    <span className="text-[9.5px] font-mono-tabular opacity-85">{parts.sub}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                <span className="font-semibold pr-1" style={{ color: 'var(--text-muted)' }}>
                  {isEn ? 'Matches:' : 'Maç:'}
                </span>
                {[2, 3, 4, 5, 6, 8].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setTargetCount(cnt)}
                    className="w-6 h-6 rounded font-mono-tabular font-bold text-xs cursor-pointer"
                    style={{
                      backgroundColor: targetCount === cnt ? activeMeta.accentColor : 'transparent',
                      color: targetCount === cnt ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {cnt}
                  </button>
                ))}
              </div>

              <label
                className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer px-2.5 py-1.5 rounded-lg border"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
              >
                <input
                  type="checkbox"
                  checked={onlyUpcoming}
                  onChange={(e) => setOnlyUpcoming(e.target.checked)}
                  className="accent-red-600 cursor-pointer"
                />
                <span>{isEn ? 'Upcoming / Live' : 'Başlamamış / Canlı'}</span>
              </label>

              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
                style={{ backgroundColor: activeMeta.accentColor }}
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Generate New Coupon' : 'Yeni Kupon Hazırla'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Coupon Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Prepared Coupon Slip */}
        <div className="lg:col-span-2 space-y-3">
          <div
            className="rounded-xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div
              className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
              style={{
                backgroundColor: activeMeta.softBg,
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" style={{ color: activeMeta.accentColor }} aria-hidden="true" />
                <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  {isEn ? activeMeta.labelEn : activeMeta.labelTr}
                </h2>
                <span
                  className="font-mono-tabular text-[11px] font-bold px-1.5 py-0.5 rounded text-white"
                  style={{ backgroundColor: activeMeta.accentColor }}
                >
                  {activeItems.length} {isEn ? 'picks' : 'maç'}
                </span>
              </div>

              {activeMeta.targetMinOdds !== null && activeItems.length > 0 && (
                <span
                  className="text-[11px] font-bold"
                  style={{ color: built.targetMet ? '#16A34A' : 'var(--text-muted)' }}
                >
                  {built.targetMet
                    ? isEn
                      ? `Target ${activeMeta.targetMinOdds}+ odds reached`
                      : `Hedef ${activeMeta.targetMinOdds}+ oran yakalandı`
                    : isEn
                      ? `More matches needed for ${activeMeta.targetMinOdds}+ odds`
                      : `${activeMeta.targetMinOdds}+ oran için daha yoğun bir gün (örn. hafta sonu) seçin`}
                </span>
              )}
            </div>

            {loading ? (
              <div className="p-6 text-center text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {isEn ? 'Analyzing matches and odds...' : 'Maçlar ve oran istatistikleri analiz ediliyor...'}
              </div>
            ) : activeItems.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  {isEn
                    ? 'No matches available to build a coupon for this day.'
                    : 'Bu gün için kupon oluşturulabilecek maç bulunamadı.'}
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {isEn
                    ? 'Try switching to Tomorrow or Football.'
                    : 'Dün, Yarın veya Futbol sekmesine geçerek tekrar deneyebilirsiniz.'}
                </p>
              </div>
            ) : (
              <div>
                {activeItems.map((item, idx) => {
                  const badge = getConfidenceColor(item.confidence);
                  const analysis = built.analyses.find((a) => a.match.id === item.matchId);
                  const canSwap = Boolean(analysis && analysis.candidates.length > 1);
                  const startLabel =
                    item.match.state === 'in'
                      ? isEn
                        ? 'LIVE'
                        : 'CANLI'
                      : item.match.state === 'post'
                        ? isEn
                          ? 'FT'
                          : 'MS'
                        : new Date(item.match.startTime).toLocaleTimeString(
                            lang === 'en' ? 'en-US' : 'tr-TR',
                            { hour: '2-digit', minute: '2-digit' }
                          );

                  return (
                    <div
                      key={item.matchId}
                      className="p-3.5 sm:p-4 border-b last:border-b-0 space-y-2.5"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-5 h-5 rounded font-mono-tabular font-extrabold text-[11px] flex items-center justify-center shrink-0 text-white"
                            style={{ backgroundColor: activeMeta.accentColor }}
                          >
                            {idx + 1}
                          </span>
                          <span
                            className={`font-mono-tabular font-bold shrink-0 ${
                              item.match.state === 'in' ? 'text-red-600' : ''
                            }`}
                            style={item.match.state === 'in' ? undefined : { color: 'var(--text-muted)' }}
                          >
                            {startLabel}
                          </span>
                          <CountryFlag code={item.match.countryCode} country={item.match.country} size="sm" />
                          <span className="truncate font-semibold" style={{ color: 'var(--text-muted)' }}>
                            {item.match.country}: {item.match.leagueName}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectMatch(item.matchId)}
                            className="p-1 rounded hover:opacity-80 cursor-pointer"
                            title={isEn ? 'Match details' : 'Maç detayları'}
                            style={{ color: 'var(--text-muted)' }}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          {canSwap && (
                            <button
                              type="button"
                              onClick={() => handleSwapPick(item.matchId)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer"
                              style={{
                                borderColor: 'var(--border-hairline)',
                                color: 'var(--text-secondary)',
                                backgroundColor: 'var(--bg-subtle)',
                              }}
                              title={isEn ? 'Switch pick' : 'Tahmini değiştir'}
                            >
                              <Repeat className="w-3 h-3" aria-hidden="true" />
                              <span>{isEn ? 'Swap' : 'Değiştir'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.matchId)}
                            className="p-1 rounded hover:opacity-80 cursor-pointer text-red-500"
                            title={isEn ? 'Remove from coupon' : 'Kuponda çıkar'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamColorBadge
                              primaryColor={item.match.home.primaryColor}
                              secondaryColor={item.match.home.secondaryColor}
                              abbreviation={item.match.home.abbreviation}
                              name={cleanTeam(item.match.home.name)}
                              logo={item.match.home.logo}
                              size="sm"
                            />
                            <span className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                              {cleanTeam(item.match.home.name)}
                            </span>
                            {item.match.state !== 'pre' && (
                              <span className="font-mono-tabular text-xs font-extrabold ml-auto sm:ml-1" style={{ color: 'var(--text-secondary)' }}>
                                {item.match.home.score}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamColorBadge
                              primaryColor={item.match.away.primaryColor}
                              secondaryColor={item.match.away.secondaryColor}
                              abbreviation={item.match.away.abbreviation}
                              name={cleanTeam(item.match.away.name)}
                              logo={item.match.away.logo}
                              size="sm"
                            />
                            <span className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                              {cleanTeam(item.match.away.name)}
                            </span>
                            {item.match.state !== 'pre' && (
                              <span className="font-mono-tabular text-xs font-extrabold ml-auto sm:ml-1" style={{ color: 'var(--text-secondary)' }}>
                                {item.match.away.score}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div
                            className="px-3 py-1.5 rounded-lg border text-right"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-strong)',
                            }}
                          >
                            <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                              {item.market} {item.oddsEstimated ? (isEn ? '· Est.' : '· Tahmini') : ''}
                            </div>
                            <div className="text-xs sm:text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                              {item.pick}{' '}
                              <span className="font-mono-tabular ml-1" style={{ color: activeMeta.accentColor }}>
                                {item.odds.toFixed(2)}
                              </span>
                            </div>
                          </div>

                          <div
                            className="px-2.5 py-1.5 rounded-lg text-center font-mono-tabular min-w-[58px]"
                            style={{ backgroundColor: badge.bg, color: badge.text }}
                          >
                            <div className="text-[9.5px] font-sans font-bold uppercase">
                              {isEn ? 'Prob.' : 'İhtimal'}
                            </div>
                            <div className="text-sm font-extrabold">%{item.confidence}</div>
                          </div>
                        </div>
                      </div>

                      <div className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                        {isEn ? item.reasonEn : item.reasonTr}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Coupon Summary + Saved Coupons */}
        <div className="space-y-3 lg:sticky lg:top-20">
          <div
            className="rounded-xl border-2 p-4 space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: activeMeta.accentColor,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'Coupon Summary' : 'Kupon Özeti'}
              </h2>
              <span
                className="text-[10.5px] font-extrabold px-2 py-0.5 rounded text-white"
                style={{ backgroundColor: activeMeta.accentColor }}
              >
                {isEn ? activeMeta.shortEn : activeMeta.shortTr}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg p-3" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {isEn ? 'Total Odds' : 'Toplam Oran'}
                </div>
                <div
                  className="font-display text-2xl font-extrabold tabular-nums"
                  style={{ color: activeMeta.accentColor }}
                >
                  {totalOdds > 0 ? formatOddsDisplay(totalOdds) : '-'}
                </div>
              </div>
              <div className="rounded-lg p-3" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {isEn ? 'Avg. Probability' : 'Ort. İhtimal'}
                </div>
                <div
                  className="font-display text-2xl font-extrabold tabular-nums"
                  style={{ color: getConfidenceColor(avgConfidence).text }}
                >
                  {avgConfidence > 0 ? `%${avgConfidence}` : '-'}
                </div>
              </div>
            </div>

            {/* Simulated Stake */}
            <div className="space-y-2">
              <label
                htmlFor="coupon-stake"
                className="block text-xs font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                {isEn ? 'Simulated Stake (TL)' : 'Misli Tutarı (Simülasyon TL)'}
              </label>
              <input
                id="coupon-stake"
                type="number"
                min={10}
                max={100000}
                step={10}
                value={stake}
                onChange={(e) => setStake(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg border font-mono-tabular font-bold text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
              <div className="flex flex-wrap gap-1.5">
                {[50, 100, 250, 500, 1000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setStake(amt)}
                    className="px-2 py-1 rounded border text-[11px] font-mono-tabular font-bold cursor-pointer"
                    style={{
                      backgroundColor: stake === amt ? activeMeta.softBg : 'var(--bg-subtle)',
                      borderColor: stake === amt ? activeMeta.accentColor : 'var(--border-hairline)',
                      color: stake === amt ? activeMeta.accentColor : 'var(--text-secondary)',
                    }}
                  >
                    {amt} TL
                  </button>
                ))}
              </div>
            </div>

            <div
              className="rounded-lg p-3 flex items-center justify-between border"
              style={{
                backgroundColor: 'rgba(22, 163, 74, 0.10)',
                borderColor: 'rgba(22, 163, 74, 0.35)',
              }}
            >
              <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'Estimated Return' : 'Tahmini Kazanç'}
              </span>
              <span className="font-display text-lg sm:text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                {estimatedReturn > 0
                  ? `${estimatedReturn.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} TL`
                  : '-'}
              </span>
            </div>

            {/* System Bet Summary (Sistem Oranları & Tahmini Kazanç) */}
            {activeItems.length >= 3 && (
              <div
                className="rounded-xl border p-3 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div
                  className="text-xs font-extrabold flex items-center justify-between"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Sistem Kupon Hesaplama (Sistem 2-3-4...)</span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Kombinasyon</span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {(() => {
                    const oddsList = activeItems.map((i) => i.odds);
                    const getCombs = (arr: number[], k: number): number[][] => {
                      if (k === 0) return [[]];
                      if (arr.length === 0) return [];
                      const [h, ...t] = arr;
                      return [...getCombs(t, k - 1).map((c) => [h, ...c]), ...getCombs(t, k)];
                    };
                    const res = [];
                    for (let k = 2; k < activeItems.length; k++) {
                      const combos = getCombs(oddsList, k);
                      const sum = combos.reduce((acc, combo) => acc + combo.reduce((p, o) => p * o, 1), 0);
                      const est = sum * Math.max(0, stake);
                      res.push(
                        <div
                          key={k}
                          className="flex items-center justify-between text-xs py-1 border-b last:border-b-0"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            Sistem {k} ({combos.length} Kolon)
                          </span>
                          <span
                            className="font-mono-tabular font-extrabold"
                            style={{ color: activeMeta.accentColor }}
                          >
                            {sum.toFixed(2)} Oran · {est.toFixed(0)} TL
                          </span>
                        </div>
                      );
                    }
                    return res;
                  })()}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={activeItems.length === 0}
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: activeMeta.accentColor }}
              >
                {savedFeedback ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                <span>{savedFeedback ? (isEn ? 'Saved!' : 'Kaydedildi') : isEn ? 'Save' : 'Kaydet'}</span>
              </button>
              <button
                type="button"
                disabled={activeItems.length === 0}
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold border cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isEn ? 'Copied!' : 'Kopyalandı') : isEn ? 'Copy' : 'Kopyala'}</span>
              </button>
            </div>
          </div>

          {/* Saved Coupons List */}
          {savedCoupons.length > 0 && (
            <div
              className="rounded-xl border p-4 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? `Saved Coupons (${savedCoupons.length})` : `Kayıtlı Kuponlarım (${savedCoupons.length})`}
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {savedCoupons.map((cpn) => {
                  const mMeta = COUPON_MODE_META[cpn.riskMode] ?? COUPON_MODE_META.banko;
                  return (
                    <div
                      key={cpn.id}
                      className="p-2.5 rounded-lg border text-[11px] space-y-1"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                          <span
                            className="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold text-white"
                            style={{ backgroundColor: mMeta.accentColor }}
                          >
                            {isEn ? mMeta.shortEn : mMeta.shortTr}
                          </span>
                          <span>
                            {cpn.items.length} {isEn ? 'picks' : 'maç'} ·{' '}
                            <span className="font-mono-tabular" style={{ color: mMeta.accentColor }}>
                              {formatOddsDisplay(cpn.totalOdds)}
                            </span>
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSaved(cpn.id)}
                          className="text-red-500 cursor-pointer p-0.5"
                          aria-label={isEn ? 'Delete saved coupon' : 'Kuponu sil'}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="truncate" style={{ color: 'var(--text-muted)' }}>
                        {cpn.items.map((it) => `${it.homeName} (${it.pick})`).join(' · ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Match Pool for Manual Additions */}
      {built.analyses.length > 0 && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="px-4 py-3 border-b flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
              {isEn
                ? `Suggested Matches for ${activeMeta.labelEn}`
                : `${activeMeta.labelTr} İçin Öne Çıkan Maçlar`}
            </h2>
            <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              {isEn ? 'Tap + to add manually' : 'Manuel eklemek için dokunun'}
            </span>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {built.analyses.slice(0, 14).map((a) => {
              const best = a.bestByMode[riskMode] ?? a.candidates[0];
              if (!best) return null;
              const inCoupon = activeItems.some((it) => it.matchId === a.match.id);
              const badge = getConfidenceColor(best.confidence);
              return (
                <div
                  key={a.match.id}
                  className="px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {cleanTeam(a.match.home.name)} - {cleanTeam(a.match.away.name)}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      <CountryFlag code={a.match.countryCode} country={a.match.country} size="sm" />
                      <span className="truncate">{a.match.country}: {a.match.leagueName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                      {best.pick}{' '}
                      <span style={{ color: activeMeta.accentColor }}>{best.odds.toFixed(2)}</span>
                    </span>
                    <span
                      className="px-2 py-0.5 rounded text-[11px] font-mono-tabular font-extrabold"
                      style={{ backgroundColor: badge.bg, color: badge.text }}
                    >
                      %{best.confidence}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleTogglePoolMatch(a.match.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer"
                      style={
                        inCoupon
                          ? {
                              backgroundColor: 'rgba(22, 163, 74, 0.14)',
                              borderColor: 'rgba(22, 163, 74, 0.45)',
                              color: '#16A34A',
                            }
                          : {
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }
                      }
                    >
                      {inCoupon ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>{isEn ? 'Added' : 'Kuponda'}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          <span>{isEn ? 'Add' : 'Ekle'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
