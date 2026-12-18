"use client";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { facePeople } from "@/lib/studio/people";
import { useStudio } from "@/store/studio";

export function Faces() {
  const person = useStudio((s) => s.person);
  const people = useStudio((s) => s.people);
  const setPerson = useStudio((s) => s.setPerson);
  const open = useStudio((s) => s.openDialog);
  return (
    <div className="blk">
      <div className="blk-h">
        <h2 id="faces-title">Чьё лицо</h2>
        <span className="aux">только с согласием</span>
      </div>
      <div className="faces" role="radiogroup" aria-labelledby="faces-title">
        {facePeople(people).map((p) => (
          <label className="face" key={p.key}>
            <input
              type="radio"
              className="vh"
              name="face"
              checked={person === p.key}
              onChange={() => setPerson(p.key)}
            />
            <span className="face-b">
              <Avatar kind={p.avatar} photo={p.photo} />
              <b>{p.name}</b>
              <small>
                <Icon name="check" />
                {p.avatar === "me" ? "селфи" : "согласие"}
              </small>
            </span>
          </label>
        ))}
        <button type="button" className="face-b face-add" onClick={() => open("me")}>
          <Icon name="camera" />
          <b>Добавить образ</b>
          <small>по селфи</small>
        </button>
      </div>
    </div>
  );
}
