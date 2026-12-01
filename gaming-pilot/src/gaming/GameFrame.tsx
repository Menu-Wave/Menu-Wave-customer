import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, Pause, Volume2, VolumeX } from "lucide-react";
import "./games.css";

export type GameProps = {
  value: any;
  save: (value: any, award?: number) => void;
  onExit: () => void;
  sound: boolean;
  onSound: () => void;
};

export function GameFrame({ theme, title, children, onExit, sound, onSound, restart, cancel, onPause }: {
  theme: string; title: string; children: ReactNode; onExit: () => void;
  sound: boolean; onSound: () => void; restart: () => void; cancel?: () => void; onPause?: (paused: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirm, setConfirm] = useState(false);
  return <main className={`casual-game theme-${theme}`}>
    <header className="casual-header">
      <button className="casual-icon" aria-label="Back to games" onClick={onExit}><ArrowLeft /></button>
      <h1>{title}</h1>
      <button className="casual-icon" aria-label="Pause game" onClick={() => {
        cancel?.();
        onPause?.(true);
        setConfirm(false);
        dialog.current?.showModal();
      }}><Pause fill="currentColor" /></button>
    </header>
    {children}
    <dialog className="arcade-dialog" ref={dialog} onClose={() => onPause?.(false)}>
      <h2>{confirm ? "Restart game?" : "Game paused"}</h2>
      <button className="primary-button" onClick={() => {
        if (confirm) restart();
        dialog.current?.close();
      }}>{confirm ? "Restart" : "Resume"}</button>
      {!confirm && <button className="dialog-cancel" onClick={onSound}>
        {sound ? <Volume2 size={17} /> : <VolumeX size={17} />} Sound {sound ? "on" : "off"}
      </button>}
      <button className="dialog-cancel" onClick={() => setConfirm(!confirm)}>{confirm ? "Cancel" : "Restart game"}</button>
    </dialog>
  </main>;
}

export function GameResult({ title, children, action, label = "Play again" }: {
  title: string; children?: ReactNode; action: () => void; label?: string;
}) {
  return <section className="game-result" role="status">
    <h2>{title}</h2>{children}<button className="game-action" onClick={action}>{label}</button>
  </section>;
}
