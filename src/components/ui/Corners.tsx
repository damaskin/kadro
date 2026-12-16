/** Уголки видоискателя — знак «здесь кадр». */
export function Corners() {
  return ["tl", "tr", "bl", "br"].map((c) => <span className={`c c-${c}`} key={c} aria-hidden="true" />);
}
