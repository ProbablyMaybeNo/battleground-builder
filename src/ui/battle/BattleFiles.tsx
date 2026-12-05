/** Loading, importing and demonstration battles. Used by the Load page and by the live battle's file list. */
import { useRef, useState } from 'react';
import { Flag, Save, Upload } from 'lucide-react';
import { useCombat } from '../../state/combat';
import { Action } from '../Controls';

export function SavedBattleActions() {
  const busy = useCombat(s => s.busy);
  return <Action className="full" disabled={busy} onClick={() => useCombat.getState().loadSaved()}><Save size={14} />Load saved battle</Action>;
}

export function DemoBattle() {
  const busy = useCombat(s => s.busy);
  const [mode, setMode] = useState<'team' | 'alternating-unit' | 'alternating-squad'>('team');
  return <div className="field-grid">
    <label className="field"><span>Demo turn structure</span>
      <select aria-label="Demo turn structure" value={mode} onChange={event => setMode(event.target.value as typeof mode)}>
        <option value="team">Whole team</option><option value="alternating-unit">Alternating units</option><option value="alternating-squad">Alternating squads</option>
      </select>
    </label>
    <Action disabled={busy} onClick={() => useCombat.getState().demo(mode)}><Flag size={14} />Run demo battle</Action>
  </div>;
}

export function ImportBattle({ onError }: { onError: (message: string) => void }) {
  const busy = useCombat(s => s.busy);
  const input = useRef<HTMLInputElement>(null);
  const read = async (file: File) => {
    onError('');
    try {
      if (file.size > 50_000_000) throw Error('Choose a battle under 50 MB.');
      if (!useCombat.getState().importBattle(await file.text())) throw Error('That battle file could not be loaded.');
    } catch (error) { onError(error instanceof Error ? error.message : 'That battle file could not be loaded.'); }
    finally { if (input.current) input.current.value = ''; }
  };
  return <>
    <Action className="full" disabled={busy} onClick={() => input.current?.click()}><Upload size={14} />Import battle</Action>
    <input ref={input} className="sr-only" type="file" accept=".json,application/json" aria-label="Import battle" onChange={event => { const file = event.target.files?.[0]; if (file) void read(file); }} />
  </>;
}
