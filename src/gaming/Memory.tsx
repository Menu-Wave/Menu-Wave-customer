import { useEffect, useRef, useState } from "react";

type GameProps = { onFinish: (points: number) => void };

const icons = ["🍋", "🍓", "🥕", "🍇", "🥝", "🥥", "🍅", "🍍", "🍌", "🍉", "🥭", "🥑"];

function shuffledBoard(pairs: number) {
  const board = [...icons.slice(0, pairs), ...icons.slice(0, pairs)];
  for (let index = board.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [board[index], board[other]] = [board[other], board[index]];
  }
  return board;
}

export function Memory({ onFinish }: GameProps) {
  const [pairs, setPairs] = useState(6);
  const [board, setBoard] = useState(() => shuffledBoard(6));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [attempts, setAttempts] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function reset(size: number) {
    if (timer.current) clearTimeout(timer.current);
    setPairs(size);
    setBoard(shuffledBoard(size));
    setOpen([]);
    setMatched([]);
    setAttempts(0);
  }

  function flip(index: number) {
    if (open.length === 2 || open.includes(index) || matched.includes(index)) return;
    if (!open.length) {
      setOpen([index]);
      return;
    }
    setAttempts(attempts + 1);
    if (board[index] === board[open[0]]) {
      const next = [...matched, open[0], index];
      setMatched(next);
      setOpen([]);
      if (next.length === board.length) onFinish(70 + Math.floor((30 * pairs) / (attempts + 1)));
    } else {
      setOpen([...open, index]);
      timer.current = setTimeout(() => setOpen([]), 650);
    }
  }

  return (
    <>
      <p>Turn over two cards and match the ingredients.</p>
      <label>
        Board{" "}
        <select value={pairs} onChange={(event) => reset(Number(event.target.value))}>
          <option value={6}>4 × 3</option>
          <option value={8}>4 × 4</option>
          <option value={12}>6 × 4</option>
        </select>
      </label>
      <div className={pairs === 12 ? "arcade-grid arcade-grid-wide" : "arcade-grid"}>
        {board.map((icon, index) => {
          const visible = open.includes(index) || matched.includes(index);
          return (
            <button
              key={index}
              disabled={open.length === 2 || visible}
              aria-label={visible ? `Card ${index + 1}: ${icon}` : `Reveal card ${index + 1}`}
              onClick={() => flip(index)}
            >
              {visible ? icon : "?"}
            </button>
          );
        })}
      </div>
      <p role="status">
        {matched.length === board.length
          ? "Board complete"
          : `${matched.length / 2} / ${pairs} pairs`}{" "}
        · {attempts} attempts
      </p>
      <button onClick={() => reset(pairs)}>New board</button>
    </>
  );
}
