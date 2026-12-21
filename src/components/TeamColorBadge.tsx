import { getContrastText } from '../utils/formatters';

interface TeamColorBadgeProps {
  primaryColor: string;
  secondaryColor: string;
  abbreviation: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export function TeamColorBadge({
  primaryColor,
  secondaryColor,
  abbreviation,
  name,
  size = 'sm',
}: TeamColorBadgeProps) {
  const textColor = getContrastText(primaryColor);
  const label = abbreviation.slice(0, 3);

  const dims =
    size === 'lg'
      ? 'w-14 h-14 rounded-xl text-base tracking-tight border-2'
      : size === 'md'
        ? 'w-9 h-9 rounded-lg text-[11px] tracking-tight border'
        : 'w-7 h-7 rounded-md text-[10px] tracking-tight border';

  const stripeHeight = size === 'lg' ? 'h-2.5' : 'h-1.5';

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center font-display font-extrabold select-none ${dims}`}
      style={{
        backgroundColor: primaryColor,
        color: textColor,
        borderColor: 'var(--border-strong)',
      }}
      title={`${name} — Takım Renkleri`}
      aria-label={`${name} renk amblemi`}
    >
      {/* Diagonal copyright-free team color sash */}
      <span
        className={`absolute -bottom-1 -right-2 w-[150%] ${stripeHeight} -rotate-45 opacity-95 pointer-events-none`}
        style={{ backgroundColor: secondaryColor }}
        aria-hidden="true"
      />
      {/* Top corner secondary accent bar */}
      <span
        className="absolute top-0 left-0 w-full h-[3px] pointer-events-none"
        style={{ backgroundColor: secondaryColor }}
        aria-hidden="true"
      />
      <span className="relative z-10 leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]">
        {label}
      </span>
    </div>
  );
}
