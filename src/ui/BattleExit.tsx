import {ArrowLeft} from 'lucide-react';
import {useBattle} from '../state/battle';
import {useCombat} from '../state/combat';
import {useEditor} from '../state/editor';
import {useSpatial} from '../state/spatial';

export function returnToBoardEditor(){
 if(useCombat.getState().busy)return;
 if(useBattle.getState().interactionLocked)useCombat.getState().leave();
 else if(useBattle.getState().active)useBattle.getState().stop();
 useSpatial.getState().clear();useEditor.setState({panel:null});
}

export default function BattleExit(){
 const active=useBattle(s=>s.active),locked=useBattle(s=>s.interactionLocked),busy=useCombat(s=>s.busy);
 return <div className="battle-exit-bar"><button type="button" className="action full" disabled={busy} onClick={returnToBoardEditor}><ArrowLeft size={15}/>Back to board editor</button>
 <p className="hint">{locked?'Leaving pauses this battle so you can return later.':active?'Place your units, choose battle rules, then Start battle.':'Choose teams from your library, deploy them, then configure the battle.'}</p></div>;
}
