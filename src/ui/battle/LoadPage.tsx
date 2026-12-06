/** Load or simulate: everything that opens a battle other than building a new one, and the simulation tools. */
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ChevronLeft, Download, Upload } from 'lucide-react';
import type { SavedItem } from '../../account/cloudSaves';
import SavedItemsList from '../../account/SavedItemsList';
import { parseBattleSetup } from '../../simulation/deployment';
import { useBattle } from '../../state/battle';
import { LOAD_TABS, useBattleNav, type LoadTab } from '../../state/battleNav';
import { useCombat } from '../../state/combat';
import { useRulesPacks } from '../../state/rulesPacks';
import { useSettlementsBattle } from '../../state/settlementsBattle';
import { Button, InlineMessage, Tab, tabListKeys } from '../components';
import FormError from '../FormError';
import { PortableExportActions, PortableSaveActions, ReferenceBattles } from '../PortableBattleControls';
import SettlementsBatchPanel from '../SettlementsBatchPanel';
import { SettlementsImport, SettlementsResume } from '../SettlementsBattlePanel';
import { DemoBattle, ImportBattle, SavedBattleActions } from './BattleFiles';
import { exportSetup, importSetup, readSavedSetups, restoreSetup, setupName } from './setups';

const SimulationRunsPanel = lazy(() => import('../SimulationRunsPanel'));
const ExperimentPanel = lazy(() => import('../ExperimentPanel'));

export const TAB_NAMES: Record<LoadTab, string> = { demos: 'Demos & reference', saved: 'Saved battles & setups', files: 'Import / export', batches: 'Simulation batches', experiments: 'Experiments' };

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="ui-panel ui-panel-main setup-panel" aria-label={title}><h3>{title}</h3>{children}</section>;
}

export default function LoadPage({ tab }: { tab: LoadTab }) {
  const setup = useBattle(s => s.setup), locked = useBattle(s => s.active && s.interactionLocked);
  const runtime = useCombat(s => s.runtime), message = useCombat(s => s.message);
  const settlementsError = useSettlementsBattle(s => s.error);
  const packs = useRulesPacks(state => state.packs).filter(pack => pack.runtime === 'settlements');
  const [saved, setSaved] = useState(readSavedSetups);
  const [savedId, setSavedId] = useState('');
  const [error, setError] = useState('');
  const setupFile = useRef<HTMLInputElement>(null);
  const record = saved.find(item => item.id === savedId);
  const attempt = (work: () => void) => { setError(''); try { work(); } catch (reason) { setError((reason as Error).message); setSaved(readSavedSetups()); } };

  useEffect(() => { setError(''); }, [tab]);
  useEffect(() => {
    const restore = (event: Event) => {
      const item = (event as CustomEvent<SavedItem>).detail;
      if (item?.itemType !== 'battle' || Array.isArray(item.payload)) return;
      attempt(() => restoreSetup({ ...parseBattleSetup(JSON.stringify(item.payload)), name: item.name, savedAt: item.createdAt }));
    };
    window.addEventListener('bgb:restore-account-item', restore);
    return () => window.removeEventListener('bgb:restore-account-item', restore);
  }, []);

  const importSetupFile = async (file: File) => {
    setError('');
    try {
      if (file.size > 5_000_000) throw Error('Choose a setup file under 5 MB.');
      importSetup(await file.text());
    } catch (reason) { setError((reason as Error).message); setSaved(readSavedSetups()); }
    finally { if (setupFile.current) setupFile.current.value = ''; }
  };

  const setupPicker = saved.length > 0
    ? <label className="field"><span>Saved setup in this tab</span><select aria-label="Saved setup in this tab" value={savedId} onChange={event => setSavedId(event.target.value)}><option value="">Choose a setup</option>{saved.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    : <p className="setup-help">Setups appear here after you save them in this tab.</p>;

  return <>
    <header className="setup-header">
      <h2>Load or simulate</h2>
      <div className="load-tabs ui-panel-nav" role="tablist" aria-label="Load or simulate" onKeyDown={tabListKeys}>
        {LOAD_TABS.map(id => <Tab key={id} id={`load-tab-${id}`} aria-controls="load-panel" selected={tab === id} onClick={() => useBattleNav.getState().show({ view: 'load', tab: id })}>{TAB_NAMES[id]}</Tab>)}
      </div>
      <div className="setup-actions"><Button variant="tertiary" onClick={() => useBattleNav.getState().show({ view: 'home' })}><ChevronLeft size={16} aria-hidden="true" />{locked ? 'Back to live battle' : 'Battle home'}</Button></div>
    </header>
    <div id="load-panel" className="panel-content load-body" role="tabpanel" aria-labelledby={`load-tab-${tab}`}>
      {tab === 'demos' && <>
        <Block title="Demo battle"><DemoBattle /></Block>
        <Block title="Reference battles"><ReferenceBattles /></Block>
      </>}
      {tab === 'saved' && <>
        <Block title="Saved battle">
          <p className="setup-help">Portable saves include the board, content, frozen system and scenario, dice and pending decisions. Recovery opens the older copy without overwriting your saves.</p>
          <SavedBattleActions />
          <div className="setup-row"><PortableSaveActions /></div>
          {packs.length > 0 && <div className="setup-row"><SettlementsResume /></div>}
        </Block>
        <Block title="Saved setup in this tabs">
          {setupPicker}
          <Button disabled={!record} onClick={() => { if (record) attempt(() => restoreSetup(record)); }}>Restore saved setup</Button>
        </Block>
        <SavedItemsList types={['battle']} title="Saved battles" />
      </>}
      {tab === 'files' && <>
        <Block title="Import">
          <ImportBattle onError={setError} />
          <Button onClick={() => setupFile.current?.click()}><Upload size={16} aria-hidden="true" />Import setup file</Button>
          <input ref={setupFile} className="sr-only" type="file" accept=".json,application/json" aria-label="Import battle setup" onChange={event => { const file = event.target.files?.[0]; if (file) void importSetupFile(file); }} />
          <div className="setup-row"><SettlementsImport /></div>
        </Block>
        <Block title="Export">
          {setupPicker}
          <div className="setup-row">
            <Button disabled={!record} onClick={() => { if (record) exportSetup(record, record.name); }}><Download size={16} aria-hidden="true" />Export saved setup</Button>
            <Button disabled={!setup} onClick={() => { if (setup) attempt(() => exportSetup(setup, setupName(setup))); }}><Download size={16} aria-hidden="true" />Export current setup</Button>
          </div>
          <div className="setup-row"><PortableExportActions /></div>
          {!runtime && <p className="setup-help">Portable exports need an open battle.</p>}
        </Block>
      </>}
      {tab === 'batches' && <Suspense fallback={<p role="status">Opening saved simulations…</p>}>
        {!runtime && <InlineMessage>A new batch copies the open battle. Start or load one first; saved batches can be run at any time.</InlineMessage>}
        <SimulationRunsPanel page />
        {packs.length > 0 && <Block title="Settlements batches"><SettlementsBatchPanel key={packs[0].revision} pack={packs[0]} /></Block>}
        <SavedItemsList types={['simulation_batch']} title="Saved simulations" />
      </Suspense>}
      {tab === 'experiments' && <Suspense fallback={<p role="status">Opening experiments…</p>}>
        <ExperimentPanel open />
        <SavedItemsList types={['experiment']} title="Saved experiments" />
      </Suspense>}
      {message && <p className="setup-help" role="status">{message}</p>}
      {error && <p className="hazard-note" role="alert">{error}</p>}
      <FormError message={settlementsError} />
    </div>
  </>;
}
