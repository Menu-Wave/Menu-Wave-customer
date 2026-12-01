import { useState } from "react";
import { GameFrame, GameResult } from "./GameFrame";
import type { GameProps } from "./GameFrame";
import { colourNames, newSort, pour, sortSolved } from "./sort.mjs";
import { playTone } from "./sound";

export default function ColourSort(props: GameProps) {
  const [initial]=useState(()=>newSort());
  const state=props.value??initial;
  const [source,setSource]=useState(-1);
  const [transfer,setTransfer]=useState<{to:number;start:number}|null>(null);
  const pouring=Boolean(transfer);
  const [choose,setChoose]=useState(false);
  const [chapter,setChapter]=useState(0);
  const restart=(level=state.level)=>{setSource(-1);setChoose(false);props.save(newSort(level,state.cleared));};
  function tap(index:number, element:HTMLButtonElement) {
    if(state.complete||pouring)return;
    if(source<0){if(state.bottles[index].length)setSource(index);return;}
    if(source===index){setSource(-1);return;}
    const bottles=pour(state.bottles,source,index);
    if(bottles===state.bottles){setSource(state.bottles[index].length?index:-1);return;}
    const complete=sortSolved(bottles);
    const award=complete&&!state.cleared[state.level]?Math.max(20,100-state.moves-(state.extra?20:0)):0;
    props.save({...state,bottles,complete,history:[...state.history.slice(-19),state.bottles],moves:state.moves+1,
      cleared:complete?{...state.cleared,[state.level]:true}:state.cleared},award);
    const from=element.parentElement?.children[source] as HTMLElement | undefined;
    setSource(-1);
    playTone(props.sound,complete);
    if(from&&!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTransfer({to:index,start:state.bottles[index].length});
      const x=element.offsetLeft-from.offsetLeft;
      const y=element.offsetTop-from.offsetTop;
      from.animate([{transform:"none"},{transform:`translate(${x*.65}px,${y-38}px) rotate(${x<0?-55:55}deg)`},{transform:"none"}],{duration:320,easing:"ease-in-out"}).finished.catch(()=>{}).finally(()=>setTransfer(null));
      element.animate([{translate:"0 2px"},{translate:"0 0"}],{duration:240});
    }
  }
  return <GameFrame {...props} theme="sort" title="Colour Sort" restart={()=>restart()} cancel={()=>setSource(-1)}>
    <div className="game-stats"><span>Level<strong>{state.level+1}</strong></span><span>Pours<strong>{state.moves}</strong></span><span>Solved<strong>{Object.keys(state.cleared).length}</strong></span></div>
    {choose?<section className="sort-selection">
      <div className="game-menu"><button onClick={()=>setChapter(Math.max(0,chapter-1))} disabled={!chapter}>Previous</button><button onClick={()=>setChapter(Math.min(9,chapter+1))} disabled={chapter===9}>Next</button><button onClick={()=>setChoose(false)}>Back to puzzle</button></div>
      <div className="game-menu">{Array.from({length:10},(_,i)=>chapter*10+i).map(level=><button key={level} onClick={()=>restart(level)} aria-label={`Level ${level+1}`}>{level+1}{state.cleared[level]?" ✓":""}</button>)}</div>
    </section>:<>
      <div className="sort-board" aria-label="Bottles">
        {state.bottles.map((bottle:number[],i:number)=><button key={i} className="bottle"
          aria-pressed={source===i} aria-label={`Bottle ${i+1}: ${bottle.map(colour=>colourNames[colour]).join(", ")||"empty"}`}
          onClick={event=>tap(i,event.currentTarget)}>
          <span className="bottle-neck" /><span className="bottle-glass">{bottle.map((colour,index)=><span key={index} className={`liquid liquid-${colour}${transfer?.to===i&&index>=transfer.start?" receiving-liquid":""}`}>{["●","◆","▲","■","✦","⬟","✚","◈"][colour]}</span>)}</span>
        </button>)}
      </div>
      {state.complete?<GameResult title={state.level===99?"Collection complete!":"Colours sorted!"}
        label={state.level===99?"Choose level":"Next level"} action={()=>state.level===99?setChoose(true):restart(state.level+1)} />:<p className="game-note">Tap a bottle, then tap where to pour.</p>}
      <div className="game-menu">
        <button disabled={!state.history.length||state.complete||pouring} onClick={()=>{
          const bottles=state.history.at(-1);
          setSource(-1);
          props.save({...state,bottles:state.extra&&bottles.length<state.bottles.length?[...bottles,[]]:bottles,history:state.history.slice(0,-1),moves:Math.max(0,state.moves-1)});
        }}>Undo</button>
        <button disabled={state.extra||state.complete||pouring} onClick={()=>props.save({...state,extra:true,bottles:[...state.bottles,[]]})}>Extra bottle</button>
        <button onClick={()=>{setSource(-1);setChapter(Math.floor(state.level/10));setChoose(true);}}>Levels</button>
      </div>
    </>}
  </GameFrame>;
}
