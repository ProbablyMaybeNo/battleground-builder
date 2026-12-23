import {type ReactNode} from 'react';
import {ArrowRight, Compass, Hammer, Keyboard, Save} from 'lucide-react';
import {useEditor} from '../state/editor';
import {openDataAndBackups} from './shell/navigate';
import {Action} from './Controls';
import {saveBoardFromWorkspace} from '../account/boardSave';

export type GuideView = 'guide'|'start';
type Target = 'board'|'structures'|'objects'|'simulate'|'data';

/** Opening a linked page closes Help and keeps the current board. */
function go(target:Target,mode?:'select'|'build'|'place'|'element'){
 const editor=useEditor.getState();
 editor.setHelpOpen(false);
 if(target==='data'){openDataAndBackups();return;}
 if(mode)useEditor.setState({mode});
 if(target==='simulate')editor.setWorkspace(target);
 else useEditor.setState({workspace:'board',panel:target});

}

function GuideCard({title,children,tone='info',action}:{title:string;children:ReactNode;tone?:'info'|'positive'|'caution'|'system';action?:ReactNode}){
 return <article className={`guide-card guide-${tone}`}><div><h3>{title}</h3><p>{children}</p></div>{action}</article>;
}

function GuideNote({title,children,tone='info'}:{title:string;children:ReactNode;tone?:'info'|'positive'|'caution'|'system'}){
 return <section className={`guide-note guide-${tone}`}><h3>{title}</h3><p>{children}</p></section>;
}

