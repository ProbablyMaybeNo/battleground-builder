import { useMemo, useState, type ReactNode } from 'react';
import { emptyBoard, type Board } from '../../domain/model';
import type { Heatmap, ReplayUnit, SimulationRunResult } from '../../simulation/simulateV2/types';
import type { SavedBoardEntry } from '../../state/simulateBoards';
import SimulationBoard from './SimulationBoard';

const layers = { kills: 'Kills', hits: 'Hits', movement: 'Movement', objectives: 'Objectives' };
type Layer = Heatmap['layer'];
const layerIds = Object.keys(layers) as Layer[];

export function useReportBoard(result: SimulationRunResult, entries: SavedBoardEntry[]) {
  const { setup } = result;
  const source = entries.find(e => e.id === setup.boardRef?.id && e.source === setup.boardRef.source
    && e.board.width === result.board.width && e.board.depth === result.board.depth)?.board;
  const board = useMemo(() => source ?? { ...emptyBoard(result.board.width, result.board.depth), name: result.board.name },
    [source, result.board]);
  return { board, source };
}

export default function ReportBoard({ board, name, maps, units, inspecting, playing, cameraControls, children }: {
  board: Board; name: string; maps: Heatmap[]; units: ReplayUnit[]; inspecting: string; playing?: boolean; cameraControls?: boolean; children?: ReactNode;
}) {
  const [layer, setLayer] = useState<Layer>('kills');
  const map = maps.find(h => h.layer === layer)!;
  const quantity = map.cells.reduce((sum, c) => sum + c.count, 0);
  const peak = map.cells.reduce((max, c) => Math.max(max, c.count), 0);

  return <section className="report-board" aria-label={name + ' heatmap'}>
    <div className="heatmap-controls">
      <div role="group" aria-label="Heatmap layer">
        {layerIds.map(id => <button key={id} data-layer={id} aria-pressed={id === layer}
          onClick={() => setLayer(id)}>{id === 'kills' && 'Heatmap: '}{layers[id]}</button>)}
      </div>
      <strong>{inspecting}</strong>
      <select aria-label="Heatmap layer" data-layer={layer} value={layer} onChange={e => setLayer(e.target.value as Layer)}>
        {layerIds.map(id => <option key={id} value={id}>{layers[id]}</option>)}
      </select>
      {children}
    </div>
    <div className="sim-viewport" data-playing={playing}>
      <SimulationBoard cameraControls={cameraControls} board={board} map={map} units={units}/>
      <span className="heatmap-count" role="status">{layers[layer]} · {quantity}</span>
      {/* Low to high is spelled out and numbered, so the legend never relies on colour alone. */}
      <div className="heatmap-legend" data-layer={layer}>
        <span>Low</span>
        <i aria-hidden="true"/>
        <span title={peak ? 'Highest count in one cell' : undefined}>{peak ? 'High · ' + peak : 'None recorded'}</span>
      </div>
    </div>
  </section>;
}
