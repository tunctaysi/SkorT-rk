interface CountryFlagProps {
  code: string;
  country?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function CountryFlag({
  code,
  country,
  size = 'sm',
  className = '',
}: CountryFlagProps) {
  const c = (code || '').toUpperCase();
  const dims = size === 'md' ? 'w-[22px] h-[15px]' : 'w-[18px] h-[12px]';
  const wrapClass = `inline-flex items-center justify-center rounded-[2.5px] overflow-hidden shrink-0 border border-black/15 dark:border-white/20 shadow-[0_0_0_0.5px_rgba(0,0,0,0.04)] ${dims} ${className}`;

  const renderInner = () => {
    switch (c) {
      case 'TR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#E30A17" />
            <circle cx="11.5" cy="10" r="5" fill="#FFFFFF" />
            <circle cx="12.9" cy="10" r="4" fill="#E30A17" />
            <polygon
              points="18.2,7.6 18.8,9.3 20.6,9.3 19.1,10.3 19.7,12 18.2,11 16.7,12 17.3,10.3 15.8,9.3 17.6,9.3"
              fill="#FFFFFF"
              transform="rotate(-14 18.2 10)"
            />
          </svg>
        );
      case 'EN':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            <rect x="12.5" width="5" height="20" fill="#CE1124" />
            <rect y="7.5" width="30" height="5" fill="#CE1124" />
          </svg>
        );
      case 'GB':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#012169" />
            <path d="M0 0L30 20M30 0L0 20" stroke="#FFFFFF" strokeWidth="4" />
            <path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" strokeWidth="2" />
            <rect x="12" width="6" height="20" fill="#FFFFFF" />
            <rect y="7" width="30" height="6" fill="#FFFFFF" />
            <rect x="13" width="4" height="20" fill="#C8102E" />
            <rect y="8" width="30" height="4" fill="#C8102E" />
          </svg>
        );
      case 'SC':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#0065BF" />
            <path d="M0 0L30 20M30 0L0 20" stroke="#FFFFFF" strokeWidth="4" />
          </svg>
        );
      case 'WL':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#FFFFFF" />
            <rect y="10" width="30" height="10" fill="#00AB39" />
            <circle cx="15" cy="10" r="4.2" fill="#D30731" />
          </svg>
        );
      case 'NI':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            <rect x="12.5" width="5" height="20" fill="#CE1124" />
            <rect y="7.5" width="30" height="5" fill="#CE1124" />
            <circle cx="15" cy="10" r="3" fill="#FFFFFF" stroke="#CE1124" strokeWidth="0.9" />
          </svg>
        );
      case 'DE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#000000" />
            <rect y="6.7" width="30" height="6.7" fill="#DD0000" />
            <rect y="13.4" width="30" height="6.6" fill="#FFCE00" />
          </svg>
        );
      case 'ES':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#AA151B" />
            <rect y="5" width="30" height="10" fill="#F1BF00" />
            <rect x="6.5" y="7.5" width="3.2" height="5" rx="0.8" fill="#AA151B" opacity="0.85" />
          </svg>
        );
      case 'IT':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#009246" />
            <rect x="10" width="10" height="20" fill="#FFFFFF" />
            <rect x="20" width="10" height="20" fill="#CE2B37" />
          </svg>
        );
      case 'FR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#002395" />
            <rect x="10" width="10" height="20" fill="#FFFFFF" />
            <rect x="20" width="10" height="20" fill="#ED2939" />
          </svg>
        );
      case 'NL':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#AE1C28" />
            <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
            <rect y="13.4" width="30" height="6.6" fill="#21468B" />
          </svg>
        );
      case 'PT':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="12" height="20" fill="#006600" />
            <rect x="12" width="18" height="20" fill="#FF0000" />
            <circle cx="12" cy="10" r="3.2" fill="#FFCC00" stroke="#991B1B" strokeWidth="0.7" />
          </svg>
        );
      case 'BE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#000000" />
            <rect x="10" width="10" height="20" fill="#FAE042" />
            <rect x="20" width="10" height="20" fill="#ED2939" />
          </svg>
        );
      case 'AT':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#ED2939" />
            <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
            <rect y="13.4" width="30" height="6.6" fill="#ED2939" />
          </svg>
        );
      case 'CH':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#D52B1E" />
            <rect x="13" y="4" width="4" height="12" fill="#FFFFFF" />
            <rect x="9" y="8" width="12" height="4" fill="#FFFFFF" />
          </svg>
        );
      case 'GR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#0D5EAF" />
            <rect y="2.2" width="30" height="2.2" fill="#FFFFFF" />
            <rect y="6.6" width="30" height="2.2" fill="#FFFFFF" />
            <rect y="11" width="30" height="2.2" fill="#FFFFFF" />
            <rect y="15.4" width="30" height="2.2" fill="#FFFFFF" />
            <rect width="12" height="11" fill="#0D5EAF" />
            <rect x="4.8" width="2.4" height="11" fill="#FFFFFF" />
            <rect y="4.3" width="12" height="2.4" fill="#FFFFFF" />
          </svg>
        );
      case 'RU':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#FFFFFF" />
            <rect y="6.7" width="30" height="6.7" fill="#0039A6" />
            <rect y="13.4" width="30" height="6.6" fill="#D52B1E" />
          </svg>
        );
      case 'DK':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#C60C30" />
            <rect x="9" width="3.5" height="20" fill="#FFFFFF" />
            <rect y="8.2" width="30" height="3.6" fill="#FFFFFF" />
          </svg>
        );
      case 'NO':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#BA0C2F" />
            <rect x="8.5" width="5" height="20" fill="#FFFFFF" />
            <rect y="7.5" width="30" height="5" fill="#FFFFFF" />
            <rect x="9.7" width="2.6" height="20" fill="#00205B" />
            <rect y="8.7" width="30" height="2.6" fill="#00205B" />
          </svg>
        );
      case 'SE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#006AA7" />
            <rect x="9" width="4" height="20" fill="#FECC00" />
            <rect y="8" width="30" height="4" fill="#FECC00" />
          </svg>
        );
      case 'FI':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            <rect x="8.5" width="4.5" height="20" fill="#003580" />
            <rect y="7.7" width="30" height="4.6" fill="#003580" />
          </svg>
        );
      case 'IE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#169B62" />
            <rect x="10" width="10" height="20" fill="#FFFFFF" />
            <rect x="20" width="10" height="20" fill="#FF883E" />
          </svg>
        );
      case 'CZ':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#FFFFFF" />
            <rect y="10" width="30" height="10" fill="#D7141A" />
            <polygon points="0,0 14,10 0,20" fill="#11457E" />
          </svg>
        );
      case 'RO':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#002B7F" />
            <rect x="10" width="10" height="20" fill="#FCD116" />
            <rect x="20" width="10" height="20" fill="#CE1126" />
          </svg>
        );
      case 'CY':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            <ellipse cx="15" cy="9.5" rx="6" ry="3.2" fill="#D57800" transform="rotate(-12 15 9.5)" />
            <path d="M9.5 14.5C12 16 18 16 20.5 14.5" stroke="#4E5B31" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </svg>
        );
      case 'IL':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            <rect y="2.2" width="30" height="2.6" fill="#0038B8" />
            <rect y="15.2" width="30" height="2.6" fill="#0038B8" />
            <polygon points="15,6.4 18.2,12 11.8,12" fill="none" stroke="#0038B8" strokeWidth="0.9" />
            <polygon points="15,13.6 18.2,8 11.8,8" fill="none" stroke="#0038B8" strokeWidth="0.9" />
          </svg>
        );
      case 'BR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#009739" />
            <polygon points="15,2.5 27,10 15,17.5 3,10" fill="#FEDD00" />
            <circle cx="15" cy="10" r="4.1" fill="#012169" />
            <path d="M11.2 9.4C13.5 8.8 16.5 9.3 18.8 10.6" stroke="#FFFFFF" strokeWidth="0.9" fill="none" />
          </svg>
        );
      case 'AR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#74ACDF" />
            <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
            <rect y="13.4" width="30" height="6.6" fill="#74ACDF" />
            <circle cx="15" cy="10" r="2.2" fill="#F6B40E" />
          </svg>
        );
      case 'MX':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#006847" />
            <rect x="10" width="10" height="20" fill="#FFFFFF" />
            <rect x="20" width="10" height="20" fill="#CE1126" />
            <circle cx="15" cy="10" r="2" fill="#8B5A2B" />
          </svg>
        );
      case 'US':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            {[0, 3.1, 6.2, 9.3, 12.4, 15.5, 18.4].map((y) => (
              <rect key={y} y={y} width="30" height="1.6" fill="#B22234" />
            ))}
            <rect width="13" height="10.8" fill="#3C3B6E" />
            <circle cx="3" cy="3" r="0.8" fill="#FFFFFF" />
            <circle cx="6.5" cy="3" r="0.8" fill="#FFFFFF" />
            <circle cx="10" cy="3" r="0.8" fill="#FFFFFF" />
            <circle cx="4.7" cy="5.5" r="0.8" fill="#FFFFFF" />
            <circle cx="8.3" cy="5.5" r="0.8" fill="#FFFFFF" />
            <circle cx="3" cy="8" r="0.8" fill="#FFFFFF" />
            <circle cx="6.5" cy="8" r="0.8" fill="#FFFFFF" />
            <circle cx="10" cy="8" r="0.8" fill="#FFFFFF" />
          </svg>
        );
      case 'CA':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="7.5" height="20" fill="#FF0000" />
            <rect x="7.5" width="15" height="20" fill="#FFFFFF" />
            <rect x="22.5" width="7.5" height="20" fill="#FF0000" />
            <polygon points="15,4.8 16.5,8.5 19.5,8 17.5,11 19,13.5 15,12.5 11,13.5 12.5,11 10.5,8 13.5,8.5" fill="#FF0000" />
          </svg>
        );
      case 'CO':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#FCD116" />
            <rect y="10" width="30" height="5" fill="#003893" />
            <rect y="15" width="30" height="5" fill="#CE1126" />
          </svg>
        );
      case 'CL':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#FFFFFF" />
            <rect y="10" width="30" height="10" fill="#D52B1E" />
            <rect width="10" height="10" fill="#0039A6" />
            <polygon points="5,2.5 5.8,4.6 8,4.6 6.2,5.9 6.9,8 5,6.7 3.1,8 3.8,5.9 2,4.6 4.2,4.6" fill="#FFFFFF" />
          </svg>
        );
      case 'UY':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            {[2.2, 6.6, 11, 15.4].map((y) => (
              <rect key={y} y={y} width="30" height="2.2" fill="#0038A8" />
            ))}
            <rect width="10" height="10" fill="#FFFFFF" />
            <circle cx="5" cy="5" r="2.6" fill="#FCD116" />
          </svg>
        );
      case 'EC':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#FFDD00" />
            <rect y="10" width="30" height="5" fill="#034EA2" />
            <rect y="15" width="30" height="5" fill="#ED1C24" />
            <circle cx="15" cy="10" r="2" fill="#7C2D12" />
          </svg>
        );
      case 'PE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#D91023" />
            <rect x="10" width="10" height="20" fill="#FFFFFF" />
            <rect x="20" width="10" height="20" fill="#D91023" />
          </svg>
        );
      case 'PY':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#D52B1E" />
            <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
            <rect y="13.4" width="30" height="6.6" fill="#0038A8" />
            <circle cx="15" cy="10" r="1.8" fill="#FCD116" />
          </svg>
        );
      case 'VE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#FFCC00" />
            <rect y="6.7" width="30" height="6.7" fill="#00247D" />
            <rect y="13.4" width="30" height="6.6" fill="#CF142B" />
            <path d="M10.5 11.2C13 9 17 9 19.5 11.2" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="1.2 1.4" fill="none" />
          </svg>
        );
      case 'BO':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#D52B1E" />
            <rect y="6.7" width="30" height="6.7" fill="#F9E300" />
            <rect y="13.4" width="30" height="6.6" fill="#007934" />
          </svg>
        );
      case 'CR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#002B7F" />
            <rect y="3.3" width="30" height="13.4" fill="#FFFFFF" />
            <rect y="6.7" width="30" height="6.6" fill="#CE1126" />
          </svg>
        );
      case 'HN':
      case 'SV':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill={c === 'HN' ? '#00BCE4' : '#0F47AF'} />
            <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
            <rect y="13.4" width="30" height="6.6" fill={c === 'HN' ? '#00BCE4' : '#0F47AF'} />
            <circle cx="15" cy="10" r="1.4" fill={c === 'HN' ? '#00BCE4' : '#FCD116'} />
          </svg>
        );
      case 'GT':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#4997D0" />
            <rect x="10" width="10" height="20" fill="#FFFFFF" />
            <rect x="20" width="10" height="20" fill="#4997D0" />
            <circle cx="15" cy="10" r="2" fill="#4E5B31" />
          </svg>
        );
      case 'SA':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#006C35" />
            <rect x="7" y="7" width="16" height="2.4" rx="1" fill="#FFFFFF" opacity="0.92" />
            <rect x="9" y="12.2" width="12" height="1.2" rx="0.6" fill="#FFFFFF" />
          </svg>
        );
      case 'JP':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            <circle cx="15" cy="10" r="5.5" fill="#BC002D" />
          </svg>
        );
      case 'AU':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#00008B" />
            <rect width="14" height="10" fill="#012169" />
            <path d="M0 0L14 10M14 0L0 10" stroke="#FFFFFF" strokeWidth="1.6" />
            <rect x="6" width="2" height="10" fill="#C8102E" />
            <rect y="4" width="14" height="2" fill="#C8102E" />
            <circle cx="22" cy="6" r="1.1" fill="#FFFFFF" />
            <circle cx="25" cy="10" r="1" fill="#FFFFFF" />
            <circle cx="21" cy="14" r="1.3" fill="#FFFFFF" />
            <circle cx="7" cy="15" r="1.4" fill="#FFFFFF" />
          </svg>
        );
      case 'CN':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#DE2910" />
            <polygon points="6.5,3.5 7.4,6.2 10.2,6.2 7.9,7.8 8.8,10.5 6.5,8.8 4.2,10.5 5.1,7.8 2.8,6.2 5.6,6.2" fill="#FFDE00" />
            <circle cx="12.2" cy="4.2" r="0.8" fill="#FFDE00" />
            <circle cx="13.5" cy="6.8" r="0.8" fill="#FFDE00" />
            <circle cx="13" cy="9.6" r="0.8" fill="#FFDE00" />
          </svg>
        );
      case 'TH':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#A51931" />
            <rect y="3.3" width="30" height="13.4" fill="#F4F5F8" />
            <rect y="6.7" width="30" height="6.6" fill="#2D2A4A" />
          </svg>
        );
      case 'ID':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#CE1126" />
            <rect y="10" width="30" height="10" fill="#FFFFFF" />
          </svg>
        );
      case 'IN':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#FF9933" />
            <rect y="6.7" width="30" height="6.7" fill="#FFFFFF" />
            <rect y="13.4" width="30" height="6.6" fill="#138808" />
            <circle cx="15" cy="10" r="2.2" fill="none" stroke="#000080" strokeWidth="0.9" />
          </svg>
        );
      case 'MY':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#FFFFFF" />
            {[0, 3.1, 6.2, 9.3, 12.4, 15.5, 18.4].map((y) => (
              <rect key={y} y={y} width="30" height="1.6" fill="#CC0001" />
            ))}
            <rect width="14" height="10.8" fill="#010066" />
            <circle cx="6.2" cy="5.4" r="2.8" fill="#FFCC00" />
            <circle cx="7.2" cy="5.4" r="2.2" fill="#010066" />
          </svg>
        );
      case 'SG':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#EF3340" />
            <rect y="10" width="30" height="10" fill="#FFFFFF" />
            <circle cx="7.5" cy="5.2" r="2.8" fill="#FFFFFF" />
            <circle cx="8.6" cy="5.2" r="2.2" fill="#EF3340" />
          </svg>
        );
      case 'ZA':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" fill="#E03C31" />
            <rect y="10" width="30" height="10" fill="#001489" />
            <path d="M0 0L13 10L0 20" fill="#000000" stroke="#FFB81C" strokeWidth="1.6" />
            <path d="M0 0L13 10H30" fill="none" stroke="#FFFFFF" strokeWidth="5.4" />
            <path d="M0 20L13 10" fill="none" stroke="#FFFFFF" strokeWidth="5.4" />
            <path d="M0 0L13 10H30M0 20L13 10" fill="none" stroke="#007749" strokeWidth="3.6" />
          </svg>
        );
      case 'NG':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" fill="#008751" />
            <rect x="10" width="10" height="20" fill="#FFFFFF" />
            <rect x="20" width="10" height="20" fill="#008751" />
          </svg>
        );
      case 'GH':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.7" fill="#CE1126" />
            <rect y="6.7" width="30" height="6.7" fill="#FCD116" />
            <rect y="13.4" width="30" height="6.6" fill="#006B3F" />
            <polygon points="15,7.3 15.8,9.4 18,9.4 16.2,10.7 16.9,12.8 15,11.5 13.1,12.8 13.8,10.7 12,9.4 14.2,9.4" fill="#000000" />
          </svg>
        );
      case 'EU':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#003399" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  cx={15 + Math.cos(rad) * 6.2}
                  cy={10 + Math.sin(rad) * 6.2}
                  r="0.95"
                  fill="#FFCC00"
                />
              );
            })}
          </svg>
        );
      case 'CONMEBOL':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#0B2545" />
            <circle cx="15" cy="10" r="6.2" fill="#D4AF37" opacity="0.92" />
            <circle cx="15" cy="10" r="4.2" fill="#0B2545" />
            <polygon points="15,7.2 15.9,9.5 18.4,9.5 16.4,10.9 17.1,13.2 15,11.8 12.9,13.2 13.6,10.9 11.6,9.5 14.1,9.5" fill="#FDE047" />
          </svg>
        );
      case 'CONCACAF':
      case 'NA':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#1E293B" />
            <rect y="0" width="30" height="3.5" fill="#DC2626" />
            <rect y="16.5" width="30" height="3.5" fill="#F59E0B" />
            <circle cx="15" cy="10" r="4.4" fill="none" stroke="#F8FAFC" strokeWidth="1.3" />
          </svg>
        );
      case 'AF':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#14532D" />
            <circle cx="15" cy="10" r="6" fill="#FACC15" opacity="0.9" />
            <circle cx="15" cy="10" r="3.8" fill="#14532D" />
          </svg>
        );
      case 'AS':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#1D4ED8" />
            <circle cx="15" cy="10" r="5.5" fill="none" stroke="#FDE047" strokeWidth="1.6" />
            <circle cx="15" cy="10" r="2" fill="#FDE047" />
          </svg>
        );
      default:
        // World / FIFA / Unknown fallback globe
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#0369A1" />
            <circle cx="15" cy="10" r="6.4" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
            <ellipse cx="15" cy="10" rx="2.9" ry="6.4" fill="none" stroke="#FFFFFF" strokeWidth="1" />
            <line x1="8.6" y1="10" x2="21.4" y2="10" stroke="#FFFFFF" strokeWidth="1" />
          </svg>
        );
    }
  };

  return (
    <span className={wrapClass} title={country ?? c} aria-label={country ?? c} role="img">
      {renderInner()}
    </span>
  );
}
