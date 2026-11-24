import { useState } from 'react';
import { settlementsOpposed, settlementsTest } from '../simulation/settlementsChecks';
import { Action, NumberField } from './Controls';

export default function SettlementsQuickChecks() {
  const [mode,setMode]=useState<'stat'|'injury'|'opposed'>('stat');
  const [a,setA]=useState(2),[b,setB]=useState(2),[stress,setStress]=useState(0),[defenceStress,setDefenceStress]=useState(0);
  const [modifier,setModifier]=useState(0),[face,setFace]=useState(11),[defence,setDefence]=useState(11);
  const [result,setResult]=useState('');
  const attackModifier=a-(mode==='injury'?b:stress)+modifier;
  const defenceModifier=b-defenceStress;
  const owner=mode==='injury'?'V2-114':mode==='opposed'?'V2-023':'V2-017';
  function calculate() {
    const pass=mode==='opposed'?settlementsOpposed(face,attackModifier,defence,defenceModifier):settlementsTest(face,attackModifier);
    const resultText=mode==='injury'?pass?'One Wound':'No Wound':mode==='opposed'?pass?'Attacker wins':'Defender wins':pass?'Success':'Failure';
    setResult(`${resultText} · ${face} + (${attackModifier}) = ${face+attackModifier}${mode==='opposed'?` vs ${defence} + (${defenceModifier}) = ${defence+defenceModifier}`:' vs 13+'}. ${[face,...(mode==='opposed'?[defence]:[])].some(value=>value===1||value===20)?'Natural face rule applies. ':''}${owner}`);
  }
  return <details><summary>Test a Settlements check</summary>
    <label className="field"><span>Check type</span><select value={mode} onChange={e=>{setMode(e.target.value as typeof mode);setResult('');}}><option value="stat">Ordinary Stat test</option><option value="opposed">Single opposed test</option><option value="injury">Injury roll</option></select></label>
    <div className="field-grid">
      <NumberField label={mode==='injury'?'Damage':'Actor Stat'} value={a} max={6} onChange={setA}/>
      {mode==='injury'&&<NumberField label="Armour" value={b} max={6} onChange={setB}/>}
      {mode!=='injury'&&<NumberField label="Actor Stress" value={stress} max={7} onChange={setStress}/>}
      <NumberField label="Other modifiers" value={modifier} min={-30} max={30} onChange={setModifier}/>
      <NumberField label="Natural d20 face" min={1} max={20} value={face} onChange={setFace}/>
      {mode==='opposed'&&<><NumberField label="Defender Stat" value={b} max={6} onChange={setB}/><NumberField label="Defender Stress" value={defenceStress} max={7} onChange={setDefenceStress}/><NumberField label="Defender d20 face" min={1} max={20} value={defence} onChange={setDefence}/></>}
    </div>
    <Action onClick={calculate}>Resolve {mode==='injury'?'Injury':'check'}</Action>
    {result&&<p role="status">{result}</p>}
  </details>;
}
