import { useEffect, useState } from "react";
import { GameFrame, GameResult } from "./GameFrame";
import type { GameProps } from "./GameFrame";
import { chooseColumn, dropDisc, newFour } from "./four.mjs";
import { playTone } from "./sound";

const modes = [["easy","Easy"],["medium","Medium"],["hard","Hard"],["local","Two players"]];
export default function FourInRow(props: GameProps) {
  const state=props.value??newFour();
  const [paused,setPaused]=useState(false);
  const ended=state.draw||state.win.length>0;
  const cpu=!ended&&state.mode!=="local"&&state.turn===2;
  const restart=()=>props.save(newFour(state.mode,state.score));
  function play(column:number) {
    const next=dropDisc(state,column);
    if(next===state)return;
    props.save(next,next.win.length&&state.turn===1&&state.mode!=="local"?({easy:35,medium:65,hard:100}[state.mode]??0):0);
    playTone(props.sound,Boolean(next.win.length));
  }
  useEffect(()=>{
    if(!cpu||paused)return;
    let worker:Worker|undefined;
    let timer:number;
    let disposed=false;
    function deliver(column:number) {
      if(!disposed)timer=window.setTimeout(()=>play(column),200);
    }
    try {
      worker=new Worker(new URL("./four.worker.ts",import.meta.url),{type:"module"});
      worker.onmessage=event=>deliver(event.data);
      worker.onerror=event=>{event.preventDefault();deliver(chooseColumn(state.board,"medium"));};
      worker.postMessage({board:state.board,mode:state.mode});
    } catch { deliver(chooseColumn(state.board,"medium")); }
    return ()=>{disposed=true;worker?.terminate();clearTimeout(timer);};
  },[cpu,paused,state]);
  const winner=3-state.turn;
  return <GameFrame {...props} theme="four" title="Four in a Row" restart={restart} onPause={setPaused}>
    <div className="game-menu">{modes.map(([id,label])=><button key={id} aria-pressed={state.mode===id} onClick={()=>{
      if(state.mode!==id)props.save(newFour(id,state.score));
    }}>{label}</button>)}</div>
    <div className="game-stats"><span>Red wins<strong>{state.score}</strong></span></div>
    <div className="disc-board gesture-board" aria-label="Four in a Row board">
      {Array.from({length:7},(_,column)=><button key={column} aria-label={`Drop in column ${column+1}`}
        className="disc-column" disabled={cpu||ended||Boolean(state.board[column])} onClick={()=>play(column)}>
        {Array.from({length:6},(_,row)=>{
          const i=row*7+column, value=state.board[i];
          return <span key={row} className={`disc-hole${state.win.includes(i)?" disc-win":""}`}>
            {Boolean(value)&&<span className={`disc disc-${value}${i===state.last?` disc-drop drop-${row}`:""}`} />}
          </span>;
        })}
      </button>)}
    </div>
    {ended?<GameResult title={state.draw?"Draw":winner===1?"Red wins!":"Yellow wins!"} action={restart} />:
      <p className="game-note" role="status">{cpu?"Computer is thinking…":state.turn===1?"Red to play":"Yellow to play"}</p>}
  </GameFrame>;
}
