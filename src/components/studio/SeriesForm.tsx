"use client";
import { useRef } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { peopleIn } from "@/lib/studio/mentions";
import { MODES } from "@/lib/studio/modes";
import { MUSIC, VOICES } from "@/lib/studio/params";
import { seriesPeople } from "@/lib/studio/people";
import { useStudio } from "@/store/studio";
import { useAttention, usePhone } from "./hooks";
import { PromptField } from "./PromptField";
import { Storyboard } from "./Storyboard";

export function SeriesForm() {
  const phone = usePhone();
  return (
    <>
      <Characters />
      <Idea />
      {phone && <Storyboard />}
      <VoiceAndMusic />
    </>
  );
}

function Characters() {
  const idea = useStudio((s) => s.prompts.series);
  const people = useStudio((s) => s.people);
  const setIdea = useStudio((s) => s.setIdea);
  const open = useStudio((s) => s.openDialog);
  const cast = new Set(peopleIn(idea, people).map((p) => p.key));
  return (
    <div className="blk">
      <div className="blk-h">
        <h2>Персонажи</h2>
        <span className="aux">нажмите, чтобы позвать в серию</span>
      </div>
      <div className="chars">
        {seriesPeople(people).map((p) => {
          const on = cast.has(p.key);
          return (
            <button
              type="button"
              className="char"
              key={p.key}
              aria-pressed={on}
              onClick={() =>
                setIdea(
                  on
                    ? idea.replace(new RegExp(`\\s*@${p.key}(?![\\p{L}\\d_-])`, "giu"), "").trim()
                    : `${idea.trim()} @${p.key}`.trim(),
                )
              }
            >
              <Avatar kind={p.avatar} photo={p.photo} />
              <span>
                <b>{p.name}</b>
                <small>
                  @{p.key}
                  {on && ", в серии"}
                </small>
              </span>
            </button>
          );
        })}
        <button type="button" className="char add" onClick={() => open("character")}>
          <Icon name="plus" />
          <span>
            <b>Новый персонаж</b>
            <small>3–5 фото и согласие</small>
          </span>
        </button>
      </div>
    </div>
  );
}

function Idea() {
  const idea = useStudio((s) => s.prompts.series);
  const setIdea = useStudio((s) => s.setIdea);
  const split = useStudio((s) => s.splitIdea);
  const field = useRef<HTMLTextAreaElement>(null);
  const box = useAttention<HTMLDivElement>("idea", field);
  return (
    <div className="blk">
      <div className="blk-h">
        <label htmlFor="idea">Идея серии одной фразой</label>
      </div>
      <div className="idea pf" ref={box}>
        <PromptField
          id="idea"
          value={idea}
          onChange={setIdea}
          placeholder={MODES.series.placeholder}
          fieldRef={field}
          mentions
          singleLine
          limit={300}
        />
      </div>
      <div className="row-tools">
        <button type="button" className="chipbtn" onClick={split}>
          <Icon name="cols" />
          Разложить на сцены
        </button>
        <span className="aux">3–6 сцен, каждую можно поправить</span>
      </div>
    </div>
  );
}

function VoiceAndMusic() {
  const voice = useStudio((s) => s.series.voice);
  const music = useStudio((s) => s.series.music);
  const setVoice = useStudio((s) => s.setVoice);
  const setMusic = useStudio((s) => s.setMusic);
  return (
    <div className="blk picks">
      <div>
        <div className="pick-l" id="l-voice">
          <Icon name="mic" />
          Голос рассказчика
        </div>
        <Choice name="voice" labelledBy="l-voice" options={VOICES} value={voice} onChange={setVoice} />
      </div>
      <div>
        <div className="pick-l" id="l-music">
          <Icon name="music" />
          Музыка
        </div>
        <Choice name="music" labelledBy="l-music" options={MUSIC} value={music} onChange={setMusic} />
      </div>
    </div>
  );
}
