import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { Color } from 'three';
import type { Board } from '../../domain/model';
import { Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import BoardScene, { type PreviewCamera } from '../../scene/BoardScene';
import type { Heatmap, ReplayUnit } from '../../simulation/simulateV2/types';
import { markerTokens } from '../../state/simulateBoards';
import CanvasBoundary from '../CanvasBoundary';
import { normalizedCells } from './heatmap';

const accents = { kills: 'danger', hits: 'accent', movement: 'team-a', objectives: 'success' };

// Drei moves the HTML anchors independently of React as the camera turns.
function SpawnLabelLayout() {
  const canvas = useThree(state => state.gl.domElement);
  useLayoutEffect(() => {
    const preview = canvas.closest('.board-canvas')!;
    const layout = () => {
      const bounds = canvas.getBoundingClientRect();
      const gap = 4;
      const occupied = Array.from(preview.querySelectorAll('.sim-position b, .sk-marker'), el => el.getBoundingClientRect());
      for (const label of preview.querySelectorAll<HTMLElement>('.sim-position span')) {
        const anchor = label.parentElement!.getBoundingClientRect();
        const { width, height } = label.getBoundingClientRect();
        const x = anchor.left + (anchor.width - width) / 2;
        const y = anchor.top - gap - height;
        const left = Math.max(bounds.left + gap, Math.min(x, bounds.right - gap - width));
        // Try the usual position first, then the nearest clear space above or below a token.
        const rows = [y, bounds.top + gap, bounds.bottom - gap - height,
          ...occupied.flatMap(box => [box.top - gap - height, box.bottom + gap])];
        const top = rows.sort((a, b) => Math.abs(a - y) - Math.abs(b - y)).find(row =>
          row >= bounds.top + gap && row + height <= bounds.bottom - gap &&
          occupied.every(box => left + width + gap <= box.left || left >= box.right + gap ||
            row + height + gap <= box.top || row >= box.bottom + gap));
        if (top === undefined) continue;
        label.style.translate = (left - x) + 'px ' + (top - y) + 'px';
        occupied.push(new DOMRect(left, top, width, height));
      }
    };
    const observer = new MutationObserver(changes => {
      if (changes.some(change => change.type === 'childList' ||
        (change.target as Element).classList.contains('sim-unit-anchor'))) layout();
    });
    observer.observe(preview, { subtree: true, childList: true, attributeFilter: ['style'] });
    layout();
    return () => {
      observer.disconnect();
      for (const label of preview.querySelectorAll<HTMLElement>('.sim-position span')) label.style.removeProperty('translate');
    };
  }, [canvas]);
  return null;
}

function HeatmapOverlay({ board, map }: { board: Board; map: Heatmap }) {
  const canvas = useThree(state => state.gl.domElement);
  const geometry = useMemo(() => {
    const style = getComputedStyle(canvas);
    const color = new Color(style.getPropertyValue('--sim-color-' + accents[map.layer]).trim());
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    // One draw call for the whole grid. Each quad fades from its centre to its edges.
    function quad(cell: ReturnType<typeof normalizedCells>[number], radius: number, edge: number, center: number) {
      const { left, right, top, bottom } = cell;
      const x0 = Math.max(0, left - radius), x1 = Math.min(board.width, right + radius);
      const y0 = Math.max(0, top - radius), y1 = Math.min(board.depth, bottom + radius);
      const start = positions.length / 3;
      positions.push(x0, 0, y0, x0, 0, y1, x1, 0, y1, x1, 0, y0,
        (left + right) / 2, 0, (top + bottom) / 2);
      for (let i = 0; i < 4; i++) {
        colors.push(color.r, color.g, color.b, edge);
        indices.push(start + i, start + (i + 1) % 4, start + 4);
      }
      colors.push(color.r, color.g, color.b, center);
    }
    for (const cell of normalizedCells(map, board.width, board.depth)) {
      const weight = Math.sqrt(cell.intensity);
      const alpha = .28 + .68 * weight;
      // A halo keeps isolated events legible around objective symbols at low zoom.
      quad(cell, map.cellInches * (1 + weight), 0, alpha * .5);
      quad(cell, 0, alpha * .48, alpha);
    }
    return { positions: new Float32Array(positions), colors: new Float32Array(colors), indices: new Uint16Array(indices) };
  }, [canvas, board, map]);
  const { positions, colors, indices } = geometry;
  if (!indices.length) return null;
  return <mesh position-y={.08} renderOrder={5} raycast={() => null}>
    <bufferGeometry key={map.layer + positions.length}>
      <bufferAttribute attach="attributes-position" args={[positions, 3]}/>
      <bufferAttribute attach="attributes-color" args={[colors, 4]}/>
      <bufferAttribute attach="index" args={[indices, 1]}/>
    </bufferGeometry>
    <meshBasicMaterial vertexColors transparent depthTest={false} depthWrite={false} toneMapped={false}/>
  </mesh>;
}

export interface MarkerControls {
  cameraControls?: boolean;
  onMarker?: (id: string, opener: HTMLButtonElement) => void;
  selectedMarker?: string;
}

export default function SimulationBoard({ board, units, map, children, cameraControls, onMarker, selectedMarker }: MarkerControls & {
  board: Board; units: ReplayUnit[]; map?: Heatmap; children?: ReactNode;
}) {
  const [zoom, setZoom] = useState(100);
  const [camera] = useState<PreviewCamera>(() => ({ onZoom: setZoom }));
  const symbols = useMemo(() => new Map(markerTokens(board).map(t => [t.id, t.symbol])), [board]);
  const preview = useMemo(() => {
    return { ...board, markers: board.markers.map(m => symbols.has(m.id) ? { ...m, symbol: onMarker ? undefined : symbols.get(m.id) } : m) };
  }, [board, symbols, onMarker]);
  return <CanvasBoundary><BoardScene previewBoard={preview} readOnly previewCamera={cameraControls ? camera : undefined}>
    {children}
    {onMarker && <SpawnLabelLayout/>}
    {map && <HeatmapOverlay board={preview} map={map}/>}
    {onMarker && board.markers.filter(m => symbols.has(m.id)).map(m =>
      <Html key={'marker-' + m.id} position={[m.x + m.w / 2, (m.elevation ?? 0) + 1.13, m.y + m.d / 2]} center zIndexRange={[6, 5]}>
        <button className="sk-marker" data-selected={selectedMarker === m.id} aria-pressed={selectedMarker === m.id}
          onClick={e => onMarker(m.id, e.currentTarget)}><span>{symbols.get(m.id)}</span></button>
      </Html>)}
    {units.filter(u => u.alive).map(u =>
      <Html key={u.id} wrapperClass="sim-unit-anchor" position={[u.x, .3, u.y]} center zIndexRange={[4, 3]} style={{ pointerEvents: 'none' }}>
        <div className="sim-position" data-team={u.team}>
          {!map && u.number === 1 && <span>SPAWN {u.team}</span>}
          <b aria-label={'Team ' + u.team + ' unit ' + u.number}>{u.number}</b>
        </div>
      </Html>)}
  </BoardScene>
    {cameraControls && <div className="sim-camera" role="group" aria-label="Camera controls">
      <button aria-label="Zoom out" onClick={() => camera.command?.('-')}><Minus size={16}/></button>
      <button aria-label="Reset camera view" onClick={() => camera.command?.('0')}>{zoom}%</button>
      <button aria-label="Zoom in" onClick={() => camera.command?.('+')}><Plus size={16}/></button>
      <button aria-label="Rotate left" onClick={() => camera.command?.('[')}><RotateCcw size={16}/></button>
      <button aria-label="Rotate right" onClick={() => camera.command?.(']')}><RotateCw size={16}/></button>
    </div>}
  </CanvasBoundary>;
}
