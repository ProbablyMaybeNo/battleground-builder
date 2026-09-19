import {Action} from './Controls';
import {useEffect,useMemo,useState} from 'react';
import {Canvas} from '@react-three/fiber';
import {Html,Line,OrbitControls} from '@react-three/drei';
import AuthoringDialog from './AuthoringDialog';
import {StructureMesh,ElementMesh,MarkerMesh} from '../scene/Entities';
import SpatialWalls from '../scene/SpatialWalls';
import {UnitToken} from '../scene/UnitTokens';
import {elevation} from '../domain/model';
import type {BattleAction,BattleRuntime} from '../simulation/battleRuntimeTypes';
import type {ReplaySession} from '../simulation/runReplay';
import {loadReplay} from '../simulation/runStorage';

export function RecordedBoard({state,previous,action}:{state:BattleRuntime;previous?:BattleRuntime;action?:BattleAction|null}){
  const board=state.setup.board,[floor,setFloor]=useState(1),size=Math.max(board.width,board.depth);
  const actor=action&&'actorId' in action?state.setup.units.find(u=>u.id===action.actorId)?.position:null,target=action&&'targetId' in action?state.setup.units.find(u=>u.id===action.targetId)?.position:null;
  const inactive=(id:string)=>state.setup.spatial?.states[id]?.destroyed||state.setup.spatial?.states[id]?.enabled===false;
  return <section aria-label="Recorded board"><label>Interior floor <input aria-label="Replay floor" type="number" min={1} max={Math.max(1,...board.structures.map(s=>s.floors))} value={floor} onChange={e=>setFloor(Math.max(1,Number(e.target.value)))}/></label>
    <div style={{height:360}}><Canvas orthographic camera={{position:[board.width/2+size,size,board.depth/2+size],zoom:Math.min(500/(size*1.6),280/(size*1.25)),near:.01,far:10000}}>
      <ambientLight intensity={2}/><OrbitControls target={[board.width/2,0,board.depth/2]}/>
      <mesh rotation={[-Math.PI/2,0,0]} position={[board.width/2,-.1,board.depth/2]}><planeGeometry args={[board.width,board.depth]}/><meshBasicMaterial color="#112c33"/></mesh>
      {board.structures.filter(s=>!inactive(s.id)).map(s=><StructureMesh key={s.id} structure={s} board={board} selected={false} cutawayFloor={s.type==='building'?floor:undefined}/>)}
      {state.setup.spatial&&<SpatialWalls board={board} config={state.setup.spatial} floors={Object.fromEntries(board.structures.map(s=>[s.id,floor]))}/>}
      {board.elements.filter(e=>!inactive(e.id)&&!inactive(e.parentId)&&!(e.wallId&&inactive(e.wallId))&&!(e.type==='doorway'&&state.setup.spatial?.states[e.id]?.open)).map(e=>{const parent=board.structures.find(s=>s.id===e.parentId);return parent&&(!state.setup.spatial||parent.type!=='building'||e.type!=='wall'&&e.floor===floor)&&<ElementMesh key={e.id} element={e} parent={parent} base={elevation(board,parent)} selected={false} openings={board.elements.filter(v=>v.wallId===e.id)}/>;})}
      {board.markers.filter(m=>!inactive(m.id)).map(m=><MarkerMesh key={m.id} marker={m} selected={false}/>)}
      {state.setup.units.filter(u=>u.position&&!state.eliminated.includes(u.id)).map(u=><UnitToken key={u.id} unit={u} position={u.position!}/>)}
      {actor&&target&&<Line points={[[actor.x,actor.z+1,actor.y],[target.x,target.z+1,target.y]]} color="#ff936a" lineWidth={3}/>}
      {Object.entries(state.phase2?.objectives??{}).map(([id,o])=>{const definition=state.phase2!.configuration.objectives.find(d=>d.id===id),marker=board.markers.find(m=>m.id===definition?.markerId);return marker&&<Html key={id} position={[marker.x+marker.w/2,.4,marker.y+marker.d/2]} center style={{pointerEvents:'none'}}><span className="unit-name">{definition?.name}: {o.delivered?'delivered':o.contested?'contested':o.carrierId?'carried':state.setup.content.teams.find(t=>t.id===o.ownerId)?.name??o.ownerId??'neutral'}</span></Html>;})}
      {previous&&state.setup.units.map(u=>{const old=previous.setup.units.find(v=>v.id===u.id)?.position,p=u.position;if(!p||!old||JSON.stringify(p)===JSON.stringify(old))return null;return <Line key={u.id} points={[[old.x,old.z+.3,old.y],[p.x,p.z+.3,p.y]]} color="#ffe66a" lineWidth={3}/>;})}
      {previous&&state.eliminated.filter(id=>!previous.eliminated.includes(id)).map(id=>{const p=previous.setup.units.find(u=>u.id===id)?.position;return p&&<Line key={id} points={[[p.x-.5,p.z+.3,p.y-.5],[p.x+.5,p.z+.3,p.y+.5],[p.x,p.z+.3,p.y],[p.x-.5,p.z+.3,p.y+.5],[p.x+.5,p.z+.3,p.y-.5]]} color="#ff6655" lineWidth={4}/>;})}
    </Canvas></div><p className="hint">Saved board · yellow: movement · orange: target · red: casualties. Drag to orbit; scroll to zoom.</p>
  </section>;
}
export default function ReplayDialog({runId,initialStep=0,onClose}:{runId:string;initialStep?:number;onClose:()=>void}){
  const [session,setSession]=useState<ReplaySession>(),[error,setError]=useState(''),[step,setStep]=useState(0),[playing,setPlaying]=useState(false),[delay,setDelay]=useState(500);
  useEffect(()=>{let live=true;setStep(0);void loadReplay(runId).then(r=>{if(live){setSession(r);setStep(Math.min(Math.max(initialStep,0),r.steps));}}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[runId,initialStep]);
  useEffect(()=>{if(!playing||!session||step>=session.steps){setPlaying(false);return;}const timer=setTimeout(()=>setStep(s=>s+1),delay);return()=>clearTimeout(timer);},[playing,session,step,delay]);
  const state=useMemo(()=>session?.seek(step),[session,step]),previous=useMemo(()=>session&&step>0?session.seek(step-1):undefined,[session,step]);
  const frame=session?.frames[step-1];
  return <AuthoringDialog title="Battle replay" onClose={onClose}><div className="simulation-review"><p>Playback uses saved states and rolls. Your live battle and editor are separate.</p>{error&&<p role="alert">{error}</p>}{!session&&!error&&<p role="status">Checking recorded actions…</p>}
    {session&&state&&<><div className="automation-fields"><Action disabled={!step} onClick={()=>{setPlaying(false);setStep(s=>s-1);}}>Previous action</Action><Action disabled={step===session.steps} onClick={()=>setPlaying(p=>!p)}>{playing?'Pause replay':'Play replay'}</Action><Action disabled={step===session.steps} onClick={()=>{setPlaying(false);setStep(s=>s+1);}}>Next action</Action>
      <label>Speed<select aria-label="Replay speed" value={delay} onChange={e=>setDelay(Number(e.target.value))}><option value={1000}>Slow</option><option value={500}>Normal</option><option value={100}>Fast</option></select></label>
      <label>Round<select aria-label="Replay round" value={state.round} onChange={e=>{setPlaying(false);const round=Number(e.target.value);setStep(round===session.seek(0).round?0:session.frames.findIndex(f=>f.round===round)+1);}}>{[...new Set([session.seek(0).round,...session.frames.map(f=>f.round)])].map(r=><option key={r}>{r}</option>)}</select></label></div>
      <label>Action {step} / {session.steps}<input aria-label="Replay action" type="range" min={0} max={session.steps} value={step} onChange={e=>{setPlaying(false);setStep(Number(e.target.value));}}/></label>
      <p role="status">Round {state.round} · {state.status} · Scores {Object.entries(state.scores).map(([team,score])=>`${state.setup.content.teams.find(t=>t.id===team)?.name??team}: ${score}`).join(', ')}</p>
      <RecordedBoard state={state} previous={previous} action={frame?.decision.action}/>
      {frame&&<><h3>{frame.decision.action?.type} · {state.setup.content.teams.find(t=>t.id===frame.decision.teamId)?.name??frame.decision.teamId}</h3><p>{frame.decision.reason}</p>{state.events.slice(previous?.events.length??0).map(e=><section key={e.seq}><strong>{e.summary}</strong><ul>{e.details.map((d,i)=><li key={i}>{d}</li>)}</ul></section>)}
        {frame.checks.map((check,i)=><details key={i}><summary>Check {i+1}: {check.result.success?'success':'failure'} · rolls {check.result.rolls.join(', ')} · score {check.result.score}</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(check,null,2)}</pre></details>)}
        <details><summary>Policy and alternatives</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(frame.decision,null,2)}</pre></details></>}
    </>}
  </div></AuthoringDialog>;
}
