import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Work } from "@/lib/studio/types";

/** Картинка заказа по адресу из API; адреса нет — пустая рамка со значком. */
export function WorkPicture(props: {
  work: Work;
  describe?: boolean;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
}) {
  const { work, style } = props;
  if (!work.src) {
    return (
      <span className="no-picture">
        <Icon name="image" />
      </span>
    );
  }
  return (
    // Результаты приходят с чужих адресов: оптимизатор Next их не берёт.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={work.src}
      alt={props.describe ? work.prompt : ""}
      className={props.className}
      style={style}
      loading={props.eager ? "eager" : "lazy"}
    />
  );
}
