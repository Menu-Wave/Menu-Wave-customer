import { useEffect, useRef, useState } from "react";

type GameProps = { onFinish: (points: number) => void };

export function QuickTap({ onFinish }: GameProps) {
  const [phase, setPhase] = useState<"idle" | "ready" | "playing" | "done">("idle");
  const [seconds, setSeconds] = useState(25);
  const [target, setTarget] = useState(-1);
  const [hits, setHits] = useState(0);
  const totals = useRef({ hits: 0, issued: 0, misses: 0, current: -1 });
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (phase === "ready") {
      const timer = setTimeout(() => setPhase("playing"), 3000);
      return () => clearTimeout(timer);
    }
    if (phase !== "playing") return;
    const began = performance.now();
    let nextAt = began;
    const timer = setInterval(() => {
      const now = performance.now();
      const progress = now - began;
      setSeconds(Math.max(0, Math.ceil((25000 - progress) / 1000)));
      if (progress >= 25000) {
        const result = totals.current;
        finish.current(
          result.hits
            ? Math.round(
                (((100 * result.hits) / result.issued) * result.hits) /
                  (result.hits + result.misses),
              )
            : 0,
        );
        setTarget(-1);
        setPhase("done");
        clearInterval(timer);
      } else if (now >= nextAt) {
        const next = (totals.current.current + 1 + Math.floor(Math.random() * 8)) % 9;
        totals.current.current = next;
        totals.current.issued++;
        setTarget(next);
        nextAt = now + Math.max(500, 1100 - progress / 48);
      }
    }, 50);
    return () => clearInterval(timer);
  }, [phase]);

  return (
    <>
      <p>Tap the lit tile as it moves. You have 25 seconds.</p>
      <p role="status">
        {phase === "ready"
          ? "Get ready · 3 seconds"
          : phase === "done"
            ? "Time’s up"
            : `${seconds} seconds`}{" "}
        · {hits} hits
      </p>
      <div className="arcade-grid arcade-tap">
        {Array.from({ length: 9 }, (_, index) => (
          <button
            key={index}
            disabled={phase !== "playing"}
            data-lit={target === index}
            aria-label={target === index ? `Target ${index + 1}` : `Tile ${index + 1}`}
            onClick={() => {
              if (target === index && totals.current.current === index) {
                totals.current.hits++;
                totals.current.current = -1;
                setHits(totals.current.hits);
                setTarget(-1);
              } else totals.current.misses++;
            }}
          >
            {target === index ? "⚡" : "·"}
          </button>
        ))}
      </div>
      {(phase === "idle" || phase === "done") && (
        <button
          onClick={() => {
            totals.current = { hits: 0, issued: 0, misses: 0, current: -1 };
            setHits(0);
            setSeconds(25);
            setPhase("ready");
          }}
        >
          {phase === "idle" ? "Start" : "Play again"}
        </button>
      )}
    </>
  );
}
