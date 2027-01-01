import { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Star,
  AlertTriangle,
  AlertCircle,
  MapPin,
  Users,
  Shield,
  Activity,
  FileText,
  Trophy,
  TrendingUp,
  Radio,
  Lightbulb,
  Flag,
  Target,
  Crosshair,
  MessageSquare,
  MessageCircle,
  CloudSun,
  UserX,
  Crown,
  Send,
  ThumbsUp,
  Briefcase,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  ChatMessageItem,
  ForumPostItem,
  Lang,
  LastGameItem,
  MatchDetailData,
  MatchSummaryCard,
  PublicUser,
  RosterPlayer,
  TeamStandingInfo,
} from '../types/match';
import { formatOdd, getLiveClockDisplay, type ClockAnchor } from '../utils/formatters';
import { UI_TEXT } from '../utils/i18n';
import {
  translateCommentaryTextTr,
  translateInjuryTextTr,
  translatePeriodTextTr,
} from '../utils/matchTurkish';
import { filterProfanity } from '../utils/profanity';
import { getFirebaseAuthHeaders } from '../lib/firebase';
import { TeamColorBadge } from './TeamColorBadge';
import { MatchSimulation } from './MatchSimulation';

interface MatchDetailModalProps {
  match: MatchSummaryCard;
  nowMs: number;
  clockAnchor?: ClockAnchor;
  lang: Lang;
  user: PublicUser | null;
  onOpenAuth: () => void;
  isFavorite: boolean;
  showBettingBulletin?: boolean;
  onToggleFavorite: (matchId: string) => void;
  onClose: () => void;
}

type DetailTab =
  | 'sim'
  | 'commentary'
  | 'stats'
  | 'tips'
  | 'rosters'
  | 'form'
  | 'odds'
  | 'chat'
  | 'forum'
  | 'info';

function getResultBadge(res: LastGameItem['result']): { label: string; bg: string; color: string } {
  if (res === 'W') return { label: 'G', bg: 'rgba(22,163,74,0.18)', color: '#16A34A' };
  if (res === 'L') return { label: 'M', bg: 'rgba(220,38,38,0.18)', color: '#DC2626' };
  return { label: 'B', bg: 'rgba(100,116,139,0.2)', color: 'var(--text-secondary)' };
}

function getCommentaryDotColor(type: string): string {
  if (type === 'goal') return '#16A34A';
  if (type === 'danger' || type === 'shot') return '#DC2626';
  if (type === 'card') return '#EAB308';
  if (type === 'corner') return '#2563EB';
  if (type === 'sub') return '#7C3AED';
  return '#64748B';
}

function renderRosterList(roster: RosterPlayer[], teamColor: string) {
  const starters = roster.filter((p) => p.starter);
  const bench = roster.filter((p) => !p.starter);

  const renderRow = (p: RosterPlayer) => (
    <div
      key={p.id}
      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="font-mono-tabular font-bold w-6 h-6 rounded flex items-center justify-center text-[11px] text-white shrink-0"
          style={{ backgroundColor: teamColor }}
        >
          {p.jersey}
        </span>
        <div className="min-w-0">
          <div className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {p.name}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {p.position}
            {p.subbedIn ? ' · Oyuna girdi' : ''}
            {p.subbedOut ? ' · Çıktı' : ''}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] shrink-0">
        {p.goals > 0 && (
          <span className="font-bold" style={{ color: '#16A34A' }}>
            {p.goals}G
          </span>
        )}
        {p.assists > 0 && (
          <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {p.assists}A
          </span>
        )}
        {p.yellowCards > 0 && (
          <span className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block" />
        )}
        {p.redCards > 0 && (
          <span className="w-2.5 h-3.5 rounded-[2px] bg-red-600 inline-block" />
        )}
      </div>
    </div>
  );

  if (roster.length === 0) {
    return (
      <div className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        Kadro bilgisi henüz açıklanmadı.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {starters.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold px-1" style={{ color: 'var(--text-muted)' }}>
            İlk 11 ({starters.length})
          </div>
          {starters.map(renderRow)}
        </div>
      )}
      {bench.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold px-1" style={{ color: 'var(--text-muted)' }}>
            Yedekler ({bench.length})
          </div>
          {bench.map(renderRow)}
        </div>
      )}
    </div>
  );
}

