import {useState} from 'react';
import {useDisplay} from '../state/display';
import {Toggle} from './Controls';

const disclosureState = {display:true, guides:true};
export default function DisplayControls() {
  const d=useDisplay();
  const [open,setOpen]=useState({...disclosureState});
  return <>
    <details open={open.display} onToggle={e=>{disclosureState.display=e.currentTarget.open;setOpen({...disclosureState});}}>
      <summary>Display</summary>
      <div className="segmented" role="group" aria-label="Map rendering">
        <button aria-pressed={d.view==='solid'} className={d.view==='solid'?'active':''} onClick={()=>d.set({view:'solid'})}>Solid</button>
        <button aria-pressed={d.view==='xray'} className={d.view==='xray'?'active':''} onClick={()=>d.set({view:'xray'})}>X-ray</button>
      </div>
      <p className="hint">X-ray reveals elements behind terrain faces for editing. It does not change battle visibility.</p>
      <label className="slider-field"><span>Glow intensity <b>{Math.round(d.glow*100)}%</b></span><input aria-label="Glow intensity" aria-describedby={d.clean?'clean-display-note':undefined} type="range" min="0" max="2" step="0.1" value={d.glow} disabled={d.clean} onChange={e=>d.set({glow:Number(e.target.value)})}/></label>
      {d.clean&&<p id="clean-display-note" className="hint" role="status">Clean display is on. Turn it off to adjust glow; your glow and texture settings are preserved.</p>}
      <Toggle label="Display texture" checked={d.texture} onChange={()=>d.set({texture:!d.texture})}/>
      <Toggle label="Clean display" detail="Remove glow, texture and motion" checked={d.clean} onChange={()=>d.set({clean:!d.clean})}/>
    </details>
    <details open={open.guides} onToggle={e=>{disclosureState.guides=e.currentTarget.open;setOpen({...disclosureState});}}>
      <summary>Guides</summary>
      <Toggle label="Selection guides" detail="Dimensions, coordinates and height slices" checked={d.guides} onChange={()=>d.set({guides:!d.guides})}/>
      <p className="hint">Select a structure to show its measurements. Display preferences stay on this device.</p>
    </details>
  </>;
}
