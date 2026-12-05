import { create } from 'zustand';
import type { UnitPosition } from '../simulation/deployment';
import type { Board } from '../domain/model';
import {
  parseSettlementsBattle, settlementsCommand, settlementsMovePreview, startSettlementsBattle,
  type SettlementsBattle, type SettlementsCommand, type SettlementsVariant,
} from '../simulation/settlementsBattle';
import { HOLD_THE_BLOCK, holdTheBlockSetup, settlementsDrillSetup } from '../simulation/settlementsFixtures';
import type { RulesPack } from '../simulation/rulesPacks';
import { setupFromTeams } from '../simulation/deployment';
import { loadRoster } from '../simulation/settlementsRoster';
import { deploymentWinner, rollDeployment, settlementsDeploymentZones } from '../simulation/settlementsDeployment';
import type { ContentDocument } from '../simulation/content';
import { useBattle } from './battle';
import { BATTLE_HOME, useBattleNav } from './battleNav';
import { useCombat } from './combat';
import { useEditor } from './editor';
import { useSpatial } from './spatial';

const SAVE = 'nexus.settlements.battle.v1';
type MoveMode = Extract<SettlementsCommand, {type: 'move'}>['mode'];

interface SettlementsState {
  runtime: SettlementsBattle | null;
  moveMode: MoveMode | null;
  message: string;
  error: string;
  begin: (pack: RulesPack, seed: number, board?: Board, customCrews?: boolean) => void;
  drill: (pack: RulesPack, seed: number, fixture: string, variant?:SettlementsVariant) => void;
  prepareCampaign: (pack: RulesPack, library: ContentDocument, seed: number) => void;
  startPlaced: (pack: RulesPack) => void;
  deploymentRoll: (dice?:number[]) => boolean;
  deploymentZone: (id:string) => boolean;
  dispatch: (command: SettlementsCommand) => boolean;
  previewMove: (position: UnitPosition) => void;
  armMove: (mode: MoveMode | null) => void;
  confirmMove: (reloadId?:string) => void;
  reset: () => void;
  leave: () => void;
  save: () => void;
  restore: (raw?: string) => void;
}

function display(runtime: SettlementsBattle) {
  useBattle.setState({ active: true, interactionLocked: true, setup: runtime.setup, placingId: null,
    message: runtime.events.at(-1)?.detail ?? 'Settlements ready. Roll for initiative.' });
}

function open(runtime: SettlementsBattle) {
  if (useCombat.getState().runtime && useBattle.getState().interactionLocked) throw Error('Leave the active battle first.');
  useCombat.getState().protectEditorBoard();
  useEditor.getState().load(structuredClone(runtime.setup.board));
  useEditor.setState({ panel: 'battle', mode: 'select', selected: [], elementParent: null });
  useBattle.setState({ selectedId: runtime.actorId });
  useSpatial.getState().clear();
  useBattleNav.getState().show(BATTLE_HOME);
  display(runtime);
}

