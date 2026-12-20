export function HorizonHeaderArt() {
  return (
    <svg
      viewBox="0 0 1200 220"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-55"
    >
      <defs>
        <linearGradient id="hz-arc-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7FD1FF" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="hz-arc-2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8FD0FF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#5D36FF" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path
        d="M680 -40 C860 30, 990 120, 1240 60 L1240 -40 Z"
        fill="url(#hz-arc-1)"
      />
      <path
        d="M520 240 C740 120, 960 155, 1240 95 L1240 240 Z"
        fill="url(#hz-arc-2)"
      />
      <circle cx="1080" cy="48" r="145" fill="none" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.5" />
      <circle cx="1080" cy="48" r="215" fill="none" stroke="#8FD0FF" strokeOpacity="0.09" strokeWidth="1" />
      <path
        d="M0 185 Q310 115 620 175 T1200 130"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.25"
      />
    </svg>
  );
}
