import { useEffect, useRef, useState } from "react";

type GameProps = { onFinish: (points: number) => void };

const size = 12;
const directions = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
} as const;
type Direction = keyof typeof directions;

function snakeStart() {
  return { body: [66, 65, 64], food: 70, eaten: 0, ended: false };
}

export function Snake({ onFinish }: GameProps) {
  const [state, setState] = useState(snakeStart);
  const [running, setRunning] = useState(false);
  const direction = useRef<Direction>("ArrowRight");
  const queued = useRef<Direction>("ArrowRight");
  const latest = useRef(snakeStart());

  function turn(next: Direction) {
    const [x, y] = directions[direction.current];
    const [dx, dy] = directions[next];
    if (x + dx !== 0 || y + dy !== 0) queued.current = next;
  }

  useEffect(() => {
    if (!running || state.ended) return;
    const listener = (event: KeyboardEvent) => {
      if (Object.hasOwn(directions, event.key)) {
        event.preventDefault();
        turn(event.key as Direction);
      }
    };
    window.addEventListener("keydown", listener);
    const step = setInterval(
      () => {
        const current = latest.current;
        if (current.ended) return;
        direction.current = queued.current;
        const [dx, dy] = directions[direction.current];
        const x = (current.body[0] % size) + dx;
        const y = Math.floor(current.body[0] / size) + dy;
        const head = y * size + x;
        const growth = head === current.food;
        const occupied = growth ? current.body : current.body.slice(0, -1);
        if (x < 0 || x >= size || y < 0 || y >= size || occupied.includes(head)) {
          latest.current = { ...current, ended: true };
          setState(latest.current);
          onFinish(Math.min(100, 5 * current.eaten));
          return;
        }
        const body = [head, ...occupied];
        const free = Array.from({ length: size * size }, (_, index) => index).filter(
          (index) => !body.includes(index),
        );
        latest.current = {
          body,
          food: growth ? free[Math.floor(Math.random() * free.length)] : current.food,
          eaten: current.eaten + Number(growth),
          ended: !free.length,
        };
        setState(latest.current);
        if (!free.length) onFinish(100);
      },
      Math.max(95, 240 - state.eaten * 9),
    );
    return () => {
      clearInterval(step);
      window.removeEventListener("keydown", listener);
    };
  }, [running, state.eaten, state.ended, onFinish]);

  return (
    <>
      <p>Use the arrow keys or the buttons to collect berries.</p>
      <div className="arcade-snake" aria-hidden="true">
        {Array.from({ length: size * size }, (_, index) => (
          <span key={index} className={state.body.includes(index) ? "snake-body" : ""}>
            {state.food === index ? "🍓" : ""}
          </span>
        ))}
      </div>
      <div className="arcade-actions">
        {(Object.keys(directions) as Direction[]).map((key, index) => (
          <button key={key} aria-label={key.replace("Arrow", "Move ")} onClick={() => turn(key)}>
            {["↑", "↓", "←", "→"][index]}
          </button>
        ))}
      </div>
      <p role="status">
        {state.ended ? "Round over" : running ? "Playing" : "Paused"} · {state.eaten} berries
      </p>
      <button
        onClick={() => {
          if (state.ended) {
            latest.current = snakeStart();
            setState(latest.current);
            direction.current = "ArrowRight";
            queued.current = "ArrowRight";
            setRunning(true);
          } else setRunning(!running);
        }}
      >
        {state.ended ? "Play again" : running ? "Pause" : "Start / resume"}
      </button>
    </>
  );
}
