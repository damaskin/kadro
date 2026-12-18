import type { AvatarKind } from "@/lib/studio/people";

const COLORS: Record<AvatarKind, { bg: string; skin: string; cloth: string }> = {
  me: { bg: "#3A3029", skin: "#C99A73", cloth: "#6B5A4A" },
  lesha: { bg: "#2E3236", skin: "#D2A27A", cloth: "#4E5D52" },
  vera: { bg: "#382D31", skin: "#D8AE8A", cloth: "#7A5560" },
  boris: { bg: "#33302A", skin: "#C4834A", cloth: "#C4834A" },
  custom: { bg: "#2F353A", skin: "#D3A47E", cloth: "#5C6878" },
};

/** Герой: загруженное фото или рисованный аватар (в кружке списка или фигурой поверх кадра). */
export function Avatar({
  kind,
  photo,
  figure = false,
}: {
  kind: AvatarKind;
  photo?: string | null;
  figure?: boolean;
}) {
  if (photo && !figure) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img className="av" src={photo} alt="" style={{ objectFit: "cover" }} />
    );
  }
  const { bg, skin, cloth } = COLORS[kind];
  return (
    <svg className={figure ? "fig" : "av"} viewBox="0 0 100 100" aria-hidden="true">
      {!figure && <rect width="100" height="100" fill={bg} />}
      {kind === "boris" ? (
        <>
          <path d="M18 100c3-22 16-34 32-34s29 12 32 34z" fill={cloth} />
          <path d="M33 36l1-20 13 11zM67 36l-1-20-13 11z" fill={skin} />
          <ellipse cx="50" cy="44" rx="20" ry="18" fill={skin} />
          <path
            d="M36 40h7M57 40h7M46 30l-2 8M54 30l2 8"
            stroke="#8A5530"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path d="M14 100c3-20 18-30 36-30s33 10 36 30z" fill={cloth} />
          <rect x="43" y="56" width="14" height="16" rx="6" fill={skin} />
          <ellipse cx="50" cy="42" rx="16" ry="19" fill={skin} />
        </>
      )}
      {kind === "me" && (
        <path d="M33 41c-1-15 7-23 17-23s19 7 18 22c-4-7-10-10-18-10s-13 4-17 11z" fill="#4A3326" />
      )}
      {kind === "lesha" && (
        <>
          <path d="M33 36c1-12 8-18 17-18s16 6 17 18z" fill="#F7B500" />
          <path d="M50 34h25c0 3-3 5-6 5H50z" fill="#C99000" />
        </>
      )}
      {kind === "vera" && (
        <>
          <circle cx="50" cy="19" r="8" fill="#BDB5AA" />
          <path d="M33 41c0-13 8-21 17-21s17 8 17 21c-5-6-10-9-17-9s-12 3-17 9z" fill="#BDB5AA" />
          <g fill="none" stroke="#2B2724" strokeWidth="1.7">
            <circle cx="43" cy="45" r="4.6" />
            <circle cx="57" cy="45" r="4.6" />
            <path d="M47.6 45h4.8" />
          </g>
        </>
      )}
      {kind === "custom" && (
        <path d="M33 40c1-14 8-22 17-22s16 8 17 22c-5-6-10-8-17-8s-12 2-17 8z" fill="#2E3742" />
      )}
    </svg>
  );
}
