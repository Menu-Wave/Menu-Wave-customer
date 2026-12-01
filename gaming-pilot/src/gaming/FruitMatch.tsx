import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { GameFrame, GameResult } from "./GameFrame";
import type { GameProps } from "./GameFrame";
import { fruitGoals, fruitNames, fruitTurn, newFruit } from "./fruit.mjs";
import { playTone } from "./sound";

export default function FruitMatch(props: GameProps) {
  const [initial]=useState(()=>newFruit());
  const state=props.value??initial;
  const [selected,setSelected]=useState(-1);
  const [visual,setVisual]=useState<{board:number[];type:string;clear?:number[];previous?:Record<number,number>}|null>(null);
  const [message,setMessage]=useState("");
  const timer=useRef<number>(0);
  const busy=useRef(false);
  const origin=useRef<{x:number;y:number;index:number}|null>(null);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function cancel() {
    clearTimeout(timer.current);
    busy.current=false;
    origin.current=null;
    setVisual(null);
    setSelected(-1);
  }
  function swap(a:number,b:number) {
    if(busy.current||state.result)return;
    const result=fruitTurn(state,a,b);
    setSelected(-1);
    if(!result){
      setMessage("Make a line of three or more.");
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const attempt=[...state.board];
        [attempt[a],attempt[b]]=[attempt[b],attempt[a]];
        busy.current=true;
        const previous={[a]:b,[b]:a};
        setVisual({board:attempt,type:"swap",previous});
        timer.current=window.setTimeout(()=>{
          setVisual({board:state.board,type:"return",previous});
          timer.current=window.setTimeout(cancel,130);
        },130);
      }
      return;
    }
    const next=result.state;
    setMessage(result.reshuffled?"No swaps left. The board was reshuffled.":"");
    props.save(next,next.result==="win"&&!state.cleared[state.level]?Math.min(100,45+next.moves*3):0);
    playTone(props.sound,next.result==="win");
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    busy.current=true;
    let cursor=0;
    function advance(){
      const frame=result.frames[cursor++];
      if(!frame){cancel();return;}
      setVisual(frame);
      timer.current=window.setTimeout(advance,frame.type==="swap"?130:165);
    }
    advance();
  }
  const reset=(level=state.level)=>{cancel();setMessage("");props.save(newFruit(level,state.cleared));};
  const board=visual?.board??state.board;
  return <GameFrame {...props} theme="fruit" title="Fruit Match" restart={()=>reset()} cancel={cancel}>
    <div className="game-stats"><span>Level<strong>{state.level+1}/50</strong></span><span>Moves<strong>{state.moves}</strong></span><span>Score<strong>{state.score}</strong></span></div>
    <div className="fruit-goals" aria-label="Collect fruit">
      {fruitGoals(state.level).map(goal=><span key={goal.fruit} aria-label={`${fruitNames[goal.fruit]} target`}>
        <i className={`fruit-icon fruit-${goal.fruit}`}/><b>{Math.min(state.counts[goal.fruit],goal.count)}/{goal.count}</b>
      </span>)}
    </div>
    <div className={`fruit-board gesture-board ${visual?`fruit-${visual.type}`:""}`} aria-label="Fruit board">
      {board.map((tile:number,index:number)=>{
        const from=visual?.previous?.[index];
        const motion=from===undefined?undefined:{
          "--fruit-x":`${(from%7-index%7)*112}%`,
          "--fruit-y":`${Math.max(-2,Math.floor(from/7)-Math.floor(index/7))*112}%`,
        } as CSSProperties;
        return <button type="button" key={index} className={`fruit-slot${selected===index?" fruit-selected":""}${visual?.clear?.includes(index)?" fruit-clearing":""}`}
        aria-label={`${fruitNames[tile%10]}${tile>=30?", colour power":tile>=10?", line power":""} at ${1+Math.floor(index/7)}, ${1+index%7}`}
        onPointerDown={event=>{if(!event.isPrimary||busy.current||state.result)return;origin.current={x:event.clientX,y:event.clientY,index};event.currentTarget.setPointerCapture(event.pointerId);}}
        onPointerCancel={()=>{origin.current=null;}}
        onPointerUp={event=>{
          const start=origin.current;origin.current=null;
          if(!start||busy.current||state.result)return;
          const dx=event.clientX-start.x,dy=event.clientY-start.y;
          if(Math.max(Math.abs(dx),Math.abs(dy))>=14){
            const horizontal=Math.abs(dx)>Math.abs(dy);
            const delta=horizontal?(dx>0?1:-1):(dy>0?7:-7);
            if(horizontal&&(index%7+delta<0||index%7+delta>=7))return;
            if(index+delta>=0&&index+delta<49)swap(index,index+delta);
          } else if(selected===index)setSelected(-1);
          else if(selected>=0&&Math.abs(selected%7-index%7)+Math.abs(Math.floor(selected/7)-Math.floor(index/7))===1)swap(selected,index);
          else setSelected(index);
        }}>
        <i key={visual?.type??"still"} style={motion} className={`fruit-icon fruit-${tile%10}${motion?" fruit-moving":""}`}/>{tile>=10&&<b className="fruit-power">{tile>=30?"✦":tile>=20?"↕":"↔"}</b>}
      </button>;
      })}
    </div>
    {state.result&&!visual?<GameResult
      title={state.result==="loss"?"Out of moves":state.level===49?"Orchard complete!":"Level complete!"}
      label={state.result==="win"&&state.level<49?"Next level":"Play again"}
      action={()=>reset(state.result==="win"&&state.level<49?state.level+1:state.level)} />:
      <p className="game-note" role="status">{message||"Swipe or tap adjacent fruits to match them."}</p>}
  </GameFrame>;
}
