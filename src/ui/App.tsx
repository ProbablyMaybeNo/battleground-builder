import {returnToBoardEditor} from './BattleExit';
import {useCombat} from '../state/combat';
import {useSpatial} from '../state/spatial';
import {useBattle} from '../state/battle';
import {useDisplay} from '../state/display';
import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Box, Undo2, Grid2X2, Layers3, Video, Magnet, Maximize, Crosshair } from 'lucide-react';
import BoardScene from '../scene/BoardScene';
import { useEditor, type Panel } from '../state/editor';
import BoardInformation from './BoardInformation';
import Panels from './Panels';
import Inspector from './Inspector';
import ServiceNotice from './ServiceNotice';
import { saveBoardFromWorkspace } from '../account/boardSave';
import { installWorkspaceRouting } from '../state/workspaceRouting';
import { useBattleLayout } from '../state/battleLayout';
import { readPref, WORKSPACES, writePref, type Workspace } from '../state/uiPrefs';
import { holdForLeave } from '../state/leaveGuard';
import TopBar from './shell/TopBar';
import StatusBar from './shell/StatusBar';
import HelpDrawer from './shell/HelpDrawer';
import Welcome from './shell/Welcome';
import { Button, InlineMessage } from './components';
import { goToWorkspace } from './shell/navigate';

