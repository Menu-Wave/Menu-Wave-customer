import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { GameFrame, GameResult } from "./GameFrame";
import type { GameProps } from "./GameFrame";
import { blockFits, newBlock, pieceShape, placeBlock } from "./block.mjs";
import { playTone } from "./sound";

function Piece({ id }: { id: number }) {
  const shape = pieceShape(id);
  const width = Math.max(...shape.map(([x])=>x))+1;
  const height = Math.max(...shape.map(([,y])=>y))+1;
  return <span className="piece-shape" style={{gridTemplateColumns:`repeat(${width},1fr)`}}>
    {Array.from({length:width*height},(_,i)=><span key={i} className={`piece-cell block-c${id%5+1}${shape.some(([x,y])=>y*width+x===i)?"":" piece-empty"}`} />)}
  </span>;
}

export default function BlockFill(props: GameProps) {
  const { value, save, sound } = props;
  const state = value ?? newBlock();
  const board = useRef<HTMLDivElement>(null);
  const active = useRef<{slot:number; x:number; y:number; moving:boolean} | null>(null);
  const [selected,setSelected] = useState(-1);
  const [drag,setDrag] = useState<{slot:number;x:number;y:number;col:number;row:number} | null>(null);
  function cancel() { active.current=null; setDrag(null); setSelected(-1); }
  function place(slot:number,col:number,row:number) {
    const next = placeBlock(state,slot,col,row);
    if (next!==state) {
      save(next,next.over?Math.ceil(next.score/3):0);
      playTone(sound,Boolean(next.combo));
      setSelected(-1);
    }
  }
  function locate(slot:number,x:number,y:number) {
    const rect = board.current!.getBoundingClientRect();
    const cell = (rect.width-12)/8;
    const width = Math.max(...pieceShape(state.pieces[slot]).map(([x])=>x))+1;
    return {slot,x,y,col:Math.round((x-rect.left-6)/cell-width/2),row:Math.floor((y-rect.top-6-52)/cell)};
  }
  function move(event:PointerEvent<HTMLButtonElement>) {
    const current = active.current;
    if (!current) return;
    if (Math.hypot(event.clientX-current.x,event.clientY-current.y)>6) current.moving=true;
    if (current.moving) setDrag(locate(current.slot,event.clientX,event.clientY));
  }
  const hover = drag && blockFits(state.board,state.pieces[drag.slot],drag.col,drag.row)
    ? pieceShape(state.pieces[drag.slot]).map(([x,y]) => (drag.row+y)*8+drag.col+x) : [];
  const restart = () => { cancel(); save(newBlock(state.best)); };
  return <GameFrame {...props} theme="blocks" title="Block Fill" restart={restart} cancel={cancel}>
    <div className="game-stats"><span>Score<strong>{state.score}</strong></span><span>Best<strong>{state.best}</strong></span><span>Combo<strong>{state.combo}</strong></span></div>
    <div className="block-board gesture-board" ref={board} aria-label="Block board">
      {state.board.map((cell:number,i:number)=><div key={i} aria-label={`Row ${1+Math.floor(i/8)}, column ${1+i%8}`}
        onClick={()=>{if(selected>=0) place(selected,i%8,Math.floor(i/8));}}
        className={`block-cell block-c${cell}${cell?" block-filled":""}${hover.includes(i)?" block-ghost":""}`} />)}
    </div>
    {state.over ? <GameResult title="No more room" action={restart} /> : <>
      <div className="block-tray gesture-board">
        {state.pieces.map((piece:number|null,slot:number)=><button key={slot} className="block-piece"
          aria-label={`Piece ${slot+1}`} aria-pressed={selected===slot} disabled={piece===null}
          onPointerDown={event=>{if(!event.isPrimary)return;active.current={slot,x:event.clientX,y:event.clientY,moving:false};event.currentTarget.setPointerCapture(event.pointerId);}}
          onPointerMove={move} onPointerCancel={cancel} onPointerUp={event=>{
            const current=active.current;
            active.current=null;
            setDrag(null);
            if(!current)return;
            if(current.moving) {const at=locate(slot,event.clientX,event.clientY);place(slot,at.col,at.row);}
            else setSelected(slot===selected?-1:slot);
          }}>{piece!==null && <Piece id={piece} />}</button>)}
      </div>
      <p className="game-note">Drag a piece onto the board.</p>
    </>}
    {drag && <div className="block-drag" style={{ left:drag.x,top:drag.y-52,transform:"translateX(-50%)" }}><Piece id={state.pieces[drag.slot]} /></div>}
  </GameFrame>;
}
