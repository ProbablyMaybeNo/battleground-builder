import { useState } from 'react';
import { buildingPresets } from '../domain/buildingPresets';
import { markerNames } from '../domain/model';
import { useEditor } from '../state/editor';
import { Button, Dialog, Field, InlineMessage } from './components';

/** A keyboard alternative to placing a rectangle or object directly on the canvas. */
export default function BoardCoordinates({ kind }: { kind: 'structure' | 'object' }) {
  const board = useEditor(state => state.board);
  const terrain = useEditor(state => state.buildType);
  const presetId = useEditor(state => state.buildPresetId);
  const marker = useEditor(state => state.markerType);
  const preset = kind === 'structure' && buildingPresets.find(item => item.id === presetId);
  const usesFootprint = kind === 'structure' ? !preset : marker === 'deployment';
  const name = kind === 'structure' ? preset ? preset.name : board.types[terrain].name : markerNames[marker];
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const close = () => { setOpen(false); setError(''); };
  const step = board.grid.snap ? 1 : 0.25;

  return <>
    <Button onClick={() => setOpen(true)}>Place {kind} at coordinates</Button>
    <Dialog open={open} title={`Place ${name}`} onClose={close}>
      <p>Enter the board coordinates in inches{usesFootprint ? ' and the size of the area' : ''}.</p>
      <form onInput={() => { if (error) setError(''); }} onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const x = Number(values.get('x')), y = Number(values.get('y'));
        const rect = { x, y, w: usesFootprint ? Number(values.get('width')) : 1, d: usesFootprint ? Number(values.get('depth')) : 1 };
        const editor = useEditor.getState();
        if (kind === 'object') editor.addMarker(rect);
        else if (preset) editor.addBuildingPreset(preset.id, x, y);
        else editor.addStructure(rect);
        const result = useEditor.getState();
        if (result.revision === editor.revision) setError(result.notice);
        else close();
      }}>
        <div className="field-grid">
          <Field label="Board X" name="x" type="number" min={0} max={board.width} step={step} required autoFocus />
          <Field label="Board Y" name="y" type="number" min={0} max={board.depth} step={step} required />
          {usesFootprint && <>
            <Field label="Width" name="width" type="number" min={step} max={board.width} step={step} required />
            <Field label="Depth" name="depth" type="number" min={step} max={board.depth} step={step} required />
          </>}
        </div>
        {error && <InlineMessage tone="error">{error}</InlineMessage>}
        <footer><Button type="submit" variant="primary">Place on board</Button><Button onClick={close}>Cancel</Button></footer>
      </form>
    </Dialog>
  </>;
}