function renderStandingCard(
  team: { name: string; abbreviation: string; primaryColor: string; secondaryColor: string; logo?: string },
  standing: TeamStandingInfo | null,
  lastFive: LastGameItem[]
) {
  return (
    <div
      className="rounded-xl border p-3.5 space-y-3"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <TeamColorBadge
            primaryColor={team.primaryColor}
            secondaryColor={team.secondaryColor}
            abbreviation={team.abbreviation}
            name={team.name}
            logo={team.logo}
            size="xs"
          />
          <span className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {team.name}
          </span>
        </div>
        {standing && (
          <div className="font-mono-tabular text-xs font-bold shrink-0" style={{ color: 'var(--text-primary)' }}>
            {standing.rank ? `${standing.rank}. · ` : ''}
            <span style={{ color: 'var(--accent-brand)' }}>{standing.points} P</span>
          </div>
        )}
      </div>

      {standing && (
        <div
          className="grid grid-cols-5 gap-2 text-center font-mono-tabular text-xs py-2 border-y"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div><div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>O</div><div className="font-bold">{standing.played}</div></div>
          <div><div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>G</div><div className="font-bold text-emerald-500">{standing.wins}</div></div>
          <div><div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>B</div><div className="font-bold">{standing.draws}</div></div>
          <div><div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>M</div><div className="font-bold text-red-500">{standing.losses}</div></div>
          <div><div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>AV</div><div className="font-bold">{standing.goalDiff > 0 ? `+${standing.goalDiff}` : standing.goalDiff}</div></div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          Önceki 5 Maç
        </div>
        {lastFive.length === 0 ? (
          <div className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>Veri bulunmuyor.</div>
        ) : (
          <div className="space-y-1">
            {lastFive.map((lg) => {
              const badge = getResultBadge(lg.result);
              return (
                <div
                  key={lg.id}
                  className="flex items-center justify-between gap-2 text-xs px-2 py-1.5 rounded-lg"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded font-mono-tabular text-[11px] font-extrabold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: badge.bg, color: badge.color }}
                    >
                      {badge.label}
                    </span>
                    <span className="truncate flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                      <span
                        className="text-[10px] font-mono-tabular font-bold shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                        title={lg.homeAway === 'A' ? 'Deplasman' : 'Ev Sahibi'}
                      >
                        {lg.homeAway === 'A' ? 'D' : 'E'}
                      </span>
                      <span className="truncate">{lg.opponent.replace(/^[@\s]+/, '')}</span>
                    </span>
                  </div>
                  <span className="font-mono-tabular font-bold shrink-0" style={{ color: 'var(--text-primary)' }}>
                    {lg.score}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function MatchDetailModal({
  match,
  nowMs,
  clockAnchor,
  lang,
  user,
  onOpenAuth,
  isFavorite,
  showBettingBulletin = true,
  onToggleFavorite,
  onClose,
}: MatchDetailModalProps) {
  const t = UI_TEXT[lang];
  const [tab, setTab] = useState<DetailTab>('stats');
  const tabStripRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateTabScrollState = useCallback(() => {
    const el = tabStripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateTabScrollState();
    const el = tabStripRef.current;
    const onWheel = (e: WheelEvent) => {
      if (!el || el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el?.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', updateTabScrollState);
    return () => {
      el?.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', updateTabScrollState);
    };
  }, [updateTabScrollState, showBettingBulletin]);

  const scrollTabsBy = useCallback((delta: number) => {
    tabStripRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!showBettingBulletin && (tab === 'tips' || tab === 'odds')) {
      setTab('stats');
    }
  }, [showBettingBulletin, tab]);
  const [detail, setDetail] = useState<MatchDetailData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rosterSide, setRosterSide] = useState<'both' | 'home' | 'away'>('both');

  // Live Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatNotice, setChatNotice] = useState<string | null>(null);
  const [chatSending, setChatSending] = useState(false);

  // Pre-match Forum state
  const [forumPosts, setForumPosts] = useState<ForumPostItem[]>([]);
  const [forumPred, setForumPred] = useState<ForumPostItem['prediction']>('MS 1');
  const [forumScore, setForumScore] = useState('');
  const [forumComment, setForumComment] = useState('');
  const [forumNotice, setForumNotice] = useState<string | null>(null);
  const [forumSending, setForumSending] = useState(false);

  const { clockText, periodLabel } = getLiveClockDisplay(match, nowMs, clockAnchor);
  const isLive = match.state === 'in';
  const isGoalPosition =
    isLive &&
    !match.isHalftime &&
    match.dangerLevel === 'goal_position';
  const dangerText = match.dangerReason ?? detail?.dangerReason ?? 'Kritik atak';

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);

    // Lock background page scroll while modal is open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Support mobile hardware back button / swipe-back gesture
    let poppedByUser = false;
    try {
      window.history.pushState({ golebakMatchModal: true }, '');
    } catch {
      // ignore restricted history environments
    }
    const onPopState = () => {
      poppedByUser = true;
      onCloseRef.current();
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPopState);
      document.body.style.overflow = prevOverflow;
      if (!poppedByUser && window.history.state?.golebakMatchModal) {
        try {
          window.history.back();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const url = `/api/match/${encodeURIComponent(match.sport)}/${encodeURIComponent(match.leagueSlug)}/${encodeURIComponent(match.id)}`;

    const loadDetail = (silent: boolean) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      fetch(url)
        .then(async (res) => {
          if (!res.ok) throw new Error('Maç detayı alınamadı.');
          return (await res.json()) as MatchDetailData;
        })
        .then((data) => {
          if (!cancelled) setDetail(data);
        })
        .catch(() => {
          if (!cancelled && !silent) setError('Maç detayları şu anda yüklenemedi.');
        })
        .finally(() => {
          if (!cancelled && !silent) setLoading(false);
        });
    };

    loadDetail(false);

    const intervalId =
      match.state === 'in'
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') {
              loadDetail(true);
            }
          }, 12_000)
        : undefined;

    return () => {
      cancelled = true;
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [match.id, match.sport, match.leagueSlug, match.state]);

  useEffect(() => {
    if (tab !== 'chat') return;
    let active = true;
    const loadChat = () => {
      fetch(`/api/community/chat/${encodeURIComponent(match.id)}`)
        .then((res) => res.json())
        .then((data: { messages?: ChatMessageItem[] }) => {
          if (active && Array.isArray(data.messages)) setChatMessages(data.messages);
        })
        .catch(() => {});
    };
    loadChat();
    const timer = window.setInterval(loadChat, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [tab, match.id]);

  useEffect(() => {
    if (tab !== 'forum') return;
    let active = true;
    fetch(`/api/community/forum/${encodeURIComponent(match.id)}`)
      .then((res) => res.json())
      .then((data: { posts?: ForumPostItem[] }) => {
        if (active && Array.isArray(data.posts)) setForumPosts(data.posts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tab, match.id]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    const raw = chatInput.trim();
    if (!raw || chatSending) return;
    const { cleanText } = filterProfanity(raw);
    setChatSending(true);
    setChatNotice(null);
    try {
      const authHeaders = await getFirebaseAuthHeaders();
      const res = await fetch(`/api/community/chat/${encodeURIComponent(match.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          userId: user.id,
          username: user.username || user.name,
          color: user.favoriteColor,
          text: cleanText,
        }),
      });
      const data = (await res.json()) as {
        message?: ChatMessageItem;
        points?: number;
        error?: string;
      };
      if (!res.ok || !data.message) {
        setChatNotice(data.error ?? 'Mesaj gönderilemedi, lütfen biraz bekleyin.');
        return;
      }
      setChatMessages((prev) => [...prev, data.message!]);
      setChatInput('');
      setChatNotice(`+5 sadakat puanı kazandınız! (Toplam: ${data.points ?? 5} P)`);
    } catch {
      setChatNotice('Mesaj şu anda gönderilemedi.');
    } finally {
      setChatSending(false);
    }
  };

  const handleSendForum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    const raw = forumComment.trim();
    if (raw.length < 3 || forumSending) return;
    const { cleanText } = filterProfanity(raw);
    setForumSending(true);
    setForumNotice(null);
    try {
      const authHeaders = await getFirebaseAuthHeaders();
      const res = await fetch(`/api/community/forum/${encodeURIComponent(match.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          userId: user.id,
          username: user.username || user.name,
          color: user.favoriteColor,
          prediction: forumPred,
          scoreGuess: forumScore.trim().slice(0, 10),
          comment: cleanText,
        }),
      });
      const data = (await res.json()) as { post?: ForumPostItem; points?: number; error?: string };
      if (!res.ok || !data.post) {
        setForumNotice(data.error ?? 'Yorum şu anda gönderilemedi.');
        return;
      }
      setForumPosts((prev) => [data.post!, ...prev]);
      setForumComment('');
      setForumScore('');
      setForumNotice(
        `Tahmininiz yayınlandı! +10 sadakat puanı kazandınız (Toplam: ${data.points ?? 10} P)`
      );
    } finally {
      setForumSending(false);
    }
  };

  const handleLikePost = async (postId: string) => {
    const authHeaders = await getFirebaseAuthHeaders();
    const res = await fetch(`/api/community/forum/${encodeURIComponent(match.id)}/${encodeURIComponent(postId)}/like`, {
      method: 'POST',
      headers: authHeaders,
    });
    const data = (await res.json()) as { likes?: number };
    if (typeof data.likes === 'number') {
      setForumPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, likes: data.likes! } : p))
      );
    }
  };

  const odds = detail?.odds ?? match.odds;
  const winProb = detail?.winProb ?? match.winProb;
  const qs = detail?.quickStats ?? match.quickStats;
  const rawSim = detail?.simulation ?? match.simulation;
  const sim =
    lang === 'tr'
      ? {
          ...rawSim,
          labelTr: translateCommentaryTextTr(rawSim.labelTr) || rawSim.labelTr,
          detailTr: translateCommentaryTextTr(rawSim.detailTr) || rawSim.detailTr,
        }
      : rawSim;
  const tips = detail?.tips?.length ? detail.tips : match.tips;
  const rawCommentary =
    detail?.commentary && detail.commentary.length > 0
      ? detail.commentary
      : (detail?.events ?? []).map((ev, i) => ({
          id: ev.id || `ev-${i}`,
          minute: ev.minute,
          text: ev.text,
          type:
            ev.type === 'goal' || ev.type === 'penalty' || ev.type === 'own_goal'
              ? 'goal'
              : ev.type === 'yellow_card' || ev.type === 'red_card'
                ? 'card'
                : ev.type === 'substitution'
                  ? 'sub'
                  : ev.type === 'corner'
                    ? 'corner'
                    : ev.type === 'shot'
                      ? 'shot'
                      : 'info',
          teamSide: ev.teamSide,
        }));
  const commentary = rawCommentary.map((cm) => ({
    ...cm,
    text: lang === 'tr' ? translateCommentaryTextTr(cm.text) : cm.text,
  }));
  const localizedClockText = lang === 'tr' ? translatePeriodTextTr(clockText) : clockText;
  const localizedPeriodLabel =
    lang === 'tr'
      ? translatePeriodTextTr(periodLabel || match.shortDetail)
      : periodLabel || match.shortDetail;

  return (
    <div
      className="fixed inset-0 z-50 w-full max-w-full overflow-hidden flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${match.home.name} - ${match.away.name}`}
    >
      <div
        className="w-full max-w-full sm:max-w-3xl min-w-0 h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col rounded-none sm:rounded-2xl border-0 sm:border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: isGoalPosition ? 'rgba(239,68,68,0.85)' : 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar (safe-area aware with clear mobile Back + Close buttons) */}
        <div
          className="shrink-0 w-full min-w-0 pt-safe flex items-center justify-between gap-2 px-3 sm:px-4 pb-3 border-b"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
        >
          <div className="min-w-0 flex-1 flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onClose}
              className="sm:hidden inline-flex items-center gap-0.5 px-2 py-1.5 rounded-lg border text-xs font-bold shrink-0 cursor-pointer"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
              aria-label={lang === 'en' ? 'Back' : 'Geri'}
            >
              <ChevronLeft className="w-4 h-4 -ml-0.5" aria-hidden="true" />
              <span>{lang === 'en' ? 'Back' : 'Geri'}</span>
            </button>
            <span className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {match.leagueName}
            </span>
            <span className="shrink-0 hidden sm:inline" style={{ color: 'var(--text-muted)' }}>·</span>
            <span className="truncate hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
              {match.country}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(match.id)}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border cursor-pointer shrink-0"
              style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
              aria-label="Favori"
            >
              <Star
                className="w-4 h-4"
                style={{ color: isFavorite ? 'var(--fav-color)' : 'var(--text-muted)' }}
                fill={isFavorite ? 'var(--fav-color)' : 'none'}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border cursor-pointer shrink-0"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
              aria-label={lang === 'en' ? 'Close' : 'Kapat'}
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Red flashing banner */}
        {isGoalPosition && (
          <div className="shrink-0 px-4 py-2 flex items-center justify-center gap-2.5 animate-goal-flash">
            <span className="w-3 h-3 rounded-full bg-white animate-goal-light shrink-0" aria-hidden="true" />
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-sm font-extrabold tracking-wide">{t.goalPosition}</span>
            <span className="text-xs font-semibold opacity-90 truncate">{dangerText}</span>
          </div>
        )}

        {/* Scoreboard Hero */}
        <div
          className="shrink-0 w-full min-w-0 overflow-hidden px-3 sm:px-6 py-3.5 sm:py-4 border-b"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
            <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
              <TeamColorBadge
                primaryColor={match.home.primaryColor}
                secondaryColor={match.home.secondaryColor}
                abbreviation={match.home.abbreviation}
                name={match.home.name}
                logo={match.home.logo}
                size="md"
              />
              <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                <span>{match.home.name}</span>
                {Math.max(match.home.redCards ?? 0, qs?.homeRed ?? 0) > 0 && (
                  <span
                    className="inline-flex items-center justify-center min-w-[16px] h-[20px] px-0.5 rounded-[2px] bg-red-600 text-white text-[10.5px] font-mono-tabular font-extrabold leading-none shrink-0"
                    title="Kırmızı Kart"
                  >
                    {Math.max(match.home.redCards ?? 0, qs?.homeRed ?? 0)}
                  </span>
                )}
              </div>
              {detail?.homeStanding && (
                <div className="text-[10.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                  {detail.homeStanding.rank}. · {detail.homeStanding.points}P
                </div>
              )}
            </div>

            <div className="flex flex-col items-center justify-center px-2">
              <div className="flex items-center gap-1.5 mb-1">
                {isLive && !match.isHalftime && (
                  <span className="w-2 h-2 rounded-full animate-live-pulse" style={{ backgroundColor: 'var(--accent-brand)' }} aria-hidden="true" />
                )}
                <span className="font-mono-tabular text-sm font-bold" style={{ color: isLive ? 'var(--live-text)' : 'var(--text-muted)' }}>
                  {localizedClockText}
                </span>
              </div>
              <div className="font-display text-4xl font-extrabold tabular-nums tracking-tight leading-none" style={{ color: 'var(--text-primary)' }}>
                {match.state === 'pre' ? '–' : `${match.home.score || '0'} - ${match.away.score || '0'}`}
              </div>
              <div className="text-[11px] font-medium mt-1" style={{ color: 'var(--text-muted)' }}>
                {localizedPeriodLabel}
              </div>
            </div>

            <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
              <TeamColorBadge
                primaryColor={match.away.primaryColor}
                secondaryColor={match.away.secondaryColor}
                abbreviation={match.away.abbreviation}
                name={match.away.name}
                logo={match.away.logo}
                size="md"
              />
              <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                <span>{match.away.name}</span>
                {Math.max(match.away.redCards ?? 0, qs?.awayRed ?? 0) > 0 && (
                  <span
                    className="inline-flex items-center justify-center min-w-[16px] h-[20px] px-0.5 rounded-[2px] bg-red-600 text-white text-[10.5px] font-mono-tabular font-extrabold leading-none shrink-0"
                    title="Kırmızı Kart"
                  >
                    {Math.max(match.away.redCards ?? 0, qs?.awayRed ?? 0)}
                  </span>
                )}
              </div>
              {detail?.awayStanding && (
                <div className="text-[10.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                  {detail.awayStanding.rank}. · {detail.awayStanding.points}P
                </div>
              )}
            </div>
          </div>

          {showBettingBulletin && (
            <div className="mt-3 space-y-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] font-mono-tabular font-semibold">
                <span className="whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{t.winProbHome} %{winProb.homePct}</span>
                {winProb.drawPct > 0 && <span className="whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>{t.winProbDraw} %{winProb.drawPct}</span>}
                <span className="whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{t.winProbAway} %{winProb.awayPct}</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden flex" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                <div className="h-full" style={{ width: `${winProb.homePct}%`, backgroundColor: match.home.primaryColor }} />
                {winProb.drawPct > 0 && <div className="h-full opacity-55" style={{ width: `${winProb.drawPct}%`, backgroundColor: 'var(--text-muted)' }} />}
                <div className="h-full" style={{ width: `${winProb.awayPct}%`, backgroundColor: match.away.primaryColor }} />
              </div>
            </div>
          )}
        </div>

        {/* Detail Tabs (horizontally scrollable with arrow controls & wheel support) */}
        <div
          className="relative shrink-0 w-full min-w-0 max-w-full overflow-hidden border-b"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
        >
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollTabsBy(-220)}
              aria-label="Sola kaydır"
              className="absolute left-0 top-0 bottom-0 z-10 w-8 flex items-center justify-center cursor-pointer transition-opacity hover:opacity-100"
              style={{
                background:
                  'linear-gradient(to right, var(--bg-subtle) 65%, transparent)',
                color: 'var(--text-primary)',
              }}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <div
            ref={tabStripRef}
            onScroll={updateTabScrollState}
            className="flex items-center px-2 gap-0.5 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x"
            role="tablist"
            aria-label="Maç detay sekmeleri"
          >
            {(
              [
                { id: 'stats', label: t.tabStats, Icon: Activity },
                { id: 'sim', label: t.tabSim, Icon: Radio },
                { id: 'chat', label: t.tabChat, Icon: MessageSquare },
                { id: 'forum', label: t.tabForum, Icon: MessageCircle },
                { id: 'commentary', label: t.tabCommentary, Icon: FileText },
                { id: 'tips', label: t.tabTips, Icon: Lightbulb },
                { id: 'rosters', label: t.tabRosters, Icon: Users },
                { id: 'form', label: t.tabForm, Icon: Trophy },
                { id: 'odds', label: t.tabOdds, Icon: TrendingUp },
                { id: 'info', label: t.tabInfo, Icon: AlertCircle },
              ] as const
            )
              .filter((item) => showBettingBulletin || (item.id !== 'tips' && item.id !== 'odds'))
              .map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={(e) => {
                    setTab(id);
                    e.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'nearest',
                      block: 'nearest',
                    });
                  }}
                  className="relative inline-flex items-center gap-1.5 px-2.5 py-3 sm:py-2.5 text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  style={{ color: active ? 'var(--text-primary)' : 'var(--text-muted)' }}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                  {active && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2px]"
                      style={{ backgroundColor: 'var(--accent-brand)' }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollTabsBy(220)}
              aria-label="Sağa kaydır"
              className="absolute right-0 top-0 bottom-0 z-10 w-8 flex items-center justify-center cursor-pointer transition-opacity hover:opacity-100"
              style={{
                background:
                  'linear-gradient(to left, var(--bg-subtle) 65%, transparent)',
                color: 'var(--text-primary)',
              }}
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 min-w-0 w-full overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 space-y-4 pb-safe">
          {loading && !detail && (
            <div className="space-y-2.5 py-2">
              <div className="h-12 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
              <div className="h-12 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
            </div>
          )}

          {error && !detail && (
            <div className="rounded-xl border p-4 text-sm text-center" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
              {error}
            </div>
          )}

          {tab === 'sim' && (
            <MatchSimulation
              sim={sim}
              home={match.home}
              away={match.away}
              lang={lang}
              isLive={isLive}
            />
          )}

          {tab === 'stats' && (
            <div className="space-y-4 min-w-0">
              {/* Maç Anlatımı placed right above the 4 hero stats */}
              <div
                className="rounded-xl border overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <div
                  className="px-3.5 py-2.5 border-b flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-extrabold truncate" style={{ color: 'var(--text-primary)' }}>
                      {lang === 'en' ? 'Match Commentary' : 'Maç Anlatımı'}
                    </span>
                    {commentary.length > 0 && (
                      <span
                        className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
                      >
                        {commentary.length}
                      </span>
                    )}
                  </div>
                  {commentary.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTab('commentary')}
                      className="text-[11px] font-extrabold text-red-600 dark:text-red-400 hover:underline shrink-0 cursor-pointer"
                    >
                      {lang === 'en' ? 'View All' : 'Tümünü Gör'}
                    </button>
                  )}
                </div>

                {commentary.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {match.state === 'pre'
                      ? lang === 'en'
                        ? 'Commentary will appear here once the match starts.'
                        : 'Maç henüz başlamadı — canlı anlatım başladığında burada görünecek.'
                      : lang === 'en'
                        ? 'Live commentary feed is not available for this match yet.'
                        : 'Bu karşılaşma için yazılı maç anlatımı henüz yayınlanmadı.'}
                  </div>
                ) : (
                  <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                    {commentary.slice(0, 4).map((cm) => (
                      <div
                        key={cm.id}
                        className="px-3.5 py-2 flex items-start gap-2.5 text-xs"
                        style={{ borderColor: 'var(--border-hairline)' }}
                      >
                        <span
                          className="font-mono-tabular font-bold w-11 shrink-0 pt-0.5"
                          style={{ color: 'var(--live-text)' }}
                        >
                          {cm.minute || '—'}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                          style={{ backgroundColor: getCommentaryDotColor(cm.type) }}
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed flex-1 min-w-0 break-words" style={{ color: 'var(--text-primary)' }}>
                          {cm.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Prominent 4 Hero Stats with Icons: Corners, Cards, Shots on Target, Shots */}
              {qs && match.sport === 'soccer' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}>
                    <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      <Flag className="w-3.5 h-3.5" style={{ color: 'var(--accent-brand)' }} aria-hidden="true" />
                      <span>{t.corners}</span>
                    </div>
                    <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                      {qs.homeCorners} - {qs.awayCorners}
                    </div>
                  </div>
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}>
                    <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      <span className="inline-flex items-center -space-x-1" aria-hidden="true">
                        <span className="w-2.5 h-3.5 rounded-[1.5px] bg-yellow-400 border border-black/15" />
                        <span className="w-2.5 h-3.5 rounded-[1.5px] bg-red-600 border border-black/15" />
                      </span>
                      <span>{t.cards}</span>
                    </div>
                    <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                      {qs.homeYellow + qs.homeRed} - {qs.awayYellow + qs.awayRed}
                    </div>
                  </div>
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}>
                    <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      <Target className="w-3.5 h-3.5" style={{ color: '#16A34A' }} aria-hidden="true" />
                      <span>{t.shotsOnTarget}</span>
                    </div>
                    <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                      {qs.homeShotsOnTarget} - {qs.awayShotsOnTarget}
                    </div>
                  </div>
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}>
                    <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      <Crosshair className="w-3.5 h-3.5" style={{ color: '#2563EB' }} aria-hidden="true" />
                      <span>{t.shots}</span>
                    </div>
                    <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                      {qs.homeTotalShots} - {qs.awayTotalShots}
                    </div>
                  </div>
                </div>
              )}

              {/* Compact Live Pitch Simulation right inside Stats view for instant awareness */}
              {match.sport === 'soccer' && (
                <MatchSimulation
                  sim={sim}
                  home={match.home}
                  away={match.away}
                  lang={lang}
                  isLive={isLive}
                />
              )}

              {/* xG Card */}
              {detail?.xg && (
                <div className="rounded-xl border p-4 space-y-2.5" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{t.xgTitle}</span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {detail.xg.isEstimated ? t.xgEstimated : t.xgOfficial}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-display text-3xl font-extrabold tabular-nums">
                    <span style={{ color: match.home.primaryColor }}>{detail.xg.homeXg.toFixed(2)}</span>
                    <span className="text-xs font-sans font-semibold" style={{ color: 'var(--text-muted)' }}>–</span>
                    <span style={{ color: match.away.primaryColor }}>{detail.xg.awayXg.toFixed(2)}</span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden flex gap-0.5" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="h-full" style={{ width: `${detail.xg.homePercent}%`, backgroundColor: match.home.primaryColor }} />
                    <div className="h-full" style={{ width: `${detail.xg.awayPercent}%`, backgroundColor: match.away.primaryColor }} />
                  </div>
                </div>
              )}

              {/* Full Stats Bars */}
              {detail && detail.stats.length > 0 && (
                <div className="space-y-3.5">
                  {detail.stats.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>{row.homeValue}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                        <span className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>{row.awayValue}</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden flex gap-0.5" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                        <div className="h-full" style={{ width: `${row.homePercent}%`, backgroundColor: match.home.primaryColor }} />
                        <div className="h-full" style={{ width: `${row.awayPercent}%`, backgroundColor: match.away.primaryColor }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'commentary' && (
            <div className="space-y-2">
              {commentary.length === 0 ? (
                <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  Canlı anlatım henüz başlamadı.
                </div>
              ) : (
                commentary.map((cm) => (
                  <div
                    key={cm.id}
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                  >
                    <span className="font-mono-tabular text-xs font-bold w-12 shrink-0 pt-0.5" style={{ color: 'var(--live-text)' }}>
                      {cm.minute || '--'}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                      style={{ backgroundColor: getCommentaryDotColor(cm.type) }}
                      aria-hidden="true"
                    />
                    <span className="text-xs sm:text-sm leading-relaxed flex-1 min-w-0" style={{ color: 'var(--text-primary)' }}>
                      {cm.text}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'tips' && (
            <div className="space-y-3">
              {tips.map((tip) => (
                <div
                  key={tip.id}
                  className="rounded-xl border p-4 space-y-2"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                        {tip.market}
                      </span>
                      <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
                      <span className="font-display text-xl font-extrabold" style={{ color: 'var(--success-text)' }}>
                        {tip.pick}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      {t.simConfidence}: %{tip.confidence}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="h-full bg-emerald-500" style={{ width: `${tip.confidence}%` }} />
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {lang === 'en' ? tip.reasonEn : tip.reasonTr}
                  </p>
                </div>
              ))}
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t.tipsDisclaimer}
              </p>
            </div>
          )}

          {tab === 'rosters' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1 p-1 rounded-lg w-fit" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                {(
                  [
                    { id: 'both', label: 'İki Takım' },
                    { id: 'home', label: match.home.shortName },
                    { id: 'away', label: match.away.shortName },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRosterSide(opt.id)}
                    className="px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: rosterSide === opt.id ? 'var(--bg-surface)' : 'transparent',
                      color: rosterSide === opt.id ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className={`grid gap-4 ${rosterSide === 'both' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                {(rosterSide === 'both' || rosterSide === 'home') && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <TeamColorBadge
                        primaryColor={match.home.primaryColor}
                        secondaryColor={match.home.secondaryColor}
                        abbreviation={match.home.abbreviation}
                        name={match.home.name}
                        logo={match.home.logo}
                        size="xs"
                      />
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{match.home.name}</span>
                    </div>
                    {renderRosterList(detail?.homeRoster ?? [], match.home.primaryColor)}
                  </div>
                )}
                {(rosterSide === 'both' || rosterSide === 'away') && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <TeamColorBadge
                        primaryColor={match.away.primaryColor}
                        secondaryColor={match.away.secondaryColor}
                        abbreviation={match.away.abbreviation}
                        name={match.away.name}
                        logo={match.away.logo}
                        size="xs"
                      />
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{match.away.name}</span>
                    </div>
                    {renderRosterList(detail?.awayRoster ?? [], match.away.primaryColor)}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'form' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderStandingCard(match.home, detail?.homeStanding ?? null, detail?.homeLastFive ?? [])}
              {renderStandingCard(match.away, detail?.awayStanding ?? null, detail?.awayLastFive ?? [])}
            </div>
          )}

          {tab === 'odds' && odds && (
            <div className="space-y-4">
              <div className="rounded-xl border p-4 space-y-3" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}>
                <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>Maç Sonucu (MS)</div>
                <div className={`grid gap-2.5 ${match.sport === 'soccer' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  <div className="rounded-lg border p-3 text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>MS 1</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5">{formatOdd(odds.ms1)}</div>
                    <div className="text-[10px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>%{winProb.homePct}</div>
                  </div>
                  {match.sport === 'soccer' && (
                    <div className="rounded-lg border p-3 text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>MS X</div>
                      <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5">{formatOdd(odds.msX)}</div>
                      <div className="text-[10px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>%{winProb.drawPct}</div>
                    </div>
                  )}
                  <div className="rounded-lg border p-3 text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>MS 2</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5">{formatOdd(odds.ms2)}</div>
                    <div className="text-[10px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>%{winProb.awayPct}</div>
                  </div>
                </div>
              </div>

              {odds.totalLine !== null && odds.over !== null && odds.under !== null && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{odds.totalLine} Üst</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums">{formatOdd(odds.over)}</div>
                  </div>
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{odds.totalLine} Alt</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums">{formatOdd(odds.under)}</div>
                  </div>
                </div>
              )}

              {odds.bttsYes !== null && odds.bttsNo !== null && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>KG Var</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums">{formatOdd(odds.bttsYes)}</div>
                  </div>
                  <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>KG Yok</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums">{formatOdd(odds.bttsNo)}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'chat' && (
            <div className="space-y-3">
              <div
                className="rounded-xl border p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                <span style={{ color: 'var(--text-secondary)' }}>
                  Canlı tribün sohbeti · Her mesaj <strong>+5 sadakat puanı</strong>
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  İlk 3’e GoleBak Premium
                </span>
              </div>

              <div
                className="rounded-xl border p-3 space-y-2.5 max-h-[320px] min-h-[180px] overflow-y-auto"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
              >
                {chatMessages.length === 0 ? (
                  <div className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    Bu maç için henüz mesaj yok. İlk yorumu sen yaz, +5 sadakat puanı kazan!
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-lg px-3 py-2 border text-xs space-y-0.5"
                      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {msg.avatarDataUrl ? (
                            <img
                              src={msg.avatarDataUrl}
                              alt={msg.username}
                              className="w-5 h-5 rounded-full object-cover shrink-0 border border-black/10"
                            />
                          ) : (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: msg.color || '#DC2626' }}
                            />
                          )}
                          <span className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                            @{msg.username}
                          </span>
                          {msg.isPremium && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-500 shrink-0">
                              <Crown className="w-3 h-3" aria-hidden="true" />
                              Premium
                            </span>
                          )}
                        </div>
                        <span className="font-mono-tabular text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                          {new Date(msg.createdAt).toLocaleTimeString('tr-TR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {msg.text}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {chatNotice && (
                <div
                  className={`text-xs font-semibold ${
                    chatNotice.startsWith('+') ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                >
                  {chatNotice}
                </div>
              )}

              <form onSubmit={handleSendChat} className="flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  maxLength={240}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={
                    user
                      ? `@${user.username} olarak maç hakkında yaz...`
                      : 'Mesaj yazmak için kullanıcı adı seçin...'
                  }
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={chatSending}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{user ? 'Gönder' : 'Giriş'}</span>
                </button>
              </form>
            </div>
          )}

          {tab === 'forum' && (
            <div className="space-y-4">
              {/* Pre-match facts & probable lineups */}
              <div
                className="rounded-xl border p-3.5 space-y-3"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Maç Öncesi Özeti & Muhtemel Kadrolar
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Önceki maç kadrolarına göre
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border p-2.5 space-y-1" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                    <div className="font-bold" style={{ color: match.home.primaryColor }}>
                      {match.home.name} · Muhtemel 11
                    </div>
                    <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {(detail?.homeRoster ?? []).filter((p) => p.starter).length > 0
                        ? (detail?.homeRoster ?? [])
                            .filter((p) => p.starter)
                            .slice(0, 11)
                            .map((p) => p.shortName)
                            .join(', ')
                        : 'Önceki resmi kadro bilgisi henüz yayınlanmadı; maç saati yaklaştığında güncellenir.'}
                    </p>
                  </div>
                  <div className="rounded-lg border p-2.5 space-y-1" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
                    <div className="font-bold" style={{ color: match.away.primaryColor }}>
                      {match.away.name} · Muhtemel 11
                    </div>
                    <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {(detail?.awayRoster ?? []).filter((p) => p.starter).length > 0
                        ? (detail?.awayRoster ?? [])
                            .filter((p) => p.starter)
                            .slice(0, 11)
                            .map((p) => p.shortName)
                            .join(', ')
                        : 'Önceki resmi kadro bilgisi henüz yayınlanmadı; maç saati yaklaştığında güncellenir.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Forum prediction form */}
              <form
                onSubmit={handleSendForum}
                className="rounded-xl border p-3.5 space-y-3"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Tahminini Paylaş (+10 Sadakat Puanı)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(['MS 1', 'MS X', 'MS 2', '2.5 Üst', '2.5 Alt', 'KG Var'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setForumPred(opt)}
                        className="px-2 py-1 rounded border text-[11px] font-bold cursor-pointer"
                        style={{
                          backgroundColor: forumPred === opt ? 'var(--accent-brand)' : 'var(--bg-surface)',
                          borderColor: forumPred === opt ? 'var(--accent-brand)' : 'var(--border-hairline)',
                          color: forumPred === opt ? '#FFFFFF' : 'var(--text-secondary)',
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={forumScore}
                    maxLength={10}
                    onChange={(e) => setForumScore(e.target.value)}
                    placeholder="Skor (örn. 2-1)"
                    className="sm:w-28 px-3 py-2 rounded-lg border text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-red-500"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                  <input
                    type="text"
                    value={forumComment}
                    maxLength={320}
                    onChange={(e) => setForumComment(e.target.value)}
                    placeholder="Maç analizinizi ve tahmininizi yazın..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                  <button
                    type="submit"
                    disabled={forumSending}
                    className="px-4 py-2 rounded-lg text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {user ? 'Tahmini Gönder' : 'Giriş & Gönder'}
                  </button>
                </div>
                {forumNotice && <div className="text-xs font-semibold text-emerald-500">{forumNotice}</div>}
              </form>

              {/* Community User Predictions Summary */}
              {forumPosts.length > 0 && (
                <div
                  className="rounded-xl border p-3.5 space-y-2"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    <span>Kullanıcı Tahminleri Özeti</span>
                    <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {forumPosts.length} tahmin
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['MS 1', 'MS X', 'MS 2', '2.5 Üst', '2.5 Alt', 'KG Var'] as const).map((key) => {
                      const count = forumPosts.filter((p) => p.prediction === key).length;
                      if (count === 0) return null;
                      const pct = Math.round((count / forumPosts.length) * 100);
                      return (
                        <div
                          key={key}
                          className="rounded-lg border px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5"
                          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                        >
                          <span style={{ color: 'var(--text-primary)' }}>{key}</span>
                          <span className="font-mono-tabular text-red-600 dark:text-red-400">%{pct}</span>
                          <span className="font-mono-tabular" style={{ color: 'var(--text-muted)' }}>({count})</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Forum Posts */}
              <div className="space-y-2.5">
                {forumPosts.length === 0 ? (
                  <div className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    Bu maç için henüz forum tahmini paylaşılmadı. İlk analizi sen yap!
                  </div>
                ) : (
                  forumPosts.map((post) => (
                    <div
                      key={post.id}
                      className="rounded-xl border p-3.5 space-y-2 text-xs"
                      style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {post.avatarDataUrl ? (
                            <img
                              src={post.avatarDataUrl}
                              alt={post.username}
                              className="w-5 h-5 rounded-full object-cover shrink-0 border border-black/10"
                            />
                          ) : (
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: post.color }} />
                          )}
                          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                            @{post.username}
                          </span>
                          {post.isPremium && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-500">
                              <Crown className="w-3 h-3" aria-hidden="true" />
                              Premium
                            </span>
                          )}
                          <span style={{ color: 'var(--text-muted)' }}>·</span>
                          <span className="font-extrabold text-emerald-500">{post.prediction}</span>
                          {post.scoreGuess && (
                            <span className="font-mono-tabular font-bold" style={{ color: 'var(--text-secondary)' }}>
                              ({post.scoreGuess})
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLikePost(post.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer hover:text-red-500"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span className="font-mono-tabular">{post.likes}</span>
                        </button>
                      </div>
                      <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {post.comment}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'info' && (
            <div className="space-y-3 text-sm">
              {/* Weather Card */}
              <div className="flex items-center gap-3 p-3.5 rounded-xl border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
                <CloudSun className="w-5 h-5 shrink-0 text-amber-500" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Stadyum Hava Durumu</div>
                  {detail?.weather ? (
                    <div className="font-bold flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-base">{detail.weather.tempC}°C</span>
                      <span>· {detail.weather.conditionTr}</span>
                      {detail.weather.windKmh !== undefined && (
                        <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                          Rüzgar {detail.weather.windKmh} km/s
                        </span>
                      )}
                      {detail.weather.humidityPct !== undefined && (
                        <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                          Nem %{detail.weather.humidityPct}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {(detail?.city ?? match.city) ? `${detail?.city ?? match.city} için anlık hava durumu alınamadı.` : 'Maç şehri bilgisi henüz paylaşılmadı.'}
                    </div>
                  )}
                </div>
              </div>

              {/* Manager Change Status */}
              {detail?.managers && detail.managers.length > 0 && (
                <div className="p-3.5 rounded-xl border space-y-2" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
                  <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    <Briefcase className="w-4 h-4 text-red-500" />
                    <span>Teknik Direktör Durumu</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {detail.managers.map((m) => (
                      <div
                        key={m.teamSide}
                        className="p-2.5 rounded-lg border space-y-0.5"
                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                      >
                        <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                          {m.teamName} · {m.coachName}
                        </div>
                        <div
                          className={`text-[11px] font-semibold ${m.recentlyChanged ? 'text-amber-500' : ''}`}
                          style={m.recentlyChanged ? undefined : { color: 'var(--text-muted)' }}
                        >
                          {m.noteTr}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Injuries & Suspensions */}
              <div className="p-3.5 rounded-xl border space-y-2" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                  <UserX className="w-4 h-4 text-red-500" />
                  <span>Sakatlık & Cezalı Raporu</span>
                </div>
                {detail?.injuries && detail.injuries.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {detail.injuries.map((inj, i) => (
                      <div
                        key={`${inj.player}-${i}`}
                        className="p-2.5 rounded-lg border flex items-center justify-between gap-2"
                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                            {inj.player}
                          </div>
                          <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                            {inj.teamSide === 'home' ? match.home.shortName : match.away.shortName} ·{' '}
                            {lang === 'tr' ? translateInjuryTextTr(inj.detail) : inj.detail}
                          </div>
                        </div>
                        <span className="text-[10.5px] font-extrabold text-red-500 shrink-0">
                          {lang === 'tr' ? translateInjuryTextTr(inj.status) : inj.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Resmi veri akışında bu maç için bildirilen sakat veya cezalı oyuncu bulunmuyor.
                  </div>
                )}
              </div>

              {(detail?.venue || match.venue) && (
                <div className="flex items-center gap-3 p-3 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Stadyum / Salon</div>
                    <div className="font-semibold">{detail?.venue ?? match.venue}{(detail?.city ?? match.city) ? `, ${detail?.city ?? match.city}` : ''}</div>
                  </div>
                </div>
              )}
              {detail?.attendance ? (
                <div className="flex items-center gap-3 p-3 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
                  <Users className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Seyirci</div>
                    <div className="font-mono-tabular font-semibold">{detail.attendance.toLocaleString('tr-TR')}</div>
                  </div>
                </div>
              ) : null}
              {detail?.officials && detail.officials.length > 0 && (
                <div className="flex items-start gap-3 p-3 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
                  <Shield className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }} />
                  <div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Hakem Ekibi</div>
                    <div className="font-semibold">{detail.officials.join(' · ')}</div>
                  </div>
                </div>
              )}
              {detail?.headline && (
                <div className="p-3.5 rounded-lg border text-xs leading-relaxed" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
                  {lang === 'tr' ? translateCommentaryTextTr(detail.headline) : detail.headline}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