/** The Field guide copy, shown by the Help drawer. */
export default function FieldGuideContent({view}:{view:GuideView}){
 const start=<>
  <p className="guide-lead"><b>Build a board and preview it in Simulate.</b> Save a board to make it available for testing.</p>
  <div className="guide-grid">
   <GuideCard title="1 · Make the table" tone="positive" action={<Action className="open-board-action guide-open-action" onClick={()=>go('board')}>Open Board <ArrowRight size={14}/></Action>}>Create the physical layout first. Choose dimensions, then add structures, terrain, objectives, and deployment zones. Save before making a major change.</GuideCard>
   <GuideCard title="2 · Test your rules" action={<Action className="guide-open-action" onClick={()=>go('simulate')}>Open Simulate <ArrowRight size={14}/></Action>}>Select a saved board. Pan and zoom to inspect it without changing the original.</GuideCard>

  </div>
  <section className="guide-exercise"><div className="section-label">FIRST FIVE MINUTES</div><ol><li><b>Open Board</b>, name the board, and choose its width and depth.</li><li>Choose <b>Build</b>, select a structure type, then right-drag across the board to draw its footprint.</li><li>Choose <b>Place</b>, select an object, then click a legal cell; use a deployment zone for starting areas.</li><li>Use <b>Select</b> to inspect an item, move it, or open its properties.</li><li>Click <b>Save board</b> to keep a checkpoint.</li></ol><p className="hint">A useful first exercise is one building, one terrain feature, one objective, and one deployment zone. Save your board, then open Simulate.</p></section>
 </>;

 const guide=<div className="field-guide-details">
  <details open><summary><Compass size={16}/>From Board to Simulate</summary><p className="hint">Add terrain, objectives and terminals in Board. Save with a new name to keep another layout.</p><GuideNote title="A reliable checkpoint" tone="positive">Save again under the same name to update the preview in Simulate.</GuideNote><div className="button-pair"><Action className="open-board-action guide-open-action" onClick={()=>go('board')}>Open Board</Action><Action className="guide-open-action" onClick={()=>go('simulate')}>Open Simulate</Action></div></details>

  <details><summary><Hammer size={16}/>Build, camera, and snapping</summary><p className="hint">Build mode draws a footprint with right-drag. In Build mode, left-drag orbits the camera; middle-drag pans; the wheel zooms. Read the mode strip at the bottom whenever a gesture feels ambiguous.</p><div className="guide-grid"><GuideCard title="Structures" tone="positive" action={<Action className="guide-open-action" onClick={()=>go('structures','build')}>Open Structures</Action>}>Open Structures, choose a terrain class and type, then right-drag from one corner to the opposite corner. The selected type and its default height appear below the catalog. Change a type color before drawing if you want the board to communicate material or ownership.</GuideCard><GuideCard title="Objects" tone="positive" action={<Action className="guide-open-action" onClick={()=>go('objects','place')}>Open Objects</Action>}>Open Objects, choose an objective, terminal, point of interest, loot, or deployment zone, then click to place a single cell or drag an area. Objectives use the diameter field; deployment zones always use a dragged area.</GuideCard></div><GuideNote title="Snap and grid" tone="system">Snap aligns placement to whole-inch cells. Leave it on for a clean, repeatable layout. Turn it off in the workspace controls when you need quarter-inch or free placement. Grid visibility is only a visual aid; hiding the grid does not disable snapping.</GuideNote><GuideNote title="Camera recovery" tone="caution">If the board looks empty or you lose your orientation, click Reset view or open Camera and choose the isometric preset. Resetting the camera does not alter the board.</GuideNote></details>

  <details><summary><Keyboard size={16}/>Select, edit, and correct</summary><p className="hint">Select an item by clicking it. Shift-click adds or removes an item from the selection; dragging across empty board space box-selects. Press Esc to cancel a preview or return to a neutral selection state.</p><div className="guide-grid"><GuideCard title="Inspector" tone="info">With an item selected, edit its name, dimensions, floors, height, facing, color, and supported properties in the inspector. For a building, floors and height affect the 3D result; for a marker, the type and size determine its footprint.</GuideCard><GuideCard title="Undo is recovery" tone="caution">Undo reverses placement, movement, clearing, and new-board actions. Redo restores an undone change. Save is a separate restore point; use both when testing risky edits.</GuideCard><GuideCard title="Join and attach" tone="system">Compatible buildings can be joined when their edges and floor counts line up. Doors, windows, walls, and access points belong to a parent structure, so select the parent and the correct floor or side before previewing an attachment.</GuideCard><GuideCard title="Preview before commit">Attached elements show a preview before they are committed. Press R to rotate an interior preview, move the cursor to a legal side, click to place, or press Esc to cancel without changing the board.</GuideCard></div><p className="guide-tip"><b>When placement is rejected:</b> read the status message, check overlap and board boundaries, confirm the active mode, and undo only after you know which change caused the problem.</p></details>

  <details><summary><Save size={16}/>Save and recover</summary>
    <p className="hint">Work in this browser is temporary. A subscription unlocks online saves you can reopen on another device.</p>
    <div className="guide-grid">
      <GuideCard title="Save board online" tone="positive" action={<Action onClick={()=>void saveBoardFromWorkspace()}>Save board</Action>}>Save board and Ctrl/⌘ S put the current board in your account when your subscription is active. When accounts are unavailable, Save board keeps a local copy.</GuideCard>
      <GuideCard title="Save a complete workspace" tone="positive" action={<Action className="guide-open-action" onClick={()=>go('data')}>Open Data</Action>}>Save Everything captures the working board and legacy data in this tab. The Simulate board list stays in this browser.</GuideCard>
      <GuideCard title="Tab checkpoint" tone="info">Load browser save restores your last local checkpoint in this tab. Simulate keeps a separate list of saved boards in this browser.</GuideCard>
      <GuideCard title="Portable backup" tone="caution" action={<Action className="guide-open-action" onClick={()=>go('data')}>Open Data</Action>}>Subscribers can download a full backup from Data. An exported board file contains only the board. Check the file before replacing current work with an import.</GuideCard>
    </div>
  </details>

  <details><summary><Keyboard size={16}/>Shortcuts, terms, and troubleshooting</summary><div className="guide-shortcuts"><h3>Shortcuts</h3><dl className="key-list"><div><dt>Select / Build / Place</dt><dd><kbd>V</kbd> selects, <kbd>B</kbd> builds structures, and <kbd>P</kbd> places board objects.</dd></div><div><dt>Rotate preview</dt><dd><kbd>R</kbd> rotates an attached or interior preview before committing it.</dd></div><div><dt>Undo / Redo</dt><dd><kbd>Ctrl/⌘ Z</kbd> reverses the latest edit; <kbd>Ctrl/⌘ Shift Z</kbd> restores it.</dd></div><div><dt>Copy / Paste / Duplicate</dt><dd><kbd>Ctrl/⌘ C</kbd> and <kbd>V</kbd> copy and paste supported selections; <kbd>D</kbd> duplicates the current item when available.</dd></div><div><dt>Select all / Delete / Cancel</dt><dd><kbd>Ctrl/⌘ A</kbd> selects all compatible items, <kbd>Delete</kbd> removes the selection, and <kbd>Esc</kbd> cancels a preview or clears the active operation.</dd></div></dl></div><div className="guide-term-grid"><GuideNote title="AP · Action points" tone="system">The action resource a unit spends to perform actions. In a mechanic or battle result, AP changes the options available to that unit; it is not the same as movement distance or health.</GuideNote><GuideNote title="LOS · Line of sight" tone="system">Whether one unit can see another through the board geometry. Buildings, walls, height, and terrain can affect a check. Use the board layout and the battle result together when diagnosing a visibility rule.</GuideNote><GuideNote title="ISO · Isometric" tone="info">The default three-quarter camera view. It changes how you look at the board, not the board coordinates or saved geometry.</GuideNote><GuideNote title="Reserve" tone="info">Units in the team roster that have not yet been placed on the board. A setup can be incomplete while units remain in reserve, and deployment moves them into the battle state.</GuideNote><GuideNote title="Objective / marker" tone="info">An objective is a gameplay marker with a configurable diameter. Other markers use a grid cell; deployment zones are areas. They do not create physical cover by themselves.</GuideNote><GuideNote title="Mechanic / rule binding" tone="info">A mechanic is a reusable check definition. Binding it to a battle rule is what makes that check participate in the configured game flow.</GuideNote></div><div className="guide-troubleshooting"><h3>Troubleshooting checklist</h3><ol><li><b>The board looks empty:</b> click Reset view, confirm the correct board dimensions, and check that the selected panel is not hiding the item list.</li><li><b>The wrong tool acts:</b> press Esc, read the mode strip, then explicitly choose Select, Build, or Place.</li><li><b>A structure will not place:</b> check board boundaries, overlap, the selected structure type, and whether the footprint was drawn with right-drag.</li><li><b>An object will not place:</b> check that Place mode is active, choose the marker again, and click a legal cell; deployment zones require a drag.</li><li><b>A save appears missing:</b> Load browser save restores the last checkpoint in this tab. Check your account for online saves.</li><li><b>The guide or panel is in the way:</b> press Esc, click Close Field guide, or use Back to workspace. Opening a linked panel closes the drawer and preserves the current board.</li></ol></div></details>
 </div>;

 return view==='guide'?guide:start;
}
