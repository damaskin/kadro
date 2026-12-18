"use client";
import type { ReactNode } from "react";
import { Choice } from "@/components/ui/Choice";
import { ratioValue } from "@/lib/studio/format";
import { COUNTS, PHOTO_RATIOS, PHOTO_SIZE } from "@/lib/studio/params";
import { useStudio } from "@/store/studio";

const ratioOptions = PHOTO_RATIOS.map((value) => {
  const r = ratioValue(value);
  const [w, h] = r >= 1 ? [14, 14 / r] : [14 * r, 14];
  return {
    value,
    label: (
      <>
        <i className="arg" style={{ width: Math.round(w), height: Math.round(h) }} />
        {value}
      </>
    ),
  };
});

function Row({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="prm">
      <span className="prm-l" id={id}>
        {label}
      </span>
      {children}
    </div>
  );
}

/** Только то, что API заказа фото принимает: размер кадра. Количество — это число заказов. */
export function Params() {
  const p = useStudio((s) => s.params);
  const set = useStudio((s) => s.setParams);
  const [width, height] = PHOTO_SIZE[p.ratio];
  return (
    <div className="params">
      <Row id="p-ratio" label="Формат">
        <Choice
          name="p-ratio"
          labelledBy="p-ratio"
          options={ratioOptions}
          value={p.ratio}
          onChange={(ratio) => set({ ratio })}
        />
      </Row>
      <p className="prm-note num">
        В API уйдёт width {width}, height {height}
      </p>
      <Row id="p-count" label="Количество">
        <Choice
          name="p-count"
          labelledBy="p-count"
          options={COUNTS}
          value={p.count}
          onChange={(count) => set({ count })}
        />
      </Row>
      <p className="prm-note">Каждая картинка — отдельный заказ.</p>
    </div>
  );
}
