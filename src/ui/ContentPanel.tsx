/** The Library workspace: build-order navigation, a searchable list, and a detail pane that reads and edits in place. */
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Download, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import AccountSaveAction from '../account/AccountSaveAction';
import SavedItemsList from '../account/SavedItemsList';
import type { SavedItem, SavedItemType } from '../account/cloudSaves';
import { accountConfigured } from '../account/supabase';
import { useEntitlement } from '../account/subscription';
import { useAccountEmail } from '../account/useAccountEmail';
import { createEmptyContent, downloadContent, parseContentJSON, readContent, type ContentDocument } from '../simulation/contentStorage';
import { referenceMechanics, type Mechanic } from '../simulation/mechanics';
import { readRecords, saveRecord } from '../simulation/storage';
import { addTestBoard, addTestLibrary } from '../simulation/testContent';
import type { EquipmentDefinition, FactionDefinition, StatDefinition, Team, UnitProfile } from '../simulation/content';
import { rosterColor } from '../simulation/rosterIdentity';
import { useBattle } from '../state/battle';
import { useEditor } from '../state/editor';
import { holdForLeave, setLeaveGuard } from '../state/leaveGuard';
import { useLibraryNav, type LibraryCategory } from '../state/libraryNav';
import { readPref, writePref } from '../state/uiPrefs';
import { Button, Dialog, Field, InlineMessage, ListRow, Panel, Select, Switch } from './components';
import { goToWorkspace, workspaceHotkey } from './shell/navigate';
import { BUILD_ORDER, CATEGORY_NAMES, Checklist } from './library/Checklist';
import { contentRevision, contentSince, pendingContent, queueDraftSave } from './library/contentDraft';
import { DetailView } from './library/DetailView';
import { duplicateEntry, newEntry, removeEntry, rowMeta } from './library/entries';
import { EquipmentForm } from './library/EquipmentForm';
import { IssuesContext } from './library/fields';
import GameSystemPage from './library/GameSystemPage';
import { LibraryMenu } from './library/LibraryMenu';
import { FactionEditor, StatEditor } from './library/StatFactionEditors';
import { Summary } from './library/Summary';
import { TeamForm } from './library/TeamForm';
import { TEACHING } from './library/teaching';
import { UnitForm } from './library/UnitForm';
import { entriesOf, plainError, stripPaths, THING, validateDraft, withEntry, type Entry, type EntryKind } from './library/validation';

/** `at` is the entry id the editor belongs to in the URL; a new entry has none yet. */
interface Draft { kind: EntryKind; at: string | null; entry: Entry; original: Entry | null }

const searchQueries: Partial<Record<EntryKind, string>> = {};
const ITEM_TYPE = { stats: 'stat', factions: 'faction', equipment: 'equipment', units: 'unit', teams: 'team' } as const satisfies Record<EntryKind, SavedItemType>;
const isDirty = (draft: Draft | null) => Boolean(draft && (!draft.original || JSON.stringify(draft.entry) !== JSON.stringify(draft.original)));

/** Used by Mechanics when it sends the user here to create a stat. */
export function showLibraryStats(mechanicName = '') { useLibraryNav.setState({ category: 'stats', entryId: null, returnMechanic: mechanicName, replace: false }); }

