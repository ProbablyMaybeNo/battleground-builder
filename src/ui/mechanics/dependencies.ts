/** Reads everything that can point at a mechanic. Nothing here writes. */
import {BATTLE_SETUP_STORAGE_KEY} from '../../simulation/deployment';
import {useBattle} from '../../state/battle';
import {readContent} from '../../simulation/contentStorage';
import {readGameSystem} from '../../simulation/gameSystem';
import type {DependencySources} from '../../simulation/mechanicInsight';
import {parseMilestoneConfiguration,type MilestoneConfiguration} from '../../simulation/milestoneDefinitions';

function keptSetupId():string|undefined{
 const open=useBattle.getState().setup?.id;
 if(open)return open;
 try{return (JSON.parse(localStorage.getItem(BATTLE_SETUP_STORAGE_KEY)??'null') as {id?:string}|null)?.id;}catch{return undefined;}
}

/** The pre-Library package, only while it still belongs to the kept setup. */
function setupPackage():MilestoneConfiguration|undefined{
 try{
  const raw=localStorage.getItem('nexus.manual-mechanics.v1'),savedFor=localStorage.getItem('nexus.manual-mechanics.setup');
  return raw&&savedFor&&savedFor===keptSetupId()?parseMilestoneConfiguration(raw):undefined;
 }catch{return undefined;}
}

export async function readDependencySources():Promise<Omit<DependencySources,'battleChecks'>>{
 return {content:await readContent(),gameSystem:readGameSystem().package,setupPackage:setupPackage()};
}
