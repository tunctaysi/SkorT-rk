interface SkorTurkEmblemProps {
  className?: string;
}

export function SkorTurkEmblem({ className = 'w-11 h-7' }: SkorTurkEmblemProps) {
  return (
    <svg
      viewBox="0 0 46 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Football (Soccer Ball) */}
      <g>
        <circle cx="13" cy="13" r="10.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
        {/* Center pentagon */}
        <polygon
          points="13,7.8 17.6,11.1 15.8,16.5 10.2,16.5 8.4,11.1"
          fill="#0F172A"
        />
        {/* Seam lines to edge patches */}
        <path
          d="M13 7.8V3.2M17.6 11.1L22.2 9.4M15.8 16.5L19.1 20.6M10.2 16.5L6.9 20.6M8.4 11.1L3.8 9.4"
          stroke="#0F172A"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Edge partial patches */}
        <path d="M9.6 3.1C11.8 2.4 14.2 2.4 16.4 3.1L14.5 5H11.5L9.6 3.1Z" fill="#0F172A" />
        <path d="M22.9 9.5C23.5 11.6 23.5 13.9 22.8 15.9L20.7 14.1L21.1 10.7L22.9 9.5Z" fill="#0F172A" />
        <path d="M3.1 9.5C2.5 11.6 2.5 13.9 3.2 15.9L5.3 14.1L4.9 10.7L3.1 9.5Z" fill="#0F172A" />
        <path d="M18.6 21.8C16.9 22.9 15 23.4 13 23.5L13.7 21L16.7 20.2L18.6 21.8Z" fill="#0F172A" />
        <path d="M7.4 21.8C9.1 22.9 11 23.4 13 23.5L12.3 21L9.3 20.2L7.4 21.8Z" fill="#0F172A" />
      </g>

      {/* Crescent and Star (Ay-Yıldız) Badge */}
      <g>
        <circle cx="33" cy="13" r="10.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.1" />
        {/* Crescent using outer white circle minus inner red circle */}
        <circle cx="31.5" cy="13" r="5.6" fill="#FFFFFF" />
        <circle cx="33.1" cy="13" r="4.5" fill="#DC2626" />
        {/* 5-pointed star */}
        <polygon
          points="38.2,10.2 38.9,12.1 40.9,12.1 39.3,13.3 39.9,15.2 38.2,14.1 36.5,15.2 37.1,13.3 35.5,12.1 37.5,12.1"
          fill="#FFFFFF"
          transform="rotate(-12 38.2 13)"
        />
      </g>
    </svg>
  );
}
