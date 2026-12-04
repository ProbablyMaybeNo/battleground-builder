import {useEditor} from '../state/editor';
import {useBattle} from '../state/battle';

export default function BoardInformation() {
  const board=useEditor(s=>s.board), view=useEditor(s=>s.cameraOrientation), panel=useEditor(s=>s.panel), workspace=useEditor(s=>s.workspace), mode=useEditor(s=>s.mode);
  const battle=useBattle(s=>s.active);
  const empty=!board.structures.length&&!board.markers.length;
  return <>
    <details className="board-information" onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}}}>
      <summary>Board info</summary>
      <dl><div><dt>Name</dt><dd>{board.name}</dd></div><div><dt>Board</dt><dd>{board.width} × {board.depth} inches</dd></div>
        <div><dt>Structures</dt><dd>{board.structures.length}</dd></div>
        <div><dt>Objects</dt><dd>{board.markers.length}</dd></div>
        <div><dt>Grid</dt><dd>1 inch · {board.grid.visible?'visible':'hidden'}</dd></div>
        <div><dt>Snap</dt><dd>{board.grid.snap?'On':'Off · ¼-inch placement'}</dd></div>
        <div><dt>Camera</dt><dd>{{custom:'Free orbit',iso:'Isometric',top:'Top down',bottom:'Bottom',front:'Front',back:'Back',left:'Left',right:'Right','corner-ne':'Corner NE','corner-nw':'Corner NW','corner-se':'Corner SE','corner-sw':'Corner SW',low:'Low angle'}[view]}</dd></div></dl>
    </details>
    {empty&&!battle&&workspace==='board'&&!panel&&mode==='select'&&<section className="empty-board-prompt" aria-label="Start your board">
      <h2>Start your board</h2><p>Set the size, then add terrain and objectives.</p>
      <div className="button-pair"><button className="action" onClick={()=>useEditor.getState().setPanel('board')}>Set board</button><button className="action" onClick={()=>useEditor.getState().setMode('build')}>Add structure</button><button className="action" onClick={()=>useEditor.getState().setMode('place')}>Place object</button></div>
      <button className="action" onClick={()=>useEditor.getState().setHelpOpen(true)}>Open Field Guide</button>
    </section>}
  </>;
}
