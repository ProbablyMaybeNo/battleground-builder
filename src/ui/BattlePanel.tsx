/** The in-battle controls. Battle home, setup and the Load page live in `battle/`. */
import CombatPanel from './CombatPanel';
import BattleExit from './BattleExit';
import BattleProgress from './BattleProgress';
import SettlementsBattlePanel from './SettlementsBattlePanel';
import { useBattle } from '../state/battle';
import { useCombat } from '../state/combat';
import { useSettlementsBattle } from '../state/settlementsBattle';
import './hud/hud.css';

export default function BattlePanel() {
  const locked = useBattle(s => s.active && s.interactionLocked);
  const runtime = useCombat(s => s.runtime);
  const settlements = useSettlementsBattle(s => s.runtime);
  if (!locked) return null;
  if (settlements) return <section className="live-hud live-hud-settlements" aria-label="Settlements battle">
    <header className="hud-top"><BattleExit /><BattleProgress /></header>
    <div className="hud-side hud-side-wide"><SettlementsBattlePanel battle={settlements} /></div>
  </section>;
  return runtime ? <CombatPanel key={runtime.id} /> : null;
}
