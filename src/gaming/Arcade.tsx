import { useState } from "react";
import { games } from "./catalog";
import "./arcade.css";

export default function Arcade() {
  const [selected, setSelected] = useState<number | null>(null);
  const [scores, setScores] = useState<Record<number, number>>({});
  const entry = selected === null ? null : games[selected];
  const total = Object.values(scores).reduce((sum, score) => sum + score, 0);

  return (
    <main className="arcade">
      <header className="arcade-header">
        <div>
          <p>Menu-Wave · Table 04</p>
          <h1>Table games</h1>
        </div>
        <strong>{total} demo points</strong>
      </header>
      <p className="arcade-note">
        Local preview with synthetic data. Games here never contact the ordering service.
      </p>
      {entry && selected !== null ? (
        <section className="arcade-panel">
          <button className="arcade-back" onClick={() => setSelected(null)}>
            ← All games
          </button>
          <h2>{entry.title}</h2>
          <entry.Game
            key={selected}
            onFinish={(score) =>
              setScores((previous) => ({
                ...previous,
                [selected]: Math.max(previous[selected] ?? 0, score),
              }))
            }
          />
        </section>
      ) : games.length === 0 ? (
        <p>Games are being prepared.</p>
      ) : (
        <div className="arcade-cards">
          {games.map(({ title, icon: Icon, description }, index) => (
            <button className="arcade-card" key={title} onClick={() => setSelected(index)}>
              <Icon aria-hidden="true" size={24} />
              <span>
                <b>{title}</b>
                <small>{description}</small>
              </span>
              {scores[index] !== undefined && <strong>{scores[index]}</strong>}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
