import { Copy, Pencil, Trash2, X } from 'lucide-react';
import { useContext, useLayoutEffect, useState, type RefObject } from 'react';
import { tabListKeys } from '../components';
import { Dialog, loopFocus } from '../components/Dialog';
import { EditorContext } from './RulesetEditor';
import MechanicBuilder from './MechanicBuilder';
import { useRulesets, useRulesetsDrawer, useRulesetsStore } from './RulesetsProvider';
import WinConditionsTab from './WinConditionsTab';
import UnitsGearTab from './UnitsGearTab';

const tabs = ['Mechanics', 'Units', 'Win Conditions'];

function RulesetContents({ onTest }: { onTest: () => void }) {
  const { guard } = useContext(EditorContext)!;
  const state = useRulesets();
  const { active, rulesets, storageOk, deleted } = state;
  const [tab, setTab] = useState(0);
  const { request } = useRulesetsDrawer();
  useLayoutEffect(() => {
    if (!request) return;
    setTab(request.destination === 'units' ? 1 : request.destination === 'win_conditions' ? 2 : 0);
  }, [request]);
  const [naming, setNaming] = useState<'New' | 'Rename'>();
  const [confirmation, setConfirmation] = useState<{ name: string; remove: () => void; deletingDraft: boolean }>();
  const confirmDelete = (name: string, remove: () => void, deletingDraft = true) => setConfirmation({ name, remove, deletingDraft });
  const counts = [active.mechanics.length, active.units.length, active.winConditions.length];
  return <div className="sim-drawer-body">
    <div className="sim-row sim-selector">
      <select aria-label="Active ruleset" title={active.name} value={active.id} onChange={e => { const id = e.target.value; guard(() => state.switchRuleset(id)); }}>
        {rulesets.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      <button className="sim-action" onClick={() => setNaming('New')}>+ New Ruleset</button>
      <button aria-label="Rename ruleset" onClick={() => setNaming('Rename')}><Pencil size={16}/></button>
      <button aria-label="Duplicate ruleset" onClick={() => guard(() => { state.duplicateRuleset(); setTab(0); })}><Copy size={16}/></button>
      <button aria-label="Delete ruleset" onClick={() => confirmDelete(active.name, state.deleteRuleset)}><Trash2 size={16}/></button>
    </div>
    <div role="tablist" className="sim-tabs" aria-label="Ruleset sections" onKeyDown={tabListKeys}>
      {tabs.map((label, i) => <button key={label} id={'rules-tab-' + i} role="tab" tabIndex={tab === i ? 0 : -1}
        aria-selected={tab === i} aria-controls={'rules-panel-' + i} onClick={() => i !== tab && guard(() => setTab(i))}>
        {label} <span>({counts[i]})</span>
      </button>)}
    </div>
    {!storageOk && <p role="alert">⚠ Browser storage unavailable. Changes will only last until reload.</p>}
    <div className="sim-panels" key={active.id}>
      {tabs.map((label, i) => <div key={label} role="tabpanel" id={'rules-panel-' + i}
        aria-labelledby={'rules-tab-' + i} hidden={tab !== i}>
        {tab === i && (i === 0 ? <MechanicBuilder key={request?.destination === 'new' || request?.destination === 'edit_mechanic' ? request.key : 'edit'}
          startNew={request?.destination === 'new' && request.rulesetId === active.id}
          startEditId={request?.destination === 'edit_mechanic' && request.rulesetId === active.id ? request.mechanicId : undefined} confirmDelete={confirmDelete} onTest={id => { state.testMechanic(id); onTest(); }}/>
          : i === 1 ? <UnitsGearTab/> : <WinConditionsTab/>)}
      </div>)}
    </div>
    <p className="sim-editor-hint">Select an item to edit or create a new one.</p>
    {deleted && <div role="status" className="sim-row sim-undo">
      <strong title={deleted.name}>Deleted {deleted.name}</strong>
      <button className="sim-action" onClick={() => guard(state.undoDelete)}>Undo</button>
      <button aria-label="Dismiss notice" onClick={state.dismissUndo}><X size={16}/></button>
    </div>}
    <Dialog open={!!naming} title={(naming ?? 'New') + ' Ruleset'} onClose={() => setNaming(undefined)}>
      {naming && <form onSubmit={event => {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get('name'));
        if (naming === 'New') {
          guard(() => { state.createRuleset(name); setTab(0); setNaming(undefined); });
        } else {
          state.renameRuleset(name);
          setNaming(undefined);
        }
      }}>
        <label>Ruleset name<input required pattern=".*\S.*" name="name" defaultValue={naming === 'Rename' ? active.name : ''}/></label>
        <div className="sim-row">
          <button type="button" onClick={() => setNaming(undefined)}>Cancel</button>
          <button className="sim-primary">{naming === 'New' ? 'Create ruleset' : 'Rename'}</button>
        </div>
      </form>}
    </Dialog>
    <Dialog open={!!confirmation} title={'Delete “' + (confirmation?.name ?? '') + '”?'} onClose={() => setConfirmation(undefined)}
      footer={<>
        <button onClick={() => setConfirmation(undefined)}>Cancel</button>
        <button className="sim-delete" onClick={() => {
          const remove = () => { confirmation?.remove(); setConfirmation(undefined); };
          if (confirmation?.deletingDraft) guard(remove);
          else remove();
        }}>Delete</button>
      </>}>
      <p>This also removes its steps from the test sequence.</p>
    </Dialog>
  </div>;
}

