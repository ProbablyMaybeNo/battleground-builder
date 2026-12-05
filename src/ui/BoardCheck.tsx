/** Confirms the dice engine accepts a board. Offered from the Board drawer and from Battle readiness. */
import {useState} from 'react';
import type {Board} from '../domain/model';
import {simulationInput} from '../simulation/boardAdapter';
import {simulationRequest} from '../simulation/mechanics';
import {Action} from './Controls';

export default function BoardCheck({board}:{board:Board}){
 const [busy,setBusy]=useState(false);
 // A result belongs to the board it was run on; any later edit hides it.
 const [result,setResult]=useState<{board:Board;ok:boolean;text:string}|null>(null);
 const run=async()=>{
  setBusy(true);setResult(null);
  try{
   const {counts}=await simulationRequest<{counts:{structures:number;elements:number;markers:number}}>('validate-board',{input:simulationInput(board)});
   setResult({board,ok:true,text:`Board connected: ${counts.structures} structures, ${counts.elements} elements, ${counts.markers} board objects.`});
  }catch(error){setResult({board,ok:false,text:(error as Error).message});}
  finally{setBusy(false);}
 };
 const current=result?.board===board?result:null;
 return <section className="board-check" aria-label="Board check">
  <Action className="full" disabled={busy} onClick={()=>void run()}>{busy?'Checking board…':'Check board'}</Action>
  <p className="hint">Confirms the dice engine can read this board.</p>
  {current&&<p className={current.ok?'hint':'hazard-note'} role={current.ok?'status':'alert'}>{current.ok?'✓ ':'✗ '}{current.text}</p>}
 </section>;
}
