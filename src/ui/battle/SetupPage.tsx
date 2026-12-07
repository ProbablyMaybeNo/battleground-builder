/** Teams · Deploy · Rules · Review & start, with the step list and footer on every step. */
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Play, Save } from 'lucide-react';
import AccountSaveAction from '../../account/AccountSaveAction';
import { sameTeams, selectedTeams, type ReadinessItem } from '../../simulation/battleSetupFlow';
import { rosterSummary, type ContentDocument } from '../../simulation/content';
import { readContent } from '../../simulation/contentStorage';
import { useBattle } from '../../state/battle';
import { useBattleChecks } from '../../state/battleChecks';
import { useBattleDraft } from '../../state/battleDraft';
import { SETUP_STEPS, useBattleNav, type SetupStep } from '../../state/battleNav';
import { useCombat } from '../../state/combat';
import { useSettlementsBattle } from '../../state/settlementsBattle';
import { returnToBoardEditor } from '../BattleExit';
import { Button, Dialog, InlineMessage } from '../components';
import { startPackBattle } from '../GenericPackBattle';
import DeployStep from './DeployStep';
import ReviewStep, { STEP_NAMES } from './ReviewStep';
import RulesStep, { PackRules } from './RulesStep';
import TeamsStep from './TeamsStep';
import { beginSetup, exportSetup, keepSetup } from './setups';
import { useSetupRules } from './useSetupRules';

type StepState = { glyph: string; tone: 'done' | 'attention' | 'todo'; detail: string };

