import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Crown, Gamepad2, Medal, RotateCcw, Trophy, Volume2, VolumeX } from "lucide-react";
import { games } from "./catalog";
import { readVisit, saveGame, startNewVisit, tableScores, tableTotal, visitKey } from "./visit.mjs";
import "./arcade.css";

const WordKitchen = lazy(() => import("./WordKitchen"));

const playable = { fruit: lazy(() => import("./FruitMatch")), four: lazy(() => import("./FourInRow")), sort: lazy(() => import("./ColourSort")), tiles: lazy(() => import("./Game2048")), block: lazy(() => import("./BlockFill")) };

const tables = [
  { name: "Table 07", points: [380, 660, 490, 510, 440, 355] },
  { name: "Table 12", points: [525, 310, 410, 290, 570, 340] },
  { name: "Table 02", points: [220, 375, 250, 480, 245, 325] },
  { name: "Table 09", points: [160, 265, 280, 185, 320, 235] },
  { name: "Table 05", points: [75, 135, 105, 115, 120, 90] },
];

export default function Arcade() {
  const [view, setView] = useState<"hub" | "ranks" | "word" | keyof typeof playable>("hub");
  const [board, setBoard] = useState("all");
  const [sound, setSound] = useState(false);
  const [visit, setVisit] = useState(readVisit);
  const reset = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try { sessionStorage.setItem(visitKey, JSON.stringify(visit)); } catch { /* Optional storage. */ }
  }, [visit]);

  function navigate(next: typeof view) {
    setView(next);
    window.scrollTo(0, 0);
  }

  if (view === "word") {
    return (
      <Suspense fallback={<p className="loading">Opening the kitchen…</p>}>
        <WordKitchen visit={visit} setVisit={setVisit} onExit={() => navigate("hub")}
          sound={sound} onSound={() => setSound((value) => !value)} />
      </Suspense>
    );
  }

  if (view in playable) {
    const id = view as keyof typeof playable;
    const Game = playable[id];
    return <Suspense fallback={<p className="loading">Opening game…</p>}>
      <Game value={visit.games?.[id]} save={(value, award) => setVisit(previous => saveGame(previous, id, value, award))}
        onExit={() => navigate("hub")} sound={sound} onSound={() => setSound(value => !value)} />
    </Suspense>;
  }

  const gameIndex = games.findIndex((game) => game.id === board);
  const ranks = [
    ...tables.map((table) => ({
      name: table.name,
      score: gameIndex < 0 ? table.points.reduce((sum, points) => sum + points, 0) : table.points[gameIndex],
    })),
    { name: "Table 04", score: gameIndex < 0 ? tableTotal(visit) : (tableScores(visit)[board] ?? 0), own: true },
  ].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  return (
    <main className="arcade-shell">
      <header className="hub-header">
        <div className="brand"><img src="/_menu-wave/pilot/menu-wave-logo.webp" alt="" width="44" height="44" />
          <span>Menu-Wave <small>TABLE ARCADE</small></span>
        </div>
        <button className="icon-button" onClick={() => setSound(!sound)} aria-label={sound ? "Mute sound" : "Enable sound"}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {view === "hub" ? (
        <>
          <section className="hub-hero">
            <div className="hero-copy">
              <span className="table-id"><span /> TABLE 04</span>
              <h1>Play at<br />the table.</h1>
              <p>Pick a game to earn table points.</p>
            </div>
            <Trophy className="hero-trophy" aria-hidden="true" />
          </section>
          <button className="points-card" onClick={() => navigate("ranks")}>
            <span className="points-icon"><Medal size={22} /></span>
            <span><small>Your table points</small><strong>{tableTotal(visit).toLocaleString()}</strong></span>
            <span className="ranks-link">View ranks <ArrowRight size={16} /></span>
          </button>
          <section className="collection" aria-labelledby="collection-title">
            <h2 id="collection-title">Game collection</h2>
            <div className="game-grid">
              {games.map((game) => (
                <article className={`game-card game-${game.id}`} key={game.id}>
                  <div className={`game-art art-${game.id}`} aria-hidden="true" />
                  <div className="game-card-body">
                    <h3>{game.title}</h3>
                    <p>{game.description}</p>
                    {game.ready ? <button onClick={() => navigate(game.id as "word" | keyof typeof playable)}>
                      {(game.id === "word" ? visit.word.found.length || visit.word.index : visit.games?.[game.id]) ? "Continue" : "Play"}
                      <ArrowRight size={15} />
                    </button> : <span className="coming">Coming soon</span>}
                  </div>
                </article>
              ))}
            </div>
          </section>
          <footer><span>Synthetic preview</span>
            <button onClick={() => reset.current?.showModal()}><RotateCcw size={14} /> New visit</button>
          </footer>
        </>
      ) : (
        <section className="rank-screen">
          <button className="back-link" onClick={() => navigate("hub")}><ArrowLeft size={18} /> Games</button>
          <h1>Table ranks</h1>
          <p>All-time points · synthetic tables</p>
          <div className="rank-tabs" aria-label="Leaderboard">
            {[{ id: "all", title: "Overall" }, ...games].map((game) => (
              <button key={game.id} aria-pressed={board === game.id} onClick={() => setBoard(game.id)}>{game.title}</button>
            ))}
          </div>
          <ol className="ranks">
            {ranks.map((row, index) => (
              <li key={row.name} className={row.own ? "own-rank" : undefined}>
                <span>{index === 0 ? <Crown size={19} /> : index + 1}</span>
                <strong>{row.name}{row.own && <small> Your table</small>}</strong>
                <b>{row.score.toLocaleString()}</b>
              </li>
            ))}
          </ol>
        </section>
      )}
      <dialog ref={reset} className="arcade-dialog">
        <Gamepad2 aria-hidden="true" />
        <h2>Start a new visit?</h2>
        <p>Start fresh puzzles and reset your personal scores. Your table keeps its points.</p>
        <button className="primary-button" onClick={() => { setVisit(startNewVisit); reset.current?.close(); }}>Start new visit</button>
        <button className="dialog-cancel" onClick={() => reset.current?.close()}>Keep playing</button>
      </dialog>
    </main>
  );
}
