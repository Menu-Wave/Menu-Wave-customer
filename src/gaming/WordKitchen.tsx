import { useState } from "react";

type GameProps = { onFinish: (points: number) => void };

const puzzles = [
  { letters: "RICE", words: ["RICE", "ICE"] },
  { letters: "MEATS", words: ["MEAT", "TEA", "STEAM"] },
  { letters: "PLANTAIN", words: ["PLANTAIN", "PLAIN", "PITA"] },
];

export function WordKitchen({ onFinish }: GameProps) {
  const [level, setLevel] = useState(0);
  const puzzle = puzzles[level];
  const [letters, setLetters] = useState(puzzle.letters);
  const [selected, setSelected] = useState<number[]>([]);
  const [solved, setSolved] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const word = selected.map((index) => letters[index]).join("");
  const done = solved.length === puzzle.words.length;

  function submit() {
    if (!puzzle.words.includes(word) || solved.includes(word)) {
      setMessage(solved.includes(word) ? "Already found." : "Try another word.");
    } else {
      const next = [...solved, word];
      setSolved(next);
      setMessage("Nice find!");
      if (next.length === puzzle.words.length) onFinish(100);
    }
    setSelected([]);
  }

  return (
    <>
      <p>
        Tap letters in order, then check your word. Find all {puzzle.words.length} food and kitchen
        words.
      </p>
      <div className="arcade-tiles">
        {[...letters].map((letter, index) => (
          <button
            key={index}
            disabled={done || selected.includes(index)}
            onClick={() => setSelected([...selected, index])}
          >
            {letter}
          </button>
        ))}
      </div>
      <p className="arcade-word" aria-live="polite">
        {word || "Choose letters"}
      </p>
      <div className="arcade-actions">
        <button disabled={!word || done} onClick={submit}>
          Check word
        </button>
        <button disabled={!word} onClick={() => setSelected([])}>
          Clear
        </button>
        <button
          disabled={done}
          onClick={() => {
            setSelected([]);
            setLetters((value) => value.slice(1) + value[0]);
          }}
        >
          Shuffle
        </button>
      </div>
      <p role="status">
        {done ? "Puzzle complete · 100 points" : message || "Find your first word."}
      </p>
      <ul>
        {puzzle.words.map((target) => (
          <li key={target}>{solved.includes(target) ? target : `${target.length} letters`}</li>
        ))}
      </ul>
      {done && (
        <button
          onClick={() => {
            const next = (level + 1) % puzzles.length;
            setLevel(next);
            setLetters(puzzles[next].letters);
            setSolved([]);
            setMessage("");
          }}
        >
          Next puzzle
        </button>
      )}
    </>
  );
}
