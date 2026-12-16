export type IconName =
  | "image"
  | "video"
  | "face"
  | "film"
  | "library"
  | "upload"
  | "at"
  | "sliders"
  | "zap"
  | "play"
  | "pause"
  | "download"
  | "share"
  | "refresh"
  | "max"
  | "skip"
  | "plus"
  | "x"
  | "check"
  | "shield"
  | "ban"
  | "info"
  | "chev"
  | "chevr"
  | "star"
  | "clock"
  | "bell"
  | "music"
  | "mic"
  | "pen"
  | "square-plus"
  | "grid"
  | "repeat"
  | "trash"
  | "gift"
  | "cols"
  | "alert"
  | "camera"
  | "user"
  | "logout";

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg className={`ic ${className}`.trim()} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

/** Знак кредита; рядом всегда есть текст или aria-label. */
export function Bolt() {
  return (
    <svg className="bolt" aria-hidden="true">
      <use href="#i-zap" />
    </svg>
  );
}
