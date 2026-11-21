import {onSpan,spanHeight} from '../domain/terrainSurface';
import {Trash2} from 'lucide-react';
import {useEffect,useState} from 'react';
import {useBattle} from '../state/battle';
import {useSpatial} from '../state/spatial';
import {defaultSpatialConfig,buildSpatialGeometry,type TerrainProfile} from '../simulation/spatialGeometry';
import {Action,NumberField,TextField} from './Controls';

export default function SpatialPanel(){
 const setup=useBattle(s=>s.setup),selected=useBattle(s=>s.selectedId);const spatial=useSpatial();
 const [destination,setDestination]=useState({x:1,y:1,z:0}),[target,setTarget]=useState(''),[range,setRange]=useState(12),[origin,setOrigin]=useState<'center'|'base'>('center'),[samples,setSamples]=useState<'center'|'silhouette'>('silhouette');
 const [terrainId,setTerrainId]=useState(''),[damage,setDamage]=useState(1),[linkName,setLinkName]=useState('Access link'),[from,setFrom]=useState({x:1,y:1,z:0}),[to,setTo]=useState({x:1,y:1,z:3}),[linkCost,setLinkCost]=useState(3);
 const surfaceHeight=(s:ReturnType<typeof buildSpatialGeometry>['surfaces'][number])=>s.road?spanHeight(s.road,destination.x,destination.y):s.z;
 const currentPosition=setup?.units.find(u=>u.id===selected)?.position;
 useEffect(()=>{if(currentPosition)setDestination({...currentPosition});},[selected,currentPosition]);
 if(!setup)return null;const config=setup.spatial??defaultSpatialConfig(setup.board),unit=setup.units.find(u=>u.id===selected);
 const entities=[...setup.board.structures,...setup.board.elements,...setup.board.markers];const entity=entities.find(e=>e.id===terrainId)??entities[0];
 const profile=entity?(config.profiles[entity.id]??config.profiles[entity.type]):undefined,state=entity?config.states[entity.id]??{}:{};
 const patch=(value:Partial<typeof config>)=>spatial.configure({...config,...value});
 const terrainPatch=(value:Partial<TerrainProfile>)=>{if(entity&&profile)patch({profiles:{...config.profiles,[entity.id]:{...profile,...value}}});};
 const surfaces=buildSpatialGeometry(setup.board,config).surfaces;
 return <section aria-label="Spatial gameplay" className="mechanic-result">
  <div className="section-label">MOVEMENT / SIGHT / TERRAIN</div>
  <p className="hint">Test spatial rules on this board. Turn order, automatic damage and combat are the next batch.</p>
  <details><summary>Movement settings</summary>
   <label className="field"><span>Movement mode</span><select aria-label="Movement mode" value={config.mode} onChange={e=>patch({mode:e.target.value as typeof config.mode})}><option value="measured">Measured inches</option><option value="grid">Grid</option></select></label>
   <label className="field"><span>Distance policy</span><select aria-label="Distance policy" value={config.distance} onChange={e=>patch({distance:e.target.value as typeof config.distance})}><option value="euclidean">Straight-line distance</option><option value="manhattan">Orthogonal steps</option><option value="chebyshev">Equal diagonal steps</option></select></label>
   <NumberField label="Per-move allowance" value={config.budget} min={0} max={1000} step={.25} suffix="″" onChange={budget=>patch({budget})}/>
   <NumberField label="Movement grid size" value={config.gridSize} min={.25} max={4} step={.25} onChange={gridSize=>patch({gridSize})}/>
  </details>
  {unit?.position&&<details open><summary>Move selected unit</summary>
   <p className="hint">{unit.profileSnapshot.name}: {unit.position.x}, {unit.position.y}, height {unit.position.z}″</p>
   <Action className="full" onClick={()=>spatial.arm(!spatial.armed)}>{spatial.armed?'Cancel destination picking':'Pick movement destination on board'}</Action>
   <label className="field"><span>Destination surface</span><select aria-label="Destination surface" value="" onChange={e=>{const surface=surfaces.find(s=>s.id===e.target.value);if(surface)setDestination({...destination,z:surfaceHeight(surface)});}}><option value="">Choose a floor or platform height</option>{surfaces.map(s=><option key={s.id} value={s.id} disabled={!!s.road&&!onSpan(s.road,destination.x,destination.y)}>{setup.board.structures.find(b=>b.id===s.ownerId)?.name??'Board'} · {s.id.split(':').slice(1).join(' ')} · {surfaceHeight(s)}″</option>)}</select></label>
   <div className="field-grid">{(['x','y','z'] as const).map(axis=><NumberField key={axis} label={`Destination ${axis.toUpperCase()}`} value={destination[axis]} min={0} max={axis==='x'?setup.board.width:axis==='y'?setup.board.depth:300} step={.25} onChange={v=>setDestination({...destination,[axis]:v})}/>)}</div>
   <Action className="full" onClick={()=>spatial.previewAt(destination)}>Preview movement</Action>
   {spatial.preview&&<div aria-label="Movement preview"><p className={spatial.preview.legal?'hint':'hazard-note'}>{spatial.preview.legal?'Legal path':'Blocked path'} · distance {spatial.preview.distance.toFixed(2)}″ · cost {spatial.preview.cost.toFixed(2)}</p>{[...spatial.preview.errors,...spatial.preview.warnings].map((message,i)=><p className="hint" key={i}>{message}</p>)}<Action className="primary full" disabled={!spatial.preview.legal} onClick={spatial.commit}>Confirm movement</Action></div>}
  </details>}
  {unit?.position&&<details><summary>Range and visibility</summary>
   <label className="field"><span>Sight target</span><select aria-label="Sight target" value={target} onChange={e=>{setTarget(e.target.value);useSpatial.setState({sight:null});}}><option value="">Choose a placed unit</option>{setup.units.filter(u=>u.position&&u.id!==unit.id).map(u=><option key={u.id} value={u.id}>{u.profileSnapshot.name} / {u.teamId}</option>)}</select></label>
   <NumberField label="Maximum range" value={range} min={0} max={1000} step={.25} onChange={value=>{setRange(value);useSpatial.setState({sight:null});}}/>
   <label className="field"><span>Range origin</span><select aria-label="Range origin" value={origin} onChange={e=>{setOrigin(e.target.value as typeof origin);useSpatial.setState({sight:null});}}><option value="center">Center</option><option value="base">Base edge</option></select></label>
   <label className="field"><span>Sight sampling</span><select aria-label="Sight sampling" value={samples} onChange={e=>{setSamples(e.target.value as typeof samples);useSpatial.setState({sight:null});}}><option value="silhouette">Silhouette samples</option><option value="center">Center</option></select></label>
   <Action className="full" disabled={!target} onClick={()=>spatial.inspect(target,range,origin,samples)}>Check visibility</Action>
   {spatial.sight&&<div aria-label="Visibility result"><p className="hint">{spatial.sight.visible?'Visible':'Obstructed'} · {spatial.sight.inRange?'In range':'Out of range'} · {spatial.sight.distance.toFixed(2)}″ · cover {Math.round(spatial.sight.cover*100)}%</p>{spatial.sight.explanation.map((line,i)=><p className="hint" key={i}>{line}</p>)}</div>}
  </details>}
  <details><summary>Interactive terrain</summary>
   <label className="field"><span>Terrain item</span><select aria-label="Terrain item" value={entity?.id??''} onChange={e=>setTerrainId(e.target.value)}>{entities.map(e=><option key={e.id} value={e.id}>{e.name} / {e.type}</option>)}</select></label>
   {entity&&<><p className="hint">{state.destroyed?'Destroyed':state.locked?'Locked':state.open?'Open':'Intact / closed'}{state.used?' · Used':''}{state.durability!==undefined?` · durability ${state.durability}`:''}</p>
    {entity.type==='doorway'&&<div className="spatial-door-actions">{(['open','close','lock','unlock'] as const).map(action=><Action key={action} onClick={()=>spatial.interact(entity.id,action)}>{action[0].toUpperCase()+action.slice(1)} door</Action>)}</div>}
    {(entity.type==='terminal'||entity.type==='access')&&<Action className="full" onClick={()=>spatial.interact(entity.id,'use')}>Use {entity.type==='terminal'?'terminal':'access point'}</Action>}
    <NumberField label="Terrain damage" value={damage} min={1} max={10000} onChange={setDamage}/><Action className="full" onClick={()=>spatial.interact(entity.id,'damage',damage)}>Apply terrain damage</Action><Action className="full" onClick={()=>spatial.interact(entity.id,'restore')}>Restore terrain state</Action>
    {profile&&<details><summary>Terrain behavior</summary>{(['traversable','dangerous','blocksSight','bridge'] as const).filter(key=>key!=='bridge'||entity.type==='road').map(key=><label className="field" key={key}><span>{{traversable:'Traversable',dangerous:'Dangerous terrain',blocksSight:'Blocks sight',bridge:'Road is a bridge surface'}[key]}</span><input type="checkbox" aria-label={`Terrain ${key}`} checked={profile[key]} onChange={e=>terrainPatch({[key]:e.target.checked})}/></label>)}
     {(['movementCost','cover','density','priority','durability'] as const).map(key=><NumberField key={key} label={`Terrain ${key}`} value={profile[key]} min={key==='movementCost'?.25:0} max={key==='cover'||key==='density'?1:10000} step={key==='cover'||key==='density'?.1:1} onChange={value=>terrainPatch({[key]:value})}/>)}
     <label className="field"><span>Overlap costs</span><select aria-label="Terrain stacking" value={profile.stacking} onChange={e=>terrainPatch({stacking:e.target.value as TerrainProfile['stacking']})}><option value="max">Highest cost once</option><option value="add">Add costs</option></select></label>
    </details>}
   </>}
  </details>
  <details><summary>Floor / platform access links</summary><p className="hint">Connect two walkable points for stairs, ladders or ramps. A height change requires an explicit link. Existing building geometry stays unchanged.</p>
   <p className="hint">Available heights: {[...new Set(surfaces.map(s=>s.z))].sort((a,b)=>a-b).join(', ')}″</p>
   <TextField label="Access link name" value={linkName} onChange={setLinkName}/>
   {(['From','To'] as const).map(label=><div className="field-grid" key={label}>{(['x','y','z'] as const).map(axis=><NumberField key={axis} label={`${label} ${axis.toUpperCase()}`} value={(label==='From'?from:to)[axis]} min={0} max={300} step={.25} onChange={v=>(label==='From'?setFrom:setTo)({...(label==='From'?from:to),[axis]:v})}/>)}</div>)}
   <NumberField label="Access link cost" value={linkCost} min={0} max={1000} step={.25} onChange={setLinkCost}/><Action className="full" onClick={()=>patch({links:[...config.links,{id:crypto.randomUUID(),name:linkName,from,to,cost:linkCost,enabled:true}]})}>Add access link</Action>
   {config.links.map(link=><div className="access-link-row" key={link.id}><p className="hint">{link.name}: {link.from.z}″ → {link.to.z}″ · cost {link.cost}</p><button className="icon-button" aria-label={`Remove ${link.name}`} title={`Remove ${link.name}`} data-tone="negative" onClick={()=>patch({links:config.links.filter(l=>l.id!==link.id)})}><Trash2 size={15}/></button></div>)}
  </details>
  {spatial.message&&<p className="hint" role="status">{spatial.message}</p>}
 </section>;
}