export default function RulesetsDrawer({ dialog, onTest, onOpenChange }: {
  dialog: RefObject<HTMLDialogElement | null>; onTest: () => void; onOpenChange: (open: boolean) => void;
}) {
  const store = useRulesetsStore();
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<() => void>();
  const [session, setSession] = useState(0);
  function guard(action: () => void) {
    if (dirty) setPending(() => action);
    else action();
  }
  const close = () => guard(() => dialog.current?.close());
  // showModal makes the rest of the document inert and restores focus on close.
  return <dialog ref={dialog} data-theme="simulate-v2" className="sim-drawer" role="dialog"
    aria-modal="true" aria-labelledby="rulesets-title"
    onToggle={event => {
      if (event.target !== event.currentTarget) return;
      onOpenChange(event.currentTarget.open);
      if (!event.currentTarget.open) return;
      const body = event.currentTarget.querySelector('.sim-drawer-body');
      if (body) body.scrollTop = 0;
    }}
    onCancel={event => {
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      close();
    }}
    onClose={event => {
      if (event.target === event.currentTarget) setSession(n => n + 1);
    }}
    onClick={event => {
      if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left)
        close();
    }}
    onKeyDown={loopFocus}>
    <header>
      <h2 id="rulesets-title">My Rulesets</h2>
      <span className="sim-tag">Private only</span>
      <button aria-label="Close My Rulesets" onClick={close}><X size={20}/></button>
    </header>
    <EditorContext.Provider value={{ guard, dirty, setDirty }}>
      {store && <RulesetContents key={store.getInitialState().active.id + session} onTest={() => {
        dialog.current?.close();
        onTest();
        requestAnimationFrame(() => document.querySelector('.sim-sequence li:last-child')?.scrollIntoView({ block: 'nearest' }));
      }}/>}
    </EditorContext.Provider>
    <Dialog open={!!pending} title="Discard unsaved changes?" onClose={() => setPending(undefined)}
      footer={<>
        <button onClick={() => setPending(undefined)}>Keep editing</button>
        <button className="sim-delete" onClick={() => { setPending(undefined); pending?.(); }}>Discard changes</button>
      </>}>
      <p>Your edits will be lost.</p>
    </Dialog>
  </dialog>;
}
