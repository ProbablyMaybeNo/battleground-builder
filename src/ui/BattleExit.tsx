import {ArrowLeft} from 'lucide-react';
import {useBattle} from '../state/battle';
import {useCombat} from '../state/combat';
import {useEditor} from '../state/editor';
import {useSpatial} from '../state/spatial';
import {useSettlementsBattle} from '../state/settlementsBattle';

export function returnToBoardEditor(){
 if(useCombat.getState().busy)return;
 if(useSettlementsBattle.getState().runtime){
  useSettlementsBattle.getState().leave();
  if(useSettlementsBattle.getState().runtime)return;
 }
 else if(useBattle.getState().interactionLocked)useCombat.getState().leave();
 else if(useBattle.getState().active){
  useBattle.getState().stop();
  useCombat.getState().restoreEditorBackup();
  useCombat.getState().clearEditorBackup();
  useEditor.getState().notify('Battle paused. Resume to continue deployment.');
 }
 useSpatial.getState().clear();useEditor.setState({panel:null});
}

export default function BattleExit(){
 const locked=useBattle(s=>s.interactionLocked),busy=useCombat(s=>s.busy);
 return <div className="battle-exit-bar"><button type="button" className="action full" data-tone="negative" disabled={busy} onClick={returnToBoardEditor}><ArrowLeft size={15}/>Back to board editor</button>
 {locked&&<p className="hint">Leaving pauses the battle.</p>}</div>;
}
