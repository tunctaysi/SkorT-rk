import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { isApiBackendUnavailable } from '../lib/espnDirect';

interface TeamColorBadgeProps {
  primaryColor?: string;
  secondaryColor?: string;
  abbreviation: string;
  name: string;
  logo?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

// Single shared MutationObserver watching html.dark so all badges switch ESPN light/dark crests together
let currentIsDark =
  typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false;
const darkSubscribers = new Set<(val: boolean) => void>();
let observerStarted = false;

function subscribeDarkTheme(cb: (val: boolean) => void): () => void {
  if (typeof document !== 'undefined' && !observerStarted) {
    observerStarted = true;
    const obs = new MutationObserver(() => {
      const next = document.documentElement.classList.contains('dark');
      if (next !== currentIsDark) {
        currentIsDark = next;
        for (const fn of darkSubscribers) fn(next);
      }
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  darkSubscribers.add(cb);
  return () => {
    darkSubscribers.delete(cb);
  };
}

function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    return subscribeDarkTheme(setIsDark);
  }, []);
  return isDark;
}

function buildLogoCandidates(rawLogo: string | undefined, isDark: boolean): string[] {
  if (!rawLogo) return [];
  const trimmed = rawLogo.trim();
  if (!trimmed) return [];

  const normalized = trimmed.replace(/^http:\/\//i, 'https://');
  const isEspn = /^https:\/\/([a-z0-9-]+\.)*espncdn\.com\//i.test(normalized);

  if (isEspn) {
    if (isApiBackendUnavailable()) {
      return [normalized];
    }
    const themeParam = isDark ? '&theme=dark' : '';
    const proxied = `/api/team-logo?url=${encodeURIComponent(normalized)}${themeParam}`;
    const list = [proxied];
    if (isDark) {
      // Fallback to light proxied crest if dark variant fails, then direct ESPN CDN
      list.push(`/api/team-logo?url=${encodeURIComponent(normalized)}`);
    }
    list.push(normalized);
    return list;
  }

  return [normalized];
}

export function TeamColorBadge({ name, logo, size = 'sm' }: TeamColorBadgeProps) {
  const isDark = useIsDarkTheme();
  const candidates = buildLogoCandidates(logo, isDark);
  const candidatesKey = candidates.join('|');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setAttempt(0);
  }, [candidatesKey]);

  const activeSrc = candidates[attempt];

  const dims =
    size === 'lg'
      ? 'w-14 h-14 rounded-xl'
      : size === 'md'
        ? 'w-9 h-9 rounded-lg'
        : size === 'xs'
          ? 'w-5 h-5 rounded'
          : 'w-7 h-7 rounded-md';

  const pad = size === 'lg' ? 'p-1.5' : size === 'md' ? 'p-1' : 'p-0.5';
  const iconDims =
    size === 'lg' ? 'w-6 h-6' : size === 'md' ? 'w-4 h-4' : size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center select-none transition-colors duration-150 ${dims} ${pad}`}
      title={name}
      aria-label={`${name} logosu`}
    >
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={name}
          decoding="async"
          onError={() => {
            setAttempt((prev) => prev + 1);
          }}
          className="w-full h-full object-contain filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]"
        />
      ) : (
        <Shield
          className={`${iconDims} opacity-45`}
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
