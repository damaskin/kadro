import Link from "next/link";

export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="Kadro, на главную">
      <LogoMark />
    </Link>
  );
}

/** Знак Kadro без ссылки: для страниц, где он не ведёт на главную. */
export function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="kadro-neon" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFAAF0" />
          <stop offset="50%" stopColor="#FF75E6" />
          <stop offset="100%" stopColor="#DF5EFF" />
        </linearGradient>
        <linearGradient id="kadro-bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#261B2A" />
          <stop offset="100%" stopColor="#131215" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="9"
        fill="url(#kadro-bg)"
        stroke="url(#kadro-neon)"
        strokeWidth="1.4"
        strokeOpacity="0.65"
      />
      {/* Стилизованная неоновая монограмма K с искрой-кристаллом */}
      <path
        d="M10.5 8.5v15M10.5 16.5l8.2-8M14 13.4l5.6 10.1"
        stroke="url(#kadro-neon)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M23.5 7.5 24.7 10.3 27.5 11.5 24.7 12.7 23.5 15.5 22.3 12.7 19.5 11.5 22.3 10.3Z"
        fill="#FFAAF0"
      />
    </svg>
  );
}
