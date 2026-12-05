import { BookOpen, Pencil, Plus } from 'lucide-react';
import { rosterLook } from '../../simulation/battleSetupFlow';
import { rosterSummary, type ContentDocument, type Team } from '../../simulation/content';
import type { BattleSetup } from '../../simulation/deployment';
import { useBattleDraft } from '../../state/battleDraft';
import { useEditor } from '../../state/editor';
import { useLibraryNav } from '../../state/libraryNav';
import { Button, Field, InlineMessage, Meter } from '../components';
import UnitMark from './UnitMark';

const openTeams = (teamId: string | null) => { useLibraryNav.getState().show('teams', teamId); useEditor.getState().setWorkspace('library'); };

const rosterLine = (library: ContentDocument, team: Team) =>
  team.units.map(entry => `${entry.quantity > 1 ? `${entry.quantity} × ` : ''}${library.profiles.find(profile => profile.id === entry.profileId)?.name ?? 'Missing unit'}`).join(' · ') || 'No units yet';

export default function TeamsStep({ library, selected, onSelect, packSetup }: {
  library: ContentDocument | null; selected: string[]; onSelect: (ids: string[]) => void; packSetup: BattleSetup | null;
}) {
  const name = useBattleDraft(s => s.name);
  const chosen = useBattleDraft(s => s.teamIds);
  const content = packSetup?.content ?? library;
  if (!content) return <p role="status">Loading library…</p>;
  const teams = packSetup ? content.teams.filter(team => packSetup.teamIds.includes(team.id)) : content.teams;
  const errors = packSetup ? [] : teams.filter(team => selected.includes(team.id)).flatMap(team => rosterSummary(content, team).errors.map(error => `${team.name}: ${error}`));
  const names = teams.filter(team => selected.includes(team.id)).map(team => team.name).join(', ');
  return <section className="ui-panel ui-panel-main setup-panel" aria-label="Choose teams">
    <h3>Choose teams</h3>
    <p className="setup-help">{packSetup ? 'This deployment uses the teams from its rules pack. Start a new battle to choose others.' : 'Pick two or more teams. Each roster has its own colour and ring.'}</p>
    {!teams.length && <InlineMessage tone="warning" word="No teams">{content.profiles.length ? 'Create a team in your library to begin.' : 'Create a unit profile and team in your library to begin.'}</InlineMessage>}
    <ul className="team-cards">{teams.map(team => {
      const included = selected.includes(team.id), summary = rosterSummary(content, team);
      const models = team.units.reduce((total, entry) => total + entry.quantity, 0);
      const look = rosterLook(content.teams, team.id);
      return <li key={team.id}>
        <button type="button" className="team-card" aria-pressed={included} disabled={!!packSetup} onClick={() => onSelect(included ? selected.filter(id => id !== team.id) : [...selected, team.id])}>
          <span className="team-check" aria-hidden="true">{included ? '✓' : ''}</span>
          <UnitMark look={look} label={team.name.trim().charAt(0).toUpperCase()} />
          <span className="team-card-text"><b>{team.name}</b><small>{rosterLine(content, team)}</small></span>
          <span className="team-card-state">{included ? 'Selected' : 'Not selected'}</span>
          <span className="team-card-points"><b>{models} {models === 1 ? 'model' : 'models'}</b><small>{summary.points}{team.pointLimit !== undefined ? ` / ${team.pointLimit}` : ''} points</small></span>
        </button>
        {!packSetup && team.pointLimit !== undefined && team.pointLimit > 0 && <Meter label={`${team.name} points used`} value={summary.points} max={team.pointLimit} />}
        {!packSetup && <Button variant="tertiary" aria-label="Edit roster" aria-description={team.name} onClick={() => openTeams(team.id)}><Pencil size={16} aria-hidden="true" />Edit</Button>}
      </li>;
    })}</ul>
    <p className="setup-count" role="status">{selected.length} {selected.length === 1 ? 'team' : 'teams'} selected{names ? ` · ${names}` : ''}{!packSetup && chosen === null && teams.length === 2 ? ' · Both teams selected for you' : ''}</p>
    {errors.length > 0 && <div className="hazard-note" aria-label="Roster issues">{errors.map((issue, i) => <p key={i}>{issue}</p>)}</div>}
    {!packSetup && <>
      <Field label="Battle name" value={name} maxLength={200} onChange={event => useBattleDraft.getState().patch({ name: event.target.value })} />
      <div className="setup-row">
        <Button onClick={() => openTeams(null)}><Plus size={16} aria-hidden="true" />New team in Library</Button>
        <Button variant="tertiary" onClick={() => openTeams(null)}><BookOpen size={16} aria-hidden="true" />Manage teams in Library</Button>
      </div>
    </>}
  </section>;
}