class CanvasBoundary extends Component<{children:ReactNode},{error:boolean}> {
  state={error:false};
  static getDerivedStateFromError(){return {error:true};}
  componentDidMount(){try{const canvas=document.createElement('canvas');if(!(canvas.getContext('webgl2')||canvas.getContext('webgl')))this.setState({error:true});}catch{this.setState({error:true});}}
  render(){return this.state.error?<div className="canvas-error"><Box size={32}/><h2>The 3D workspace could not start</h2><p>Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser.</p><button className="action" onClick={()=>location.reload()}>Reload workspace</button></div>:this.props.children;}
}
function Rail(){const battle=useBattle(s=>s.active);const panel=useEditor(s=>s.panel);const items:{id:Exclude<Panel,'battle'|null>;name:string;icon:typeof Box}[]=[{id:'board',name:'Board',icon:Grid2X2},{id:'structures',name:'Structures',icon:Layers3},{id:'objects',name:'Objects',icon:Crosshair},{id:'camera',name:'Camera',icon:Video}];return <nav className="rail" aria-label="Board tools"><div className="rail-main">{items.map(({id,name,icon:Icon})=><button key={id} disabled={battle&&id!=='camera'} className={panel===id?'active':''} aria-controls={`workspace-panel-${id}`} aria-label={`Toggle ${name} panel`} aria-expanded={panel===id} onClick={()=>useEditor.getState().setPanel(id)} title={name}><Icon size={20}/><span>{name}</span></button>)}</div></nav>;}
function WorkspaceOverlay(){const workspace=useEditor(s=>s.workspace);const busy=useCombat(s=>s.busy);const liveBattle=useBattle(s=>s.interactionLocked);const moving=useSpatial(s=>s.armed);const battle=useBattle(s=>s.active),placing=useBattle(s=>s.placingId);const mode=useEditor(s=>s.mode),type=useEditor(s=>s.buildType),preset=useEditor(s=>s.buildPresetId),markerType=useEditor(s=>s.markerType),elementType=useEditor(s=>s.elementType),snap=useEditor(s=>s.board.grid.snap),grid=useEditor(s=>s.board.grid.visible);const dimensions=useEditor(s=>[s.board.width,s.board.depth].join(' × ')),view=useEditor(s=>s.cameraOrientation),count=useEditor(s=>s.board.structures.length);const labels={select:'SELECT',build:'BUILD',place:'PLACE OBJECT',element:'ATTACH ELEMENT'};const help=mode==='build'?preset?'Move to preview · Right-click to place · Left-drag to orbit':'Right-drag to build · Left-drag to orbit':mode==='place'?markerType==='deployment'?'Left-drag to draw a deployment zone':'Click a grid cell to place':mode==='element'?'Click to attach · R rotates · Esc cancels':'Drag to select · Shift adds';return <><div className="terminal-readouts" aria-label="Board readouts"><span>BOARD <b>{dimensions} IN</b></span><span>STRUCTURES <b>{count.toString().padStart(2,'0')}</b></span><span>GRID <b>1 IN</b></span><span>SNAP <b>{snap?'ON':'OFF'}</b></span><span>CAMERA <b>{view.toUpperCase()}</b></span></div><BoardInformation/><div className="canvas-corners"><i/><i/><i/><i/></div><div className="mode-strip"><span className={`mode-badge ${mode}`}><i/>{battle?(moving?'MOVE PREVIEW':liveBattle?'LIVE BATTLE':'BATTLE SETUP'):labels[mode]}{mode==='build'&&<b>/ {preset??type}</b>}{mode==='place'&&<b>/ {markerType}</b>}{mode==='element'&&<b>/ {elementType}</b>}</span><span className="mode-hint">{battle?(moving?'Choose destination · Confirm in Battle · Esc cancels':placing?'Preview then click to deploy · Esc cancels':'Select a unit · Right-drag to orbit'):help}</span></div>{battle&&workspace==='board'&&<button className="board-exit-floating" disabled={busy} onClick={returnToBoardEditor}><Undo2 size={16}/>Return to board editing</button>}<div className="canvas-quick-tools"><button disabled={battle} aria-label="Toggle grid visibility" aria-pressed={grid} className={grid?'active':''} title="Grid visibility" onClick={()=>useEditor.getState().commit(b=>({...b,grid:{...b.grid,visible:!b.grid.visible}}))}><Grid2X2 size={16}/><small>Grid</small></button><button disabled={battle} aria-label="Toggle grid snapping" aria-pressed={snap} className={snap?'active':''} title="Snap to grid" onClick={()=>useEditor.getState().commit(b=>({...b,grid:{...b.grid,snap:!b.grid.snap}}))}><Magnet size={16}/><small>Snap</small></button><span/><button aria-label="Reset to isometric view" title="Reset isometric view" onClick={()=>useEditor.getState().resetCamera()}><Maximize size={16}/><small>Reset view</small></button></div></> ;}
export default function App(){
  const battle=useBattle(s=>s.active);const display=useDisplay();
  const [welcome, setWelcome] = useState(() => !readPref('welcome-dismissed'));
  const [saveNotice, setSaveNotice] = useState(false);
  useEffect(() => {
    const show = () => setSaveNotice(true);
    window.addEventListener('bgb:first-library-save', show);
    return () => window.removeEventListener('bgb:first-library-save', show);
  }, []);
  const dismissWelcome = useCallback(() => {
    if (!readPref('welcome-dismissed')) writePref('welcome-dismissed', true);
    setWelcome(false);
  }, []);
  const chooseWorkspace = (next: Workspace) => {
    dismissWelcome();
    goToWorkspace(next);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-workspace-tab="${next}"]`)?.focus());
  };
  const reopenWelcome = () => {
    const show = () => { useEditor.getState().setHelpOpen(false); setWelcome(true); };
    if (!holdForLeave(show)) show();
  };
  const workspace=useEditor(s=>s.workspace),panel=useEditor(s=>s.panel),hasSelection=useEditor(s=>s.selected.length>0);
  // The board stays mounted in every workspace so its camera survives; Library, Mechanics and most Battle pages cover it.
  const layout=useBattleLayout();
  const onBoard=workspace==='board'||(workspace==='battle'&&layout!=='page');
  const drawer=workspace==='board'&&Boolean(panel);
  const inspector=onBoard&&!battle;
  useEffect(()=>installWorkspaceRouting(useEditor),[]);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&/^[1-4]$/.test(e.key)){if(!document.querySelector('dialog:modal')){e.preventDefault();dismissWelcome();goToWorkspace(WORKSPACES[Number(e.key)-1]);}return;}if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true],[role=dialog],.welcome'))return;if(useBattle.getState().active){if(e.key==='Escape')useBattle.getState().arm(null);if((e.ctrlKey||e.metaKey)&&['s','z','y','x','c','v','a','d'].includes(e.key.toLowerCase()))e.preventDefault();return;}const s=useEditor.getState(),cmd=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();/* Board shortcuts need a visible board; saving it works anywhere. */if(s.workspace==='library'||s.workspace==='mechanics'){if(cmd&&k==='s'){e.preventDefault();void saveBoardFromWorkspace();}return;}if(cmd){if(k==='c'){e.preventDefault();s.copy();}if(k==='x'){e.preventDefault();s.cut();}if(k==='v'){e.preventDefault();s.paste();}if(k==='s'){e.preventDefault();void saveBoardFromWorkspace();}if(k==='z'){e.preventDefault();if(e.shiftKey)s.redo();else s.undo();}if(k==='y'){e.preventDefault();s.redo();}if(k==='d'){e.preventDefault();s.duplicate();}if(k==='a'){e.preventDefault();useEditor.setState({mode:'select'});s.select([...s.board.structures,...s.board.markers].map(o=>o.id));}return;}if(e.key==='Escape'){if(s.mode==='element'){useEditor.setState({mode:'select',elementParent:null});}else{s.setMode('select');s.select([]);}return;}if(k==='r'&&s.mode==='element'&&s.elementPlacement==='interior'){e.preventDefault();useEditor.setState({elementSide:s.elementSide==='north'?'east':'north'});}if(k==='v')s.setMode('select');if(k==='b')s.setMode('build');if(k==='p')s.setMode('place');if((e.target as HTMLElement)?.closest('.side-panel,.inspector,.rail'))return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();s.deleteSelected();return;}if(s.mode==='select'&&s.selected.length){const step=s.board.grid.snap?1:0.25;const d:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};if(d[e.key]){e.preventDefault();s.move(...d[e.key]);}}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[dismissWelcome]);
  return <div data-workspace={workspace} style={{'--panel-width':workspace==='battle'?'480px':'300px','--glow':display.clean?0:display.glow*2.55} as React.CSSProperties} className={`app ${display.clean||display.glow===0?'clean-display':''} ${display.texture&&!display.clean?'textured':''} ${drawer?'has-panel':''} ${hasSelection&&inspector?'has-inspector':''} ${workspace==='battle'?`battle-on-${layout}`:''}`}>
    <TopBar welcome={welcome} onNavigate={dismissWelcome}/><ServiceNotice/>
    {saveNotice && <div className="lib-save-notice">
      <InlineMessage tone="success" word="Saved in this browser">Your library is kept in this tab. Download a backup before closing the tab.</InlineMessage>
      <Button variant="tertiary" onClick={() => {
        setSaveNotice(false);
        document.querySelector<HTMLElement>('[data-workspace-tab][aria-selected="true"]')?.focus({preventScroll:true});
      }}>Dismiss save notice</Button>
    </div>}
    <main className="workspace">
      <div className="workspace-content-layer" hidden={welcome}>
        <div className="board-layer" inert={!onBoard}><CanvasBoundary><BoardScene/></CanvasBoundary></div>
        {onBoard&&<WorkspaceOverlay/>}
        {workspace==='board'&&<Rail/>}
        <Panels/>
        {inspector&&<Inspector/>}
      </div>
      {welcome&&<Welcome onChoose={chooseWorkspace} onDismiss={()=>chooseWorkspace(workspace)}/>}
      <HelpDrawer onWelcome={reopenWelcome}/>
    </main>
    <div className="workspace-notices" id="workspace-notices"/>
    <StatusBar/>
  </div>;
}
