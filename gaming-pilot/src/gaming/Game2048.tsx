import { useRef, useState } from "react";
import { GameFrame, GameResult } from "./GameFrame";
import type { GameProps } from "./GameFrame";
import { newTiles, takeTileTurn } from "./tiles.mjs";
import { playTone } from "./sound";

export default function Game2048(props: GameProps) {
  const [initial]=useState(()=>newTiles());
  const state=props.value??initial;
  const start=useRef<{x:number;y:number}|null>(null);
  const tiles=useRef<HTMLDivElement>(null);
  const cancel=()=>{start.current=null;};
  const restart=()=>{cancel();props.save(newTiles(state.best));};
  function move(direction:string) {
    const next=takeTileTurn(state,direction);
    if(next.state===state)return;
    props.save(next.state,next.state.over?Math.ceil(next.state.score/40):0);
    playTone(props.sound,Boolean(next.slide.gain));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    requestAnimationFrame(()=>{
      const board=tiles.current;
      if(!board)return;
      const stride=board.clientWidth/4;
      for(const item of next.slide.movement) {
        if(item.from===item.to)continue;
        const tile=board.children[item.to] as HTMLElement;
        const x=(item.from%4-item.to%4)*stride;
        const y=(Math.floor(item.from/4)-Math.floor(item.to/4))*stride;
        tile.getAnimations().forEach(animation=>animation.cancel());
        tile.animate([{transform:`translate(${x}px,${y}px)`},{transform:"translate(0,0)"}],{duration:110,easing:"ease-out"});
      }
      for(const i of next.slide.merged) {
        (board.children[i] as HTMLElement).animate([{scale:1},{scale:1.12},{scale:1}],{delay:80,duration:140});
      }
    });
  }
  return <GameFrame {...props} theme="tiles" title="2048" restart={restart} cancel={cancel}>
    <div className="game-stats"><span>Score<strong>{state.score}</strong></span><span>Best<strong>{state.best}</strong></span><span>Highest<strong>{Math.max(...state.board)}</strong></span></div>
    <div className="number-board gesture-board" ref={tiles} aria-label="2048 board"
      onPointerDown={event=>{if(!event.isPrimary||state.over)return;start.current={x:event.clientX,y:event.clientY};event.currentTarget.setPointerCapture(event.pointerId);}}
      onPointerCancel={cancel}
      onPointerUp={event=>{
        const origin=start.current;cancel();if(!origin)return;
        const dx=event.clientX-origin.x,dy=event.clientY-origin.y;
        if(Math.max(Math.abs(dx),Math.abs(dy))<15)return;
        move(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));
      }}>
      {state.board.map((value:number,index:number)=><span key={index} className={`number-tile number-${Math.min(value,2048)}${value>=1000?" number-small":""}`}>{value||""}</span>)}
    </div>
    {state.over?<GameResult title="No moves left" action={restart}><p>Score {state.score}</p></GameResult>:<p className="game-note">Swipe to slide the tiles. Equal tiles merge.</p>}
  </GameFrame>;
}
