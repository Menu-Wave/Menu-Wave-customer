import { useId, useRef, useState } from "react";
import type { Dispatch, PointerEvent, SetStateAction } from "react";
import { ArrowLeft, ArrowRight, Check, ChefHat, Lightbulb, Pause, Play, RotateCcw, Shuffle, Sparkles, Star, Volume2, VolumeX } from "lucide-react";
import { bonusWords, levels } from "./levels.mjs";
import { finishRound, firstLevel, newVisit } from "./visit.mjs";
import { playTone } from "./sound";
import "./kitchen.css";

type Visit = ReturnType<typeof newVisit>;
type Point = { x: number; y: number };
type Props = {
  visit: Visit;
  setVisit: Dispatch<SetStateAction<Visit>>;
  onExit: () => void;
  sound: boolean;
  onSound: () => void;
};

function position(index: number, count: number): Point {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return { x: 50 + 34 * Math.cos(angle), y: 50 + 34 * Math.sin(angle) };
}

function shuffle(letters: string) {
  const next = [...letters];
  for (let index = next.length - 1; index > 0; index--) {
    const chosen = Math.floor(Math.random() * (index + 1));
    [next[index], next[chosen]] = [next[chosen], next[index]];
  }
  const order = next.join("");
  return order === letters ? letters.slice(1) + letters[0] : order;
}

function startingOrder(letters: string) {
  return letters.slice(1) + letters[0];
}