export default function SetupPage({ step }: { step: SetupStep }) {
  const active = useBattle(s => s.active), stored = useBattle(s => s.setup), battleMessage = useBattle(s => s.message);
  const setup = active ? stored : null;
  const state = useSetupRules(setup);
  const chosen = useBattleDraft(s => s.teamIds), name = useBattleDraft(s => s.name);
  const combatMessage = useCombat(s => s.message), settlementsError = useSettlementsBattle(s => s.error);
  const [library, setLibrary] = useState<ContentDocument | null>(null);
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [replacing, setReplacing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let live = true;
    readContent().then(value => { if (live) setLibrary(value); }).catch(reason => { if (live) setError((reason as Error).message); });
    return () => { live = false; };
  }, []);
  // A later step with nothing open (a reload or a stale link) falls back to Battle home, which offers Resume.
  useEffect(() => { if (!setup && step !== 'teams') useBattleNav.getState().show({ view: 'home' }, true); }, [setup, step]);
  useEffect(() => { setError(''); setNotice(''); heading.current?.closest('.battle-page')?.querySelector('.panel-content')?.scrollTo(0, 0); }, [step]);

  const shown: SetupStep = setup ? step : 'teams';
  const packSetup = setup?.rulesPack ? setup : null;
  // A portable setup owns the rosters it was built with, even in an empty Library.
  const lockedSetup = packSetup ?? (setup?.teamIds.some(id => !library?.teams.some(team => team.id === id)) ? setup : null);
  const selected = lockedSetup ? lockedSetup.teamIds : selectedTeams(library?.teams ?? [], chosen ?? setup?.teamIds ?? null);
  const rosterErrors = library && !lockedSetup ? library.teams.filter(team => selected.includes(team.id)).flatMap(team => rosterSummary(library, team).errors) : [];
  const unchanged = !!setup && (!!lockedSetup || sameTeams(selected, setup.teamIds));
  const placed = setup?.units.filter(unit => unit.position).length ?? 0;
  const unmet = state?.items.filter(item => !item.ready) ?? [];
  const unmetFor = (target: SetupStep): ReadinessItem | undefined => unmet.find(item => item.fix === target);
  const go = (target: SetupStep) => useBattleNav.getState().show({ view: 'setup', step: target });

  const status = (target: SetupStep): StepState => {
    if (!setup || !state) return target === 'teams' ? { glyph: '1', tone: 'todo', detail: `${selected.length} selected` } : { glyph: '–', tone: 'todo', detail: 'Choose teams first' };
    const problem = unmetFor(target);
    if (target === 'teams') return problem ? { glyph: '!', tone: 'attention', detail: 'Needs two teams' } : { glyph: '✓', tone: 'done', detail: `Done · ${setup.teamIds.length} teams` };
    if (target === 'deploy') return { glyph: problem ? '!' : '✓', tone: problem ? 'attention' : 'done', detail: `${placed} of ${setup.units.length} placed` };
    if (target === 'rules') return problem ? { glyph: '!', tone: 'attention', detail: problem.text } : { glyph: '✓', tone: 'done', detail: packSetup ? 'From rules pack' : 'Ready' };
    return unmet.length ? { glyph: '✗', tone: 'attention', detail: `${unmet.length} to fix` } : { glyph: '✓', tone: 'done', detail: 'Ready' };
  };

  const begin = () => {
    setReplacing(false); setError('');
    try { if (!library) throw Error('Game library is still loading.'); beginSetup(library, selected); go('deploy'); }
    catch (reason) { setError((reason as Error).message); }
  };
  const nextFromTeams = () => {
    if (unchanged) go('deploy');
    else if (setup && placed > 0) setReplacing(true);
    else begin();
  };
  const start = () => {
    if (!setup || !state) return;
    setError('');
    if (packSetup) {
      if (!state.pack) return;
      if (state.pack.runtime === 'settlements') useSettlementsBattle.getState().startPlaced(state.pack);
      else startPackBattle(state.pack, setup, state.choices.seed);
    } else {
      const config = state.config;
      useCombat.getState().start({ ...state.rules, ...(config ? { milestone: config, phase2: config.phase2 } : {}) }, state.choices.seed);
    }
    if (useBattle.getState().interactionLocked) { if (!packSetup) useBattleChecks.getState().clear(); }
    else setError((state.pack?.runtime === 'settlements' ? useSettlementsBattle.getState().error : useCombat.getState().message) || 'The battle could not be started.');
  };

  const footer = (() => {
    if (shown === 'teams') {
      const reason = !library && !lockedSetup ? 'Loading library…' : rosterErrors.length ? 'Resolve the roster issues above to continue.' : !selected.length ? (library?.teams.length ? 'Select at least one team to continue.' : 'Choose or create a team to continue.') : selected.length < 2 ? 'Select a second team before starting a battle.' : `${selected.length} teams selected`;
      const blocked = !lockedSetup && (!library || !selected.length || rosterErrors.length > 0);
      return { reason, ok: selected.length >= 2 && !blocked, back: null, next: <Button variant="primary" disabled={blocked} onClick={nextFromTeams}><ChevronRight size={16} aria-hidden="true" />Next: Deploy</Button> };
    }
    if (shown === 'deploy') {
      const problem = unmetFor('deploy');
      return { reason: problem?.text ?? `All ${setup!.units.length} models placed`, ok: !problem, back: 'teams' as const, next: <Button variant="primary" onClick={() => go('rules')}><ChevronRight size={16} aria-hidden="true" />Next: Rules</Button> };
    }
    if (shown === 'rules') {
      const problem = unmetFor('rules');
      return { reason: problem?.text ?? 'Rules ready', ok: !problem, back: 'deploy' as const, next: <Button variant="primary" onClick={() => go('review')}><ChevronRight size={16} aria-hidden="true" />Next: Review</Button> };
    }
    return { reason: unmet.length ? `Start is disabled: ${unmet[0].text}` : 'Ready to start', ok: !unmet.length, back: 'rules' as const,
      next: <Button variant="primary" disabled={unmet.length > 0} aria-describedby="battle-footer-reason" onClick={start}><Play size={16} aria-hidden="true" />{packSetup ? `Start ${state?.pack?.runtime === 'settlements' ? 'Settlements' : state?.pack?.name ?? ''} battle` : 'Start battle'}</Button> };
  })();
  const jump = shown === 'review' ? unmet.find(item => item.fix)?.fix : undefined;

  return <>
    <header className="setup-header">
      <div className="setup-title"><h2 ref={heading}>Battle setup</h2>{setup && <p>{name || 'Untitled battle'}</p>}</div>
      <nav className="setup-steps ui-panel-nav" aria-label="Setup steps"><ol>{SETUP_STEPS.map(target => {
        const info = status(target);
        return <li key={target}><button type="button" aria-current={shown === target ? 'step' : undefined} disabled={!setup && target !== 'teams'} data-tone={info.tone} onClick={() => go(target)}>
          <span className="step-glyph" aria-hidden="true">{info.glyph}</span><span><b>{STEP_NAMES[target]}</b><small>{info.detail}</small></span>
        </button></li>;
      })}</ol></nav>
      <div className="setup-actions">
        <Button variant="tertiary" onClick={() => useBattleNav.getState().show({ view: 'home' })}>Battle home</Button>
        {setup && <details className="setup-menu"><summary>Setup files</summary><div>
          <Button onClick={() => { try { keepSetup(setup); setNotice('Battle setup saved in this tab. Save it to your account to use it later.'); } catch (reason) { setError((reason as Error).message); } }}><Save size={16} aria-hidden="true" />Save setup in this tab</Button>
          <AccountSaveAction itemType="battle" label="Save battle setup to account" name={name.trim() || 'Untitled battle'} payload={{ ...structuredClone(setup), name: name.trim() || 'Untitled battle' }} />
          <Button onClick={() => exportSetup(setup, name)}><Download size={16} aria-hidden="true" />Export</Button>
          <Button onClick={returnToBoardEditor}>Back to board editor</Button>
        </div></details>}
      </div>
    </header>
    <div className="panel-content setup-body" data-step={shown}>
      {shown === 'teams' && <TeamsStep library={library} selected={selected} lockedSetup={lockedSetup} onSelect={ids => useBattleDraft.getState().patch({ teamIds: ids })} />}
      {shown === 'deploy' && setup && <DeployStep setup={setup} />}
      {shown === 'rules' && setup && state && (packSetup ? <PackRules setup={setup} state={state} /> : <RulesStep setup={setup} state={state} />)}
      {shown === 'review' && setup && state && <ReviewStep setup={setup} state={state} name={name} />}
    </div>
    <footer className="setup-footer">
      <div className="setup-status">
        <p id="battle-footer-reason" data-ok={footer.ok || undefined}><span aria-hidden="true">{footer.ok ? '✓' : '!'}</span> {footer.reason}</p>
        {jump && <Button variant="tertiary" onClick={() => go(jump)}>Fix in {STEP_NAMES[jump]}</Button>}
        {notice && <p role="status">{notice}</p>}
        {shown === 'deploy' && <p className="setup-help">{battleMessage}</p>}
        {(error || (shown === 'review' && (packSetup ? settlementsError : ''))) && <p className="hazard-note" role="alert">{error || settlementsError}</p>}
        {shown === 'teams' && !setup && combatMessage.startsWith('Battle paused') && <p className="setup-help">{combatMessage}</p>}
      </div>
      {footer.back && <Button onClick={() => go(footer.back!)}><ChevronLeft size={16} aria-hidden="true" />Back: {STEP_NAMES[footer.back]}</Button>}
      {footer.next}
    </footer>
    <Dialog open={replacing} title="Start deployment again?" onClose={() => setReplacing(false)} footer={<><Button variant="primary" onClick={begin}>Change teams</Button><Button onClick={() => { useBattleDraft.getState().patch({ teamIds: setup?.teamIds ?? null }); setReplacing(false); }}>Keep current teams</Button></>}>
      <p>Changing teams starts a new deployment. {placed} placed {placed === 1 ? 'model' : 'models'}, per-battle stats and rule overrides will be cleared. A setup saved in this tab stays in the saved list.</p>
    </Dialog>
    {error && shown === 'teams' && !library && <InlineMessage tone="error">{error}</InlineMessage>}
  </>;
}
