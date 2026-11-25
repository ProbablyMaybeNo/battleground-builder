import { useState } from 'react';
import { advanceCampaignMember, advanceCampaignPhase, applyDebrief, campaignAssignWorker, campaignBuild, campaignDebrief, campaignEquip, campaignLibrary,
  campaignPower, campaignPurchase, campaignRecruit, campaignStashUsage, readCampaign, recordAftermath, saveCampaign, STARTING_SETTLEMENT_ASSETS,type SettlementCampaign } from '../simulation/settlementsCampaign';
import type { RulesPack } from '../simulation/rulesPacks';
import type { SettlementsBattle } from '../simulation/settlementsBattle';
import { SETTLEMENTS_STATS,type SettlementsStat } from '../simulation/settlementsContent';
import { useSettlementsBattle } from '../state/settlementsBattle';
import { Action,NumberField,TextField } from './Controls';
import { ROSTER_GRADES } from '../simulation/settlementsRoster';
import FormError from './FormError';

function exportData(value: unknown, name: string) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`${name}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function SettlementsCampaignPanel({pack,battle,seed=42}:{pack:RulesPack;battle?:SettlementsBattle;seed?:number}) {
  const [campaign,setCampaign]=useState<SettlementCampaign|null>(()=>{try{return readCampaign(pack);}catch{return null;}});
  const [side,setSide]=useState(0),[memberId,setMemberId]=useState(''),[stat,setStat]=useState<SettlementsStat>('str');
  const [skill,setSkill]=useState(''),[item,setItem]=useState(''),[note,setNote]=useState('');
  const [rating,setRating]=useState(750),[error,setError]=useState(''),[message,setMessage]=useState('');
  const [selection,setSelection]=useState<string[]|null>(null);
  const [structure,setStructure]=useState({name:'',ruling:'',cost:0,housing:0,output:0,demand:0,stashSlots:0,workerSlots:0});
  const [workerStat,setWorkerStat]=useState<SettlementsStat|''>('');
  const [workerMinimum,setWorkerMinimum]=useState(0);
  const [workplace,setWorkplace]=useState('');
  const [recruit,setRecruit]=useState({name:'',grade:'V2-030',stats:Object.fromEntries(SETTLEMENTS_STATS.map(stat=>[stat,0])),selections:[] as string[]});
  const crew=campaign?.crews[side];
  const member=crew?.members.find(item=>item.profile.id===memberId)??crew?.members[0];
  const storage=crew?campaignStashUsage(crew,pack):null;
  const debrief=battle?.phase==='finished'?campaignDebrief(battle):null;
  function update(create:()=>SettlementCampaign) {
    try{const next=create();saveCampaign(pack,next);setCampaign(next);setError('');setMessage('Campaign updated.');}
    catch(reason){setError((reason as Error).message);setMessage('');}
  }
  return <details><summary>{debrief?'Battle debrief and campaign':'Settlement campaign'}</summary>
    {debrief&&<>
      {debrief.crews.map(crew=><div className="property-line" key={crew.id}><span>{crew.name}</span><b>{crew.vp} VP · +{crew.credits} Cr · +{crew.xp} XP</b></div>)}
      <div className="button-pair"><Action onClick={()=>exportData(debrief,'settlements-debrief')}>Export debrief</Action>
        <Action disabled={campaign?.completed.includes(debrief.attemptId)} onClick={()=>update(()=>applyDebrief(readCampaign(pack),battle!))}>Record battle in campaign</Action></div>
    </>}
    {campaign&&crew&&<>
      <h3>Settlement Round {campaign.round} · {campaign.phase}</h3>
      <label className="field"><span>Crew record</span><select value={side} onChange={e=>{setSide(Number(e.target.value));setMemberId('');}}>{campaign.crews.map((item,index)=><option key={item.id} value={index}>{item.name}</option>)}</select></label>
      <p>{crew.credits} Credits · {crew.materials} Materials · {crew.xp} shared XP</p>
      {storage&&<p className="hint">Stash · {storage.used} of {storage.capacity} storage slots used</p>}
      <p className="hint">{STARTING_SETTLEMENT_ASSETS.join(' · ')}</p>
      <label className="field"><span>Inhabitant</span><select value={member?.profile.id??''} onChange={e=>setMemberId(e.target.value)}>{crew.members.map(item=><option key={item.profile.id} value={item.profile.id}>{item.profile.name} · {item.availability}{item.worker?' · assigned':''}</option>)}</select></label>
      {member?.injury&&<p className="hint">Recorded aftermath · {member.injury}</p>}
      {campaign.phase==='resolve'&&member?.availability==='pending'&&<>
        <p className="hint">Use your table’s Injury or captive chart. The owning rules reference these charts without defining their outcomes.</p>
        <label className="field"><span>Chart result</span><input value={note} onChange={e=>setNote(e.target.value)}/></label>
        <div className="button-pair">{(['available','miss-next','lost'] as const).map(result=><Action key={result} disabled={!note.trim()} onClick={()=>update(()=>recordAftermath(campaign,crew.id,member.profile.id,result,note))}>{result==='available'?'Returns':result==='miss-next'?'Misses next battle':'Lost'}</Action>)}</div>
      </>}
      {campaign.phase==='build'&&<details><summary>Record agreed construction</summary>
        <p className="hint">Provide the table-approved profile and cost. Settlement structure costs and services are still open in the source rules.</p>
        <TextField label="Structure name" value={structure.name} onChange={name=>setStructure({...structure,name})}/>
        <TextField label="Profile source or ruling" value={structure.ruling} onChange={ruling=>setStructure({...structure,ruling})}/>
        <div className="field-grid">{([['cost','Material cost'],['housing','Housing capacity'],['output','Power provided'],['demand','Power required'],['stashSlots','Added stash slots'],['workerSlots','Worker positions']] as const).map(([key,label])=><NumberField key={key} label={label} value={structure[key]} max={500} onChange={value=>setStructure({...structure,[key]:value})}/>)}</div>
        {structure.workerSlots>0&&<><label className="field"><span>Required worker Stat</span><select value={workerStat} onChange={event=>setWorkerStat(event.target.value as SettlementsStat|'')}><option value="">Any</option>{SETTLEMENTS_STATS.map(stat=><option key={stat} value={stat}>{stat.toUpperCase()}</option>)}</select></label>
          {workerStat&&<NumberField label="Minimum worker Stat" value={workerMinimum} max={6} onChange={setWorkerMinimum}/>}</>}
        <Action disabled={!structure.name||!structure.ruling} onClick={()=>update(()=>campaignBuild(campaign,crew.id,{...structure,...(structure.workerSlots&&workerStat?{workerRequirement:{stat:workerStat,minimum:workerMinimum}}:{})}))}>Spend Materials and record structure</Action>
      </details>}
      {campaign.phase==='recruit'&&<details><summary>Recruit inhabitant</summary>
        <TextField label="Recruit name" value={recruit.name} onChange={name=>setRecruit({...recruit,name})}/>
        <label className="field"><span>Grade</span><select value={recruit.grade} onChange={e=>setRecruit({...recruit,grade:e.target.value,selections:[]})}>{ROSTER_GRADES.map(grade=><option key={grade.id} value={grade.id}>{grade.name}</option>)}</select></label>
        <div className="field-grid">{SETTLEMENTS_STATS.map(stat=><NumberField key={stat} label={stat.toUpperCase()} value={recruit.stats[stat]} max={6} onChange={value=>setRecruit({...recruit,stats:{...recruit.stats,[stat]:value}})}/>)}</div>
        {(recruit.grade==='V2-032'||recruit.grade==='V2-033')&&<label className="field"><span>Starting skills</span><select multiple value={recruit.selections} onChange={e=>setRecruit({...recruit,selections:Array.from(e.currentTarget.selectedOptions,option=>option.value)})}>{pack.cards.filter(card=>card.kind==='Skill'&&typeof card.profile.stat==='string'&&recruit.stats[card.profile.stat.toLowerCase()]>=2).map(card=><option key={card.id} value={card.id}>{card.name}</option>)}</select></label>}
        <Action disabled={!recruit.name} onClick={()=>update(()=>campaignRecruit(campaign,pack,crew.id,{...recruit,id:crypto.randomUUID()}))}>Pay and recruit</Action>
      </details>}
      {campaign.phase==='settlement'&&member&&<>
        <label className="field"><span>Advance Stat</span><select value={stat} onChange={e=>{setStat(e.target.value as SettlementsStat);setSkill('');}}>{SETTLEMENTS_STATS.map(stat=><option key={stat} value={stat}>{stat.toUpperCase()} · {member.profile.stats[stat]}</option>)}</select></label>
        {(member.profile.stats[stat]+1)%2===0&&<label className="field"><span>Unlocked skill</span><select value={skill} onChange={e=>setSkill(e.target.value)}><option value="">Choose</option>{pack.cards.filter(card=>card.kind==='Skill'&&card.profile.stat===stat.toUpperCase()).map(card=><option key={card.id} value={card.id}>{card.name}</option>)}</select></label>}
        <Action disabled={crew.xp<10} onClick={()=>update(()=>advanceCampaignMember(campaign,pack,crew.id,member.profile.id,stat,skill))}>Spend 10 XP</Action>
        {crew.buildings?.some(building=>building.powered&&building.workerSlots)&&!member.worker&&<label className="field"><span>Workplace</span><select value={workplace} onChange={event=>setWorkplace(event.target.value)}>
          <option value="">Choose a structure</option>{crew.buildings.map((building,index)=>building.powered&&building.workerSlots?<option key={index} value={index}>{building.name} · {crew.members.filter(item=>item.worker&&item.workplace===index).length}/{building.workerSlots} assigned</option>:null)}
        </select></label>}
        {(member.worker||workplace!=='')&&<Action disabled={member.availability!=='available'} onClick={()=>update(()=>campaignAssignWorker(campaign,crew.id,member.profile.id,!member.worker,Number(workplace)))}>{member.worker?'Release worker':'Assign worker for next battle'}</Action>}
        <label className="field"><span>Basic trader</span><select value={item} onChange={e=>setItem(e.target.value)}><option value="">Choose</option>{pack.cards.filter(card=>card.profile.access==='Basic'&&typeof card.profile.credits==='number'&&['Equipment','Armour','Weapon'].includes(card.kind)).map(card=><option key={card.id} value={card.id}>{card.name} · {String(card.profile.credits)} Cr</option>)}</select></label>
        <Action disabled={!item} onClick={()=>update(()=>campaignPurchase(campaign,pack,crew.id,item))}>Purchase into stash</Action>
        {crew.buildings?.map((structure,index)=><div className="property-line" key={`${structure.name}-${index}`}><span>{structure.name} · {structure.powered?'active':'unpowered'}</span>{structure.demand>0&&<Action onClick={()=>update(()=>campaignPower(campaign,crew.id,index))}>{structure.powered?'Unassign Power':'Assign Power'}</Action>}</div>)}
      </>}
      {campaign.phase==='prepare'&&member&&<details><summary>Stash and equipment</summary>
        <label className="field"><span>Stash item</span><select value={item} onChange={e=>setItem(e.target.value)}><option value="">Choose</option>{Object.entries(crew.stash).filter(([id,quantity])=>quantity>0&&pack.cards.some(card=>`settlements:${card.id}`===id&&['Equipment','Weapon','Armour','Deployable'].includes(card.kind))).map(([id,quantity])=><option key={id} value={id.slice('settlements:'.length)}>{pack.cards.find(card=>`settlements:${card.id}`===id)?.name} · {quantity} owned</option>)}</select></label>
        <div className="button-pair"><Action disabled={!item} onClick={()=>update(()=>campaignEquip(campaign,pack,crew.id,member.profile.id,item))}>Issue equipment</Action><Action disabled={!item} onClick={()=>update(()=>campaignEquip(campaign,pack,crew.id,member.profile.id,item,true))}>Return equipment</Action></div>
      </details>}
      {campaign.phase==='prepare'&&!battle&&<><NumberField label="Agreed next Crew Rating" min={1} max={10000} value={rating} onChange={setRating}/>
        {campaign.crews.map(record=><details key={record.id}><summary>Field {record.name} fighters</summary>{record.members.filter(member=>member.availability==='available'&&!member.worker).map(member=>{
          const eligible=campaign.crews.flatMap(entry=>entry.members.filter(fighter=>fighter.availability==='available'&&!fighter.worker).map(fighter=>fighter.profile.id));
          return <label className="property-line" key={member.profile.id}><span>{member.profile.name}</span><input type="checkbox" checked={(selection??eligible).includes(member.profile.id)} onChange={e=>setSelection(e.target.checked?[...(selection??eligible),member.profile.id]:(selection??eligible).filter(id=>id!==member.profile.id))}/></label>;
        })}</details>)}
        <Action onClick={()=>{try{useSettlementsBattle.getState().prepareCampaign(pack,campaignLibrary(campaign,pack,rating,selection??undefined),seed);}catch(reason){setError((reason as Error).message);}}}>Deploy campaign crews on current board</Action></>}
      <div className="button-pair"><Action disabled={campaign.phase==='prepare'} onClick={()=>update(()=>advanceCampaignPhase(campaign))}>Advance settlement phase</Action><Action onClick={()=>exportData(campaign,'settlements-campaign')}>Export campaign</Action></div>
    </>}
    {!campaign&&!debrief&&<p className="hint">Finish an eligible guided battle and record its debrief to start a campaign.</p>}
    <FormError message={error}/>{message&&<p role="status">{message}</p>}
  </details>;
}
