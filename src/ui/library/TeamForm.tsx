import { useEffect, useId, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Checkbox, Field, InlineMessage } from '../components';
import { MAX_UNIT_NUMBER, type ContentDocument, type SquadDefinition, type Team, type TeamUnit } from '../../simulation/content';
import { duplicateRosterName, presetColor, rosterColor, rosterNumbers, splitRosterEntry, TEAM_PRESET_COLORS, TEAM_PRESET_NAMES } from '../../simulation/rosterIdentity';
import { NumberInput, Section, SelectInput, TextInput, useFieldError } from './fields';

export function TeamForm({ team, content, isNew, onChange }: { team: Team; content: ContentDocument; isNew: boolean; onChange: (patch: Partial<Team>) => void }) {
  const factions = content.factions ?? [], profiles = content.profiles;
  const position = content.teams.findIndex(entry => entry.id === team.id);
  const rosterIndex = position < 0 ? content.teams.length : position;
  const squads = team.squads ?? [];
  const numbers = rosterNumbers({ units: team.units.map(entry => ({ ...entry, quantity: Math.max(0, Math.min(10000, Math.floor(entry.quantity) || 0)) })) });
  const member = (index: number, patch: Partial<TeamUnit>) => onChange({ units: team.units.map((entry, row) => {
    if (row !== index) return entry;
    const next = { ...entry, ...patch };
    if (next.number === undefined) delete next.number;
    if (next.squadId === undefined) delete next.squadId;
    return next;
  }) });
  const squad = (id: string, patch: Partial<SquadDefinition>) => onChange({ squads: squads.map(entry => entry.id === id ? { ...entry, ...patch } : entry) });
  const rosterError = useFieldError('units');
  return <>
    <Section title="Basics">
      <TextInput field="name" label="Team name" value={team.name} autoFocus={isNew} onChange={name => onChange({ name })} />
      {duplicateRosterName(content.teams, team) && <InlineMessage tone="warning">Another roster is already called “{team.name.trim()}”. You can save it, but the two will be hard to tell apart.</InlineMessage>}
      <SelectInput field="factionId" label="Faction" ariaLabel="Team faction" value={team.factionId ?? ''} help="Faction is for rules. It does not set the roster colour." onChange={value => onChange({ factionId: value || undefined })}>
        <option value="">No faction</option>{factions.map(faction => <option key={faction.id} value={faction.id}>{faction.name}</option>)}
      </SelectInput>
      <Checkbox label="Point limit enabled" checked={team.pointLimit !== undefined} onChange={event => onChange({ pointLimit: event.target.checked ? (team.pointLimit ?? 100) : undefined })} />
      {team.pointLimit !== undefined && <NumberInput field="pointLimit" label="Point limit" value={team.pointLimit} min={0} max={100000000} onChange={pointLimit => onChange({ pointLimit })} />}
      <RosterColour color={team.color} rosterIndex={rosterIndex} onChange={color => onChange({ color })} />
    </Section>
    <Section title="Roster">
      {team.units.length === 0 && <p className="lib-help">{profiles.length ? 'Add units to this roster.' : 'Create a unit in the Library first, then add it here.'}</p>}
      {team.units.map((entry, index) => {
        const profile = profiles.find(unit => unit.id === entry.profileId);
        const own = numbers[index] ?? [];
        const shown = own.length > 6 ? `#${own.slice(0, 6).join(', #')}…` : own.map(value => value === null ? 'no number' : `#${value}`).join(', ');
        return <div className="lib-row" key={`${index}-${team.units.length}`}>
          <div className="lib-row-main">
            <SelectInput field={`units[${index}].profileId`} label={`Team profile ${index + 1}`} value={entry.profileId} onChange={profileId => member(index, { profileId })}>
              {profiles.map(unit => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
            </SelectInput>
            <div className="lib-pair">
              <NumberInput field={`units[${index}].quantity`} label={team.units.length === 1 ? 'Quantity' : `Quantity ${index + 1}`} value={entry.quantity} min={1} max={10000} onChange={quantity => member(index, { quantity })} />
              <UnitNumber field={`units[${index}].number`} label={`Unit number ${index + 1}`} value={entry.number} automatic={own[0]} help={entry.quantity > 1 ? `Models: ${shown}` : entry.number === undefined ? `Automatic: ${shown || 'none'}` : 'Set by you. Clear the field for automatic.'} onChange={number => member(index, { number })} />
            </div>
            {entry.quantity > 1 && entry.quantity <= MAX_UNIT_NUMBER && <Button variant="tertiary" onClick={() => onChange({ units: splitRosterEntry(team, index) })}>Number models separately (row {index + 1})</Button>}
            {squads.length > 0 && <SelectInput field={`units[${index}].squadId`} label={`Squad assignment ${index + 1}`} value={entry.squadId ?? ''} onChange={value => member(index, { squadId: value || undefined })}>
              <option value="">Unassigned</option>{squads.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </SelectInput>}
          </div>
          <Button variant="tertiary" className="lib-remove" aria-label={`Remove ${profile?.name ?? 'unit'} from team`} onClick={() => onChange({ units: team.units.filter((_, row) => row !== index) })}><Trash2 size={16} aria-hidden="true" /></Button>
        </div>;
      })}
      {rosterError && <InlineMessage tone="error">{rosterError}</InlineMessage>}
      <Button disabled={profiles.length === 0} onClick={() => onChange({ units: [...team.units, { profileId: profiles[0].id, quantity: 1 }] })}><Plus size={14} aria-hidden="true" />Add unit profile</Button>
    </Section>
    <Section title="Squads & coherency">
      {squads.map((item, index) => {
        const assigned = team.units.some(entry => entry.squadId === item.id);
        return <div className="lib-row" key={item.id}>
          <div className="lib-row-main lib-pair">
            <TextInput field={`squads[${index}].name`} label={`Squad ${index + 1} name`} value={item.name} help={assigned ? 'Unassign its roster rows before removing it.' : undefined} onChange={name => squad(item.id, { name })} />
            <NumberInput field={`squads[${index}].coherency`} label={`Squad ${index + 1} coherency`} value={item.coherency ?? 0} min={0} max={120} step={0.1} onChange={coherency => squad(item.id, { coherency })} />
          </div>
          <Button variant="tertiary" className="lib-remove" aria-label={`Remove ${item.name}`} disabled={assigned} onClick={() => onChange({ squads: squads.filter(entry => entry.id !== item.id) })}><Trash2 size={16} aria-hidden="true" /></Button>
        </div>;
      })}
      <Button onClick={() => onChange({ squads: [...squads, { id: `squad-${crypto.randomUUID()}`, name: `Squad ${squads.length + 1}`, coherency: null }] })}><Plus size={14} aria-hidden="true" />Add squad</Button>
      <p className="lib-help">Coherency is a readiness check, in inches. The first member of a squad can still be placed on its own.</p>
    </Section>
  </>;
}

function RosterColour({ color, rosterIndex, onChange }: { color?: string; rosterIndex: number; onChange: (color: string | undefined) => void }) {
  const effective = rosterColor({ color }, rosterIndex);
  const [hex, setHex] = useState(effective);
  const error = useFieldError('color');
  const id = useId();
  useEffect(() => { if (/^#[\da-f]{6}$/i.test(effective)) setHex(effective); }, [effective]);
  const valid = /^#[\da-f]{6}$/i.test(effective);
  return <fieldset className="lib-roster-colour">
    <legend>Roster colour</legend>
    <div className="lib-swatches">
      {TEAM_PRESET_COLORS.map((preset, index) => <button type="button" key={preset} className="lib-swatch" aria-label={`Preset ${index + 1}: ${TEAM_PRESET_NAMES[index]}`} aria-pressed={effective.toLowerCase() === preset.toLowerCase()} onClick={() => onChange(preset)}>
        <i style={{ background: `var(--team-preset-${index + 1})` }} aria-hidden="true" /><span aria-hidden="true">{effective.toLowerCase() === preset.toLowerCase() ? '✓' : index + 1}</span>
      </button>)}
    </div>
    <div className="lib-pair">
      <label className="lib-colour"><span>Custom colour</span><input aria-label="Roster colour picker" type="color" value={valid ? effective : presetColor(rosterIndex)} onChange={event => onChange(event.target.value)} /></label>
      <Field id={id} label="Hex colour" value={hex} error={error} maxLength={7} data-field="color" onChange={event => { const next = event.target.value.trim(); setHex(next); onChange(next === '' ? undefined : next.startsWith('#') ? next : `#${next}`); }} />
    </div>
    {color !== undefined ? <Button variant="tertiary" onClick={() => onChange(undefined)}>Use preset colour</Button> : <p className="lib-help">Using the preset for this roster’s position.</p>}
  </fieldset>;
}

/** 1–2 digits. Empty means automatic, and the automatic number shows as the placeholder. */
function UnitNumber({ field, label, value, automatic, help, onChange }: { field: string; label: string; value?: number; automatic?: number | null; help: string; onChange: (value: number | undefined) => void }) {
  const show = (n?: number) => n === undefined || Number.isNaN(n) ? '' : String(n);
  const [text, setText] = useState(show(value));
  const error = useFieldError(field);
  useEffect(() => { if (value === undefined) setText(current => current.trim() === '' ? current : ''); else if (!Number.isNaN(value)) setText(show(value)); }, [value]);
  return <Field label={label} help={help} error={error} inputMode="numeric" maxLength={4} data-field={field} placeholder={automatic ? String(automatic) : ''} value={text}
    onChange={event => { const raw = event.target.value; setText(raw); onChange(raw.trim() === '' ? undefined : /^\d+$/.test(raw.trim()) ? Number(raw) : Number.NaN); }} />;
}
