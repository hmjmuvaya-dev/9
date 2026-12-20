interface HorizonLogoProps {
  className?: string;
}

export function HorizonLogo({ className = 'w-7 h-7' }: HorizonLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hz-bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0070F2" />
          <stop offset="100%" stopColor="#004FB3" />
        </linearGradient>
        <linearGradient id="hz-wave" x1="4" y1="22" x2="28" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8FD0FF" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#hz-bg)" />
      <path
        d="M6.5 20.5L13.2 11.2C13.7 10.5 14.7 10.5 15.2 11.2L18.4 15.6L21.1 12.1C21.6 11.4 22.6 11.4 23.1 12.1L25.5 15.5V21.5C25.5 22.3 24.8 23 24 23H8C7 23 6 21.4 6.5 20.5Z"
        fill="url(#hz-wave)"
        fillOpacity="0.92"
      />
      <circle cx="22" cy="9" r="2.2" fill="#8FD0FF" />
    </svg>
  );
}
