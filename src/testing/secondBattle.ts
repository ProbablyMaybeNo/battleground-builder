import { battleExample } from '../simulation/battleExample';
import { setupFromTeams, type BattleSetup } from '../simulation/deployment';

/** The relay example's board and stats with two different teams: "battle B" for the team-pool tests. */
export function secondBattle(): BattleSetup {
  const first = battleExample();
  const content = structuredClone(first.content);
  const names: Record<string, string> = { cyan: 'violet', amber: 'olive' };
  content.teams = content.teams.map(team => ({ ...team, id: names[team.id], name: names[team.id] === 'violet' ? 'Violet' : 'Olive' }));
  const setup = setupFromTeams(first.board, content, ['violet', 'olive']);
  setup.units.forEach((unit, index) => { unit.position = first.units[index].position; });
  setup.spatial = first.spatial;
  return setup;
}
