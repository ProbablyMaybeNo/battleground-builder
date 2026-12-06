/** Battle home: start a new battle, load or simulate, or pick up where you left off. */
import { useState } from 'react';
import { FolderOpen, Plus, RotateCcw } from 'lucide-react';
import { useBattle } from '../../state/battle';
import { useBattleDraft } from '../../state/battleDraft';
import { useBattleNav } from '../../state/battleNav';
import { useCombat } from '../../state/combat';
import { useEditor } from '../../state/editor';
import { useRulesPacks } from '../../state/rulesPacks';
import { useSettlementsBattle } from '../../state/settlementsBattle';
import { Button, InlineMessage } from '../components';
import FormError from '../FormError';
import { GenericPackBattle } from '../GenericPackBattle';
import { SettlementsStart } from '../SettlementsBattlePanel';
import { closeSetup, resumeSetup, setupName } from './setups';

const has = (key: string) => { try { return localStorage.getItem(key) !== null; } catch { return false; } };

export default function BattleHome() {
  const setup = useBattle(s => s.setup), active = useBattle(s => s.active);
  const runtime = useCombat(s => s.runtime), busy = useCombat(s => s.busy), combatMessage = useCombat(s => s.message);
  const notice = useEditor(s => s.notice);
  const packs = useRulesPacks(state => state.packs);
  const [error, setError] = useState('');
  const settlements = packs.filter(pack => pack.runtime === 'settlements');
  const systems = [...new Set(packs.filter(pack => pack.runtime === 'generic').map(pack => pack.id))];
  const savedBattle = !!runtime || has('nexus.battle.runtime.v1');
  const savedSettlements = has('nexus.settlements.battle.v1');
  const resumable = !!setup || savedBattle || savedSettlements;
  const placed = setup?.units.filter(unit => unit.position).length ?? 0;

  // A failed resume is reported here: its own panel may be closed or on another page.
  const resumeBattle = () => {
    setError('');
    if (runtime) useCombat.getState().resume();
    else if (!useCombat.getState().loadSaved()) setError(useCombat.getState().message);
  };
  const resumeSettlements = () => {
    setError('');
    useSettlementsBattle.getState().restore();
    if (!useBattle.getState().interactionLocked) setError(useSettlementsBattle.getState().error);
  };
  const startNew = () => {
    closeSetup();
    useBattleDraft.getState().patch({ teamIds: null, name: 'Untitled battle' });
    useBattleNav.getState().show({ view: 'setup', step: 'teams' });
  };
  const resume = () => {
    setError('');
    try {
      if (active && setup) useBattleNav.getState().show({ view: 'setup', step: setup.units.some(unit => !unit.position) ? 'deploy' : 'review' });
      else if (setup) resumeSetup(setup);
    } catch (reason) { setError((reason as Error).message); }
  };

  return <div className="panel-content battle-home">
    <div className="home-cards">
      <button type="button" className="home-card" data-primary={!resumable || undefined} onClick={startNew}><Plus size={24} aria-hidden="true" /><b>New battle</b><span>Choose teams, deploy, check the rules and start.</span></button>
      <button type="button" className="home-card" onClick={() => useBattleNav.getState().show({ view: 'load', tab: 'demos' })}><FolderOpen size={24} aria-hidden="true" /><b>Load or simulate</b><span>Demos, saved battles, files, simulation batches and experiments.</span></button>
    </div>
    {resumable && <section className="ui-panel ui-panel-main setup-panel" aria-label="Resume">
      <h3>Resume</h3>
      {setup && <div className="resume-row"><p><b>{setupName(setup)}</b><small>Setup · {placed} of {setup.units.length} models placed</small></p><Button variant="primary" onClick={resume}><RotateCcw size={16} aria-hidden="true" />Resume current setup</Button></div>}
      {savedBattle && <div className="resume-row"><p><b>Saved battle</b><small>{runtime ? `Round ${runtime.round} · ${runtime.status}` : 'Kept in this session'}</small></p><Button variant={setup ? 'secondary' : 'primary'} disabled={busy} onClick={resumeBattle}><RotateCcw size={16} aria-hidden="true" />Resume saved battle</Button></div>}
      {savedSettlements && <div className="resume-row"><p><b>Settlements battle</b><small>Kept in this session</small></p><Button variant={setup || savedBattle ? 'secondary' : 'primary'} onClick={resumeSettlements}>Resume Settlements save</Button></div>}
    </section>}
    {(settlements.length > 0 || systems.length > 0) && <section className="ui-panel ui-panel-main setup-panel" aria-label="Other game systems">
      <h3>Other game systems</h3>
      {settlements.length > 0 && <SettlementsStart releases={settlements} />}
      {systems.map(id => <GenericPackBattle key={id} releases={packs.filter(pack => pack.id === id)} />)}
    </section>}
    {combatMessage.startsWith('Battle paused') && <InlineMessage>{combatMessage}</InlineMessage>}
    {!combatMessage && notice.startsWith('Battle paused') && <InlineMessage>{notice}</InlineMessage>}
    <FormError message={error} />
  </div>;
}