export const useSettlementsBattle = create<SettlementsState>((set, get) => ({
  runtime: null, moveMode: null, message: '', error: '',
  begin(pack, seed, board, customCrews) {
    try {
      if (useBattle.getState().active) throw Error('Leave the active battle or deployment first.');
      const library = customCrews ? loadRoster(pack) : null;
      if (customCrews && !library) throw Error('Save two Settlements crews in Library first.');
      const setup = library && board ? setupFromTeams(board,library,library.teams.map(team => team.id)) : holdTheBlockSetup(pack, board);
      if (board) {
        if (!board.markers.some(marker => marker.type === 'objective')) throw Error('Place at least one objective on this board before starting Hold the Block.');
        settlementsDeploymentZones(board);
        setup.rulesPack = {id:pack.id, revision:pack.revision, sourceHash:pack.sourceHash,seed,fixture:'custom-board-control-r1',deployment:{rng:seed,rolls:[],order:[]}};
        useBattle.getState().resume(setup);
        if (!useBattle.getState().active) throw Error(useBattle.getState().message);
        set({ runtime: null, message: 'Deploy both crews on your board.', error: '' });
      } else {
        const runtime = startSettlementsBattle(setup, pack, HOLD_THE_BLOCK, seed);
        open(runtime); set({ runtime, error: '', message: '' });
      }
    } catch (error) { set({ error: (error as Error).message }); }
  },
  drill(pack, seed, fixture, variant) {
    try {
      if (useBattle.getState().active) throw Error('Leave the active battle or deployment first.');
      const runtime = startSettlementsBattle(settlementsDrillSetup(pack,fixture),pack,fixture,seed,6,variant);
      open(runtime); set({runtime,error:'',message:''});
    } catch (error) { set({ error:(error as Error).message }); }
  },
  prepareCampaign(pack,library,seed) {
    if (useBattle.getState().active) throw Error('Leave the active battle before preparing campaign crews.');
    const board = useEditor.getState().board;
    if (!board.markers.some(marker=>marker.type==='objective'))throw Error('Place at least one objective for the next control battle.');
    const setup = setupFromTeams(board,library,library.teams.map(team=>team.id));
    settlementsDeploymentZones(board);
    setup.rulesPack = {id:pack.id,revision:pack.revision,sourceHash:pack.sourceHash,seed,fixture:'campaign-battle',deployment:{rng:seed,rolls:[],order:[]}};
    useBattle.getState().resume(setup);
    if(!useBattle.getState().active)throw Error(useBattle.getState().message);
    set({runtime:null,message:'Campaign crews ready to deploy.',error:''});
  },
  startPlaced(pack) {
    const setup = useBattle.getState().setup;
    if (!setup?.rulesPack) return;
    try {
      const {id,revision,sourceHash,fixture,seed}=setup.rulesPack;
      if (id!==pack.id||revision!==pack.revision||sourceHash!==pack.sourceHash) throw Error('Install the exact rules pack used for this deployment.');
      const {deployment,...rulesPack}=setup.rulesPack;
      if(deployment&&(!deployment.zoneId||deployment.order.length!==setup.units.length))throw Error('Finish both crews’ deployment first.');
      const runtime = startSettlementsBattle({...setup,rulesPack}, pack, fixture??'custom-board-control-r1', seed??42);
      if(deployment){
        const zone=settlementsDeploymentZones(setup.board).find(option=>option.id===deployment.zoneId)!;
        const winner=setup.content.teams.find(team=>team.id===setup.teamIds[deploymentWinner(deployment)!])!;
        runtime.events.push({number:runtime.events.length+1,round:1,detail:`${winner.name} chooses ${zone.name}. Both crews deployed in order.`,
          owners:['V2-044'],faces:deployment.rolls.flat()});
      }
      open(runtime); set({ runtime, error: '', message: '' });
    } catch (error) { set({ error: (error as Error).message }); }
  },
  deploymentRoll(dice){
    try{
      const setup=useBattle.getState().setup,ref=setup?.rulesPack;
      if(!setup||!ref?.deployment||useBattle.getState().interactionLocked)throw Error('Begin guided deployment first.');
      useBattle.setState({setup:{...setup,rulesPack:{...ref,deployment:rollDeployment(ref.deployment,dice)}},placingId:null});
      set({error:''});
      return true;
    }catch(error){set({error:(error as Error).message});return false;}
  },
  deploymentZone(id){
    try{
      const setup=useBattle.getState().setup,ref=setup?.rulesPack;
      if(!setup||!ref?.deployment||ref.deployment.zoneId||deploymentWinner(ref.deployment)===null||
        useBattle.getState().interactionLocked||!settlementsDeploymentZones(setup.board).some(zone=>zone.id===id))
        throw Error('Roll for deployment before choosing a zone.');
      useBattle.setState({setup:{...setup,rulesPack:{...ref,deployment:{...ref.deployment,zoneId:id}}},placingId:null});
      set({error:''});
      return true;
    }catch(error){set({error:(error as Error).message});return false;}
  },
  dispatch(command) {
    const current = get().runtime;
    if (!current || !useBattle.getState().active) return false;
    try {
      const runtime = settlementsCommand(current, command);
      display(runtime);
      if (runtime.actorId && runtime.actorId!==current.actorId) useBattle.setState({ selectedId: runtime.actorId });
      if (get().moveMode) get().armMove(null);
      set({ runtime, error: '', message: '' });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },
  previewMove(position) {
    const { runtime, moveMode } = get();
    if (!runtime || !moveMode) return;
    try {
      const preview = settlementsMovePreview(runtime, moveMode, position);
      useSpatial.setState({ preview, destination: position, message: preview.legal ? `Path ready · ${preview.cost.toFixed(2)}″` : preview.errors.join(' ') });
      set({ error: preview.legal ? '' : preview.errors.join(' ') });
    } catch (error) { set({ error: (error as Error).message }); }
  },
  armMove(mode) {
    if (mode && !get().runtime?.actorId) return;
    if (mode) useBattle.setState({ selectedId: get().runtime!.actorId });
    useSpatial.getState().arm(!!mode);
    set({ moveMode: mode, error: '' });
  },
  confirmMove(reloadId) {
    const { moveMode } = get(), spatial = useSpatial.getState();
    if (!moveMode || !spatial.destination || !spatial.preview?.legal) return;
    get().dispatch({ type: 'move', mode: moveMode, destination: spatial.destination,reloadId });
  },
  reset() {
    const current = get().runtime;
    if (!current) return;
    try {
      const runtime = startSettlementsBattle(current.start, current.pack, current.fixture, current.seed, current.roundLimit,current.variant);
      runtime.diagnostic=current.diagnostic;
      get().armMove(null); display(runtime); set({ runtime, error: '', message: 'Fixture reset to its original positions, pack and seed.' });
      useBattle.setState({ selectedId: null });
    } catch (error) { set({ error: (error as Error).message }); }
  },
  leave() {
    if (get().runtime) {
      get().save();
      if (get().error) { useBattle.setState({ message: get().error }); return; }
    }
    get().armMove(null);
    useBattle.setState({ active: false, interactionLocked: false, placingId: null, selectedId: null, setup: null });
    useCombat.getState().restoreEditorBackup();
    useEditor.getState().notify('Settlements battle is paused.');
    set({ runtime: null, error: '' });
  },
  save() {
    const runtime = get().runtime;
    if (!runtime) return;
    try {
      const data = JSON.stringify(runtime);
      parseSettlementsBattle(data);
      localStorage.setItem(SAVE, data);
      set({ message: 'Battle saved with its rules, dice and pending decision.', error: '' });
    } catch (error) { set({ error: (error as Error).message }); }
  },
  restore(raw) {
    try {
      const data = raw ?? localStorage.getItem(SAVE);
      if (!data) throw Error('There is no saved Settlements battle.');
      const runtime = parseSettlementsBattle(data);
      open(runtime); set({ runtime, moveMode: null, message: 'Battle restored from its frozen rules pack.', error: '' });
    } catch (error) { set({ error: (error as Error).message }); }
  },
}));
