import Image from "next/image";
import type { CSSProperties } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { assetUrl } from "@/lib/navigation";
import { plainText } from "@/lib/studio/mentions";
import { personOf } from "@/lib/studio/people";
import type { Picture as PictureData, Work } from "@/lib/studio/types";

export function Picture(props: {
  picture: PictureData;
  sizes: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
}) {
  const { picture, alt = "", style } = props;
  if (picture.kind === "none") {
    return (
      <span className="no-picture">
        <Icon name="image" />
      </span>
    );
  }
  if (picture.kind === "demo") {
    return (
      <Image
        src={assetUrl(`/demo/${picture.key}.webp`)}
        alt={alt}
        fill
        sizes={props.sizes}
        className={`v${picture.variant} ${props.className ?? ""}`.trim()}
        style={style}
        loading={props.eager ? "eager" : "lazy"}
      />
    );
  }
  return (
    // Файлы пользователя и результаты приходят с чужих адресов: оптимизатор Next их не берёт.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={picture.src}
      alt={alt}
      className={props.className}
      style={style}
      loading={props.eager ? "eager" : "lazy"}
    />
  );
}

/** Картинка работы; у замены лица поверх кадра стоит выбранный герой. */
export function WorkPicture(props: {
  work: Work;
  sizes: string;
  describe?: boolean;
  style?: CSSProperties;
  eager?: boolean;
}) {
  const { work, sizes, style, eager } = props;
  const image = (
    <Picture
      picture={work.picture}
      sizes={sizes}
      alt={props.describe ? plainText(work.prompt) : ""}
      style={style}
      eager={eager}
    />
  );
  if (work.mode !== "face") return image;
  return (
    <div className="comp">
      {image}
      <Avatar kind={personOf(work.person)?.avatar ?? "me"} figure />
    </div>
  );
}

/** Проявка: чем ближе к готовности, тем резче и ярче кадр. */
export function developing(progress: number): CSSProperties {
  const k = progress / 100;
  return {
    filter: `blur(${(22 * (1 - k)).toFixed(1)}px) saturate(${k.toFixed(2)}) brightness(${(0.45 + 0.55 * k).toFixed(2)})`,
    transform: `scale(${(1.08 - 0.08 * k).toFixed(3)})`,
  };
}
