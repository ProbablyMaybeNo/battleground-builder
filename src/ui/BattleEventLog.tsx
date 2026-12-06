import {useLayoutEffect,useRef,useState} from 'react';
import type {BattleEvent} from '../simulation/battleRuntimeTypes';

const views=new Map<string,{open:boolean;query:string;scroll:number}>();
export default function BattleEventLog({battleId,events,format=(value:string)=>value}:{battleId:string;events:BattleEvent[];format?:(value:string)=>string}) {
  const cached=views.get(battleId)??{open:false,query:'',scroll:0};
  const [open,setOpen]=useState(cached.open),[query,setQuery]=useState(cached.query);
  const region=useRef<HTMLDivElement>(null);
  const visible=events.filter(event=>format(`${event.summary} ${event.details.join(' ')}`).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  useLayoutEffect(()=>{if(region.current)region.current.scrollTop=views.get(battleId)?.scroll??0;},[battleId,open]);
  const remember=(patch:Partial<typeof cached>)=>views.set(battleId,{open,query,scroll:views.get(battleId)?.scroll??0,...patch});
  return <details open={open} onToggle={event=>{setOpen(event.currentTarget.open);remember({open:event.currentTarget.open});}}>
    <summary>Full event log / {events.length}</summary>
    <label className="field"><span>Search event log</span><input type="search" value={query} onChange={event=>{setQuery(event.target.value);remember({query:event.target.value,scroll:0});if(region.current)region.current.scrollTop=0;}}/></label>
    <p className="hint" role="status">{visible.length} of {events.length} events</p>
    <div ref={region} className="battle-event-log" role="region" aria-label="Battle events" tabIndex={0} onScroll={event=>remember({scroll:event.currentTarget.scrollTop})}>
      {visible.length?visible.map(event=><article key={event.seq}><p className="hint">Round {event.round} / {format(event.summary)}</p>{event.details.map((detail,index)=><p className="hint" key={index}>{format(detail)}</p>)}</article>):<p className="hint">No events match your search.</p>}
    </div>
  </details>;
}
