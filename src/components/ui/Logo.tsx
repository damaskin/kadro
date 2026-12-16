import Link from "next/link";

export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="Kadro, на главную">
      <svg viewBox="0 0 28 28" aria-hidden="true">
        <path d="M2 9V2h7M19 2h7v7M26 19v7h-7M9 26H2v-7" stroke="#F7B500" strokeWidth="2.6" fill="none" />
        <path
          d="M10 7.5v13M10 15l7.5-7.5M12.8 12.4 18 20.5"
          stroke="#EFE9DE"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="square"
        />
      </svg>
      <span>Kadro</span>
    </Link>
  );
}