export default function ContentPanel() {
  const battleActive = useBattle(state => state.active);
  const location = useLibraryNav(state => state.category), entryId = useLibraryNav(state => state.entryId), returnMechanic = useLibraryNav(state => state.returnMechanic);
  const category: LibraryCategory = location ?? 'stats';
  const kind = category === 'game-system' ? null : category;
  const [content, setContent] = useState<ContentDocument>(() => createEmptyContent());
  const contentRef = useRef(content); contentRef.current = content;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pending, setPending] = useState<{ proceed: () => void } | null>(null);
  const [deleting, setDeleting] = useState<{ kind: EntryKind; entry: Entry } | null>(null);
  const [query, setQuery] = useState(kind ? searchQueries[kind] ?? '' : '');
  const [advanced, setAdvanced] = useState(() => readPref('advanced'));
  const [checklistHidden, setChecklistHidden] = useState(() => readPref('library-checklist'));
  const [showSaved, setShowSaved] = useState(false);
  const [showSaveNotice, setShowSaveNotice] = useState(false);
  const email = useAccountEmail();
  const entitlement = useEntitlement();
  const importInput = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLElement>(null);

  const active = draft && draft.kind === kind && draft.at === entryId ? draft : null;
  const dirty = isDirty(active);
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty;
  const entries = kind ? entriesOf(content, kind) : [];
  const selected = kind && entryId ? entries.find(entry => entry.id === entryId) ?? null : null;
  const issues = active ? validateDraft(content, active.kind, active.entry) : [];

  const focusSoon = (selector: string) => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus());
  /** Every move inside the Library goes through here, so unsaved changes are asked about first. */
  const go = (next: LibraryCategory, id: string | null = null, after?: () => void) => {
    const run = () => { setDraft(null); setError(''); setMessage(''); useLibraryNav.getState().show(next, id); after?.(); };
    if (!holdForLeave(run)) run();
  };
  const whenClean = (run: () => void) => { const proceed = () => { setDraft(null); run(); }; if (!holdForLeave(proceed)) run(); };

  useEffect(() => setLeaveGuard(proceed => {
    if (!dirtyRef.current) return false;
    setPending({ proceed });
    return true;
  }), []);
  useEffect(() => {
    setDraft(current => current && current.kind === kind && current.at === entryId ? current : null);
    setQuery(kind ? searchQueries[kind] ?? '' : '');
  }, [kind, entryId]);
  // An unknown or deleted id falls back to the category list.
  useEffect(() => { if (!loading && !loadError && kind && entryId && !selected) useLibraryNav.getState().show(kind, null, true); }, [loading, loadError, kind, entryId, selected]);

  useEffect(() => {
    let live = true;
    const revision = contentRevision();
    const queued = pendingContent();
    readContent().then(value => {
      if (!live) return;
      // A write made while this read was in flight wins over the stale database read.
      const next = queued ?? contentSince(revision) ?? value;
      contentRef.current = next; setContent(next); setLoading(false);
    }).catch(reason => { if (live) { setLoadError(stripPaths((reason as Error).message)); setLoading(false); } });
    return () => { live = false; };
  }, []);

  const persist = async (next: ContentDocument, success: string): Promise<boolean> => {
    setBusy(true); setError(''); setMessage('');
    try {
      const checked = parseContentJSON(JSON.stringify(next));
      await queueDraftSave(checked);
      contentRef.current = checked; setContent(checked); setMessage(success);
      return true;
    } catch (reason) { setError(plainError(reason, next)); return false; }
    finally { setBusy(false); }
  };

  const startNew = (next: EntryKind) => go(next, null, () => {
    setDraft({ kind: next, at: null, entry: newEntry(contentRef.current, next), original: null });
    focusSoon('[data-field="name"]');
  });
  const announceFirstSave = () => {
    if (email || readPref('library-save-notice')) return;
    writePref('library-save-notice', true);
    setShowSaveNotice(true);
  };
  const startEdit = (entry: Entry) => { if (!kind) return; setError(''); setMessage(''); setDraft({ kind, at: entry.id, entry: structuredClone(entry), original: structuredClone(entry) }); focusSoon('[data-field="name"]'); };
  const change = (patch: object) => setDraft(current => current ? { ...current, entry: { ...current.entry, ...patch } as Entry } : current);
  const cancel = () => { const wasNew = !active?.original; setDraft(null); setError(''); focusSoon(wasNew ? '.lib-new' : '.lib-edit'); };

  /** `leaving` is set when the save answers the prompt: the pending navigation decides where to go next. */
  const save = async (leaving?: () => void) => {
    if (!active) return;
    const problems = validateDraft(contentRef.current, active.kind, active.entry);
    if (problems.length) {
      setError('');
      const first = problems.find(issue => issue.key)?.key;
      focusSoon(first ? `[data-field="${CSS.escape(first)}"]` : '.lib-footer-problems');
      return;
    }
    const entry = structuredClone(active.entry);
    if (!await persist(withEntry(contentRef.current, active.kind, entry), `${entry.name} saved in this browser.`)) return;
    if (!leaving) announceFirstSave();
    dirtyRef.current = false;
    setDraft(null);
    if (leaving) { leaving(); return; }
    useLibraryNav.getState().show(active.kind, entry.id);
    focusSoon('.lib-edit');
  };
  const duplicate = async (entry: Entry) => {
    if (!kind || busy) return;
    const { next, copy } = duplicateEntry(contentRef.current, kind, entry);
    if (!await persist(next, `${copy.name} created.`)) return;
    useLibraryNav.getState().show(kind, copy.id);
    setDraft({ kind, at: copy.id, entry: structuredClone(copy), original: structuredClone(copy) });
    focusSoon('[data-field="name"]');
  };
  const askDelete = (entry: Entry) => {
    if (!kind) return;
    const plan = removeEntry(contentRef.current, kind, entry.id);
    if ('reason' in plan) { setMessage(''); setError(plan.reason); return; }
    setDeleting({ kind, entry });
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    const { kind: from, entry } = deleting;
    setDeleting(null);
    const plan = removeEntry(contentRef.current, from, entry.id);
    if ('reason' in plan) { setError(plan.reason); return; }
    if (await persist(plan.next, `${entry.name} deleted.`)) { useLibraryNav.getState().show(from, null, true); focusSoon('.lib-new'); }
  };

  useEffect(() => {
    const restore = (event: Event) => {
      const item = (event as CustomEvent<SavedItem>).detail;
      const kinds = { stat: 'stats', faction: 'factions', unit: 'units', team: 'teams', equipment: 'equipment' } as const;
      const from = kinds[item?.itemType as keyof typeof kinds];
      if (!item || Array.isArray(item.payload) || !item.payload) return;
      if (item.itemType === 'content_library') {
        whenClean(() => { void persist(item.payload as unknown as ContentDocument, `Loaded ${item.name} into this browser’s library.`); });
        return;
      }
      if (!from) return;
      const entry = item.payload as unknown as Entry;
      if (typeof entry.id !== 'string' || typeof entry.name !== 'string') return;
      whenClean(() => { void persist(withEntry(contentRef.current, from, entry), `Loaded ${item.name} into this browser’s library.`).then(ok => { if (ok) useLibraryNav.getState().show(from, entry.id); }); });
    };
    window.addEventListener('bgb:restore-account-item', restore);
    return () => window.removeEventListener('bgb:restore-account-item', restore);
  }, []);

  const importFile = async (file: File) => {
    setBusy(true); setError(''); setMessage('');
    let raw = '';
    try {
      raw = await file.text();
      const imported = parseContentJSON(raw);
      await queueDraftSave(imported);
      contentRef.current = imported; setContent(imported); setDraft(null); setMessage('Library file checked and imported.');
      if (kind) useLibraryNav.getState().show(kind, null, true);
    } catch (reason) {
      let source = contentRef.current;
      try { source = { ...createEmptyContent(), ...JSON.parse(raw) as ContentDocument }; } catch { /* not JSON: the message already says so */ }
      let text: string;
      try { text = plainError(reason, source); } catch { text = stripPaths((reason as Error).message); }
      setError(`Import failed. ${text}`);
    } finally { setBusy(false); if (importInput.current) importInput.current.value = ''; }
  };

  const addExamples = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const next = addTestLibrary(contentRef.current);
      await queueDraftSave(next);
      contentRef.current = next; setContent(next);
      const saved = await readRecords<Mechanic>('mechanics');
      for (const mechanic of referenceMechanics()) {
        if (!saved.some(item => item.id === mechanic.id)) await saveRecord('mechanics', mechanic);
      }
      const editor = useEditor.getState();
      const board = addTestBoard(editor.board);
      if (JSON.stringify(board) !== JSON.stringify(editor.board) && !editor.commit(() => board, 'Test board examples added. Undo available.')) {
        throw Error(`Library and checks added. Board examples could not be saved: ${useEditor.getState().notice}`);
      }
      setMessage('Example content ready: Team Alpha, Team Bravo, library entries, checks and board objects.');
    } catch (reason) { setError(plainError(reason, contentRef.current)); }
    finally { setBusy(false); }
  };
  const examples = () => whenClean(() => { void addExamples(); });

  const setAdvancedPref = (value: boolean) => { writePref('advanced', value); setAdvanced(value); };
  const hideChecklist = (hidden: boolean) => { writePref('library-checklist', hidden); setChecklistHidden(hidden); };
  const close = () => { goToWorkspace('board'); if (useEditor.getState().workspace === 'board') document.querySelector<HTMLButtonElement>('[data-workspace-tab="board"]')?.focus({ preventScroll: true }); };
  const blockedExamples = battleActive ? 'Return to board editing to add examples.' : '';
  const search = query.trim().toLocaleLowerCase();
  const visible = entries.filter(entry => entry.name.toLocaleLowerCase().includes(search));
  const thing = kind ? THING[kind] : '';
  const shown = active?.entry ?? selected;
  const heading = active ? `${active.original ? 'Edit' : 'New'} ${thing}` : CATEGORY_NAMES[category];

  const status = <>
    {message && <InlineMessage tone="success">{message}</InlineMessage>}
    {error && <InlineMessage tone="error">{error}</InlineMessage>}
  </>;
  const advancedRow = (entry: Entry) => <div className="lib-advanced">
    <Switch label="Advanced" checked={advanced} onChange={setAdvancedPref} />
    {advanced && <label className="lib-textarea"><span>Raw data (JSON)</span><textarea aria-label="Raw data (JSON)" readOnly rows={8} value={JSON.stringify(entry, null, 2)} /></label>}
  </div>;

  return <aside ref={root} id="workspace-panel-content" aria-label="Game library" className="side-panel panel workspace-content lib"
    onKeyDown={event => {
      if (event.key !== 'Escape' || (event.target as HTMLElement).closest('dialog')) return;
      event.stopPropagation();
      if (event.repeat) return;
      // A dirty editor asks first. Left alone, this same key press would then cancel the prompt. Asking
      // before `close` blurs the field also lets the prompt hand focus back to it.
      if (holdForLeave(close)) event.preventDefault(); else close();
    }}>
    <header className="lib-header">
      <span className="ui-hotkey" aria-hidden="true">{workspaceHotkey.library}</span>
      <div className="lib-title"><h2>Library</h2><p>{content.name}</p></div>
      {sessionStorage.getItem('bgb:return-to-mechanic') === '1' && <Button variant="tertiary" className="lib-breadcrumb" onClick={() => goToWorkspace('mechanics')}><ArrowLeft size={16} aria-hidden="true" />Back to mechanic {returnMechanic || 'draft'}</Button>}
      {checklistHidden && <Button variant="tertiary" onClick={() => hideChecklist(false)}>Show getting started</Button>}
      <LibraryMenu>{closeMenu => <>
        <Button disabled={busy || loading} onClick={() => { closeMenu(); whenClean(() => importInput.current?.click()); }}><Upload size={14} aria-hidden="true" />Import</Button>
        <Button disabled={busy || loading} onClick={() => { closeMenu(); try { downloadContent(contentRef.current); setMessage('Library exported.'); setError(''); } catch (reason) { setError(plainError(reason, contentRef.current)); } }}><Download size={14} aria-hidden="true" />Export</Button>
        <AccountSaveAction itemType="content_library" name="Content library" payload={content as unknown as Record<string, unknown>} label="Save to account" />
        <Button disabled={busy || loading} onClick={() => { closeMenu(); void persist(contentRef.current, 'Library saved in this browser.').then(ok => { if (ok) announceFirstSave(); }); }}><Save size={14} aria-hidden="true" />Save in this browser</Button>
        <Button aria-pressed={showSaved} onClick={() => { closeMenu(); setShowSaved(value => !value); }}>Saved libraries</Button>
        <Button disabled={busy || loading || battleActive} onClick={() => { closeMenu(); examples(); }}>Add example content</Button>
        {blockedExamples && <p className="lib-help">{blockedExamples}</p>}
      </>}</LibraryMenu>
      <Button variant="tertiary" className="lib-close" aria-label="Close Game library" onClick={close}><X size={18} aria-hidden="true" /></Button>
      <input ref={importInput} className="sr-only" type="file" tabIndex={-1} accept="application/json,.json" aria-label="Import library file" onChange={event => { const file = event.target.files?.[0]; if (file) void importFile(file); }} />
    </header>
    {showSaveNotice && <div className="lib-save-notice">
      <InlineMessage tone="success" word="Saved in this browser">Your library is kept in this tab. Download a backup before closing the tab.</InlineMessage>
      <Button variant="tertiary" onClick={() => { setShowSaveNotice(false); focusSoon('.lib-edit, .lib-new'); }}>Dismiss save notice</Button>
    </div>}
    {showSaved && <div className="lib-saved">
      {accountConfigured && entitlement.state === 'active' ? <SavedItemsList types={['content_library']} title="Saved libraries" /> : <InlineMessage>Libraries saved to your account appear here when you are signed in with a subscription.</InlineMessage>}
      <Button variant="tertiary" onClick={() => setShowSaved(false)}>Close saved libraries</Button>
    </div>}
    {!checklistHidden && !loading && <Checklist content={content} onOpen={next => go(next)} onHide={() => hideChecklist(true)} />}
    <div className="lib-category-picker">
      <Select label="Library category" value={category} onChange={event => go(event.target.value as LibraryCategory)}>
        {BUILD_ORDER.map(name => <option key={name} value={name}>{CATEGORY_NAMES[name]}{!loading && ` (${entriesOf(content, name).length})`}</option>)}
        <option value="game-system">Game system</option>
      </Select>
    </div>
    <div className={`lib-body ${kind ? '' : 'lib-body-system'}`} data-detail-open={Boolean(shown) || undefined}>
      <Panel title="Build order" variant="nav" className="lib-nav">
        <nav aria-label="Library categories">
          {BUILD_ORDER.map(name => <button type="button" key={name} aria-pressed={category === name} onClick={() => { if (category !== name || entryId || active) go(name); else useLibraryNav.getState().show(name); }}>{CATEGORY_NAMES[name]} <small>{loading ? '…' : entriesOf(content, name).length}</small></button>)}
          <hr />
          <button type="button" aria-pressed={category === 'game-system'} onClick={() => go('game-system')}>Game system</button>
        </nav>
      </Panel>
      {!kind ? <Panel title="Game system" className="lib-detail">
        <div className="lib-scroll">{loading ? <p role="status">Loading library…</p> : loadError ? <InlineMessage tone="error">{loadError}</InlineMessage> : <>
          {status}
          {content.stats.length === 0 && <div className="lib-empty">
            <p>The game system says how battles work: which stat is health, whose turn it is and what actions exist.</p>
            <p>It reads your stats, so create those first.</p>
            <Button variant="primary" onClick={() => startNew('stats')}>Create your first stat</Button>
            <Button variant="tertiary" disabled={busy || battleActive} onClick={examples}>Add example content</Button>
          </div>}
          <GameSystemPage content={content} advanced={advanced} onAdvanced={setAdvancedPref} />
        </>}</div>
      </Panel> : <>
        <Panel title={CATEGORY_NAMES[kind]} count={loading ? '' : entries.length} className="lib-list">
          <Button className="lib-new full" disabled={loading || busy || Boolean(loadError)} onClick={() => startNew(kind)}><Plus size={14} aria-hidden="true" />New {thing}</Button>
          <Field label="Search library" type="search" placeholder={`Search ${CATEGORY_NAMES[kind].toLowerCase()}`} value={query} onChange={event => { searchQueries[kind] = event.target.value; setQuery(event.target.value); }} />
          <div className="lib-scroll">
            <div role="group" aria-label={`${CATEGORY_NAMES[kind]} in this library`}>
              {loading ? <p role="status">Loading library…</p> : visible.length === 0 ? <p className="lib-help" role="status">{entries.length ? 'No matches. Clear the search to see all items.' : `No ${CATEGORY_NAMES[kind].toLowerCase()} yet.`}</p> :
                visible.map(entry => <ListRow key={entry.id} aria-label={entry.name} title={entry.name} meta={rowMeta(content, kind, entry)} selected={entry.id === (active?.at ?? entryId)}
                  trailing={kind === 'teams' ? <i className="lib-dot" style={{ background: rosterColor(entry as Team, entries.indexOf(entry)) }} aria-hidden="true" /> : kind === 'factions' ? <i className="lib-dot" style={{ background: (entry as FactionDefinition).color }} aria-hidden="true" /> : undefined}
                  onClick={() => { if (entry.id !== entryId || (active && !active.original)) go(kind, entry.id, () => {
                    if (window.matchMedia('(max-width: 959px)').matches) focusSoon('.lib-back-to-list');
                  }); }} />)}
            </div>
            <SavedItemsList types={[ITEM_TYPE[kind]]} title={`Saved ${CATEGORY_NAMES[kind].toLowerCase()}`} />
          </div>
        </Panel>
        <Panel title={heading} className="lib-detail">
          {shown && <Button variant="tertiary" className="lib-back-to-list" onClick={() => go(kind, null, () => focusSoon('.lib-new'))}><ArrowLeft size={16} aria-hidden="true" />Back to {CATEGORY_NAMES[kind].toLowerCase()}</Button>}
          {loading ? <p role="status">Loading library…</p> : loadError ? <InlineMessage tone="error">{loadError}</InlineMessage> : active ? <IssuesContext.Provider value={issues}>
            <div className="lib-scroll">
              <div className="lib-columns">
                <div className="lib-editor" key={active.entry.id}>
                  {active.kind === 'stats' && <StatEditor stat={active.entry as StatDefinition} saved={content.stats.find(stat => stat.id === active.entry.id)} isNew={!active.original} onChange={change} />}
                  {active.kind === 'factions' && <FactionEditor faction={active.entry as FactionDefinition} isNew={!active.original} onChange={change} />}
                  {active.kind === 'equipment' && <EquipmentForm item={active.entry as EquipmentDefinition} stats={content.stats} isNew={!active.original} onChange={change} />}
                  {active.kind === 'units' && <UnitForm unit={active.entry as UnitProfile} content={content} isNew={!active.original} onChange={change} />}
                  {active.kind === 'teams' && <TeamForm team={active.entry as Team} content={content} isNew={!active.original} onChange={change} />}
                </div>
                <Summary content={content} kind={active.kind} entry={active.entry} />
              </div>
              {advancedRow(active.entry)}
            </div>
            <footer className="lib-footer">
              <div className="lib-footer-status">
                {dirty && <p className="lib-unsaved" role="status"><span aria-hidden="true">! </span>Unsaved changes</p>}
                {issues.length > 0 && <p className="lib-footer-problems" role="status" tabIndex={-1}><span aria-hidden="true">✗ </span>{issues.length === 1 ? '1 problem to fix' : `${issues.length} problems to fix`}. {issues[0].label}: {issues[0].message}</p>}
                {error && <InlineMessage tone="error">{error}</InlineMessage>}
              </div>
              <Button onClick={cancel}>Cancel</Button>
              <Button variant="primary" pending={busy} onClick={() => void save()}>Save {thing}</Button>
            </footer>
          </IssuesContext.Provider> : <div className="lib-scroll">
            {status}
            {selected ? <>
              <div className="lib-detail-header">
                <h3>{selected.name}</h3>
                <Button className="lib-edit" aria-label={`Edit ${selected.name}`} disabled={busy} onClick={() => startEdit(selected)}><Pencil size={14} aria-hidden="true" />Edit</Button>
                <Button aria-label={`Duplicate ${selected.name}`} disabled={busy} onClick={() => void duplicate(selected)}><Copy size={14} aria-hidden="true" />Duplicate</Button>
                <Button variant="danger" aria-label={`Delete ${selected.name}`} disabled={busy} onClick={() => askDelete(selected)}><Trash2 size={14} aria-hidden="true" />Delete</Button>
                <AccountSaveAction itemType={ITEM_TYPE[kind]} name={selected.name} payload={selected as unknown as Record<string, unknown>} />
              </div>
              <div className="lib-columns">
                <div className="lib-editor" role="region" aria-label={`${selected.name} details`}><DetailView content={content} kind={kind} entry={selected} /></div>
                <Summary content={content} kind={kind} entry={selected} />
              </div>
              {advancedRow(selected)}
            </> : entries.length === 0 ? <div className="lib-empty">
              <h3>No {CATEGORY_NAMES[kind].toLowerCase()} yet</h3>
              <p>{TEACHING[kind].what}</p>
              <p>{TEACHING[kind].why}</p>
              <Button variant="primary" onClick={() => startNew(kind)}>Create your first {thing}</Button>
              <Button variant="tertiary" disabled={busy || battleActive} onClick={examples}>Add example content</Button>
              {blockedExamples && <p className="lib-help">{blockedExamples}</p>}
            </div> : <p className="lib-help">Select an entry in the list to see it, or create a new {thing}.</p>}
          </div>}
        </Panel>
      </>}
    </div>
    <Dialog open={Boolean(pending)} title={`Save changes to ${shown?.name.trim() || `this ${thing}`}?`} onClose={() => setPending(null)} footer={<>
      <Button variant="primary" disabled={busy} onClick={() => { const next = pending; setPending(null); if (next) void save(next.proceed); }}>Save</Button>
      <Button variant="danger" className="lib-danger-fill" onClick={() => { const next = pending; setPending(null); dirtyRef.current = false; setDraft(null); setError(''); next?.proceed(); }}>Discard</Button>
      <Button onClick={() => setPending(null)}>Keep editing</Button>
    </>}><p>You have unsaved changes.</p></Dialog>
    <Dialog open={Boolean(deleting)} title={`Delete ${deleting?.entry.name ?? ''}?`} onClose={() => setDeleting(null)} footer={<>
      <Button variant="danger" className="lib-danger-fill" onClick={() => void confirmDelete()}>Delete {deleting ? THING[deleting.kind] : ''}</Button>
      <Button onClick={() => setDeleting(null)}>Keep it</Button>
    </>}><p>This removes it from the library in this browser. It cannot be undone.</p></Dialog>
  </aside>;
}