export default function WordKitchen({ visit, setVisit, onExit, sound, onSound }: Props) {
  const round = visit.word;
  const level = levels[round.index];
  const letters = round.order ?? startingOrder(level.letters);
  const points = [...letters].map((_, index) => position(index, letters.length));
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const gesture = useRef<{ id: number; trail: number[]; last: Point; start: Point; tapped: number[] } | null>(null);
  const suppressClick = useRef(false);
  const [line, setLine] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [award, setAward] = useState<number | null>(null);
  const [restart, setRestart] = useState(false);

  function submit(word: string) {
    if (round.completed || word.length < 3) {
      setMessage("Connect at least three letters.");
      return;
    }
    if (round.found.includes(word) || round.bonuses.includes(word)) {
      setMessage("You already found that word.");
      return;
    }
    if (level.targets.includes(word)) {
      const found = [...round.found, word];
      const completed = found.length === level.targets.length;
      playTone(sound, true);
      setMessage(completed ? "" : "Nice bake!");
      if (completed) {
        const totalWeight = level.targets.reduce((sum, target) => sum + target.length, 0);
        const unassisted = found.reduce((sum, target) => sum + (round.revealed[target] ? 0 : target.length), 0);
        const next = finishRound(visit, {
          native: found.reduce((sum, target) => sum + target.length * 10, 0) + round.bonuses.length * 5,
          competitive: 20 + Math.floor(80 * unassisted / totalWeight),
        });
        setAward(next.points - visit.points);
        setVisit({ ...next, word: { ...round, found, completed } });
      } else {
        setVisit((previous) => ({ ...previous, word: { ...previous.word, found } }));
      }
      return;
    }
    if (!bonusWords.has(word)) {
      setMessage("That word isn’t in this recipe or the bonus list.");
      return;
    }
    playTone(sound);
    const bonuses = [...round.bonuses, word];
    const hints = bonuses.length % 3 === 0 ? Math.min(3, round.hints + 1) : round.hints;
    setVisit((previous) => ({ ...previous, word: { ...previous.word, bonuses, hints } }));
    setMessage(hints > round.hints ? "Bonus word! You earned a hint." : "Bonus word!");
  }

  function clearTrace() {
    gesture.current = null;
    setSelected([]);
    setLine("");
  }

  function trace(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const current = {
      x: (event.clientX - bounds.left) * 100 / bounds.width,
      y: (event.clientY - bounds.top) * 100 / bounds.height,
    };
    const dx = current.x - active.last.x;
    const dy = current.y - active.last.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
    const trail = [...active.trail];
    for (let step = 1; step <= steps; step++) {
      const x = active.last.x + (dx * step) / steps;
      const y = active.last.y + (dy * step) / steps;
      const hit = points.findIndex((point) => (point.x - x) ** 2 + (point.y - y) ** 2 < 100);
      if (hit < 0 || hit === trail.at(-1)) continue;
      if (hit === trail.at(-2)) trail.pop();
      else if (!trail.includes(hit)) trail.push(hit);
    }
    active.last = current;
    if (trail.length !== active.trail.length || trail.some((index, i) => index !== active.trail[i])) {
      active.trail = trail;
      setSelected(trail);
    }
    setLine([...trail.map((index) => points[index]), current].map(({ x, y }) => `${x},${y}`).join(" "));
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (round.completed || !event.isPrimary || event.button !== 0 || gesture.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * 100 / bounds.width;
    const y = (event.clientY - bounds.top) * 100 / bounds.height;
    const index = points.findIndex((point) => (point.x - x) ** 2 + (point.y - y) ** 2 < 113);
    if (index < 0) return;
    suppressClick.current = false;
    const start = { x, y };
    gesture.current = { id: event.pointerId, trail: [index], last: start, start, tapped: selected };
    setSelected([index]);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    trace(event);
    const { trail, start, last, tapped } = gesture.current;
    suppressClick.current = true;
    clearTrace();
    if (trail.length === 1 && Math.hypot(last.x - start.x, last.y - start.y) < 5) {
      setSelected(tapped.includes(trail[0]) ? tapped.filter((index) => index !== trail[0]) : [...tapped, trail[0]]);
    } else {
      submit(trail.map((index) => letters[index]).join(""));
    }
  }

  function hint() {
    const target = level.targets.find((word) => !round.found.includes(word) && (round.revealed[word] ?? 0) < word.length);
    if (!target || !round.hints || round.completed) return;
    setVisit((previous) => ({ ...previous, word: {
      ...previous.word,
      hints: previous.word.hints - 1,
      revealed: { ...previous.word.revealed, [target]: (previous.word.revealed[target] ?? 0) + 1 },
    } }));
    playTone(sound);
    setMessage("One letter revealed.");
  }

  function openPause() {
    clearTrace();
    setRestart(false);
    dialog.current?.showModal();
  }

  const currentWord = selected.map((index) => letters[index]).join("");
  const finalLevel = round.index === levels.length - 1;

  return (
    <main className="kitchen-shell">
      <header className="kitchen-header">
        <button className="wood-button" aria-label="Back to games" onClick={onExit}><ArrowLeft /></button>
        <div><ChefHat size={21} /><span>Word Kitchen</span></div>
        <button className="wood-button" aria-label="Pause game" onClick={openPause}><Pause size={21} fill="currentColor" /></button>
      </header>
      <section className="puzzle-area" aria-labelledby={titleId}>
        <div className="recipe-label"><span /> THE RECIPE <span /></div>
        <h1 id={titleId}>Level {round.index + 1} <small>/ {levels.length}</small></h1>
        <p className="level-meta">{round.found.length} of {level.targets.length} words · {visit.nativeScore} kitchen score</p>
        <div className={level.targets.length > 3 ? "puzzle-slots puzzle-dense" : "puzzle-slots"} aria-label="Recipe words">
          {level.targets.map((word) => {
            const found = round.found.includes(word);
            const revealed = round.revealed[word] ?? 0;
            return (
              <div className={`word-row${found ? " solved" : ""}`} key={word}
                aria-label={found ? word : `${word.length}-letter word${revealed ? `, starts with ${word.slice(0, revealed)}` : ""}`}>
                {[...word].map((letter, index) => (
                  <span key={index} aria-hidden="true" className={!found && index < revealed ? "revealed" : undefined}>
                    {found || index < revealed ? letter : ""}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      {round.completed ? (
        <section className="recipe-done">
          <Star fill="currentColor" />
          <h2>{finalLevel ? "Kitchen complete!" : "Recipe complete!"}</h2>
          {award !== null && <p>{award ? `+${award} table points` : "Kitchen score saved"}</p>}
          <button className="kitchen-primary" onClick={() => {
            if (finalLevel) return onExit();
            setAward(null);
            setMessage("");
            setVisit((previous) => ({ ...previous, word: {
              ...firstLevel(), index: previous.word.index + 1, hints: previous.word.hints,
            } }));
          }}>
            {finalLevel ? "Back to games" : "Next level"} <ArrowRight size={18} />
          </button>
        </section>
      ) : (
        <section className="tray-area" aria-label="Letter tray">
          <div className={`tray-message${currentWord ? " tracing" : ""}`}>
            {currentWord || <span role="status">{message || "Swipe across the letters"}</span>}
          </div>
          <div className={`letter-tray letters-${letters.length}`}
            onPointerDown={pointerDown} onPointerMove={trace} onPointerUp={pointerUp}
            onPointerCancel={clearTrace} onLostPointerCapture={() => { if (gesture.current) clearTrace(); }}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              {line && <polyline points={line} />}
              {!line && selected.length > 1 && <polyline points={selected.map((index) => {
                const { x, y } = points[index];
                return `${x},${y}`;
              }).join(" ")} />}
            </svg>
            {[...letters].map((letter, index) => (
              <button key={index} className={`letter letter-${index}${selected.includes(index) ? " picked" : ""}`}
                aria-label={letter} aria-pressed={selected.includes(index)} onClick={(event) => {
                  if (event.detail && suppressClick.current) return;
                  if (!selected.includes(index)) setSelected([...selected, index]);
                }}>{letter}</button>
            ))}
            <button className="tray-shuffle" aria-label="Shuffle letters" onClick={() => {
              clearTrace();
              setMessage("");
              playTone(sound);
              setVisit((previous) => ({ ...previous, word: { ...previous.word, order: shuffle(letters) } }));
            }}><Shuffle size={21} /></button>
          </div>
          {selected.length > 0 && !gesture.current && (
            <div className="select-actions">
              <button onClick={clearTrace}>Clear</button>
              <button onClick={() => { submit(currentWord); clearTrace(); }}><Check size={14} /> Check word</button>
            </div>
          )}
          <div className="kitchen-tools">
            <button onClick={hint} disabled={!round.hints || level.targets.every((word) => round.found.includes(word) || (round.revealed[word] ?? 0) === word.length)}>
              <Lightbulb size={17} /> Hint <b>{round.hints}</b>
            </button>
            <span><Sparkles size={17} /> Bonus <b>{round.bonuses.length}</b></span>
          </div>
        </section>
      )}
      <dialog ref={dialog} className="arcade-dialog kitchen-dialog">
        <ChefHat aria-hidden="true" />
        <h2>{restart ? "Restart this level?" : "Kitchen paused"}</h2>
        {restart ? (
          <>
            <p>This clears the letters and bonus words found in this attempt.</p>
            <button className="primary-button" onClick={() => {
              setVisit((previous) => ({ ...previous, word: {
                ...firstLevel(), index: previous.word.index, hints: previous.word.hints,
              } }));
              setAward(null);
              setMessage("");
              dialog.current?.close();
            }}>Restart level</button>
            <button className="dialog-cancel" onClick={() => setRestart(false)}>Cancel</button>
          </>
        ) : (
          <>
            <button className="primary-button" onClick={() => dialog.current?.close()}><Play size={17} /> Resume</button>
            <button className="dialog-cancel" onClick={onSound}>{sound ? <Volume2 size={17} /> : <VolumeX size={17} />} Sound {sound ? "on" : "off"}</button>
            <button className="dialog-cancel" disabled={round.completed} onClick={() => setRestart(true)}><RotateCcw size={17} /> Restart level</button>
          </>
        )}
      </dialog>
    </main>
  );
}
